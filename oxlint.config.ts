import { defineConfig } from "oxlint";

export default defineConfig({
	options: {
		typeAware: true,
	},
	plugins: ["eslint", "typescript", "unicorn", "node", "import", "jsdoc", "react", "react-perf"],

	// The rules of this codebase. See arch/lint/README.md.
	jsPlugins: ["./arch/lint/adacta.ts"],

	ignorePatterns: [
		"node_modules",
		"build",
		".react-router",
		"vendor",

		// ".*" skips dot files and dot directories, for example .env. A negation
		// keeps a dot directory that holds code. For example, app/.server holds
		// the modules that only run on the server.
		".*",
		"!.github",
		"!app/.server",
	],
	rules: {
		"import/no-duplicates": ["error", { preferInline: true }],

		// This rule is type-aware. It catches a deprecated method on a third-party object,
		// for example Database.exec in bun:sqlite.
		"typescript/no-deprecated": "error",

		// A promise that nobody awaits passes the type check. This rule reports it.
		// For example, a database query without await.
		"typescript/no-floating-promises": "error",

		// Ignore names starting with an underscore. This is the common way to mark
		// a parameter or variable as intentionally unused.
		"no-unused-vars": [
			"error",
			{
				argsIgnorePattern: "^_",
				varsIgnorePattern: "^_",
			},
		],
	},

	overrides: [
		{
			// In Bun 1.4, a matcher after .rejects or .resolves waits for the promise
			// itself and returns nothing. The tests still await it, because Bun plans
			// to return a promise instead (oven-sh/bun pull request 33289). Until a
			// release does so, this rule reports each of those awaits. Remove this
			// override after that release.
			files: ["**/*.test.ts", "**/*.test.tsx"],
			rules: {
				"typescript/await-thenable": "off",
			},
		},
		{
			// The rules of CONVENTIONS.md. Each rule is a warning until the code
			// follows it. It then becomes an error.
			files: ["app/**", "lib/**"],
			rules: {
				"adacta/export-names-file": "warn",
				"adacta/no-re-export": "warn",
				"adacta/one-export": "warn",
				"import/no-default-export": "warn",
				"max-lines": ["warn", { max: 300, skipBlankLines: true, skipComments: true }],
			},
		},
		{
			// A file in a library may have several exports. It then names a topic.
			files: ["app/lib/**", "lib/**"],
			rules: {
				"adacta/no-single-export": "warn",
				"adacta/one-export": "off",
				"adacta/topic-file-name": "warn",
			},
		},
		{
			// no-single-export reports a single export directly in a library directory.
			files: ["app/lib/*", "lib/*"],
			rules: {
				"adacta/export-names-file": "off",
			},
		},
		{
			// A directory is the topic. Each of its files may hold one function.
			files: ["app/lib/*/**", "lib/*/**"],
			rules: {
				"adacta/no-single-export": "off",
			},
		},
		{
			// A declaration file describes a module that has several exports.
			files: ["**/*.d.ts"],
			rules: {
				"adacta/export-names-file": "off",
				"adacta/no-single-export": "off",
				"adacta/one-export": "off",
				"adacta/topic-file-name": "off",
				"import/no-default-export": "off",
			},
		},
		{
			// A route module exports what React Router asks for.
			// arch/route-modules.arch.test.ts checks these exports. The server
			// entry exports a default renderer and handleError for the same reason.
			files: ["app/entry.server.tsx", "app/root.tsx", "app/routes.ts", "app/routes/*"],
			rules: {
				"adacta/export-names-file": "off",

				// For example, a route passes on a shared ErrorBoundary under the
				// name that React Router requires.
				"adacta/no-re-export": "off",
				"adacta/one-export": "off",
				"import/no-default-export": "off",
			},
		},
		{
			// Test code is exempt. A test file grows with the cases that it tests.
			files: [
				"**/__tests__/**",
				"**/*.test.ts",
				"**/*.test.tsx",
				"**/*.e2e.ts",
				"app/testUtils/**",
				"e2e/**",
			],
			rules: {
				"adacta/export-names-file": "off",
				"adacta/no-re-export": "off",
				"adacta/no-single-export": "off",
				"adacta/one-export": "off",
				"adacta/topic-file-name": "off",
				"import/no-default-export": "off",
				"max-lines": "off",
			},
		},
	],
});
