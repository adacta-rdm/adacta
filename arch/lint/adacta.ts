/**
 * An oxlint plugin with the rules of the Adacta codebase.
 *
 * Linting checks only on per file basis. Define an arch test for checks
 * that span several files.
 */
// oxlint loads this file itself and does not know the `~/` alias of tsconfig.json.
import { exportNamesFile } from "./rules/exportNamesFile.ts";
import { noReExport } from "./rules/noReExport.ts";
import { noSingleExport } from "./rules/noSingleExport.ts";
import { oneExport } from "./rules/oneExport.ts";
import { topicFileName } from "./rules/topicFileName.ts";

export default {
	meta: { name: "adacta" },
	rules: {
		"export-names-file": exportNamesFile,
		"no-re-export": noReExport,
		"no-single-export": noSingleExport,
		"one-export": oneExport,
		"topic-file-name": topicFileName,
	},
};
