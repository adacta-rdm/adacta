/**
 * The middleware kind. Middleware is a value export with a written
 * `MiddlewareFunction` type. Its home is `app/middleware/`. React Router runs
 * it for the routes, so it counts as an entry point.
 */
import ts from "typescript";

import { ordinaryChecks } from "../conventions/checks.ts";
import type { FileKind } from "../file-kind.ts";

export const kind = {
	name: "middleware" as const,
	placement: "anchored",
	home: "app/middleware",
	owns: (path) => /^app\/middleware\/[^/]+\.[tj]sx?$/.test(path),
	detects: (file) =>
		file.exports.some(
			({ node }) => ts.isVariableDeclaration(node) && !!node.type && isMiddlewareType(node.type),
		),
	shapeChecks: ordinaryChecks,
	entryPoint: true,
} satisfies FileKind;

function isMiddlewareType(type: ts.TypeNode): boolean {
	// An intersection can keep a narrower call signature beside the framework type.
	if (ts.isIntersectionTypeNode(type)) return type.types.some(isMiddlewareType);
	if (!ts.isTypeReferenceNode(type)) return false;

	const name = type.typeName;
	return (ts.isIdentifier(name) ? name.text : name.right.text) === "MiddlewareFunction";
}
