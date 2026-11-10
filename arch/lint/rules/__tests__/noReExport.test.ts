import { describe, expect, test } from "bun:test";

import { lint } from "~/arch/lint/testUtils/lint.ts";

describe("no-re-export", () => {
	test.each([
		["named", 'export { a } from "./other";'],
		["renamed", 'export { a as b } from "./other";'],
		["wildcard", 'export * from "./other";'],
		["namespace", 'export * as a from "./other";'],
	])("reports a %s re-export", async (_kind, code) => {
		const findings = await lint("no-re-export", { "app/lib/dates.ts": code });

		expect(findings).toMatchObject([{ rule: "adacta(no-re-export)" }]);
	});

	test("accepts a value defined in the file and a re-exported type", async () => {
		const findings = await lint("no-re-export", {
			"app/lib/dates.ts":
				'export const a = 1;\nexport type { B } from "./other";\nexport { type C } from "./other";',
		});

		expect(findings).toEqual([]);
	});

	// React Router requires the name ErrorBoundary in the route file.
	test("ignores a route that passes on a shared component", async () => {
		const findings = await lint("no-re-export", {
			"app/routes/samples.tsx": 'export { A as ErrorBoundary } from "./other";',
		});

		expect(findings).toEqual([]);
	});
});
