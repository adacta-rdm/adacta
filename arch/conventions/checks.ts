/**
 * The checks of the shape of one file. For example, a file with one export is
 * named after it. The entries in `kinds/` choose the checks for their files.
 * Each finding names the file, the line, the rule, and the fix.
 */
import { basename } from "node:path";

import type ts from "typescript";

import type { SourceFile } from "../graph/SourceFile.ts";

/**
 * The ids of the shape rules. Every finding names one of them, so that
 * `switched-off.ts` can only switch off a rule that exists.
 */
export const shapeRules = [
	"anchored-kind",
	"export-names-file",
	"helper-kind",
	"no-re-export",
	"one-export",
	"route-default-name",
	"route-export-names",
	"symbol-exports",
	"topic-file-name",
] as const;

export type ShapeRule = (typeof shapeRules)[number];

export type ShapeFinding = { file: string; rule: ShapeRule; line: number; message: string };

export type ShapeCheck = (file: SourceFile) => ShapeFinding[];

/**
 * A file with one value export is named after it. React Router keeps a file
 * with the suffix `.server` out of the browser bundle. For example,
 * `services.server.ts` is named after `services`.
 */
export function exportNamesFile(file: SourceFile): ShapeFinding[] {
	const name = file.exports[0]?.name;
	if (
		file.exports.length !== 1 ||
		name === "default" ||
		name === basename(file.path).replace(/(\.server|\.client)?\.tsx?$/, "")
	)
		return [];

	return [
		finding(
			file,
			"export-names-file",
			`This file exports only "${name}", so its name must be ${name}. Rename the file, or rename the export if the file name states the purpose better.`,
		),
	];
}

/**
 * A file does not pass on a value of another file. Callers import the file
 * that defines the value.
 */
export function noReExport(file: SourceFile): ShapeFinding[] {
	return file.reExports.map((node) =>
		finding(
			file,
			"no-re-export",
			"This file passes on a value from another file. Callers import the file that defines the value. Remove this export and change the callers.",
			node,
		),
	);
}

/**
 * A file has at most one value export and no `export *`.
 */
export function oneExport(file: SourceFile): ShapeFinding[] {
	const findings = file.wildcards.map((node) =>
		finding(
			file,
			"one-export",
			"export * is not allowed. Name each value export explicitly so the public API can be read from this file.",
			node,
		),
	);

	if (file.exports.length > 1)
		findings.push(
			finding(
				file,
				"one-export",
				`This file has ${file.exports.length} value exports: ${file.exports.map((value) => `"${value.name}"`).join(", ")}. Move each one to its own file, named after it, for example "${file.exports[0]?.name}.ts", and change the importers to import from that file. A private helper that several of them use moves to its own file as well. Do not gather the exports into one object: that hides them from the rule but keeps the module as it is.`,
			),
		);

	return findings;
}

/**
 * A file with several exports has a topic name in kebab case. For example,
 * `sample-names.ts`.
 */
export function topicFileName(file: SourceFile): ShapeFinding[] {
	const stem = basename(file.path).replace(/\.tsx?$/, "");
	if (file.exports.length < 2 || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(stem)) return [];

	const suggestion = stem
		.replace(/([a-z0-9])([A-Z])/g, "$1-$2")
		.replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
		.toLowerCase();
	return [
		finding(
			file,
			"topic-file-name",
			`This file has ${file.exports.length} exports, so its name is a topic in kebab case. Rename it, for example to "${suggestion}". If only one export is public, make the others private or move them to internal/, and name the file after the export.`,
		),
	];
}

/**
 * The ordinary shape: one value export, named after the file, and no value of
 * another file passed on.
 */
export const ordinaryChecks: ShapeCheck[] = [exportNamesFile, noReExport, oneExport];

/**
 * The ordinary shape, but several exports are allowed. For example, a test
 * utility or a seed module.
 */
export const withoutOneExport: ShapeCheck[] = [exportNamesFile, noReExport];

/**
 * Returns one message for each finding of the checks on the files.
 */
export function findShapeProblems(
	files: SourceFile[],
	checks: (file: SourceFile) => ShapeCheck[],
): string[] {
	return files
		.flatMap((file) => checks(file).flatMap((check) => check(file)))
		.map(({ file, line, rule, message }) => `${file}:${line}: ${rule}: ${message}`);
}

/**
 * Locates a finding at its declaration, or at the start of the file.
 */
export function finding(
	file: SourceFile,
	rule: ShapeRule,
	message: string,
	node?: ts.Node,
): ShapeFinding {
	const line = node
		? file.source.getLineAndCharacterOfPosition(node.getStart(file.source)).line + 1
		: 1;

	return { file: file.path, rule, message, line };
}
