import { describe, expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";

import { kinds } from "./registry.ts";

const directory = resolve(import.meta.dir, "kinds");

const files = readdirSync(directory)
	.filter((name) => name.endsWith(".ts"))
	.sort();

async function exportsOf(file: string): Promise<Record<string, unknown>> {
	return await import(resolve(directory, file));
}

describe("kinds directory", () => {
	test.each(files)("%s has the shape of a kind: its one export is `kind`", async (file) => {
		expect(Object.keys(await exportsOf(file))).toEqual(["kind"]);
	});

	test("the registry lists the kind of each file once, and nothing else", async () => {
		const exported = await Promise.all(files.map(async (file) => (await exportsOf(file)).kind));

		expect(kinds).toHaveLength(exported.length);
		for (const kind of exported) expect(kinds.filter((each) => each === kind)).toHaveLength(1);
	});
});
