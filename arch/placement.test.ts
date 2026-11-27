import { describe, expect, test } from "bun:test";

import type { SourceFile } from "./graph/SourceFile.ts";
import { parseSourceFile } from "./graph/parseSourceFile.ts";
import { movesOf, placeFiles } from "./placement/placeFiles.ts";

/**
 * Builds a graph from `path: imported paths`. A file exports one value named
 * after it, unless `sources` gives its source.
 */
function graph(entries: Record<string, string[]>, sources: Record<string, string> = {}) {
	return Object.entries(entries).map(([path, imports]): SourceFile => {
		const stem = path.replace(/^.*\//, "").replace(/\.tsx?$/, "");
		const source = sources[path] ?? `export const ${stem.replace(/\W/g, "_")} = 1;`;
		return { ...parseSourceFile(path, source), imports, valueImports: imports };
	});
}

const page = "export default function Page() {}";

describe("placeFiles", () => {
	test("a helper with one importer belongs in the internal location of the importer", () => {
		const files = graph(
			{
				"app/components/pid/Panel.tsx": ["app/lib/format.ts"],
				"app/lib/format.ts": [],
			},
			{ "app/components/pid/Panel.tsx": "export const Panel = () => null;" },
		);

		const locations = placeFiles(files);

		expect(locations.get("app/lib/format.ts")).toBe("app/components/pid/internal/format.ts");
	});

	test("a helper of a route belongs in the directory of its first URL segment", () => {
		const files = graph(
			{
				"app/routes/shop.cart.tsx": ["app/components/CartRow.tsx"],
				"app/routes/shop.checkout.tsx": ["app/components/CartRow.tsx"],
				"app/components/CartRow.tsx": [],
			},
			{ "app/routes/shop.cart.tsx": page, "app/routes/shop.checkout.tsx": page },
		);

		const locations = placeFiles(files);

		expect(locations.get("app/components/CartRow.tsx")).toBe(
			"app/routes/internal/shop/CartRow.tsx",
		);
	});

	test("a route helper that topics of one URL segment share stays in its topic", () => {
		const files = graph({
			"app/routes/internal/shop/cart/CartRow.tsx": [],
			"app/routes/internal/shop/cart/CartList.tsx": ["app/routes/internal/shop/cart/CartRow.tsx"],
			"app/routes/internal/shop/checkout/Summary.tsx": [
				"app/routes/internal/shop/cart/CartRow.tsx",
			],
		});

		const locations = placeFiles(files);

		expect(movesOf(locations, [...locations.keys()])).toEqual([]);
	});

	test("a helper of routes of different URL segments belongs in a fallback home", () => {
		const files = graph(
			{
				"app/routes/shop.tsx": ["app/lib/Badge.tsx"],
				"app/routes/account.tsx": ["app/lib/Badge.tsx"],
				"app/lib/Badge.tsx": [],
			},
			{ "app/routes/shop.tsx": page, "app/routes/account.tsx": page },
		);

		const locations = placeFiles(files);

		expect(locations.get("app/lib/Badge.tsx")).toBe("app/components/Badge.tsx");
	});

	test("a helper that files inside one internal directory share stays in their nearest common directory", () => {
		const files = graph({
			"app/components/forms/internal/Field.tsx": ["app/components/forms/internal/layers/label.ts"],
			"app/components/forms/internal/layers/Group.tsx": [
				"app/components/forms/internal/layers/label.ts",
			],
			"app/components/forms/internal/layers/label.ts": [],
		});

		const locations = placeFiles(files);

		expect(locations.get("app/components/forms/internal/layers/label.ts")).toBe(
			"app/components/forms/internal/layers/label.ts",
		);
	});

	test("a helper that files in different topics of a fallback home share belongs in their nearest common directory", () => {
		const files = graph({
			"app/components/forms/Form.tsx": ["app/lib/label.ts"],
			"app/components/tables/Table.tsx": ["app/lib/label.ts"],
			"app/lib/label.ts": [],
		});

		const locations = placeFiles(files);

		expect(locations.get("app/lib/label.ts")).toBe("app/components/label.ts");
	});

	test("a helper that services of different topics share belongs in the shared location of services", () => {
		const service = "@Service() export class Service {}";
		const files = graph(
			{
				"app/services/orders/OrderService.ts": ["app/lib/total.ts"],
				"app/services/cart/CartService.ts": ["app/lib/total.ts"],
				"app/lib/total.ts": [],
			},
			{
				"app/services/orders/OrderService.ts": service.replace("Service", "OrderService"),
				"app/services/cart/CartService.ts": service.replace("Service", "CartService"),
			},
		);

		const locations = placeFiles(files);

		expect(locations.get("app/lib/total.ts")).toBe("app/services/internal/total.ts");
	});

	test.each([
		[
			"a hook",
			"app/lib/useThing.ts",
			"export const useThing = 1;",
			"app/components/hooks/useThing.ts",
		],
		[
			"a component",
			"app/lib/Thing.tsx",
			"export const Thing = () => null;",
			"app/components/Thing.tsx",
		],
		[
			"a plain function",
			"app/components/format.ts",
			"export const format = 1;",
			"app/lib/format.ts",
		],
	])(
		"a helper that files of different homes share and that is %s belongs in the first fallback home that fits",
		(_, path, source, expected) => {
			const files = graph(
				{
					"app/routes/shop.tsx": [path],
					"app/services/OrderService.ts": [path],
					[path]: [],
				},
				{
					"app/routes/shop.tsx": page,
					"app/services/OrderService.ts": "@Service() export class OrderService {}",
					[path]: source,
				},
			);

			const locations = placeFiles(files);

			expect(locations.get(path)).toBe(expected);
		},
	);

	test("a helper that reads the database belongs in the queries home before the other fallback homes", () => {
		const files = graph(
			{
				"app/routes/shop.tsx": ["app/lib/listOrders.ts"],
				"app/services/OrderService.ts": ["app/lib/listOrders.ts"],
				"app/lib/listOrders.ts": ["drizzle/schema/Order.ts"],
				"drizzle/schema/Order.ts": [],
			},
			{
				"app/routes/shop.tsx": page,
				"app/services/OrderService.ts": "@Service() export class OrderService {}",
				"drizzle/schema/Order.ts": 'export const Order = sqliteTable("Order", {});',
			},
		);

		const locations = placeFiles(files);

		expect(locations.get("app/lib/listOrders.ts")).toBe("drizzle/queries/listOrders.ts");
	});

	test("a type import counts as an importer", () => {
		const files = graph(
			{
				"app/routes/shop.tsx": ["app/lib/Row.tsx"],
				"app/lib/Row.tsx": [],
			},
			{ "app/routes/shop.tsx": page },
		);
		files[0] = { ...files[0]!, valueImports: [] };

		const locations = placeFiles(files);

		expect(locations.get("app/lib/Row.tsx")).toBe("app/routes/internal/shop/Row.tsx");
	});

	test("a test that imports a private file does not move it", () => {
		const files = graph(
			{
				"app/routes/shop.tsx": ["app/lib/format.ts"],
				"app/components/__tests__/Card.test.ts": ["app/lib/format.ts"],
				"app/components/Card.tsx": [],
				"app/lib/format.ts": [],
			},
			{ "app/routes/shop.tsx": page },
		);

		const locations = placeFiles(files);

		expect(locations.get("app/lib/format.ts")).toBe("app/routes/internal/shop/format.ts");
	});

	test("an anchored file keeps its home however many files import it", () => {
		const files = graph(
			{
				"app/routes/shop.tsx": ["app/services/OrderService.ts"],
				"app/routes/account.tsx": ["app/services/OrderService.ts"],
				"app/components/Card.tsx": ["app/services/OrderService.ts"],
				"app/services/OrderService.ts": [],
			},
			{
				"app/routes/shop.tsx": page,
				"app/routes/account.tsx": page,
				"app/services/OrderService.ts": "@Service() export class OrderService {}",
			},
		);

		const locations = placeFiles(files);

		expect(locations.get("app/services/OrderService.ts")).toBe("app/services/OrderService.ts");
	});

	test("a file that contains a kind belongs in the home of that kind", () => {
		const files = graph(
			{ "app/lib/OrderService.ts": [] },
			{ "app/lib/OrderService.ts": "@Service() export class OrderService {}" },
		);

		const locations = placeFiles(files);

		expect(locations.get("app/lib/OrderService.ts")).toBe("app/services/OrderService.ts");
	});

	test("a file that a fixed file imports belongs in the helper location of that file", () => {
		const files = graph(
			{
				"app/root.tsx": ["app/lib/Shell.tsx"],
				"app/lib/Shell.tsx": [],
			},
			{ "app/root.tsx": page },
		);

		const locations = placeFiles(files);

		expect(locations.get("app/lib/Shell.tsx")).toBe("app/components/layout/Shell.tsx");
	});

	test("a helper that only a script imports belongs in a fallback home", () => {
		const files = graph({
			"scripts/cli.ts": ["app/routes/internal/shop/format.ts"],
			"app/routes/internal/shop/format.ts": [],
		});

		const locations = placeFiles(files);

		expect(locations.get("app/routes/internal/shop/format.ts")).toBe("app/lib/format.ts");
	});

	test("a helper without importers keeps its location", () => {
		const files = graph({ "app/routes/internal/shop/format.ts": [] });

		const locations = placeFiles(files);

		expect(locations.get("app/routes/internal/shop/format.ts")).toBe(
			"app/routes/internal/shop/format.ts",
		);
	});

	test("a test without a subject keeps its location", () => {
		const files = graph({ "app/lib/__tests__/dates.test.ts": [] });

		const locations = placeFiles(files);

		expect(locations.get("app/lib/__tests__/dates.test.ts")).toBe(
			"app/lib/__tests__/dates.test.ts",
		);
	});

	test("a file with two kinds is an error", () => {
		const files = graph(
			{ "app/lib/mixed.ts": [] },
			{
				"app/lib/mixed.ts":
					'@Service() export class Mixed {} export const Order = sqliteTable("Order", {});',
			},
		);

		expect(() => placeFiles(files)).toThrow("service and table");
	});
});

describe("movesOf", () => {
	test("names the file and its location, and leaves out a file that stays", () => {
		const locations = new Map([
			["app/lib/a.ts", "app/lib/a.ts"],
			["app/lib/b.ts", "app/components/b.ts"],
		]);

		const moves = movesOf(locations, ["app/lib/a.ts", "app/lib/b.ts"]);

		expect(moves).toEqual(["app/lib/b.ts: move it to app/components/b.ts"]);
	});
});
