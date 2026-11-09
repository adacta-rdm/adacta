import { describe, expect, test } from "bun:test";

import { lint } from "~/arch/lint/testUtils/lint.ts";

describe("no-single-export", () => {
	test("reports a file directly in app/lib with one value export", async () => {
		const findings = await lint("no-single-export", {
			"app/lib/slugify.ts": "export function a() {}",
		});

		expect(findings).toMatchObject([
			{ file: "app/lib/slugify.ts", rule: "adacta(no-single-export)" },
		]);
	});

	test("accepts a module with several value exports", async () => {
		const findings = await lint("no-single-export", {
			"app/lib/dates.ts": "export function a() {}\nexport function b() {}",
		});

		expect(findings).toEqual([]);
	});

	// A file that declares only types has no function to group.
	test("accepts a file without value exports", async () => {
		const findings = await lint("no-single-export", {
			"app/lib/types.ts": "export type A = string;",
		});

		expect(findings).toEqual([]);
	});

	// A directory is the module. Its files may each hold one function.
	test("accepts one value export inside a directory module", async () => {
		const findings = await lint("no-single-export", {
			"app/lib/pid-history/undo.ts": "export function a() {}",
		});

		expect(findings).toEqual([]);
	});
});
