/**
 * Checks that the files in `app/routes/` keep the shape of a React Router route
 * module. Each test lists the violations in the code of the repository.
 */
import { beforeAll, describe, expect, test } from "bun:test";
import { type Dirent, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";

const repository = resolve(import.meta.dir, "..");
const routesDirectory = join(repository, "app/routes");
const testsDirectory = join(routesDirectory, "__tests__");

// React Router gives these export names a meaning. The list follows
// SERVER_ONLY_ROUTE_EXPORTS and CLIENT_ROUTE_EXPORTS in @react-router/dev.
const routeExports = new Set([
	"action",
	"clientAction",
	"clientLoader",
	"clientMiddleware",
	"default",
	"ErrorBoundary",
	"handle",
	"headers",
	"HydrateFallback",
	"Layout",
	"links",
	"loader",
	"meta",
	"middleware",
	"shouldRevalidate",
]);

// These routes have a loader but no test file. They import `virtual:docs-titles`,
// a module that only Vite provides. Without a stand-in for that module, a Bun test
// cannot load them.
const routesWithoutTest = ["docs.$slug.tsx", "docs._index.tsx"];

describe("route modules", () => {
	let modules: SourceModule[];
	let routes: SourceModule[];
	let root: SourceModule;
	let routeDirectoryEntries: Dirent[];
	let routeTestFiles: Set<string>;

	beforeAll(() => {
		modules = ["app", "lib", "runtimes"].flatMap(sourceFiles).map(readModule);
		routes = modules.filter((source) => dirname(source.path) === "app/routes");
		root = modules.find((source) => source.path === "app/root.tsx")!;

		routeDirectoryEntries = readdirSync(routesDirectory, { withFileTypes: true });
		routeTestFiles = new Set(readdirSync(testsDirectory));
	});

	// Reusable code belongs outside the routes. If it stays in a route, other files
	// import from that route. The dependency graph is then hard to follow.
	// It also reports a misspelled name such as `clientloader`, which React Router
	// would ignore.
	test("export only names that React Router defines", () => {
		const violations = [...routes, root].flatMap(({ path, exports }) =>
			exports.filter((name) => !routeExports.has(name)).map((name) => `${path} exports ${name}`),
		);

		expect(violations).toEqual([]);
	});

	// A stack trace and the React developer tools show the name of a component. With
	// this name, a reader can tell which route file produced it. For example,
	// `samples.$batchSlug_.edit.tsx` must export `SamplesBatchSlugEdit`.
	test("name the default export after the file", () => {
		const names = routes.map((route) => ({
			file: basename(route.path),
			actual: route.defaultName,
			expected: expectedComponentName(basename(route.path)),
		}));

		const violations = names
			.filter(({ actual, expected }) => actual !== undefined && actual !== expected)
			.map(({ file, actual, expected }) => `${file} exports ${actual}, expected ${expected}`);

		expect(violations).toEqual([]);
	});

	// `flatRoutes` in `app/routes.ts` reads a subdirectory only for a file named
	// `route` or `index`. It ignores every other file there and does not report
	// an error.
	test("are files directly in app/routes", () => {
		// A dot directory holds local tool state. It is never a route.
		const violations = routeDirectoryEntries
			.filter((entry) => !entry.name.startsWith("."))
			.filter((entry) => entry.name !== "__tests__")
			.filter((entry) => !entry.isFile() || !/\.tsx?$/.test(entry.name))
			.map((entry) => entry.name);

		expect(violations).toEqual([]);
	});

	test("have a test file named after them when they have a loader or an action", () => {
		const routesWithData = routes
			.filter(({ exports }) => exports.includes("loader") || exports.includes("action"))
			.map((route) => basename(route.path));

		const missing = routesWithData.filter((file) => {
			const stem = file.replace(/\.tsx?$/, "");

			return ![".ts", ".tsx"].some((end) => routeTestFiles.has(`${stem}.test${end}`));
		});

		expect(missing.sort()).toEqual(routesWithoutTest);
	});

	// A test file must have the name of a route. For example, `catalog.manage.test.ts`
	// fails when no route is named `catalog.manage`. The tests of a route can therefore
	// always be found from the name of the route.
	test("exist for every route test file", () => {
		const routeStems = new Set(routes.map((route) => basename(route.path).replace(/\.tsx?$/, "")));

		const violations = [...routeTestFiles]
			.filter((file) => /\.test\.tsx?$/.test(file))
			.filter((file) => !routeStems.has(file.replace(/\.test\.tsx?$/, "")));

		expect(violations).toEqual([]);
	});

	test("are imported as values only by test code", () => {
		// Test helpers call the loaders of routes.
		const applicationModules = modules.filter(({ path }) => !path.startsWith("app/testUtils/"));

		const violations = applicationModules.flatMap(({ path, imports }) =>
			imports
				.filter((specifier) => namesRoute(path, specifier))
				.map((specifier) => `${path} imports ${specifier}`),
		);

		expect(violations).toEqual([]);
	});
});

/**
 * The exports and imports of a source file. `path` is relative to the repository.
 * `exports` contains value exports only.
 */
type SourceModule = {
	path: string;
	exports: string[];
	defaultName: string | undefined;
	imports: string[];
};

/**
 * Returns the source files under a directory of the repository, without tests.
 */
function sourceFiles(directory: string) {
	const found = readdirSync(join(repository, directory), { recursive: true, encoding: "utf8" });

	return found
		.filter((file) => /\.tsx?$/.test(file) && !file.endsWith(".d.ts"))
		.filter((file) => !/(^|\/)__tests__\//.test(file) && !/\.test\.tsx?$/.test(file))
		.map((file) => join(directory, file));
}

/**
 * Reads a file and returns its exports and imports without running its code.
 * Types do not appear in the result. For example, `export type B = string` and
 * `import type { A } from "./a"` are left out. An `export * from` adds `"*"` to
 * the exports, because the scanner reports no name for it.
 */
function readModule(path: string): SourceModule {
	const source = readFileSync(join(repository, path), "utf8");
	const loader = path.endsWith("x") ? "tsx" : "ts";

	const { exports: names, imports } = new Bun.Transpiler({ loader }).scan(source);
	const exports = /^export \* from/m.test(source) ? [...names, "*"] : names;

	return {
		path,
		exports,
		defaultName: exports.includes("default") ? defaultExportName(source) : undefined,
		imports: imports.map((entry) => entry.path),
	};
}

/**
 * Returns the name of the default export of a source text that has one. The text
 * `export { Page as default }` returns an empty string, because the pattern below
 * does not read that form.
 */
function defaultExportName(source: string) {
	// The scanner reports only that a default export exists.
	const pattern = /^export default (?:async )?(?:function\*? |class )?(\w+)/m;

	return pattern.exec(source)?.[1] ?? "";
}

/**
 * Returns the name that CONVENTIONS.md gives the default export of a route file. For
 * example, `samples.$batchSlug_.edit.tsx` returns `SamplesBatchSlugEdit`.
 */
function expectedComponentName(file: string) {
	const segments = file.replace(/\.tsx?$/, "").match(/(?:\[[^\]]*\]|[^.])+/g) ?? [];

	return segments
		.map((segment) => segment.replace(/[[\]$]/g, "").replace(/^_|_$/g, ""))
		.flatMap((segment) => segment.split(/[-.]/))
		.filter((word) => word !== "")
		.map((word) => word[0]!.toUpperCase() + word.slice(1))
		.join("");
}

/**
 * Tells whether an import specifier names a route module. The generated types in
 * `./+types/` are not route modules.
 */
function namesRoute(importer: string, specifier: string) {
	if (specifier.includes("+types/")) return false;
	if (specifier.startsWith("~/app/routes/")) return true;
	if (!specifier.startsWith(".")) return false;

	const target = relative(repository, resolve(repository, dirname(importer), specifier));

	return target.startsWith("app/routes/");
}
