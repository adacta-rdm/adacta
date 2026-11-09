// oxlint exports no type for a rule. Its RuleTester accepts one, so the type is read from there.
import type { RuleTester } from "oxlint/plugins-dev";

type Rule = Parameters<RuleTester["run"]>[1];

/**
 * A file has at most one value export. For example,
 * `export const a = 1, b = 2` is reported. Type exports do not count.
 */
export const oneExport: Rule = {
	meta: {
		type: "problem",
		messages: {
			multiple: "This file has {{count}} value exports. At most one is allowed.",
			wildcard: "export * is not allowed. Name each value export explicitly.",
		},
	},

	create(context) {
		let count = 0;

		// Destructuring can export several bindings from one variable declaration.
		type Pattern = Parameters<
			NonNullable<ReturnType<NonNullable<Rule["create"]>>["VariableDeclarator"]>
		>[0]["id"];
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
					context.report({ node, messageId: "wildcard" });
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
				if (count > 1) context.report({ node, messageId: "multiple", data: { count } });
			},
		};
	},
};
