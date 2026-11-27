import { withoutOneExport } from "../conventions/checks.ts";
import { toolDirectory } from "./internal/toolDirectory.ts";

/**
 * The command-line scripts that `package.json` and developers run.
 */
export const kind = toolDirectory("scripts", withoutOneExport);
