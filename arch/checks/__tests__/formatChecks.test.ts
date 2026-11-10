import { describe, expect, test } from "bun:test";

import type { Check } from "~/arch/checks/Check.ts";
import { formatChecks } from "~/arch/checks/formatChecks.ts";

describe("formatChecks", () => {
	test("prints the advice once above the findings of a check", () => {
		const result = {
			check: check("layers", "warn"),
			findings: [
				{ file: "a.ts", detail: "imports b" },
				{ file: "c.ts", detail: "imports d" },
			],
		};

		const output = formatChecks([result]);

		expect(output).toContain(
			"warning layers (2)\nAdvice for layers.\n  a.ts: imports b\n  c.ts: imports d",
		);
	});

	test("omits a check without findings", () => {
		const output = formatChecks([{ check: check("layers", "warn"), findings: [] }]);

		expect(output).not.toContain("layers");
	});

	test("lists errors before warnings and recommendations", () => {
		const finding = [{ file: "a.ts", detail: "x" }];

		const output = formatChecks([
			{ check: check("c", "recommend"), findings: finding },
			{ check: check("b", "warn"), findings: finding },
			{ check: check("a", "error"), findings: finding },
		]);

		expect(output.indexOf("error a")).toBeLessThan(output.indexOf("warning b"));
		expect(output.indexOf("warning b")).toBeLessThan(output.indexOf("recommendation c"));
	});

	test("ends with the number of findings of each level", () => {
		const finding = [{ file: "a.ts", detail: "x" }];

		const output = formatChecks([{ check: check("b", "warn"), findings: finding }]);

		expect(output).toEndWith("Architecture checks: 0 errors, 1 warnings, 0 recommendations.");
	});
});

function check(name: string, level: Check["level"]): Check {
	return { name, level, advice: `Advice for ${name}.`, run: () => [] };
}
