import { describe, expect, test } from "bun:test";

import type { OxlintConfig } from "oxlint";

import config from "../oxlint.config.ts";
import { checkNames, locationCheck } from "./check-names.ts";
import { shapeRules } from "./conventions/checks.ts";
import { kinds } from "./registry.ts";
import { runsCheck, switchedOff, withSwitchedOffRules, type SwitchedOff } from "./switched-off.ts";

const list: SwitchedOff[] = [{ arch: "placement" }];

describe("switched-off", () => {
	describe("runsCheck", () => {
		test("runs a check that the list does not name", () => {
			const runs = runsCheck("dead-code", list, false);

			expect(runs).toBe(true);
		});

		test("does not run a switched-off check", () => {
			const runs = runsCheck("placement", list, false);

			expect(runs).toBe(false);
		});

		test("runs a switched-off check when it shows them", () => {
			const runs = runsCheck("placement", list, true);

			expect(runs).toBe(true);
		});

		test("does not run a check that is on when it shows the switched-off checks", () => {
			const runs = runsCheck("dead-code", list, true);

			expect(runs).toBe(false);
		});
	});

	describe("withSwitchedOffRules", () => {
		const lintList: SwitchedOff[] = [{ lint: "complexity" }];
		const sample: OxlintConfig = {
			categories: { correctness: "error" },
			rules: { complexity: ["error", { max: 20 }], "max-depth": "error" },
			overrides: [{ files: ["app/**"], rules: { complexity: "error", "max-lines": "error" } }],
		};

		test("turns a switched-off rule off in the rules and in every override", () => {
			const result = withSwitchedOffRules(sample, lintList, false);

			expect(result).toEqual({
				categories: { correctness: "error" },
				rules: { complexity: "off", "max-depth": "error" },
				overrides: [{ files: ["app/**"], rules: { complexity: "off", "max-lines": "error" } }],
			});
		});

		test("keeps only the switched-off rules on when it shows them", () => {
			const result = withSwitchedOffRules(sample, lintList, true);

			expect(result).toEqual({
				categories: { correctness: "off" },
				rules: { complexity: ["error", { max: 20 }], "max-depth": "off" },
				overrides: [{ files: ["app/**"], rules: { complexity: "error", "max-lines": "off" } }],
			});
		});
	});

	describe("switchedOff", () => {
		test("names a rule of oxlint.config.ts in each lint entry", () => {
			const configured = new Set(
				[config.rules, ...(config.overrides ?? []).map(({ rules }) => rules)].flatMap((rules) =>
					Object.keys(rules ?? {}),
				),
			);

			const unknown = switchedOff.flatMap((entry) =>
				"lint" in entry && !configured.has(entry.lint) ? [entry.lint] : [],
			);

			expect(unknown).toEqual([]);
		});

		test("names a check of the architecture tests in each arch entry", () => {
			const checks = new Set<string>([
				...Object.values(checkNames),
				...shapeRules,
				...kinds.flatMap(({ name, placement, home, rules = [] }) => [
					...(placement === "anchored" && home ? [locationCheck(name, home)] : []),
					...rules.map(({ name: rule }) => rule),
				]),
			]);

			const unknown = switchedOff.flatMap((entry) =>
				"arch" in entry && !checks.has(entry.arch) ? [entry.arch] : [],
			);

			expect(unknown).toEqual([]);
		});
	});
});
