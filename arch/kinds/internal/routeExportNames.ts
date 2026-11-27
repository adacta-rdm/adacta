import { finding, type ShapeFinding } from "../../conventions/checks.ts";
import type { SourceFile } from "../../graph/SourceFile.ts";

// React Router gives these export names a meaning. The list follows
// SERVER_ONLY_ROUTE_EXPORTS and CLIENT_ROUTE_EXPORTS in @react-router/dev.
// Adacta also reads openApi to generate the API reference from route contracts.
const routeExports = new Set([
	"action",
	"clientAction",
	"clientLoader",
	"clientMiddleware",
	"default",
	"ErrorBoundary",
	"handle",
	"headers",
	"HydrateFallback",
	"Layout",
	"links",
	"loader",
	"meta",
	"middleware",
	"openApi",
	"shouldRevalidate",
]);

/**
 * Reusable code belongs outside the routes. If it stays in a route, other
 * files import from that route, and the dependency graph is hard to follow.
 * The check also reports a misspelled name such as `clientloader`, which React
 * Router would ignore.
 */
export function routeExportNames(file: SourceFile): ShapeFinding[] {
	const names = file.exports.map(({ name }) => name);
	const unknown = [
		...names.filter((name) => !routeExports.has(name)),
		...file.wildcards.map(() => "*"),
	];

	return unknown.map((name) =>
		finding(
			file,
			"route-export-names",
			`A route module exports only names that React Router defines. This file exports ${name}. Move reusable code out of the route.`,
		),
	);
}
