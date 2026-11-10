import type { SourceFile } from "../graph/SourceFile.ts";

/**
 * How a finding of a check is treated. Only an error fails the tests and
 * `bun run lint`. A warning asks for a change. A recommendation is a suggestion
 * that a developer weighs.
 */
export type Level = "recommend" | "warn" | "error";

export type Finding = {
	file: string;
	detail: string;
};

export type Check = {
	name: string;
	level: Level;

	/**
	 * States the rule, its reason, and the possible fixes. A person or an agent
	 * acts on this text alone. It is printed once above the findings.
	 */
	advice: string;

	run(files: SourceFile[]): Finding[];
};
