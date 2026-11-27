import { and, eq, isNull } from "drizzle-orm";

import { ApplicationDatabase } from "~/app/services/ApplicationDatabase.ts";
import type { NewEntity } from "~/drizzle/Schema.ts";
import { Id } from "~/drizzle/schema/Id.ts";
import { OriginalFile } from "~/drizzle/schema/OriginalFile.ts";
import { id53 } from "~/lib/id53/id53.ts";
import { Service } from "~/lib/service-container/service-container.ts";
import { StorageEngine } from "~/lib/storage-engine/StorageEngine.ts";

/**
 * Stores uploaded files and makes them available for later retrieval.
 *
 * Each file is kept exactly as it arrived and recorded as an original file.
 * Files remain in a staging area until every file in the upload has been
 * stored. They are then moved to permanent storage and recorded together. A
 * file can therefore be retrieved only after the complete upload succeeds.
 *
 * Files submitted in the same upload share an upload id. For example, a table
 * of measurements and its sidecar file may share an upload id. The shared id
 * records only how the files arrived. Any relationship between the files is
 * recorded separately during import.
 */
@Service(StorageEngine, ApplicationDatabase)
export class UploadManager {
	constructor(
		private storage: StorageEngine,
		private database: ApplicationDatabase,
	) {}

	/**
	 * Starts one upload and returns the object used to add its files.
	 *
	 * Files may be added until the upload is committed. A successful commit or
	 * any failure closes the upload. Further calls then fail.
	 */
	beginUpload(): PendingUpload {
		return new PendingUpload(this.storage, this.database);
	}

	/**
	 * Returns the files of one upload, in the order they arrived.
	 *
	 * Archived files are omitted. The method throws `UploadNotFoundError`
	 * when every file in the upload is archived or the upload id is unknown.
	 */
	async filesOfUpload(uploadId: number) {
		const files = await this.database
			.select()
			.from(OriginalFile)
			.where(and(eq(OriginalFile.uploadId, uploadId), isNull(OriginalFile.metadataArchivedAt)))
			.all();

		if (files.length === 0) throw new UploadNotFoundError(uploadId);

		return files;
	}

	/**
	 * Returns the record of one file and a way to read its bytes.
	 *
	 * The returned `read()` method opens a new stream each time it is called.
	 * `getFile()` itself does not open the stored file. An archived file
	 * is treated as absent.
	 */
	async getFile(id: number) {
		const file = await this.database
			.select()
			.from(OriginalFile)
			.where(and(eq(OriginalFile.id, id), isNull(OriginalFile.metadataArchivedAt)))
			.get();

		if (!file) throw new OriginalFileNotFoundError(id);

		return {
			...file,
			read: () => this.storage.read(originalFilePath(file.id)),
		};
	}
}

/**
 * Collects the files of one upload and records them together.
 */
export class PendingUpload {
	/**
	 * Every file record created by this upload uses this identifier. The staging
	 * directory is also named after it. For example, a file is staged at
	 * `uploads/<upload id>/<file id>`.
	 */
	readonly id = id53();
	private readonly files: StagedFile[] = [];
	private state: "open" | "failed" | "committed" | "discarded" = "open";

	constructor(
		private storage: StorageEngine,
		private database: ApplicationDatabase,
	) {}

	/**
	 * Stores one file in the staging area and returns its identifier. The
	 * identifier is generated before the file is staged. The file record and
	 * its row in Id are written later by `commit()` with this identifier.
	 *
	 * The method returns after storage has read the complete file stream. A
	 * storage failure ends the upload and removes its staged files.
	 */
	async add(upload: FileUpload): Promise<number> {
		this.assertOpen();
		const id = id53();
		const path = uploadPath(this.id, id);

		try {
			await this.storage.write(path, upload.source);
			this.files.push({
				id,
				originalName: upload.originalName,
				mediaType: upload.mediaType ?? null,
				byteSize: await this.storage.size(path),
			});
			return id;
		} catch (error) {
			this.state = "failed";
			await this.removeStagedFiles(path);
			throw error;
		}
	}

	/**
	 * Removes every staged file and closes the upload.
	 */
	async discard(): Promise<void> {
		this.assertOpen();
		this.state = "discarded";

		await this.removeStagedFiles();
	}

	/**
	 * Records every staged file and returns the upload identifier.
	 *
	 * At least one file must have been added. The method first moves every
	 * file to its permanent location. It then writes the Id rows and the file
	 * records in one batch. A recorded file is therefore always present in
	 * storage.
	 */
	async commit(creatorId: string): Promise<number> {
		this.assertOpen();
		if (this.files.length === 0) throw new Error("An upload requires a file.");

		const movedFiles: StagedFile[] = [];
		try {
			for (const file of this.files) {
				await this.storage.rename(uploadPath(this.id, file.id), originalFilePath(file.id));
				movedFiles.push(file);
			}

			const createdAt = new Date();
			const files = this.files.map((file) => ({
				...file,
				uploadId: this.id,
				metadataCreatorId: creatorId,
				metadataCreationTimestamp: createdAt,
			})) satisfies NewEntity<"OriginalFile">[];

			// The batch writes either every row of the upload or none. Await it
			// before publishing the upload identifier. Separate inserts avoid a large parameter list per statement.
			await this.database.batch([
				...files.map(({ id }) => this.database.insert(Id).values({ id })),
				...files.map((file) => this.database.insert(OriginalFile).values(file)),
			]);

			this.state = "committed";
			return this.id;
		} catch (error) {
			this.state = "failed";
			await Promise.allSettled(
				movedFiles.map((file) => this.storage.remove(originalFilePath(file.id))),
			);
			await this.removeStagedFiles();
			throw error;
		}
	}

	private async removeStagedFiles(additionalPath?: string): Promise<void> {
		const paths = this.files.map((file) => uploadPath(this.id, file.id));
		if (additionalPath) paths.push(additionalPath);

		await Promise.allSettled(paths.map((path) => this.storage.remove(path)));
	}

	private assertOpen(): void {
		if (this.state === "failed") throw new Error("The upload has failed.");
		if (this.state === "committed") throw new Error("The upload is complete.");
		if (this.state === "discarded") throw new Error("The upload was discarded.");
	}
}

type StagedFile = {
	id: number;
	originalName: string;
	mediaType: string | null;
	byteSize: number;
};

type FileUpload = {
	/**
	 * The name supplied by the user's file system.
	 */
	originalName: string;

	/**
	 * The media type supplied with the upload, if known.
	 */
	mediaType?: string | null;

	/**
	 * The original file bytes.
	 */
	source: ReadableStream<Uint8Array>;
};

function uploadPath(uploadId: number, fileId: number): string {
	return `uploads/${uploadId}/${fileId}`;
}

function originalFilePath(fileId: number): string {
	return `original-files/${fileId}`;
}

/**
 * Reports that an upload has no available files.
 */
export class UploadNotFoundError extends Error {
	constructor(uploadId: number) {
		super(`Upload not found: ${uploadId}`);
		this.name = "UploadNotFoundError";
	}
}

/**
 * Reports that no available original file matched an identifier.
 */
export class OriginalFileNotFoundError extends Error {
	constructor(id: number) {
		super(`Original file record not found: ${id}`);
		this.name = "OriginalFileNotFoundError";
	}
}
