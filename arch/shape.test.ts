import { describe, expect, test } from "bun:test";

import { findShapeProblems } from "./conventions/checks.ts";
import { parseSourceFile } from "./graph/parseSourceFile.ts";
import { shapeChecks } from "./shape.ts";

type Sample = { path: string; valid: string; invalid?: string };

const samples: Sample[] = [
	{
		path: "app/routes/orders.tsx",
		valid: "export default function Orders() {}",
		invalid: "export const orders = 1;",
	},
	{
		path: "app/root.tsx",
		valid: "export default function Root() {}",
		invalid: "export const root = 1;",
	},
	{
		path: "app/entry.server.tsx",
		valid: "export const entry = 1;",
		invalid: "export const other = 1;",
	},
	{
		path: "app/services/Orders.ts",
		valid: "@Service() export class Orders {}",
		invalid: "export const orders = 1;",
	},
	{
		path: "app/middleware/orders.ts",
		valid: "export const orders: MiddlewareFunction = () => {};",
		invalid: "export const orders = 1;",
	},
	{
		path: "drizzle/schema/Order.ts",
		valid: 'export const Order = sqliteTable("Order", {});',
		invalid: "export const order = 1;",
	},
	{
		path: "drizzle/views/OpenOrder.ts",
		valid: 'export const OpenOrder = sqliteView("OpenOrder");',
		invalid: "export const openOrder = 1;",
	},
	{
		path: "app/components/pid-symbols/ValveSymbol.tsx",
		valid:
			"export const valveGeometry = 1; export const ValveSymbol = 2; export const ConnectableValveSymbol = 3;",
		invalid: "export const valve = 1;",
	},
	{
		path: "app/software-agents/importOrders.ts",
		valid: "export const importOrders = softwareAgent({});",
		invalid: "export const importOrders = 1;",
	},
	{
		path: "app/components/OrderCard.tsx",
		valid: "export const OrderCard = () => null;",
		invalid: "@Service() export class OrderCard {}",
	},
	{
		path: "app/routes/internal/orders/OrderCard.tsx",
		valid: "export const OrderCard = () => null;",
		invalid: "export const orderCard = () => null; export const OrderCount = 1;",
	},
	{
		path: "app/lib/orders.ts",
		valid: "export const orders = 1;",
		invalid: "export const order = 1;",
	},
	{
		path: "lib/orders.ts",
		valid: "export const orders = 1; export const orderCount = 2;",
		invalid: "export const order = 1;",
	},
	{
		path: "app/testUtils/orders.ts",
		valid: "export const orders = 1; export const orderCount = 2;",
		invalid: "export const order = 1;",
	},
	{
		path: "seed/orders.ts",
		valid: "export const orders = 1; export const orderCount = 2;",
		invalid: "export * from './x.ts';",
	},
	{ path: "app/lib/__tests__/orders.test.ts", valid: "export const test = 1;" },
	{ path: "app/catalyst-ui/button.tsx", valid: "export * from './x.ts'; export const A = 1;" },
];

describe("shapeChecks", () => {
	test.each(samples)("accepts the valid shape of $path", ({ path, valid }) => {
		const files = [parseSourceFile(path, valid)];

		const problems = findShapeProblems(files, shapeChecks);

		expect(problems).toEqual([]);
	});

	test.each(samples.filter(({ invalid }) => invalid !== undefined))(
		"rejects an invalid shape of $path",
		({ path, invalid }) => {
			const files = [parseSourceFile(path, invalid!)];

			const problems = findShapeProblems(files, shapeChecks);

			expect(problems).not.toEqual([]);
		},
	);

	test("finds a re-export from an app/lib helper", () => {
		const files = [
			parseSourceFile("app/lib/orders.ts", 'export { orders } from "./orders-source.ts";'),
		];

		const problems = findShapeProblems(files, shapeChecks);

		expect(problems).toEqual([
			"app/lib/orders.ts:1: no-re-export: This file passes on a value from another file. Callers import the file that defines the value. Remove this export and change the callers.",
		]);
	});

	test("tells an ordinary helper how to split its value exports", () => {
		const files = [
			parseSourceFile(
				"app/routes/internal/uploads/apiCallPresentation.ts",
				"export const isDebugUpload = true; export const isRegularUpload = false; export const apiCallOutcome = 1; export const apiCallLabel = 2;",
			),
		];

		const problems = findShapeProblems(files, shapeChecks);

		expect(problems).toContain(
			'app/routes/internal/uploads/apiCallPresentation.ts:1: one-export: This file has 4 value exports: "isDebugUpload", "isRegularUpload", "apiCallOutcome", "apiCallLabel". Move each one to its own file, named after it, for example "isDebugUpload.ts", and change the importers to import from that file. A private helper that several of them use moves to its own file as well. Do not gather the exports into one object: that hides them from the rule but keeps the module as it is.',
		);
	});

	test("a single export named after the file is a library file in lib/ as well as in app/lib/", () => {
		const files = [
			parseSourceFile("lib/orders.ts", "export const orders = 1;"),
			parseSourceFile("app/lib/orders.ts", "export const orders = 1;"),
		];

		const problems = findShapeProblems(files, shapeChecks);

		expect(problems).toEqual([]);
	});

	test("a library file with several exports is a topic in kebab case", () => {
		const files = [
			parseSourceFile("lib/OrderTopic.ts", "export const a = 1; export const b = 2;"),
			parseSourceFile("app/lib/OrderTopic.ts", "export const a = 1; export const b = 2;"),
		];

		const problems = findShapeProblems(files, shapeChecks);

		expect(problems.map((problem) => problem.split(": ")[1])).toEqual([
			"topic-file-name",
			"topic-file-name",
		]);
	});

	test("a library file that contains a service is reported as a helper", () => {
		const files = [parseSourceFile("app/lib/orders.ts", "@Service() export class Orders {}")];

		const problems = findShapeProblems(files, shapeChecks);

		expect(problems.some((problem) => problem.includes("helper-kind"))).toBe(true);
	});
});
