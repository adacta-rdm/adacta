import { ordinaryChecks } from "../conventions/checks.ts";
import { within, type FileKind } from "../file-kind.ts";

/**
 * A component, and the files beside it. `app/components/hooks/` is inside
 * `app/components/` and follows its list of layers.
 */
export const kind = {
	name: "helper" as const,
	placement: "helper",
	home: "app/components",
	owns: (path) => within(path, "app/components"),
	detects: (file) => file.path.endsWith(".tsx"),
	shapeChecks: ordinaryChecks,
	entryPoint: false,
	mayImport: ["app/components", "app/lib", "lib"],
} satisfies FileKind;
