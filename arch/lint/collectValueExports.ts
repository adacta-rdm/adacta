import type { Rule } from "./Rule.ts";

type Visitors = ReturnType<NonNullable<Rule["create"]>>;
type ProgramNode = Parameters<NonNullable<Visitors["Program:exit"]>>[0];
type WildcardNode = Parameters<NonNullable<Visitors["ExportAllDeclaration"]>>[0];

// Destructuring can export several bindings from one variable declaration.
type Pattern = Parameters<NonNullable<Visitors["VariableDeclarator"]>>[0]["id"];

/**
 * Returns the handlers that collect the names of the value exports of a file.
 * Each exported function, class, enum, variable binding, default export, and
 * name in `export { a, b }` has a name. A default export has the name
 * `default`. Types are left out. `export * from` has unknown names and is
 * passed to `onWildcard` instead.
 */
export function collectValueExports(
	onExports: (names: string[], program: ProgramNode) => void,
	onWildcard: (node: WildcardNode) => void = () => {},
): Visitors {
	const names: string[] = [];

	function bindings(pattern: Pattern): void {
		switch (pattern.type) {
			case "Identifier":
				names.push(pattern.name);
				break;
			case "ObjectPattern":
				for (const property of pattern.properties)
					bindings(property.type === "RestElement" ? property.argument : property.value);
				break;
			case "ArrayPattern":
				for (const element of pattern.elements) {
					if (element) bindings(element.type === "RestElement" ? element.argument : element);
				}
				break;
			case "AssignmentPattern":
				bindings(pattern.left);
				break;
		}
	}

	return {
		ExportDefaultDeclaration(node) {
			if (node.declaration.type !== "TSInterfaceDeclaration") names.push("default");
		},
		ExportAllDeclaration(node) {
			if (node.exportKind === "type") return;
			if (node.exported) {
				names.push(exportedName(node.exported));
			} else {
				onWildcard(node);
			}
		},
		ExportNamedDeclaration(node) {
			// oxlint also marks declared functions as type exports. Their value names still count.
			if (node.exportKind === "type" && !node.declaration) return;

			const declaration = node.declaration;
			if (declaration?.type === "VariableDeclaration") {
				for (const variable of declaration.declarations) bindings(variable.id);
			} else if (
				declaration?.type === "FunctionDeclaration" ||
				declaration?.type === "TSDeclareFunction" ||
				declaration?.type === "ClassDeclaration" ||
				declaration?.type === "TSEnumDeclaration"
			) {
				if (declaration.id) names.push(declaration.id.name);
			}

			for (const specifier of node.specifiers) {
				if (specifier.exportKind !== "type") names.push(exportedName(specifier.exported));
			}
		},
		"Program:exit"(node) {
			onExports(names, node);
		},
	};
}

/**
 * Returns the name of an export specifier. For example, `b` in
 * `export { a as b }` and `c` in `export { a as "c" }`.
 */
function exportedName(exported: { type: string; name?: string; value?: unknown }) {
	return exported.type === "Literal" ? String(exported.value) : exported.name!;
}
