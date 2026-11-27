/**
 * The P&ID symbol kind. A symbol file exports exactly its geometry and its two
 * renderers. For example, `BallValveSymbol.tsx` exports `ballValveGeometry`,
 * `BallValveSymbol`, and `ConnectableBallValveSymbol`. Its home is
 * `app/components/pid-symbols/`. The registry lists every symbol with these
 * three values, so the editor can offer it.
 */
import { basename, dirname, posix } from "node:path";

import ts from "typescript";

import { finding, noReExport, type ShapeFinding } from "../conventions/checks.ts";
import type { FileKind } from "../file-kind.ts";
import type { SourceFile } from "../graph/SourceFile.ts";

const home = "app/components/pid-symbols";

export const kind = {
	name: "symbol" as const,
	placement: "anchored",
	home,

	// A file named `<Kind>Symbol.tsx` is a symbol. The other files of the home
	// are helpers.
	owns: (path) => /^app\/components\/pid-symbols\/(?!.*\/internal\/).+Symbol\.tsx$/.test(path),
	detects: (file) => containsSymbol(file) || exportsHandles(file),

	// A symbol file exports exactly its geometry and its two renderers.
	shapeChecks: [noReExport, symbolExports],
	entryPoint: false,
	rules: [
		{
			name: "the registry lists every symbol with its three exports",
			find: findUnregisteredSymbols,
		},
	],
} satisfies FileKind;

/**
 * The registry, valve registrations, and the helper that adds alternate supplies.
 */
const registryPaths = [
	"app/components/pid/internal/PIDSymbolRegistry.ts",
	"app/components/pid/internal/pidValveSymbols.ts",
	"app/components/pid/internal/createPIDSymbolRegistry.ts",
];

/**
 * `ConnectablePIDSymbol.tsx` is the common handle mechanism. It has no symbol
 * of its own, and it exports its handle operations.
 */
const handleExports = [
	"PIDHandleVisibilityContext",
	"ConnectablePIDSymbol",
	"rotatePIDPort",
	"connectedPIDPortIds",
	"pidHandleMarker",
	"pidHandleOffset",
];

function exportsHandles(file: SourceFile): boolean {
	return handleExports.every((name) => file.exports.some((value) => value.name === name));
}

function containsSymbol(file: SourceFile): boolean {
	if (file.exports.length !== 3 || file.wildcards.length > 0) return false;

	const names = new Set(file.exports.map(({ name }) => name));
	return file.exports.some(({ name }) => {
		const symbolKind = /^([A-Z].*)Symbol$/.exec(name)?.[1];
		return !!symbolKind && exportNames(symbolKind).every((each) => names.has(each));
	});
}

/**
 * Returns a message for each symbol that the registry does not list with its
 * plain renderer, its connectable renderer, and its geometry. An unused import
 * alone does not register a symbol.
 */
function findUnregisteredSymbols(files: SourceFile[]): string[] {
	const registry = files.filter(({ path }) => registryPaths.includes(path));
	const listed = new Set(registry.flatMap(registeredSymbols));

	return files
		.filter(containsSymbol)
		.filter(({ path }) => !listed.has(path))
		.map(
			({ path }) =>
				`The registry must list ${path} with its plain component, connectable component, and geometry. Otherwise the editor cannot offer that symbol. Add its complete pair, or remove an obsolete symbol file.`,
		);
}

/**
 * Returns the geometry and both renderer names of a symbol kind. For example,
 * `BallValve` gives `ballValveGeometry`, `BallValveSymbol`, and
 * `ConnectableBallValveSymbol`.
 */
function exportNames(symbolKind: string): string[] {
	return [
		symbolKind[0]!.toLowerCase() + symbolKind.slice(1) + "Geometry",
		symbolKind + "Symbol",
		"Connectable" + symbolKind + "Symbol",
	];
}

/**
 * A symbol file exports exactly its three values. `ConnectablePIDSymbol.tsx`
 * is the common handle mechanism and exports its handle operations.
 */
function symbolExports(file: SourceFile): ShapeFinding[] {
	const symbolKind = basename(file.path, ".tsx").replace(/Symbol$/, "");
	const names = symbolKind === "ConnectablePID" ? [...handleExports] : exportNames(symbolKind);

	const actual = file.exports.map((value) => value.name).sort();
	if (file.wildcards.length === 0 && JSON.stringify(actual) === JSON.stringify(names.sort()))
		return [];

	return [
		finding(
			file,
			"symbol-exports",
			`This file must export exactly ${names.join(", ")}. The registry needs the geometry and both renderers together; the shared handle module exposes its handle operations. Make other helpers private or move tested helpers to internal/. Found: ${actual.join(", ")}.`,
		),
	];
}

/**
 * Returns the symbol files that a registry file lists through `pair(plain,
 * connectable, geometry)`, with all three values from the same symbol file.
 */
function registeredSymbols(module: SourceFile): string[] {
	const imports = new Map<string, { path: string; name: string }>();
	for (const node of module.source.statements) {
		if (!ts.isImportDeclaration(node) || !ts.isStringLiteral(node.moduleSpecifier)) continue;

		const bindings = node.importClause?.namedBindings;
		if (!bindings || !ts.isNamedImports(bindings)) continue;

		for (const element of bindings.elements)
			imports.set(element.name.text, {
				path: posix.normalize(posix.join(dirname(module.path), node.moduleSpecifier.text)),
				name: (element.propertyName ?? element.name).text,
			});
	}

	const listed: string[] = [];
	const visit = (node: ts.Node) => {
		if (
			ts.isCallExpression(node) &&
			ts.isIdentifier(node.expression) &&
			node.expression.text === "pair"
		) {
			const values = node.arguments.map((argument) =>
				ts.isIdentifier(argument) ? imports.get(argument.text) : undefined,
			);
			const [plain] = values;
			if (plain && values.length === 3 && values.every((value) => value?.path === plain.path)) {
				// The pair names the plain renderer, the connectable renderer, and the
				// geometry, in this order.
				const [geometry, plainName, connectableName] = exportNames(
					basename(plain.path, ".tsx").replace(/Symbol$/, ""),
				);
				const names = values.map((value) => value!.name);
				if (names.join() === [plainName, connectableName, geometry].join()) listed.push(plain.path);
			}
		}
		ts.forEachChild(node, visit);
	};
	visit(module.source);

	return listed;
}
