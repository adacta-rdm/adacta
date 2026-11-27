import { describe, expect, test } from "bun:test";

import { BetterAuth } from "~/app/services/BetterAuth.ts";
import {
	setupEmptyTestDatabaseEnvironment,
	setupTestRequestScope,
} from "~/app/testUtils/test-environment.ts";
import { MissingEnvError } from "~/lib/env/Env.ts";

/**
 * Run `body` as if the process were in production. NODE_ENV is process-wide, so
 * the previous value is restored even when the body throws.
 */
function inProduction<T>(body: () => T): T {
	const previous = process.env.NODE_ENV;

	try {
		process.env.NODE_ENV = "production";
		return body();
	} finally {
		if (previous === undefined) delete process.env.NODE_ENV;
		else process.env.NODE_ENV = previous;
	}
}

describe("BetterAuth", () => {
	describe("createDevelopmentSession", () => {
		test("requires the development user setting", async () => {
			const scope = await setupTestRequestScope();

			const response = await scope
				.get(BetterAuth)
				.api.createDevelopmentSession({ asResponse: true });

			expect(response.status).toBe(403);
			expect(response.headers.getSetCookie()).toEqual([]);
		});

		test("rejects an API-key request", async () => {
			const scope = await setupTestRequestScope({ ADACTA_DEV_USER: "test.user@example.com" });

			const response = await scope.get(BetterAuth).api.createDevelopmentSession({
				headers: new Headers({ "X-API-Key": "supplied-api-key" }),
				asResponse: true,
			});

			expect(response.status).toBe(403);
			expect(response.headers.getSetCookie()).toEqual([]);
		});

		test("cannot be called through the authentication HTTP handler", async () => {
			const scope = await setupTestRequestScope({ ADACTA_DEV_USER: "test.user@example.com" });
			const auth = scope.get(BetterAuth);

			const response = await auth.handler(
				new Request("http://localhost:5173/api/auth/create-development-session", {
					method: "POST",
				}),
			);

			expect(response.status).toBe(404);
			expect(response.headers.getSetCookie()).toEqual([]);
		});

		test("refuses to create a development session in production", async () => {
			const scope = await setupTestRequestScope({
				ADACTA_DEV_USER: "test.user@example.com",
				ADACTA_AUTH_SECRET: "test-secret-that-is-long-enough-for-production",
			});
			const auth = scope.get(BetterAuth);
			let response: Response;
			const previous = process.env.NODE_ENV;

			try {
				process.env.NODE_ENV = "production";
				response = await auth.api.createDevelopmentSession({ asResponse: true });
			} finally {
				if (previous === undefined) delete process.env.NODE_ENV;
				else process.env.NODE_ENV = previous;
			}

			expect(response!.status).toBe(403);
			expect(response!.headers.getSetCookie()).toEqual([]);
		});
	});

	test("takes the base URL from ADACTA_URL", async () => {
		const container = await setupEmptyTestDatabaseEnvironment({
			ADACTA_URL: "https://adacta.example",
		});

		expect(container.get(BetterAuth).options.baseURL).toBe("https://adacta.example/");
	});

	test("falls back to the development server address", async () => {
		const container = await setupEmptyTestDatabaseEnvironment();

		expect(container.get(BetterAuth).options.baseURL).toBe("http://localhost:5173/");
	});

	test("reports a base URL that is not a URL", async () => {
		const container = await setupEmptyTestDatabaseEnvironment({ ADACTA_URL: "not a url" });

		expect(() => container.get(BetterAuth)).toThrow(/ADACTA_URL/);
	});

	test("uses a development secret outside production", async () => {
		const container = await setupEmptyTestDatabaseEnvironment();

		expect(container.get(BetterAuth).options.secret).toBeString();
	});

	test("takes the secret from ADACTA_AUTH_SECRET", async () => {
		const secret = "a-secret-that-is-long-enough-for-better-auth";
		const container = await setupEmptyTestDatabaseEnvironment({ ADACTA_AUTH_SECRET: secret });

		expect(container.get(BetterAuth).options.secret).toBe(secret);
	});

	test("requires the secret in production", async () => {
		const container = await setupEmptyTestDatabaseEnvironment();

		// Better Auth signs cookies with the secret. A shared default would let
		// anyone forge a session.
		inProduction(() => {
			expect(() => container.get(BetterAuth)).toThrow(MissingEnvError);
		});
	});
});
