/**
 * Computes where every file of the repository belongs. The result maps the
 * path of each file to the location where it belongs. A file that is already
 * located correctly maps to its own path. No file is moved on disk.
 *
 * Each file is placed once, from the current paths of the other files. A
 * helper is checked against the current locations of its importers, so a
 * finding names the next move and the computation always ends. For example,
 * once a service has moved, the next run places its helper beside it.
 */
import { basename, dirname } from "node:path";

import {
	hasHome,
	internalLocationOf,
	sharedHelperDirectory,
	insideInternal,
	within,
	type FileKind,
	type Homed,
} from "../file-kind.ts";
import type { SourceFile } from "../graph/SourceFile.ts";
import { isTestCode } from "../kinds/internal/isTestCode.ts";
import { subjectOf } from "../kinds/internal/subjectOf.ts";
import { testLocation } from "../kinds/internal/testLocation.ts";
import { kindOf, kinds, type ClassifiedKind } from "../registry.ts";

/**
 * Maps the path of a file in the repository to the location where it belongs.
 * For example, `app/lib/a.ts` → `app/components/a.ts`.
 */
export type Locations = Map<string, string>;

/**
 * The kinds that fix the location of their files, and have a home. A new kind
 * needs its entry in `arch/kinds/` and a line in the registry. The kind test
 * then checks its files.
 */
const anchoredHomes = kinds.filter(
	(kind): kind is Homed<ClassifiedKind> => kind.placement === "anchored" && hasHome(kind),
);

/**
 * The fallback homes, in the order in which placement tries them.
 */
const fallbackHomes = kinds.filter(
	(kind): kind is Homed<ClassifiedKind> =>
		kind.placement === "helper" && hasHome(kind) && !!kind.detects,
);

/**
 * What placement reads about the files, built once for all of them.
 */
type Index = {
	/** The anchored kind that the contents of a file show. */
	detected: Map<string, Homed>;

	/** The files that import a file. Tests do not count. */
	importers: Map<string, string[]>;

	/** The file that each test tests. */
	subjects: Map<string, string>;
};

/**
 * A helper with the internal locations of its importers.
 */
type Helper = {
	file: SourceFile;

	/** The internal locations of the importers that placement takes into account. */
	targets: string[];

	/** Whether any file imports it. Code outside placement counts. */
	imported: boolean;
};

export function placeFiles(files: SourceFile[]): Locations {
	const index: Index = {
		detected: detectKinds(files),
		importers: indexImporters(files),
		subjects: indexSubjects(files),
	};

	return new Map(files.map((file) => [file.path, placeFile(file, index)]));
}

/**
 * Detects the anchored kind of each file from its contents. The path of a file
 * is not taken into account. A file without such a kind is left out.
 *
 * When a file has more than one kind, an error is thrown.
 */
function detectKinds(files: SourceFile[]): Map<string, Homed> {
	const detected = new Map<string, Homed>();

	for (const file of files) {
		if (isFixed(file.path)) continue;

		const matches = anchoredHomes.filter(({ detects }) => detects?.(file));

		if (matches.length > 1)
			throw new Error(
				`${file.path} has the kinds ${matches.map(({ name }) => name).join(" and ")}. Split the file so that each part has one kind.`,
			);

		const [kind] = matches;
		if (kind) detected.set(file.path, kind);
	}

	return detected;
}

/**
 * Whether the class of a path is anchored without a home. The path decides,
 * because the contents of a fixed file can look like those of another kind.
 * For example, the root route.
 */
function isFixed(path: string): boolean {
	const kind = kindOf(path);

	return kind.placement === "anchored" && !hasHome(kind);
}

/**
 * Returns the location of one file, by its class, its kind, and the current
 * locations of its importers.
 */
function placeFile(file: SourceFile, index: Index): string {
	const { path } = file;
	const { placement } = kindOf(path);

	if (placement === "outside" || isFixed(path)) return path;

	// A test is located in `__tests__/` beside the file it tests.
	if (placement === "test") {
		const subject = index.subjects.get(path);
		return subject ? testLocation(path, subject) : path;
	}

	const kind = index.detected.get(path);
	if (kind) return placeInHome(path, kind);

	// The helpers of each importer belong in the internal location of that
	// importer.
	const importers = index.importers.get(path) ?? [];
	const targets = importers
		.filter((importer) => kindOf(importer).placement !== "outside")
		.map((importer) =>
			internalLocationOf(index.detected.get(importer) ?? kindOf(importer), importer),
		);

	return placeHelper({ file, targets: [...new Set(targets)], imported: importers.length > 0 });
}

