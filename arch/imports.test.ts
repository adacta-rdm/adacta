import { describe, expect, test } from "bun:test";

import { parseSourceFile } from "./graph/parseSourceFile.ts";
import { findLayerBreaks } from "./imports/import-rules.ts";

function file(path: string, imports: string[]) {
	return { ...parseSourceFile(path, "export const a = 1;"), imports };
}

describe("findLayerBreaks", () => {
	test.each([
		["app/lib/dates.ts", "app/services/OrderService.ts"],
		["lib/dates.ts", "app/lib/orders.ts"],
		["app/services/OrderService.ts", "app/components/OrderCard.tsx"],
		["app/components/OrderCard.tsx", "app/services/OrderService.ts"],
	])("%s may not import %s", (path, target) => {
		const breaks = findLayerBreaks([file(path, [target])]);

		expect(breaks).toHaveLength(1);
	});

	test.each([
		["app/lib/dates.ts", "lib/ids.ts"],
		["app/services/OrderService.ts", "app/lib/dates.ts"],
		["app/components/OrderCard.tsx", "app/lib/dates.ts"],
		["app/components/pid-symbols/ValveSymbol.tsx", "app/components/pid/Handle.tsx"],
		["app/routes/orders.tsx", "app/services/OrderService.ts"],
		["app/lib/__tests__/dates.test.ts", "app/services/OrderService.ts"],
	])("%s may import %s", (path, target) => {
		const breaks = findLayerBreaks([file(path, [target])]);

		expect(breaks).toEqual([]);
	});

	test.each([
		["app/services/OrderService.ts", "drizzle/schema/Order.ts"],
		["app/lib/dates.ts", "scripts/helpers/read.ts"],
	])("%s may import %s, which belongs to no layer", (path, target) => {
		const breaks = findLayerBreaks([file(path, [target])]);

		expect(breaks).toEqual([]);
	});
});
