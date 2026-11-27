import { withoutOneExport } from "../conventions/checks.ts";
import { toolDirectory } from "./internal/toolDirectory.ts";

/**
 * The presets that `bun run seed:load` loads into the local data.
 */
export const kind = toolDirectory("seed", withoutOneExport);
