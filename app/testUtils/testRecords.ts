import { desc, eq } from "drizzle-orm";
import { ByteWriter, parquetWriteRows } from "hyparquet-writer";

import { addSample } from "~/app/lib/addSample.ts";
import { stringifyDatasetSidecar, type DatasetSidecar } from "~/app/lib/datasetSidecar.ts";
import { slugify } from "~/app/lib/slugs.ts";
import { ApplicationDatabase } from "~/app/services/ApplicationDatabase.ts";
import { NoteManager } from "~/app/services/NoteManager.ts";
import { Security } from "~/app/services/Security.ts";
import { UploadManager } from "~/app/services/UploadManager.ts";
import type { UserRole } from "~/app/services/UserAccess.ts";
import { UserManager } from "~/app/services/UserManager.ts";
import { UserProvisioning } from "~/app/services/UserProvisioning.ts";
import type { Entity, NewEntity } from "~/drizzle/Schema.ts";
import { Channel } from "~/drizzle/schema/Channel.ts";
import { Dataset } from "~/drizzle/schema/Dataset.ts";
import { DatasetColumn } from "~/drizzle/schema/DatasetColumn.ts";
import { Equipment } from "~/drizzle/schema/Equipment.ts";
import { Id } from "~/drizzle/schema/Id.ts";
import { Manufacturer } from "~/drizzle/schema/Manufacturer.ts";
import { Note } from "~/drizzle/schema/Note.ts";
import { PIDNode } from "~/drizzle/schema/PIDNode.ts";
import { Product } from "~/drizzle/schema/Product.ts";
import { ProductSeries } from "~/drizzle/schema/ProductSeries.ts";
import { ProductSpecification } from "~/drizzle/schema/ProductSpecification.ts";
import { Rig } from "~/drizzle/schema/Rig.ts";
import { SampleBatch } from "~/drizzle/schema/SampleBatch.ts";
import { id53 } from "~/lib/id53/id53.ts";
import type { ServiceContainer } from "~/lib/service-container/service-container.ts";
import { StorageEngine } from "~/lib/storage-engine/StorageEngine.ts";

const CREATION_TIME = new Date("2026-01-15T12:00:00.000Z");

/**
 * Create a catalog manufacturer with a slug taken from its name.
 */
export async function createTestManufacturer(
	scope: ServiceContainer,
	overrides: Partial<NewEntity<"Manufacturer">> = {},
): Promise<Entity<"Manufacturer">> {
	const name = overrides.name ?? "Bronkhorst";

	return await scope
		.get(ApplicationDatabase)
		.insert(Manufacturer)
		.values({
			name,
			slug: slugify(name),
			metadataCreatorId: scope.get(Security).userId,
			metadataCreationTimestamp: CREATION_TIME,
			...overrides,
		})
		.returning()
		.get();
}

/**
 * Create a product series of a manufacturer with a slug taken from its name.
 */
export async function createTestSeries(
	scope: ServiceContainer,
	manufacturer: Entity<"Manufacturer">,
	overrides: Partial<NewEntity<"ProductSeries">> = {},
): Promise<Entity<"ProductSeries">> {
	const name = overrides.name ?? "EL-FLOW Select";

	return await scope
		.get(ApplicationDatabase)
		.insert(ProductSeries)
		.values({
			manufacturerId: manufacturer.id,
			name,
			slug: slugify(name),
			metadataCreatorId: scope.get(Security).userId,
			metadataCreationTimestamp: CREATION_TIME,
			...overrides,
		})
		.returning()
		.get();
}

/**
 * Create a product of a manufacturer with a slug taken from its product
 * number. The specifications are stored in the order given.
 */
