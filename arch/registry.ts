/**
 * The registry lists every class of file once. Classification, shape,
 * placement, the layers of imports, the check for dead code, and the kind
 * tests all read this list, so no path rule or kind list exists elsewhere.
 *
 * The order matters. A path belongs to the first entry that owns it. Tests
 * and fixed files come first, because a fixed file can look like another
 * kind. The anchored kinds follow. The helper homes come in the order in
 * which placement tries them as fallbacks, and the helpers without a home
 * come last in `app/` and `drizzle/`.
 */
import type { FileKind } from "./file-kind.ts";
import { kind as appEntries } from "./kinds/app-entries.ts";
import { kind as appLibrary } from "./kinds/app-library.ts";
import { kind as catalystUi } from "./kinds/catalyst-ui.ts";
import { kind as components } from "./kinds/components.ts";
import { kind as config } from "./kinds/config.ts";
import { kind as databaseHelper } from "./kinds/database-helper.ts";
import { kind as dbTable } from "./kinds/db-table.ts";
import { kind as drizzleConfig } from "./kinds/drizzle-config.ts";
import { kind as e2e } from "./kinds/e2e.ts";
import { kind as hooks } from "./kinds/hooks.ts";
import { kind as internalHelper } from "./kinds/internal-helper.ts";
import { kind as middleware } from "./kinds/middleware.ts";
import { kind as packages } from "./kinds/packages.ts";
import { kind as pidSymbol } from "./kinds/pid-symbol.ts";
import { kind as queries } from "./kinds/queries.ts";
import { kind as rootRoute } from "./kinds/root-route.ts";
import { kind as route } from "./kinds/route.ts";
import { kind as runtimes } from "./kinds/runtimes.ts";
import { kind as scripts } from "./kinds/scripts.ts";
import { kind as seed } from "./kinds/seed.ts";
import { kind as service } from "./kinds/service.ts";
import { kind as softwareAgent } from "./kinds/software-agent.ts";
import { kind as testUtils } from "./kinds/test-utils.ts";
import { kind as test } from "./kinds/test.ts";
import { kind as view } from "./kinds/view.ts";

const registry = [
	test,
	testUtils,
	rootRoute,
	appEntries,
	drizzleConfig,
	catalystUi,
	route,
	service,
	middleware,
	dbTable,
	view,
	pidSymbol,
	softwareAgent,
	queries,
	hooks,
	components,
	appLibrary,
	internalHelper,
	databaseHelper,
	packages,
	runtimes,
	scripts,
	seed,
	e2e,
	config,
] as const satisfies readonly FileKind[];

/**
 * The name of a class. For example, `route` or `library`.
 */
export type FileClass = (typeof registry)[number]["name"];

/**
 * An entry of the registry, with the name of its class.
 */
export type ClassifiedKind = FileKind & { name: FileClass };

export const kinds: readonly ClassifiedKind[] = registry;

/**
 * Returns the entry of the first class that owns a path.
 */
export function kindOf(path: string): ClassifiedKind {
	const kind = kinds.find(({ owns }) => owns(path));
	if (!kind)
		throw new Error(
			`${path} belongs to no class. Add a class for its directory to arch/registry.ts, or move the file into a directory that has one.`,
		);

	return kind;
}

/**
 * The directories of the repository that hold source files. They are the
 * first directories of the homes. For example, `app` and `drizzle`.
 */
export const sourceDirectories = [
	...new Set(kinds.flatMap(({ home }) => (home ? [home.split("/")[0]!] : []))),
];
