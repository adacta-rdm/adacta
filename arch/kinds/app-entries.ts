/**
 * The files of `app/` that the framework loads by their paths and that no
 * route or layer fits. `app/services.server.ts` builds the service context for
 * the entry point and the middleware.
 */
import { exportNamesFile, noReExport } from "../conventions/checks.ts";
import { fixedFiles } from "./internal/fixedFiles.ts";

export const kind = fixedFiles(
	["app/entry.server.tsx", "app/routes.ts", "app/services.server.ts"],
	"app/internal",
	[exportNamesFile, noReExport],
);
