import { describe, expect, test } from "bun:test";

import { sessionAuth } from "~/app/middleware/sessionAuth.ts";
import { ApplicationDatabase } from "~/app/services/ApplicationDatabase.ts";
import { BetterAuth } from "~/app/services/BetterAuth.ts";
import { Security } from "~/app/services/Security.ts";
import { createMiddlewareArgs } from "~/app/testUtils/createMiddlewareArgs.ts";
import {
	setupEmptyTestDatabaseEnvironment,
	setupTestRequestScope,
	TEST_USER,
	signInTestUser,
	signUpTestUser,
} from "~/app/testUtils/test-environment.ts";
import { Session } from "~/drizzle/schema/BetterAuth.ts";

describe("sessionAuth", () => {
	test("redirects to the login page when there is no session", async () => {
		const container = await setupEmptyTestDatabaseEnvironment();
		const [args, next] = createMiddlewareArgs(container);

		const thrown = await sessionAuth(args, next).then(
			() => undefined,
			(error: unknown) => error,
		);

		expect(thrown).toBeInstanceOf(Response);
		expect((thrown as Response).status).toBe(302);
		expect((thrown as Response).headers.get("location")).toBe("/login");
	});

	test("establishes the user from a session cookie", async () => {
		const container = await setupEmptyTestDatabaseEnvironment();
		const userId = await signUpTestUser(container);
		const cookie = await signInTestUser(container);

		const [args, next] = createMiddlewareArgs(container, {
			request: new Request("http://localhost/", { headers: { cookie } }),
		});
		next.mockResolvedValue(new Response());

		await sessionAuth(args, next);

		expect(container.get(Security).userId).toBe(userId);
	});

	test("renews the session cookie on a response that sets another cookie", async () => {
		const scope = await setupEmptyTestDatabaseEnvironment();
		const userId = await signUpTestUser(scope);
		const cookie = await signInTestUser(scope);
		await scope
			.get(ApplicationDatabase)
			.update(Session)
			.set({
				expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
			});
		const [args, next] = createMiddlewareArgs(scope, {
			request: new Request("http://localhost/", { headers: { cookie } }),
		});
		next.mockResolvedValue(
			new Response(null, {
				status: 303,
				headers: { Location: "/account", "Set-Cookie": "other=value; Path=/" },
			}),
		);

		const response = await sessionAuth(args, next);

		expect(response!.status).toBe(303);
		expect(response!.headers.get("Location")).toBe("/account");
		const cookies = response!.headers.getSetCookie();
		expect(cookies).toContain("other=value; Path=/");
		const renewed = cookies.find((value) => value.includes("session_token="));
		expect(renewed).toBeDefined();
		expect(renewed).toContain("Max-Age=604800");
		const session = await scope.get(BetterAuth).api.getSession({
			headers: new Headers({ cookie: renewed!.split(";", 1)[0] }),
		});
		expect(session?.user.id).toBe(userId);
		expect(session!.session.expiresAt.getTime()).toBeGreaterThan(
			Date.now() + 6 * 24 * 60 * 60 * 1000,
		);
	});

	test("clears an expired session cookie when redirecting to login", async () => {
		const scope = await setupEmptyTestDatabaseEnvironment();
		await signUpTestUser(scope);
		const cookie = await signInTestUser(scope);
		await scope
			.get(ApplicationDatabase)
			.update(Session)
			.set({ expiresAt: new Date(Date.now() - 1000) });
		const [args, next] = createMiddlewareArgs(scope, {
			request: new Request("http://localhost/", { headers: { cookie } }),
		});

		const response = await sessionAuth(args, next).catch((error: unknown) => {
			if (!(error instanceof Response)) throw error;
			return error;
		});

		expect(response!.status).toBe(302);
		expect(response!.headers.get("Location")).toBe("/login");
		expect(
			response!.headers
				.getSetCookie()
				.some((value) => value.includes("session_token=") && value.includes("Max-Age=0")),
		).toBe(true);
	});

	test("creates a Better Auth session and returns to the requested page", async () => {
		const scope = await setupTestRequestScope({ ADACTA_DEV_USER: TEST_USER.email });
		const [args, next] = createMiddlewareArgs(scope, {
			request: new Request("http://localhost/account?tab=keys"),
		});

		const response = await sessionAuth(args, next).catch((error: unknown) => {
			if (!(error instanceof Response)) throw error;
			return error;
		});

		expect(response).toBeInstanceOf(Response);
		expect(response!.status).toBe(303);
		expect(response!.headers.get("Location")).toBe("/account?tab=keys");
		expect(response!.headers.getSetCookie()).toContainEqual(
			expect.stringContaining("session_token="),
		);
	});

	test("establishes the user from a development session cookie", async () => {
		const scope = await setupTestRequestScope({ ADACTA_DEV_USER: TEST_USER.email });
		const userId = scope.get(Security).userId;
		const sessionResponse = await scope
			.get(BetterAuth)
			.api.createDevelopmentSession({ asResponse: true });
		const cookie = sessionResponse.headers
			.getSetCookie()
			.map((value) => value.split(";", 1)[0])
			.join("; ");
		const nextScope = scope.clone();
		nextScope.set(new Security());
		const [nextArgs, nextRequest] = createMiddlewareArgs(nextScope, {
			request: new Request("http://localhost/account", { headers: { cookie } }),
		});
		nextRequest.mockResolvedValue(new Response());

		await sessionAuth(nextArgs, nextRequest);

		expect(nextScope.get(Security).userId).toBe(userId);
	});

	test("keeps an existing session when another development user is configured", async () => {
		const scope = await setupTestRequestScope({ ADACTA_DEV_USER: "other@example.com" });
		const userId = scope.get(Security).userId;
		const cookie = await signInTestUser(scope);
		scope.set(new Security());
		const [args, next] = createMiddlewareArgs(scope, {
			request: new Request("http://localhost/", { headers: { cookie } }),
		});
		next.mockResolvedValue(new Response());

		await sessionAuth(args, next);

		expect(scope.get(Security).userId).toBe(userId);
	});

	test("does not sign in API-key requests as the development user", async () => {
		const scope = await setupTestRequestScope({ ADACTA_DEV_USER: TEST_USER.email });
		const [args, next] = createMiddlewareArgs(scope, {
			request: new Request("http://localhost/account", {
				headers: { "X-API-Key": "supplied-api-key" },
			}),
		});

		const response = await sessionAuth(args, next).catch((error: unknown) => {
			if (!(error instanceof Response)) throw error;
			return error;
		});

		expect(response!.status).toBe(401);
		expect(response!.headers.getSetCookie()).toEqual([]);
		expect(response!.headers.get("Location")).toBeNull();
	});
	test("reports an ADACTA_DEV_USER that does not exist", async () => {
		const container = await setupEmptyTestDatabaseEnvironment({
			ADACTA_DEV_USER: "nobody@example.com",
		});
		const [args, next] = createMiddlewareArgs(container);

		await expect(sessionAuth(args, next)).rejects.toThrow(/nobody@example.com/);
	});

	test("ignores ADACTA_DEV_USER in production", async () => {
		const container = await setupEmptyTestDatabaseEnvironment({
			ADACTA_DEV_USER: TEST_USER.email,
			ADACTA_AUTH_SECRET: "test-secret-that-is-long-enough-for-production",
		});
		await signUpTestUser(container);

		const [args, next] = createMiddlewareArgs(container);
		const previousNodeEnv = process.env.NODE_ENV;

		try {
			process.env.NODE_ENV = "production";
			const thrown = await sessionAuth(args, next).then(
				() => undefined,
				(error: unknown) => error,
			);

			expect(thrown).toBeInstanceOf(Response);
			expect((thrown as Response).headers.get("location")).toBe("/login");
		} finally {
			if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
			else process.env.NODE_ENV = previousNodeEnv;
		}
	});
});