export async function createTestProduct(
	scope: ServiceContainer,
	manufacturer: Entity<"Manufacturer">,
	overrides: Partial<NewEntity<"Product">> = {},
	specifications: { name: string; value: string }[] = [],
): Promise<Entity<"Product">> {
	const db = scope.get(ApplicationDatabase);
	const metadata = {
		metadataCreatorId: scope.get(Security).userId,
		metadataCreationTimestamp: CREATION_TIME,
	};
	const productNumber = overrides.productNumber ?? "F-201CV-020";

	const product = await db
		.insert(Product)
		.values({
			manufacturerId: manufacturer.id,
			name: "Controller",
			productNumber,
			slug: slugify(productNumber),
			subtitle: "A controller",
			...metadata,
			...overrides,
		})
		.returning()
		.get();

	for (const [position, specification] of specifications.entries()) {
		await db
			.insert(ProductSpecification)
			.values({ productId: product.id, position, ...specification, ...metadata })
			.run();
	}

	return product;
}

/**
 * Create a channel of a product. The channel defaults to a flow measurement.
 */
export async function createTestChannel(
	scope: ServiceContainer,
	product: Entity<"Product">,
	overrides: Partial<NewEntity<"Channel">> = {},
): Promise<Entity<"Channel">> {
	return await scope
		.get(ApplicationDatabase)
		.insert(Channel)
		.values({
			productId: product.id,
			position: 0,
			key: "flow",
			role: "measurement",
			quantityKindId: "VolumeFlowRate",
			metadataCreatorId: scope.get(Security).userId,
			metadataCreationTimestamp: CREATION_TIME,
			...overrides,
		})
		.returning()
		.get();
}

/**
 * Create a catalog value or a value requested for one physical unit.
 */
export async function createTestSpecification(
	scope: ServiceContainer,
	product: Entity<"Product">,
	overrides: Partial<NewEntity<"ProductSpecification">> = {},
): Promise<Entity<"ProductSpecification">> {
	return await scope
		.get(ApplicationDatabase)
		.insert(ProductSpecification)
		.values({
			productId: product.id,
			position: 0,
			name: "Calibrated range",
			metadataCreatorId: scope.get(Security).userId,
			metadataCreationTimestamp: CREATION_TIME,
			...overrides,
		})
		.returning()
		.get();
}

/**
 * Create a rig with its ID and slug.
 */
export async function createTestRig(
	scope: ServiceContainer,
	overrides: Partial<NewEntity<"Rig">> = {},
): Promise<Entity<"Rig">> {
	const db = scope.get(ApplicationDatabase);
	const { slug = slugify(overrides.name ?? "Test rig"), ...rest } = overrides;
	const values = {
		id: id53(),
		slug,
		name: "Test rig",
		metadataCreatorId: scope.get(Security).userId,
		metadataCreationTimestamp: CREATION_TIME,
		...rest,
	};

	await db.batch([db.insert(Id).values({ id: values.id }), db.insert(Rig).values(values)]);

	return (await db.select().from(Rig).where(eq(Rig.id, values.id)).get())!;
}

/**
 * Create equipment with its product and slug.
 */
export async function createTestEquipment(
	scope: ServiceContainer,
	overrides: Partial<NewEntity<"Equipment">> = {},
	product?: Entity<"Product">,
): Promise<Entity<"Equipment">> {
	const db = scope.get(ApplicationDatabase);
	const id = id53();
	const productId =
		product?.id ??
		overrides.productId ??
		(
			await createTestProduct(
				scope,
				await createTestManufacturer(scope, { name: `Test manufacturer ${id}` }),
				{ name: "Test equipment" },
			)
		).id;
	const { slug = slugify(product?.name ?? "Test equipment"), ...rest } = overrides;
	const values = {
		id,
		slug,
		productId,
		metadataCreatorId: scope.get(Security).userId,
		metadataCreationTimestamp: CREATION_TIME,
		...rest,
	};

	await db.batch([db.insert(Id).values({ id: values.id }), db.insert(Equipment).values(values)]);

	return (await db.select().from(Equipment).where(eq(Equipment.id, values.id)).get())!;
}

/**
 * Create a sample batch with its ID and a slug taken from its name.
 */
