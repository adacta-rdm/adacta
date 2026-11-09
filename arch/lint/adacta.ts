/**
 * An oxlint plugin with the rules of the Adacta codebase.
 *
 * Linting checks only on per file basis. Define an arch test for checks
 * that span several files.
 */
// oxlint loads this file itself and does not know the `~/` alias of tsconfig.json.
import { oneExport } from "./rules/oneExport.ts";

export default {
	meta: { name: "adacta" },
	rules: {
		"one-export": oneExport,
	},
};
