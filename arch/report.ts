/**
 * Prints the findings of the architecture checks for the whole repository. The
 * exit code is 1 when a check at the level `error` has findings. `bun run lint`
 * runs this file.
 */
import { resolve } from "node:path";

import allChecks from "./checks";
import { formatChecks } from "./checks/formatChecks.ts";
import { readSourceGraph } from "./graph/readSourceGraph.ts";

const files = readSourceGraph(resolve(import.meta.dir, ".."));
const results = allChecks.map((check) => ({ check, findings: check.run(files) }));

console.log(formatChecks(results));

if (results.some(({ check, findings }) => check.level === "error" && findings.length > 0)) {
	process.exit(1);
}
