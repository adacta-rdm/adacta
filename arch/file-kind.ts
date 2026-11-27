/**
 * What an entry in `arch/kinds/` states about one class of files. Every entry
 * has this shape, so the traversal needs no other source: classification
 * reads `owns`, shape reads `shapeChecks`, placement reads `placement`,
 * `home`, and the locations, the layer rules read `mayImport`, and the check
 * for dead code reads `entryPoint`.
 *
 * `name`, `placement`, `owns`, `shapeChecks`, and `entryPoint` are required, so
 * a new class does not compile until each of them is stated. Every other value
 * has a default that most kinds share.
 */
import { dirname } from "node:path";

import type { ShapeCheck } from "./conventions/checks.ts";
import type { SourceFile } from "./graph/SourceFile.ts";

/**
 * A rule of a kind that concerns more than one file. `find` returns one message
 * for each violation in the files of the repository.
 */
export type KindRule = { name: string; find: (files: SourceFile[]) => string[] };

/**
 * How placement treats the files of a class.
 *
 * - `anchored`: the path fixes the location. Placement never moves the file
 *   because of its importers. A kind with a `home` belongs in it, and a file
 *   without one keeps its location.
 * - `helper`: the location follows the importers.
 * - `test`: test code. A test belongs in `__tests__/` beside the file it
 *   tests. Test code without such a subject keeps its location.
 * - `outside`: placement does not touch the file, and the file is no importer.
 */
export type Placement = "anchored" | "helper" | "test" | "outside";

export type FileKind = {
	/**
	 * The name of the class. Several entries can share a name when one class has
	 * several homes. For example, `lib/` and `app/lib/` are both the library.
	 */
	name: string;

	placement: Placement;

	/**
	 * Whether the path belongs to this class. The registry asks its entries in
	 * order, so an entry needs to exclude only what an earlier entry does not.
	 */
	owns: (path: string) => boolean;

	/**
	 * The checks of the shape of one file of this class.
	 */
	shapeChecks: ShapeCheck[];

	/**
	 * Whether the framework or a tool loads the file, so that no file needs to
	 * import it. For example, React Router loads a route. A function decides for
	 * each path, where only some files of the class are loaded. The check for dead
	 * code starts from the entry points.
	 */
	entryPoint: boolean | ((path: string) => boolean);

	/**
	 * The directory of its files. A file of an anchored kind belongs in it. A
	 * helper home is also a fallback home. The default is none: the files keep
	 * their locations, or follow their importers.
	 */
	home?: string;

	/**
	 * Whether the contents of a file fit this kind. The shape checks use it to
	 * verify that an anchored file contains its kind and that a helper contains no
	 * anchored kind. A helper home that detects a file is a fallback home for it.
	 * The default is that no contents fit.
	 */
	detects?: (file: SourceFile) => boolean;

	/**
	 * The directory where the helpers of a file belong. The default is
	 * `internal/` beside the file.
	 */
	internalLocation?: (path: string) => string;

	/**
	 * Where a helper of several files of this kind belongs: `internal` is
	 * `<home>/internal`, and `fallback` leaves it to a fallback home. The default
	 * is `internal`.
	 */
	sharedHelpers?: "internal" | "fallback";

	/**
	 * Returns the directory that holds the internal locations of this kind and
	 * their topic directories, for a directory inside it. A helper that
	 * importers in several topics of one such directory use stays where it is.
	 * For a directory that is no internal location of this kind it returns
	 * undefined. The default is none.
	 */
	helperRoot?: (directory: string) => string | undefined;

	/**
	 * Whether the home may have topic directories. The default is true.
	 */
	topicDirectories?: boolean;

	/**
	 * The homes that the files may import. By default they may import
	 * everything.
	 */
	mayImport?: string[];

	/**
	 * Whether the files of this class belong to no layer, so that every layer
	 * may import them. For example, the database and the scripts. The layer rules
	 * check an import of any other class. The default is false.
	 */
	unlayered?: boolean;

	rules?: KindRule[];
};

/**
 * The directory name that holds the private helpers of a file.
 */
const internalDirectory = "internal";

/**
 * Whether a path is inside an `internal/` directory.
 */
export function insideInternal(path: string): boolean {
	return path.split("/").includes(internalDirectory);
}

/**
 * Returns the directory where the helpers of a file belong. A kind can state
 * it. Otherwise a file inside an `internal/` directory keeps its helpers
 * beside itself, and any other file keeps them in `internal/` beside itself.
 * For example, the helpers of `app/components/forms/internal/FieldLabel.tsx`
 * belong in `app/components/forms/internal/`.
 */
export function internalLocationOf(kind: FileKind, path: string): string {
	const stated = kind.internalLocation?.(path);
	if (stated) return stated;

	const directory = dirname(path);
	return insideInternal(directory) ? directory : `${directory}/${internalDirectory}`;
}

/**
 * Returns the directory where a helper of several files of a kind belongs, or
 * undefined when the kind leaves such a helper to a fallback home.
 */
export function sharedHelperDirectory({ home, sharedHelpers }: Homed): string | undefined {
	return sharedHelpers === "fallback" ? undefined : `${home}/${internalDirectory}`;
}

/**
 * Whether a path is the directory or a file inside it.
 */
export function within(path: string, directory: string): boolean {
	return path === directory || path.startsWith(`${directory}/`);
}

/**
 * A kind with a home.
 */
export type Homed<Kind extends FileKind = FileKind> = Kind & { home: string };

export function hasHome<Kind extends FileKind>(kind: Kind): kind is Homed<Kind> {
	return kind.home !== undefined;
}
