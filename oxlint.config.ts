import { defineConfig } from "oxlint";

import { withSwitchedOffRules } from "./arch/switched-off.ts";

const config = defineConfig({
	options: {
		typeAware: true,
	},

	// A rule is an error or it is off. Without this line, oxlint warns on the
	// correctness rules.
	categories: { correctness: "error" },
	plugins: ["eslint", "typescript", "unicorn", "node", "import", "jsdoc", "react", "react-perf"],

	ignorePatterns: [
		"node_modules",
		"build",
		".react-router",
		"vendor",

		// ".*" skips dot files and dot directories, for example .env. A negation
		// keeps a dot directory that holds code. For example, .github holds
		// the workflows.
		".*",
		"!.github",
	],
	rules: {
		"react/set-state-in-effect": "error",
		"react/refs": "error",
		"react-hooks/exhaustive-deps": "error",
		"react/no-children-prop": "error",
		"typescript/no-base-to-string": "error",
		"typescript/require-array-sort-compare": "error",
		"typescript/unbound-method": "error",
		"typescript/restrict-template-expressions": "error",

		"import/no-duplicates": ["error", { preferInline: true }],

		// Files that import each other cannot be understood or tested alone. This
		// holds for every file, tests included.
		"import/no-cycle": "error",

		// This rule is type-aware. It catches a deprecated method on a third-party object,
		// for example Database.exec in bun:sqlite.
		"typescript/no-deprecated": "error",

		// A promise that nobody awaits passes the type check. This rule reports it.
		// For example, a database query without await.
		"typescript/no-floating-promises": "error",
		"max-lines-per-function": ["error", { max: 200, skipBlankLines: true, skipComments: true }],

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
			// Bun currently returns nothing from an awaited resolves/rejects matcher.
			// Keep the await because Bun plans to return a promise (oven-sh/bun#33289).
			files: ["**/*.test.ts", "**/*.test.tsx"],
			rules: { "typescript/await-thenable": "off" },
		},
		{
			// A default export makes a file a route. In app/ and drizzle/, a default
			// export outside app/routes/ is therefore a placement finding. These
			// directories are outside placement, so lint reports it there.
			files: ["app/catalyst-ui/**", "lib/**"],
			rules: { "import/no-default-export": "error" },
		},
		{
			// A function has a complexity of at most 20 and nests blocks at most 4 deep.
			files: ["app/**", "lib/**"],
			rules: {
				complexity: ["error", { max: 20 }],
				"max-depth": ["error", { max: 4 }],
				"max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }],
			},
		},
		{
			files: ["app/testUtils/**"],
			rules: { "max-lines": "off" },
		},
		{
			// Tests grow with the behavior they cover and may export fixtures.
			files: ["**/__tests__/**", "**/*.test.{ts,tsx}", "**/*.e2e.{ts,tsx}"],
			rules: {
				"import/no-default-export": "off",
				"max-lines-per-function": "off",
				"max-lines": "off",
			},
		},
		{
			files: ["**/*.d.ts"],
			rules: { "import/no-default-export": "off" },
		},
	],
});

// arch/switched-off.ts lists the rules that are off until the code follows them.
export default withSwitchedOffRules(config);
