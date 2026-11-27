import ts from "typescript";

import type { SourceFile, ValueExport } from "./SourceFile.ts";

/**
 * Reads the imports and exports of one file without running it. `resolve` turns
 * an import specifier into a path of the repository. For example, `~/app/lib/dates`
 * becomes `app/lib/dates.ts`. A specifier that it does not resolve, such as a
 * package, is left out.
 */
export function parseSourceFile(
	path: string,
	code: string,
	resolve: (specifier: string) => string | undefined = () => undefined,
): SourceFile {
	const source = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true);
	const resolved = (specifiers: string[]) => [
		...new Set(specifiers.flatMap((specifier) => resolve(specifier) ?? [])),
	];

	// preProcessFile keeps type-only imports. Bun's scanner drops them, and also
	// drops imports whose names only serve as types.
	const allSpecifiers = ts
		.preProcessFile(code, true, true)
		.importedFiles.map(({ fileName }) => fileName);
	const loader = path.endsWith("x") ? "tsx" : "ts";
	const valueSpecifiers = new Bun.Transpiler({ loader }).scan(code).imports.map(({ path }) => path);

	return {
		path,
		imports: resolved(allSpecifiers),
		valueImports: resolved(valueSpecifiers),
		source,
		...readExports(source),
	};
}

function readExports(source: ts.SourceFile) {
	const values: ValueExport[] = [];
	const wildcards: ts.ExportDeclaration[] = [];
	const reExports: ts.ExportDeclaration[] = [];

	// Resolve local export lists as well as declarations with an export modifier.
	const declarations = new Map<string, ts.Node>();
	for (const node of source.statements) {
		if (ts.isClassDeclaration(node) && node.name) declarations.set(node.name.text, node);
		if (ts.isVariableStatement(node)) {
			for (const variable of node.declarationList.declarations) {
				if (ts.isIdentifier(variable.name)) declarations.set(variable.name.text, variable);
			}
		}
	}

	const add = (name: string, node: ts.Node) =>
		values.push({
			name,
			node,
			errorClass:
				ts.isClassDeclaration(node) &&
				!!node.name?.text.endsWith("Error") &&
				!!node.heritageClauses?.some((clause) => clause.token === ts.SyntaxKind.ExtendsKeyword),
			initializer: ts.isVariableDeclaration(node) ? node.initializer : undefined,
		});

	for (const node of source.statements) {
		if (ts.isExportDeclaration(node)) {
			if (node.isTypeOnly) continue;
			const clause = node.exportClause;
			if (!clause) wildcards.push(node);
			else if (ts.isNamespaceExport(clause)) add(clause.name.text, node);
			else
				for (const item of clause.elements) {
					if (!item.isTypeOnly)
						add(
							item.name.text,
							node.moduleSpecifier
								? node
								: (declarations.get((item.propertyName ?? item.name).text) ?? node),
						);
				}
			if (
				node.moduleSpecifier &&
				(!clause ||
					ts.isNamespaceExport(clause) ||
					clause.elements.some((item) => !item.isTypeOnly))
			)
				reExports.push(node);
			continue;
		}

		if (ts.isExportAssignment(node)) {
			add("default", node);
			continue;
		}

		const modifiers = ts.canHaveModifiers(node) ? ts.getModifiers(node) : undefined;
		if (!modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)) continue;
		if (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) continue;

		if (modifiers.some((modifier) => modifier.kind === ts.SyntaxKind.DefaultKeyword)) {
			add("default", node);
		} else if (ts.isVariableStatement(node)) {
			for (const variable of node.declarationList.declarations) {
				for (const name of bindingNames(variable.name)) add(name, variable);
			}
		} else if (
			ts.isFunctionDeclaration(node) ||
			ts.isClassDeclaration(node) ||
			ts.isEnumDeclaration(node)
		) {
			if (node.name) add(node.name.text, node);
		}
	}

	const others = values.filter((value) => !value.errorClass);
	return { exports: others.length ? others : values, wildcards, reExports };
}

function bindingNames(name: ts.BindingName): string[] {
	if (ts.isIdentifier(name)) return [name.text];
	return name.elements.flatMap((element) =>
		ts.isOmittedExpression(element) ? [] : bindingNames(element.name),
	);
}
