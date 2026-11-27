import { describe, expect, test } from "bun:test";

import { isTestCode } from "./kinds/internal/isTestCode.ts";
import { kindOf, kinds, type FileClass } from "./registry.ts";

const samples = [
	["app/routes/orders.tsx", "route"],
	["app/root.tsx", "fixed"],
	["app/services/OrderService.ts", "service"],
	["app/middleware/auth.ts", "middleware"],
	["drizzle/schema/orders/Order.ts", "table"],
	["drizzle/views/OpenOrder.ts", "view"],
	["app/components/pid-symbols/valves/ValveSymbol.tsx", "symbol"],
	["app/software-agents/importOrders.ts", "agent"],
	["app/routes/internal/orders/OrderList.tsx", "helper"],
	["app/lib/__tests__/orders.test.ts", "test"],
	["app/components/OrderCard.tsx", "helper"],
	["app/components/hooks/useOrders.ts", "helper"],
	["app/components/pid-symbols/valves/internal/valveGeometry.ts", "helper"],
	["drizzle/queries/listOrders.ts", "helper"],
	["app/lib/dates.ts", "library"],
	["lib/dates.ts", "library"],
	["lib/tsrc/src/compile.ts", "library"],
	["app/catalyst-ui/button.tsx", "catalyst-ui"],
	["app/testUtils/api.ts", "test-utils"],
	["scripts/cli.ts", "scripts"],
	["seed/seed.ts", "seed"],
	["runtimes/Runtime.ts", "runtimes"],
	["e2e/server.ts", "e2e"],
	["vite.config.ts", "config"],
	["e2e/journeys/login.e2e.ts", "test"],
] as const satisfies readonly (readonly [string, FileClass])[];

describe("registry", () => {
	test.each(samples)("classifies %s as %s from its path", (path, expected) => {
		expect(kindOf(path).name).toBe(expected);
	});

	test("a path without a class is an error, not a helper", () => {
		expect(() => kindOf("arch/shape.ts")).toThrow("arch/shape.ts");
	});

	test("each class of the registry has a sample path above", () => {
		const sampled = new Set(samples.map(([, fileClass]) => fileClass as FileClass));

		const unsampled = kinds.map(({ name }) => name).filter((name) => !sampled.has(name));

		expect(unsampled).toEqual([]);
	});

	test("a path is test code exactly when its class is placed as a test", () => {
		const paths = samples.map(([path]) => path);

		const disagreeing = paths.filter(
			(path) => isTestCode(path) !== (kindOf(path).placement === "test"),
		);

		expect(disagreeing).toEqual([]);
	});
});
