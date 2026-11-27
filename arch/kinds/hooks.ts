import { ordinaryChecks } from "../conventions/checks.ts";
import { within, type FileKind } from "../file-kind.ts";

export const kind = {
	name: "helper" as const,
	placement: "helper",
	home: "app/components/hooks",
	owns: (path) => within(path, "app/components/hooks"),
	detects: (file) => file.exports.some(({ name }) => /^use[A-Z]/.test(name)),
	shapeChecks: ordinaryChecks,
	entryPoint: false,
} satisfies FileKind;
