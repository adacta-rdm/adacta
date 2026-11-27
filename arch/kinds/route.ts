/**
 * The route kind. A route is a React Router route module. Its home is
 * `app/routes/`. React Router reads the URL of a route from its file name.
 * For example, `app/routes/shop.cart.tsx` answers `/shop/cart`.
 */
import { basename, dirname } from "node:path";

import ts from "typescript";

import { finding, type ShapeFinding } from "../conventions/checks.ts";
import { within, type FileKind } from "../file-kind.ts";
import type { SourceFile } from "../graph/SourceFile.ts";
import { isTestCode } from "./internal/isTestCode.ts";
import { layoutHome } from "./internal/layoutHome.ts";
import { routeExportNames } from "./internal/routeExportNames.ts";

const home = "app/routes";

export const kind = {
	name: "route" as const,
	placement: "anchored",
	home,
	owns: (path) => /^app\/routes\/[^/]+\.[tj]sx?$/.test(path),

	// A file is a route when it exports a page component as its default export,
	// a `loader`, an `action`, or `middleware`. A resource route such as
	// `api.users.ts` has no page component. It has a `loader` or an `action`. A
	// layout route such as `api.v1.ts` may only export `middleware`.
	detects: (file) =>
		file.exports.some(({ name }) => ["default", "loader", "action", "middleware"].includes(name)),

	// A route module exports only names that React Router defines, and its
	// default export is named after the file.
	shapeChecks: [routeExportNames, defaultExportName],

	// React Router loads each route by its URL.
	entryPoint: true,
	internalLocation,

	// `flatRoutes` in `app/routes.ts` reads a subdirectory only for a file named
	// `route` or `index`, and it ignores every other file there without an error.
	// A route is therefore located directly in `app/routes/`.
	topicDirectories: false,

	// A helper of routes of several URL segments has no location among the
	// routes. A fallback home holds it instead. For example, a component of
	// `shop.cart.tsx` and `account.orders.tsx` belongs in `app/components/`.
	sharedHelpers: "fallback",
	helperRoot,
	rules: [
		{
			name: "every route with a loader or an action has a test file named after it",
			find: findRoutesWithoutTest,
		},
		{ name: "only tests import values from a route module", find: findRouteValueImports },
	],
} satisfies FileKind;

// These routes have a loader but no test file. They import `virtual:docs-titles`,
// a module that only Vite provides. Without a stand-in for that module, a Bun test
// cannot load them.
const routesWithoutTest = ["app/routes/docs.$slug.tsx", "app/routes/docs._index.tsx"];

const helpersHome = "app/routes/internal";

/**
 * Returns the directory of a first URL segment that holds a directory of
 * helpers. For example, `app/routes/internal/shop/cart` gives
 * `app/routes/internal/shop`, and the helpers of its topics stay there.
 */
function helperRoot(directory: string): string | undefined {
	if (!within(directory, helpersHome) || directory === helpersHome) return undefined;

	return `${helpersHome}/${directory.slice(helpersHome.length + 1).split("/")[0]}`;
}

/**
 * Returns the directory where the helpers of a route belong. A route file
 * cannot be a directory, because its name is its URL. The helpers of all
 * routes with the same first URL segment therefore share one directory. For
 * example, the helpers of `shop.cart.tsx` and `shop.checkout.tsx` belong in
 * `app/routes/internal/shop`. The helpers of `_app.tsx` belong in the layout.
 */
function internalLocation(path: string): string {
	const [segment] = basename(path).split(".");
	if (segment === "_app") return layoutHome;

	return `${helpersHome}/${segment}`;
}

/**
 * Returns a message for each route with a loader or an action but no test
 * file named after it. For example, `samples.$batchSlug.tsx` is tested in
 * `__tests__/samples.$batchSlug.test.ts`.
 */
function findRoutesWithoutTest(files: SourceFile[]): string[] {
	const paths = new Set(files.map(({ path }) => path));

	return files
		.filter(({ path }) => !isTestCode(path) && dirname(path) === home)
		.filter(({ exports }) => exports.some(({ name }) => name === "loader" || name === "action"))
		.filter(({ path }) => !routesWithoutTest.includes(path))
		.filter(({ path }) => {
			const stem = basename(path).replace(/\.tsx?$/, "");
			return ![".ts", ".tsx"].some((end) => paths.has(`${home}/__tests__/${stem}.test${end}`));
		})
		.map(({ path }) => `${path} has a loader or an action but no test file named after it.`);
}

/**
 * Returns a message for each value import of a route module outside tests.
 * Test code, such as the fixtures in `app/testUtils/` that call the loaders of
 * routes, may import values. A type import, such as the type of an action for
 * a form, is allowed.
 */
function findRouteValueImports(files: SourceFile[]): string[] {
	return files
		.filter(({ path }) => !isTestCode(path))
		.flatMap(({ path, valueImports }) =>
			valueImports
				.filter((target) => dirname(target) === home)
				.map(
					(target) => `${path} imports values from the route ${target}. Only tests may do this.`,
				),
		);
}

/**
 * A stack trace and the React developer tools show the name of a component.
 * With this name, a reader can tell which route file produced it. For example,
 * `samples.$batchSlug_.edit.tsx` exports `SamplesBatchSlugEdit`.
 */
function defaultExportName(file: SourceFile): ShapeFinding[] {
	const node = file.exports.find(({ name }) => name === "default")?.node;
	if (!node) return [];

	const actual = declaredName(node);
	const expected = componentName(basename(file.path));
	if (actual === expected) return [];

	return [
		finding(
			file,
			"route-default-name",
			`The default export of a route is named after the file. This file exports ${actual}, expected ${expected}.`,
			node,
		),
	];
}

/**
 * Returns the name of a default export. For example, `export default function
 * Samples()` returns `Samples`. A form without a name, such as
 * `export { Page as default }`, returns an empty string.
 */
function declaredName(node: ts.Node): string {
	if (ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) return node.name?.text ?? "";
	if (ts.isExportAssignment(node) && ts.isIdentifier(node.expression)) return node.expression.text;

	return "";
}

/**
 * Returns the expected name of the default export of a route file. For
 * example, `samples.$batchSlug_.edit.tsx` returns `SamplesBatchSlugEdit`.
 */
function componentName(file: string): string {
	const segments = file.replace(/\.tsx?$/, "").match(/(?:\[[^\]]*\]|[^.])+/g) ?? [];

	return segments
		.map((segment) => segment.replace(/[[\]$]/g, "").replace(/^_|_$/g, ""))
		.flatMap((segment) => segment.split(/[-.]/))
		.filter((word) => word !== "")
		.map((word) => word[0]!.toUpperCase() + word.slice(1))
		.join("");
}
