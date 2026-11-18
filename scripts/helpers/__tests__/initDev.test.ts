import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { initDev } from "~/scripts/helpers/initDev.ts";

let directory: string;

beforeEach(() => {
	directory = mkdtempSync(join(tmpdir(), "adacta-init-dev-"));
});

afterEach(() => {
	rmSync(directory, { recursive: true, force: true });
});

/** Reads the assignments of a `.env` file. Comments and empty lines are skipped. */
function readEnv(path: string): Record<string, string> {
	const lines = readFileSync(path, "utf8")
		.split("\n")
		.filter((line) => line !== "" && !line.startsWith("#"));

	return Object.fromEntries(lines.map((line) => line.split("=", 2) as [string, string]));
}

describe("initDev", () => {
	test("writes a random secret and the development user", () => {
		const other = mkdtempSync(join(tmpdir(), "adacta-init-dev-"));

		try {
			expect(initDev(directory)).toBeTrue();
			expect(initDev(other)).toBeTrue();

			const env = readEnv(join(directory, ".env"));
			expect(Object.keys(env)).toEqual(["ADACTA_AUTH_SECRET", "ADACTA_DEV_USER"]);
			expect(env.ADACTA_AUTH_SECRET).toMatch(/^[a-f0-9]{64}$/);
			expect(env.ADACTA_DEV_USER).toBe("dev@adacta.test");

			// Each call creates a new secret.
			const otherEnv = readEnv(join(other, ".env"));
			expect(otherEnv.ADACTA_AUTH_SECRET).not.toBe(env.ADACTA_AUTH_SECRET);
		} finally {
			rmSync(other, { recursive: true, force: true });
		}
	});

	test("does not change an existing .env, even an empty one", () => {
		for (const contents of ["", "ADACTA_AUTH_SECRET=keep-this-secret\n"]) {
			const path = join(directory, ".env");
			writeFileSync(path, contents);

			expect(initDev(directory)).toBeFalse();
			expect(readFileSync(path, "utf8")).toBe(contents);
		}
	});
});