export async function createTestBatch(
	scope: ServiceContainer,
	overrides: Partial<NewEntity<"SampleBatch">> = {},
): Promise<Entity<"SampleBatch">> {
	const db = scope.get(ApplicationDatabase);
	const userId = scope.get(Security).userId;
	const name = overrides.name ?? "Pt batch";
	const values = {
		id: id53(),
		name,
		slug: slugify(name),
		preparationDate: "2026-01-15",
		preparedById: userId,
		metadataCreatorId: userId,
		metadataCreationTimestamp: CREATION_TIME,
		...overrides,
	};

	await db.batch([db.insert(Id).values({ id: values.id }), db.insert(SampleBatch).values(values)]);

	return (await db.select().from(SampleBatch).where(eq(SampleBatch.id, values.id)).get())!;
}

/**
 * Add a sample through the application's label and slug rules.
 */
export async function createTestSample(
	scope: ServiceContainer,
	batch: Entity<"SampleBatch">,
	overrides: Partial<Omit<NewEntity<"Sample">, "id" | "slug">> = {},
): Promise<Entity<"Sample">> {
	return addSample(scope.get(ApplicationDatabase), {
		batchId: batch.id,
		name: "#01",
		preparedById: batch.preparedById,
		metadataCreatorId: scope.get(Security).userId,
		metadataCreationTimestamp: CREATION_TIME,
		...overrides,
	});
}

/**
 * Add a note through NoteManager and return its stored row. The supersedes
 * option creates a new version through NoteManager.edit. Metadata overrides
 * prepare authors and writing times for loader tests.
 */
export async function createTestNote(
	scope: ServiceContainer,
	subjectId: number,
	overrides: Partial<
		Pick<
			NewEntity<"Note">,
			| "body"
			| "observedAt"
			| "metadataCreatorId"
			| "metadataCreationTimestamp"
			| "metadataArchivedAt"
		>
	> = {},
	options: { supersedes?: Entity<"Note"> } = {},
): Promise<Entity<"Note">> {
	const db = scope.get(ApplicationDatabase);
	const notes = scope.get(NoteManager);
	const input = {
		body: overrides.body ?? "Test note",
		observedAt: overrides.observedAt ?? undefined,
	};

	const errors = options.supersedes
		? await notes.edit(options.supersedes.id, [subjectId], input)
		: await notes.add(subjectId, input);

	if (errors) throw new Error(JSON.stringify(errors));

	// id53() increases with time. Hence, the highest ID belongs to the new row.
	const created = (await db.select().from(Note).orderBy(desc(Note.id)).get())!;

	return await db
		.update(Note)
		.set({
			metadataCreatorId: scope.get(Security).userId,
			metadataCreationTimestamp: CREATION_TIME,
			...overrides,
		})
		.where(eq(Note.id, created.id))
		.returning()
		.get();
}

/**
 * Store a measurement file and return its upload and file identifiers. The
 * contents default to a small CSV table.
 */
export async function createTestUpload(
	scope: ServiceContainer,
	{ contents = "a,b\n1,2\n3,4" }: { contents?: string } = {},
) {
	const upload = scope.get(UploadManager).beginUpload();
	const fileId = await upload.add({
		originalName: "measurement ä.csv",
		mediaType: "text/csv",
		source: new Blob([contents]).stream(),
	});

	const uploadId = await upload.commit(scope.get(Security).userId);

	return { uploadId, fileId };
}

/**
 * Create one dataset with source files and a Parquet row.
 */
