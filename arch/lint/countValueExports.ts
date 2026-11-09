import type { Rule } from "./Rule.ts";

type Visitors = ReturnType<NonNullable<Rule["create"]>>;
type ProgramNode = Parameters<NonNullable<Visitors["Program:exit"]>>[0];
type WildcardNode = Parameters<NonNullable<Visitors["ExportAllDeclaration"]>>[0];

// Destructuring can export several bindings from one variable declaration.
type Pattern = Parameters<NonNullable<Visitors["VariableDeclarator"]>>[0]["id"];

/**
 * Returns the handlers that count the value exports of a file. Each exported
 * function, class, enum, variable binding, default export, and name in
 * `export { a, b }` counts. Types do not count. `export * from` has an unknown
 * number of exports and is passed to `onWildcard` instead.
 */
export function countValueExports(
	onCount: (count: number, program: ProgramNode) => void,
	onWildcard: (node: WildcardNode) => void = () => {},
): Visitors {
	let count = 0;

	function bindings(pattern: Pattern): void {
		switch (pattern.type) {
			case "Identifier":
				count++;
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
			if (node.declaration.type !== "TSInterfaceDeclaration") count++;
		},
		ExportAllDeclaration(node) {
			if (node.exportKind === "type") return;
			if (node.exported) {
				count++;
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
				if (declaration.id) count++;
			}

			for (const specifier of node.specifiers) {
				if (specifier.exportKind !== "type") count++;
			}
		},
		"Program:exit"(node) {
			onCount(count, node);
		},
	};
}
