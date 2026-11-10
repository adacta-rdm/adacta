import { describe, expect, test } from "bun:test";

import { lint } from "~/arch/lint/testUtils/lint.ts";

describe("one-export", () => {
	test("accepts zero or one value export and ignores type exports", async () => {
		const findings = await lint("one-export", {
			"empty.ts": "const privateValue = 1;",
			"single.ts": "export const a = 1;",
			"types.ts": `export type A = string;
export interface B {}
export type { C } from "./other";
export { type D } from "./other";
export default interface E {}`,
		});

		expect(findings).toEqual([]);
	});

	test("reports a file with two value exports", async () => {
		const findings = await lint("one-export", { "values.ts": "export const a = 1, b = 2;" });

		expect(findings).toMatchObject([
			{
				file: "values.ts",
				rule: "adacta(one-export)",
				message: expect.stringContaining("2 value exports"),
			},
		]);
	});

	test.each([
		["function", "export function a() {}", 2],
		["declared function", "export declare function a(): void;", 2],
		["class", "export class A {}", 2],
		["enum", "export enum A { B }", 2],
		["const enum", "export const enum A { B }", 2],
		["variables", "export const a = 1, b = 2;", 3],
		["let and var", "export let a = 1; export var b = 2;", 3],
		["default expression", "export default 1;", 2],
		["default function", "export default function() {}", 2],
		["default class", "export default class {}", 2],
		["local names", "const a = 1, b = 2; export { a, b };", 3],
		["re-exported names", 'export { a, b as c } from "./other";', 3],
		["namespace re-export", 'export * as a from "./other";', 2],
		["string name", 'export { a as "a-name" } from "./other";', 2],
		["mixed types and values", 'export { type A, b, type C } from "./other";', 2],
		["object bindings", "export const {a, nested: {b = 2}, ...rest} = source;", 4],
		["array bindings", "export const [a, , b = 2, ...rest] = source;", 4],
	])("counts %s", async (_kind, code, count) => {
		const findings = await lint("one-export", { "values.ts": `${code}\nexport const last = 0;` });

		expect(findings).toMatchObject([
			{
				rule: "adacta(one-export)",
				message: expect.stringContaining(`This file has ${count} value exports.`),
			},
		]);
	});

	test("reports export *", async () => {
		const findings = await lint("one-export", { "values.ts": 'export * from "./other";' });

		expect(findings).toMatchObject([
			{ message: expect.stringContaining("export * is not allowed") },
		]);
	});

	test("leaves route modules to their own test", async () => {
		const findings = await lint("one-export", {
			"app/root.tsx": "export const links = 1; export default 2;",
			"app/routes/catalog.tsx": "export const loader = 1; export const helper = 2;",
		});

		expect(findings).toEqual([]);
	});

	test("applies the normal limit in a directory below routes", async () => {
		const findings = await lint("one-export", {
			"app/routes/helpers/values.ts": "export const loader = 1, action = 2;",
		});

		expect(findings).toMatchObject([
			{ rule: "adacta(one-export)", message: expect.stringContaining("2 value exports") },
		]);
	});

	test("accepts every exempt path even with a wildcard export", async () => {
		const paths = [
			"app/__tests__/values.ts",
			"__tests__/values.ts",
			"app/values.test.ts",
			"app/values.test.tsx",
			"app/values.e2e.ts",
			"app/values.d.ts",
			"app/testUtils/nested/values.ts",
			"e2e/nested/values.ts",
		];

		const findings = await lint(
			"one-export",
			Object.fromEntries(
				paths.map((path) => [path, 'export * from "./other"; export const a = 1, b = 2;']),
			),
		);

		expect(findings).toEqual([]);
	});

	test("accepts an oxlint disable comment with a reason", async () => {
		const findings = await lint("one-export", {
			"values.ts":
				"/* oxlint-disable adacta/one-export -- These exports implement a module contract. */\nexport const a = 1, b = 2;",
		});

		expect(findings).toEqual([]);
	});
});
