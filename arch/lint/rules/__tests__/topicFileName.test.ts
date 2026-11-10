import { describe, expect, test } from "bun:test";

import { lint } from "~/arch/lint/testUtils/lint.ts";

describe("topic-file-name", () => {
	test("reports a file with several exports that is not in kebab case", async () => {
		const findings = await lint("topic-file-name", {
			"app/lib/pidHistory.ts": "export function a() {}\nexport function b() {}",
		});

		expect(findings).toMatchObject([
			{ file: "app/lib/pidHistory.ts", rule: "adacta(topic-file-name)" },
		]);
	});

	test("accepts a kebab-case topic file", async () => {
		const findings = await lint("topic-file-name", {
			"app/lib/pid-history.ts": "export function a() {}\nexport function b() {}",
			"lib/dates.ts": "export function a() {}\nexport function b() {}",
		});

		expect(findings).toEqual([]);
	});

	test("accepts a file with one export", async () => {
		const findings = await lint("topic-file-name", {
			"app/lib/pid/traceGas.ts": "export function traceGas() {}",
		});

		expect(findings).toEqual([]);
	});
});
