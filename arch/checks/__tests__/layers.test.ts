import { describe, expect, test } from "bun:test";

import { layers } from "~/arch/checks/layers.ts";
import { sourceFile } from "~/arch/testUtils/sourceFile.ts";

describe("layers", () => {
	test("reports a library that imports the application", () => {
		const files = [sourceFile("lib/a/a.ts", { imports: ["app/lib/b.ts"] })];

		const findings = layers.run(files);

		expect(findings).toEqual([{ file: "lib/a/a.ts", detail: "imports app/lib/b.ts" }]);
	});

	test("reports domain code that imports a service", () => {
		const files = [sourceFile("app/lib/a.ts", { imports: ["app/services/B.ts"] })];

		const findings = layers.run(files);

		expect(findings).toEqual([{ file: "app/lib/a.ts", detail: "imports app/services/B.ts" }]);
	});

	test("reports a component that imports a route", () => {
		const files = [sourceFile("app/components/A.tsx", { imports: ["app/routes/b.tsx"] })];

		const findings = layers.run(files);

		expect(findings).toHaveLength(1);
	});

	test("accepts imports that the table allows", () => {
		const files = [
			sourceFile("app/lib/a.ts", { imports: ["app/lib/b.ts", "lib/c/c.ts"] }),
			sourceFile("app/services/A.ts", { imports: ["app/services/B.ts", "app/lib/a.ts"] }),
			sourceFile("app/components/A.tsx", { imports: ["app/lib/a.ts", "app/components/B.tsx"] }),
		];

		const findings = layers.run(files);

		expect(findings).toEqual([]);
	});

	test("accepts anything from a route", () => {
		const files = [sourceFile("app/routes/a.tsx", { imports: ["app/services/B.ts"] })];

		const findings = layers.run(files);

		expect(findings).toEqual([]);
	});
});