/**
 * Returns the location of a helper from the internal locations of its
 * importers. One internal location is the target. A helper that importers in
 * several topics of one helper root share stays in its topic. Several internal
 * locations inside one home give the shared location of that kind as the
 * target. For example, two services in `app/services/orders/` and
 * `app/services/cart/` share a helper in `app/services/internal/`. Other
 * helpers belong in a fallback home. A helper without importers keeps its
 * location.
 */
function placeHelper({ file, targets, imported }: Helper): string {
	const { path } = file;
	const [target] = targets;
	if (!target) return imported ? placeInside(path, fallbackHome(file)) : path;

	if (targets.length === 1) return placeInside(path, target);

	const root = kinds.map(({ helperRoot }) => helperRoot?.(target)).find((each) => each);
	if (root && within(path, root) && targets.every((directory) => within(directory, root)))
		return path;

	const shared = sharedDirectory(targets);
	if (shared) return placeInside(path, shared);

	// Within one fallback home, the nearest common directory keeps a topic that
	// several importers share.
	if (fallbackHomes.some(({ home }) => targets.every((each) => within(each, home))))
		return placeInside(path, commonDirectory(targets));

	return placeInside(path, fallbackHome(file));
}

/**
 * Returns the shared location of the anchored kind whose home holds all the
 * internal locations. It is undefined when no home does, or when the kind
 * leaves such a helper to a fallback home.
 */
function sharedDirectory(targets: string[]): string | undefined {
	const kind = anchoredHomes.find(({ home }) => targets.every((each) => within(each, home)));

	return kind && sharedHelperDirectory(kind);
}

/**
 * Returns the nearest directory that contains all the directories.
 */
function commonDirectory(directories: string[]): string {
	let common = directories[0]!;
	while (!directories.every((each) => within(each, common))) common = dirname(common);

	return common;
}

function fallbackHome(file: SourceFile): string {
	return fallbackHomes.find(({ detects }) => detects?.(file))!.home;
}

/**
 * Returns the location of a helper inside its target directory. A helper that
 * is already inside it keeps its location, including in a topic directory.
 * Another helper belongs directly in the target directory.
 */
function placeInside(location: string, directory: string): string {
	if (within(location, directory)) return location;

	return `${directory}/${basename(location)}`;
}

/**
 * Returns the file that each test tests. A test without such a file is left
 * out. The placement test reports it.
 */
function indexSubjects(files: SourceFile[]): Map<string, string> {
	const paths = new Set(files.map(({ path }) => path));
	const subjects = new Map<string, string>();

	for (const { path } of files) {
		const subject = isTestCode(path) ? subjectOf(path, paths) : undefined;
		if (subject) subjects.set(path, subject);
	}

	return subjects;
}

/**
 * Returns the files that import each file. Tests do not count, because a test
 * may import a private file.
 */
function indexImporters(files: SourceFile[]): Map<string, string[]> {
	const importers = new Map<string, string[]>();

	for (const file of files) {
		if (isTestCode(file.path)) continue;

		for (const imported of file.imports) {
			importers.set(imported, [...(importers.get(imported) ?? []), file.path]);
		}
	}

	return importers;
}

/**
 * Returns the location of a file of a kind in its home. A file in the home or
 * in a topic directory of it keeps its location. For example,
 * `drizzle/schema/sample/Sample.ts` keeps its location. A file in an
 * `internal/` directory of the home belongs directly in the home, because
 * `internal/` holds helpers. For example, `app/services/internal/NoteManager.ts`
 * belongs in `app/services/NoteManager.ts`. So does a file outside the home.
 * A kind without topic directories accepts only files directly in its home.
 * For example, `app/routes/shop/cart.tsx` belongs in `app/routes/cart.tsx`.
 */
function placeInHome(location: string, { home, topicDirectories }: Homed<FileKind>): string {
	const below = within(location, home) ? location.slice(home.length + 1).split("/") : [];
	const inTopic = below.length > 1;
	const accepted =
		below.length > 0 &&
		!insideInternal(below.join("/")) &&
		(topicDirectories !== false || !inTopic);
	if (accepted) return location;

	return `${home}/${basename(location)}`;
}

/**
 * Returns one message for each of the files that has to move. A file that is
 * located correctly gives no message.
 */
export function movesOf(locations: Locations, paths: string[]): string[] {
	return paths
		.filter((path) => locations.get(path) !== path)
		.map((path) => `${path}: move it to ${locations.get(path)}`);
}
