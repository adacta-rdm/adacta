/**
 * The switched-off checks, described in README.md. An architecture check in
 * this list does not run, and a lint rule in it is off in every part of
 * `oxlint.config.ts`. `bun run arch:off` sets `ARCH_SHOW_SWITCHED_OFF=1`, so
 * that the architecture tests run only these checks and oxlint reports only
 * these rules.
 */
import type { OxlintConfig } from "oxlint";

import { checkNames } from "./check-names.ts";

/**
 * An architecture check is named by the title of its test, from
 * `check-names.ts` or a kind's rule. A shape rule is named by its id, for
 * example `one-export`. A lint rule is named as in `oxlint.config.ts`.
 */
export type SwitchedOff = { arch: string } | { lint: string };

export const switchedOff: SwitchedOff[] = [
	{ arch: checkNames.placement },
	{ arch: checkNames.directorySize },
	{ arch: checkNames.layers },
	{ arch: checkNames.deadCode },
	{ arch: "every test is named after a file beside its __tests__ directory" },
	{ arch: "anchored-kind" },
	{ arch: "symbol-exports" },
	{ arch: "one-export" },
	{ arch: "export-names-file" },
	{ arch: "topic-file-name" },

	{ lint: "complexity" },
	{ lint: "max-lines" },
	{ lint: "max-lines-per-function" },
	{ lint: "react/set-state-in-effect" },
	{ lint: "max-depth" },
	{ lint: "import/no-cycle" },
];

const showSwitchedOff = process.env.ARCH_SHOW_SWITCHED_OFF === "1";

/**
 * Whether the architecture tests run a check. They run the checks that are
 * on, or only the switched-off checks when `bun run arch:off` shows them.
 */
export function runsCheck(check: string, list = switchedOff, show = showSwitchedOff): boolean {
	const off = list.some((entry) => "arch" in entry && entry.arch === check);

	return off === show;
}

/**
 * Turns the switched-off rules off. To show them, it turns every other rule
 * and category off instead.
 */
export function withSwitchedOffRules(
	config: OxlintConfig,
	list = switchedOff,
	show = showSwitchedOff,
): OxlintConfig {
	const off = new Set(list.flatMap((entry) => ("lint" in entry ? [entry.lint] : [])));
	const select = (rules: OxlintConfig["rules"]) =>
		rules &&
		Object.fromEntries(
			Object.entries(rules).map(([rule, setting]) => [
				rule,
				off.has(rule) === show ? setting : "off",
			]),
		);

	return {
		...config,
		categories: show
			? Object.fromEntries(Object.keys(config.categories ?? {}).map((name) => [name, "off"]))
			: config.categories,
		rules: select(config.rules),
		overrides: config.overrides?.map((override) => ({
			...override,
			rules: select(override.rules),
		})),
	};
}