export async function createTestDataset(scope: ServiceContainer) {
	const db = scope.get(ApplicationDatabase);
	const userId = scope.get(Security).userId;
	const rig = await createTestRig(scope);
	const sidecar: DatasetSidecar = {
		file_structure: {
			column_delimiter: "comma",
			decimal_separator: ".",
			header_rows: 1,
			data_row: 2,
			file_encoding: "UTF-8",
		},
		experiment: { operator_email: "test.user@example.com", samples: [] },
		columns: [
			{ name: "Time", axis: "time", format: "%Y-%m-%dT%H:%M:%SZ", timezone: "UTC" },
			{
				name: "Flow",
				symbol_key: "F1",
				item: { id: rig.id },
				channel: "flow",
				role: "measurement",
				unit: "ml/min",
			},
		],
	};
	const upload = scope.get(UploadManager).beginUpload();
	const csvFileId = await upload.add({
		originalName: "flow.csv",
		mediaType: "text/csv",
		source: new Blob(["Time,Flow\n2026-08-20T09:00:00Z,1.5\n"]).stream(),
	});
	const sidecarFileId = await upload.add({
		originalName: "flow.toml",
		mediaType: "application/toml",
		source: new Blob([stringifyDatasetSidecar(sidecar)]).stream(),
	});
	const uploadId = await upload.commit(userId);

	const writer = new ByteWriter();
	await parquetWriteRows({
		writer,
		rows: [{ time: new Date("2026-08-20T09:00:00Z"), flow: 1.5 }],
		columns: [
			{ name: "time", type: "TIMESTAMP" },
			{ name: "flow", type: "DOUBLE" },
		],
	});
	const datasetId = id53();
	const dataPath = `datasets/${datasetId}.parquet`;
	await scope.get(StorageEngine).write(dataPath, new Blob([writer.getBytes()]).stream());

	await db.batch([
		db.insert(Id).values({ id: datasetId }),
		db.insert(Dataset).values({
			id: datasetId,
			rigId: rig.id,
			uploadId,
			csvFileId,
			sidecarFileId,
			operatorId: userId,
			operatorEmail: "test.user@example.com",
			rowCount: 1,
			startTime: new Date("2026-08-20T09:00:00Z"),
			endTime: new Date("2026-08-20T09:00:00Z"),
			sidecarSnapshot: JSON.stringify(sidecar),
			dataPath,
			metadataCreatorId: userId,
			metadataCreationTimestamp: CREATION_TIME,
		}),
		db.insert(DatasetColumn).values([
			{
				datasetId,
				position: 0,
				name: "Time",
				fieldName: "time",
				parquetType: "TIMESTAMP",
				axis: "time",
			},
			{
				datasetId,
				position: 1,
				name: "Flow",
				fieldName: "flow",
				parquetType: "DOUBLE",
				unit: "ml/min",
			},
		]),
	]);

	return { datasetId, uploadId, rig, dataPath };
}

/**
 * Adds a symbol to a rig's current diagram.
 */
export async function createTestPIDNode(
	scope: ServiceContainer,
	rig: Pick<Entity<"Rig">, "id">,
	overrides: Partial<NewEntity<"PIDNode">> = {},
) {
	return scope
		.get(ApplicationDatabase)
		.insert(PIDNode)
		.values({
			id: `node-${id53()}`,
			rigId: rig.id,
			kind: "instrument",
			label: "Sensor",
			drawingOrder: 0,
			orientation: 0,
			positionX: 0,
			positionY: 0,
			metadataCreatorId: scope.get(Security).userId,
			metadataCreationTimestamp: CREATION_TIME,
			...overrides,
		})
		.returning()
		.get();
}

/**
 * Create a person for laboratory records or an account that can sign in.
 */
export async function createTestUser(
	scope: ServiceContainer,
	overrides: {
		name?: string;
		email?: string;
		canSignIn?: boolean;
		role?: UserRole;
	} = {},
) {
	const name = overrides.name ?? "Ada Example";
	const email = overrides.email ?? "ada@example.com";

	if (overrides.canSignIn) {
		const id = await scope.get(UserProvisioning).create({
			name,
			email,
			password: "test-password",
			role: overrides.role,
		});

		return { id, name, email };
	}

	return scope.get(UserManager).createRecordOnlyUser({ name, email });
}
