/**
 * The software-agent kind. A software agent is a value export created with
 * `softwareAgent()`. Its home is `app/software-agents/`.
 */
import { ordinaryChecks } from "../conventions/checks.ts";
import type { FileKind } from "../file-kind.ts";
import { createdBy } from "../graph/createdBy.ts";

export const kind = {
	name: "agent" as const,
	placement: "anchored",
	home: "app/software-agents",
	owns: (path) => /^app\/software-agents\/(?!internal\/).+\.[tj]sx?$/.test(path),
	detects: (file) =>
		file.exports.some(({ initializer }) => createdBy(initializer, "softwareAgent")),
	shapeChecks: ordinaryChecks,
	entryPoint: false,
} satisfies FileKind;
