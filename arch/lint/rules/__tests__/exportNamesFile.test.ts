import { describe, expect, test } from "bun:test";

import { lint } from "~/arch/lint/testUtils/lint.ts";

describe("export-names-file", () => {
	test("reports a file named differently from its single export", async () => {
		const findings = await lint("export-names-file", {
			"app/components/a.tsx": "export function B() {}",
		});

		expect(findings).toMatchObject([
			{ file: "app/components/a.tsx", rule: "adacta(export-names-file)" },
		]);
	});

	test("accepts a file named after its single export", async () => {
		const findings = await lint("export-names-file", {
			"app/components/SampleTable.tsx": "export function SampleTable() {}",
			"app/lib/pid/traceGas.ts": "export const traceGas = 1;",
		});

		expect(findings).toEqual([]);
	});

	test("compares the exported name of a renamed export", async () => {
		const findings = await lint("export-names-file", {
			"app/services/b.ts": "const a = 1;\nexport { a as b };",
		});

		expect(findings).toEqual([]);
	});

	test("counts only value exports", async () => {
		const findings = await lint("export-names-file", {
			"app/services/traceGas.ts": "export function traceGas() {}\nexport type Other = string;",
			"app/services/types.ts": "export type A = string;",
		});

		expect(findings).toEqual([]);
	});

	test("accepts a file with several exports", async () => {
		const findings = await lint("export-names-file", {
			"app/lib/pid/history.ts": "export function a() {}\nexport function b() {}",
		});

		expect(findings).toEqual([]);
	});

	// A single export directly in a library directory is reported by no-single-export.
	test("ignores a file directly in a library directory", async () => {
		const findings = await lint("export-names-file", {
			"app/lib/slug.ts": "export function makeSlug() {}",
			"lib/plugin.ts": "export function makePlugin() {}",
		});

		expect(findings).toEqual([]);
	});

	test("ignores routes and test helpers", async () => {
		const findings = await lint("export-names-file", {
			"app/routes/samples.tsx": "export function loader() {}",
			"app/testUtils/helper.ts": "export function other() {}",
			"app/lib/__tests__/helper.ts": "export function other() {}",
		});

		expect(findings).toEqual([]);
	});
});
