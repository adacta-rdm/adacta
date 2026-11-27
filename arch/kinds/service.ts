/**
 * The service kind. A service is a class with `@Service`, or, where a
 * decorator is impossible, a factory created with `service()`. Its home is
 * `app/services/`.
 *
 * No code creates a `@Service` class with `new`. The service container creates
 * each service once and passes its dependencies. Tests build their containers
 * with a setup routine and are not checked.
 */
import ts from "typescript";

import { ordinaryChecks } from "../conventions/checks.ts";
import type { FileKind } from "../file-kind.ts";
import type { SourceFile } from "../graph/SourceFile.ts";
import { createdBy } from "../graph/createdBy.ts";
import { isTestCode } from "./internal/isTestCode.ts";

export const kind = {
	name: "service" as const,
	placement: "anchored",
	home: "app/services",
	owns: (path) => /^app\/services\/(?!internal\/).+\.[tj]sx?$/.test(path),

	// A file is a service when it declares a service class or a factory service.
	detects: (file) => serviceClasses(file).length > 0 || factoryServices(file).length > 0,
	shapeChecks: ordinaryChecks,
	entryPoint: false,

	// A service uses other services and the libraries. It never uses a component
	// or a route.
	mayImport: ["app/services", "app/lib", "lib"],
	rules: [{ name: "only the service container creates a service", find: findServiceConstructions }],
} satisfies FileKind;

/**
 * Returns the names of the exported classes that carry the `@Service`
 * decorator. For example, `@Service(Security) export class NoteManager {}`
 * returns `["NoteManager"]`.
 */
function serviceClasses(file: SourceFile): string[] {
	return file.exports.flatMap(({ node }) => {
		if (!ts.isClassDeclaration(node) || !node.name) return [];

		const decorated = (ts.getDecorators(node) ?? []).some(
			({ expression }) =>
				ts.isCallExpression(expression) &&
				ts.isIdentifier(expression.expression) &&
				expression.expression.text === "Service",
		);
		return decorated ? [node.name.text] : [];
	});
}

/**
 * Returns the names of the factory services that a file exports. For example,
 * `export const EmailSender = service()(function EmailSender() {…})` returns
 * `["EmailSender"]`.
 */
function factoryServices(file: SourceFile): string[] {
	return file.exports
		.filter(({ initializer }) => createdBy(initializer, "service"))
		.map(({ name }) => name);
}

function findServiceConstructions(files: SourceFile[]): string[] {
	// A test builds its container with a setup routine, so tests are not checked.
	const sources = files.filter(({ path }) => !isTestCode(path));

	// Each service class with the file that declares it.
	const services = new Map(
		sources.flatMap((file) => serviceClasses(file).map((name) => [name, file.path] as const)),
	);

	return sources.flatMap((file) =>
		newExpressions(file.source)
			.filter(({ name }) => {
				const declaredIn = services.get(name);
				return (
					declaredIn !== undefined &&
					(declaredIn === file.path || file.imports.includes(declaredIn))
				);
			})
			.map(
				({ name, line }) =>
					`${file.path}:${line} creates ${name} with new. The service container creates each service once and passes its dependencies. Get it with container.get(${name}), or declare it as a dependency of the service that needs it.`,
			),
	);
}

function newExpressions(source: ts.SourceFile): { name: string; line: number }[] {
	const found: { name: string; line: number }[] = [];

	const visit = (node: ts.Node) => {
		if (ts.isNewExpression(node) && ts.isIdentifier(node.expression)) {
			const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
			found.push({ name: node.expression.text, line });
		}
		node.forEachChild(visit);
	};
	visit(source);

	return found;
}
