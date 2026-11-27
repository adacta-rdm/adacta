/**
 * Chooses the shape checks for a file from its class. The class states its own
 * checks. Beyond them, an anchored file must contain its kind, and a helper
 * must contain no anchored kind.
 */
import { finding, type ShapeCheck, type ShapeFinding } from "./conventions/checks.ts";
import type { FileKind } from "./file-kind.ts";
import type { SourceFile } from "./graph/SourceFile.ts";
import { kinds, kindOf } from "./registry.ts";

/**
 * Returns the checks that apply to one file. The switch is exhaustive so a
 * newly-added placement cannot bypass shape checks. It reads the class of the
 * file and never its path.
 */
export function shapeChecks({ path }: SourceFile): ShapeCheck[] {
	const kind = kindOf(path);
	const checks = kind.shapeChecks;
	switch (kind.placement) {
		case "anchored":
			return kind.detects ? [hasKind(kind), ...checks] : checks;
		case "helper":
			return [...checks, noAnchoredKind];
		case "test":
		case "outside":
			return checks;
		default:
			return exhaustive(kind.placement);
	}
}

function hasKind(kind: FileKind): ShapeCheck {
	return (file) =>
		kind.detects?.(file)
			? []
			: [
					finding(
						file,
						"anchored-kind",
						`This ${kind.name} file does not contain a ${kind.name}. Move it to a helper home, or declare the ${kind.name} that belongs here.`,
					),
				];
}

const noAnchoredKind: ShapeCheck = (file): ShapeFinding[] => {
	const contained = kinds
		.filter(({ placement, home, detects }) => placement === "anchored" && home && detects?.(file))
		.map(({ name }) => name);
	if (contained.length === 0) return [];

	return [
		finding(
			file,
			"helper-kind",
			`This helper contains ${contained.join(" and ")}. Move it to the home of that kind.`,
		),
	];
};

function exhaustive(value: never): never {
	throw new Error(`No shape checks for placement ${String(value)}`);
}
