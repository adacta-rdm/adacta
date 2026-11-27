import { describe, expect, test } from "bun:test";

import { requestLogging } from "~/app/middleware/requestLogging.ts";
import { services } from "~/app/services.server.ts";
import { Security } from "~/app/services/Security.ts";
import { createMiddlewareArgs } from "~/app/testUtils/createMiddlewareArgs.ts";
import { captureTestLogs, setupTestEnvironment } from "~/app/testUtils/test-environment.ts";
import { LOG_LEVEL, Logger } from "~/lib/logger/logger.ts";

describe("requestLogging", () => {
	test("binds an independent request ID and writes one completion line without request secrets", async () => {
		const root = setupTestEnvironment();
		const lines = captureTestLogs(root, LOG_LEVEL.INFO);
		const response = new Response(null, { status: 201 });
		const request = new Request("http://localhost/samples?token=query-secret", {
			method: "POST",
			headers: { cookie: "session=cookie-secret", "x-request-id": "client-id" },
			body: "password=body-secret",
		});
		const scopes = [root.clone(), root.clone()];

		for (const scope of scopes) {
			const [args] = createMiddlewareArgs(scope, { request });
			const result = await requestLogging(args, async () => {
				args.context.get(services).get(Logger).error("Existing log statement");
				return response;
			});
			expect(result).toBe(response);
		}
		root.get(Logger).info("Outside the request");

		const logs = lines.map((line) => JSON.parse(line));
		expect(logs).toHaveLength(5);
		for (const index of [0, 2]) {
			expect(logs[index].requestId).toMatch(/^[0-9a-f-]{36}$/);
			expect(logs[index + 1]).toMatchObject({
				level: "INFO",
				event: "request_completed",
				method: "POST",
				path: "/samples",
				status: 201,
				requestId: logs[index].requestId,
			});
			expect(logs[index + 1].durationMs).toBeGreaterThanOrEqual(0);
			expect(logs[index + 1].userId).toBeNull();
		}
		expect(logs[0].requestId).not.toBe(logs[2].requestId);
		expect(logs[4].requestId).toBeUndefined();
		expect(lines.join("\n")).not.toMatch(/query-secret|cookie-secret|body-secret|client-id/);
	});

	test("includes the user established downstream in the completion line", async () => {
		const scope = setupTestEnvironment();
		const lines = captureTestLogs(scope, LOG_LEVEL.INFO);
		const [args] = createMiddlewareArgs(scope);

		await requestLogging(args, async () => {
			scope.get(Security).setCurrentUserId("signed-in-user");
			return new Response(null, { status: 303, headers: { location: "/samples" } });
		});

		expect(lines).toHaveLength(1);
		expect(JSON.parse(lines[0])).toMatchObject({ userId: "signed-in-user", status: 303 });
	});

	test("writes the duration in whole milliseconds", async () => {
		const scope = setupTestEnvironment();
		const lines = captureTestLogs(scope, LOG_LEVEL.INFO);
		const [args] = createMiddlewareArgs(scope);

		await requestLogging(args, async () => {
			// A short wait makes a fractional duration almost certain.
			await Bun.sleep(2);
			return new Response(null, { status: 200 });
		});

		const { durationMs } = JSON.parse(lines[0]);
		expect(Number.isInteger(durationMs)).toBe(true);
		expect(durationMs).toBeGreaterThanOrEqual(1);
	});
});
