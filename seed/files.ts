/**
 * Reading the seed tree.
 *
 * A seed entity is one JSON file, and the file name without the extension is
 * its key. Other files refer to it by that key. For example a batch names its
 * preparer "gossler", which is the file "seed/users/gossler.json".
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

/**
 * The seed tree is the directory "seed" in the working directory. Package
 * scripts such as `bun run seed:load` run in the project root, so the seed finds
 * it there. A bundled copy of the seed code finds it the same way, although the
 * bundle lives elsewhere.
 */
const SEED = join(process.cwd(), "seed");

/**
 * The key of a seed file, which is its name without the extension. For example
 * "seed/users/dev.json" has the key "dev".
 */
export function keyOf(file: string): string {
	return basename(file, ".json");
}

/**
 * A path inside the seed tree.
 */
export function seedPath(...segments: string[]): string {
	return join(SEED, ...segments);
}

/**
 * The subdirectories of a directory, in name order. Each one is an entity
 * that holds more than a single file. For example "presets/demo" is a preset
 * with its own inventory and samples.
 */
export function subdirs(directory: string): string[] {
	if (!existsSync(directory)) return [];

	return readdirSync(directory, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
		.sort();
}

/**
 * The names of the presets that can be loaded.
 */
export function availablePresets(): string[] {
	return subdirs(seedPath("presets"));
}

/**
 * Every JSON file in a directory, as full paths in name order.
 *
 * A missing directory holds no files. A preset that seeds no samples
 * therefore needs no empty "samples" directory.
 */
export function jsonFiles(directory: string): string[] {
	if (!existsSync(directory)) return [];

	return readdirSync(directory)
		.filter((file) => file.endsWith(".json"))
		.sort()
		.map((file) => join(directory, file));
}

export function readJson<T>(file: string): T {
	return JSON.parse(readFileSync(file, "utf-8")) as T;
}
