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
			// Every child of app/lib is a module with a kebab-case name. A module
			// past the line limit has to be split, for example into a directory.
			files: ["app/lib/**"],
			rules: {
				"adacta/no-re-export": "error",
				"adacta/no-single-export": "error",
				"max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }],
				"unicorn/filename-case": ["error", { case: "kebabCase" }],
			},
		},
		{
			// A directory is the module. Each of its files may hold one function.
			files: ["app/lib/*/**"],
			rules: {
				"adacta/no-single-export": "off",
			},
		},
		{
			// A test file grows with the cases of the module it tests.
			files: ["app/lib/**/__tests__/**"],
			rules: {
				"max-lines": "off",
			},
		},
		{
			// A file of test helpers may export several of them.
			files: [
				"**/__tests__/**",
				"**/*.test.ts",
				"**/*.test.tsx",
				"**/*.e2e.ts",
				"app/testUtils/**",
				"e2e/**",
			],
			rules: {
				"adacta/one-export": "off",
			},
		},
		{
			// A declaration file describes a module that has several exports.
			files: ["**/*.d.ts"],
			rules: {
				"adacta/one-export": "off",
			},
		},
		{
			// A route module exports what React Router asks for.
			// arch/route-modules.arch.test.ts checks these exports.
			files: ["app/root.tsx", "app/routes/*"],
			rules: {
				"adacta/one-export": "off",
			},
		},
	],
});
