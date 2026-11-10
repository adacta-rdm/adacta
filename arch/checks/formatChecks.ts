import type { Check, Finding, Level } from "./Check.ts";

const labels: Record<Level, string> = {
	error: "error",
	warn: "warning",
	recommend: "recommendation",
};

/**
 * Returns the text that reports the results of the checks. Errors come first.
 * The advice of a check is printed once. A check without findings is left out.
 */
export function formatChecks(results: { check: Check; findings: Finding[] }[]) {
	const sections = (["error", "warn", "recommend"] as const).flatMap((level) =>
		results
			.filter(({ check, findings }) => check.level === level && findings.length > 0)
			.map(({ check, findings }) => formatCheck(check, findings)),
	);

	const count = (level: Level) =>
		results
			.filter(({ check }) => check.level === level)
			.reduce((sum, { findings }) => sum + findings.length, 0);
	const summary = `Architecture checks: ${count("error")} errors, ${count("warn")} warnings, ${count("recommend")} recommendations.`;

	return [...sections, summary].join("\n\n");
}

function formatCheck(check: Check, findings: Finding[]) {
	const lines = findings.map(({ file, detail }) => `  ${file}: ${detail}`);

	return [`${labels[check.level]} ${check.name} (${findings.length})`, check.advice, ...lines].join(
		"\n",
	);
}
