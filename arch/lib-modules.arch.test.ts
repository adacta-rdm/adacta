import { describe, expect, test } from "bun:test";
import { readdirSync } from "node:fs";

describe("lib modules", () => {
	// A kebab-case name shows at once that a path is a module. Lint sees only
	// the names of files, so this test checks the directories.
	test("names every directory in app/lib in kebab case", () => {
		const directories = readdirSync("app/lib", { recursive: true, withFileTypes: true })
			.filter((entry) => entry.isDirectory() && entry.name !== "__tests__")
			.map((entry) => entry.name);

		expect(directories.filter((name) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name))).toEqual([]);
	});
});
