import { withoutOneExport } from "../conventions/checks.ts";
import { toolDirectory } from "./internal/toolDirectory.ts";

/**
 * The implementations of the contracts of the app, and the commands that
 * develop, build, and serve it.
 */
export const kind = toolDirectory("runtimes", withoutOneExport);
