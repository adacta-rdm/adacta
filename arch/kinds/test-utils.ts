/**
 * Helpers of tests, such as fixtures that call the loader of a route. A test
 * loads them, so they are alive only while a test imports them. Like a test,
 * they are no importer of production code.
 */
import { withoutOneExport } from "../conventions/checks.ts";
import { within, type FileKind } from "../file-kind.ts";
import { testUtilsHome } from "./internal/testUtilsHome.ts";

export const kind = {
	name: "test-utils" as const,
	placement: "test",
	home: testUtilsHome,
	owns: (path) => within(path, testUtilsHome),
	shapeChecks: withoutOneExport,
	entryPoint: false,
} satisfies FileKind;
