/**
 * The configuration of Drizzle Kit, which loads it by its path.
 */
import { exportNamesFile, noReExport } from "../conventions/checks.ts";
import { fixedFiles } from "./internal/fixedFiles.ts";

export const kind = fixedFiles(["drizzle/config.ts"], "drizzle/internal", [
	exportNamesFile,
	noReExport,
]);
