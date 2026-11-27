/**
 * The root route wraps every page, so its helpers belong with the layout.
 * Fixed files are anchored without a home. Their contents can look like
 * another kind (`app/root.tsx` exports a page component like any route), so
 * only their paths classify them.
 */
import { noReExport } from "../conventions/checks.ts";
import { fixedFiles } from "./internal/fixedFiles.ts";
import { layoutHome } from "./internal/layoutHome.ts";
import { routeExportNames } from "./internal/routeExportNames.ts";

export const kind = fixedFiles(["app/root.tsx"], layoutHome, [noReExport, routeExportNames]);
