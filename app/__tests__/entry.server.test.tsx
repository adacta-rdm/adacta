import { describe, expect, test } from "bun:test";

import {
	createRequestHandler,
	redirect,
	RouterContextProvider,
	type LoaderFunction,
	type ServerBuild,
} from "react-router";

import handleRequest, { handleError } from "~/app/entry.server.tsx";
import { requestLogging } from "~/app/middleware/requestLogging.ts";
import { services } from "~/app/services.server.ts";
import { captureTestLogs, setupTestEnvironment } from "~/app/testUtils/test-environment.ts";
import { LOG_LEVEL } from "~/lib/logger/logger.ts";

describe("server entry", () => {
	test("logs one unexpected loader error with the completion line's request ID", async () => {
		const scope = setupTestEnvironment();
		const lines = captureTestLogs(scope, LOG_LEVEL.INFO);
		const context = new RouterContextProvider();
		context.set(services, scope);
		const error = new Error("Loader failed");
		const handler = routeHandler(() => {
			throw error;
		});

		const response = await handler(new Request("http://localhost/example"), context);
		await response.text();

		expect(response.status).toBe(500);
		const logs = lines.map((line) => JSON.parse(line));
		expect(logs).toHaveLength(2);
		expect(logs[0]).toMatchObject({
			level: "ERROR",
			event: "request_failed",
			msg: error.message,
			stack: error.stack,
		});
		expect(logs[0].requestId).toMatch(/^[0-9a-f-]{36}$/);
		expect(logs[1]).toMatchObject({ level: "INFO", status: 500, requestId: logs[0].requestId });
	});
	test.each([
		[
			"redirect",
			() => {
				throw redirect("/login");
			},
			302,
		],
		[
			"expected response",
			() => {
				throw new Response("Missing", { status: 404 });
			},
			404,
		],
	])("writes only a completion line for a %s", async (_name, loader, status) => {
		const scope = setupTestEnvironment();
		const lines = captureTestLogs(scope, LOG_LEVEL.INFO);
		const context = new RouterContextProvider();
		context.set(services, scope);

		const response = await routeHandler(loader)(new Request("http://localhost/example"), context);
		await response.text();

		expect(response.status).toBe(status);
		expect(lines).toHaveLength(1);
		expect(JSON.parse(lines[0])).toMatchObject({ level: "INFO", status });
	});

	test("logs the reason of a 404 for an unknown address, as React Router's default does", async () => {
		const scope = setupTestEnvironment();
		const lines = captureTestLogs(scope, LOG_LEVEL.INFO);
		const context = new RouterContextProvider();
		context.set(services, scope);
		const handler = routeHandler(() => null, undefined, "/");

		const response = await handler(new Request("http://localhost/missing"), context);
		await response.text();

		expect(response.status).toBe(404);
		const logs = lines.map((line) => JSON.parse(line));
		expect(logs[0]).toMatchObject({
			level: "ERROR",
			event: "request_failed",
			msg: 'No route matches URL "/missing"',
		});
		expect(logs[0].stack).toContain("No route matches URL");
	});

	test("logs a response that rendering throws, as React Router's default does", async () => {
		const scope = setupTestEnvironment();
		const lines = captureTestLogs(scope, LOG_LEVEL.INFO);
		const context = new RouterContextProvider();
		context.set(services, scope);
		const handler = routeHandler(
			() => null,
			() => {
				throw new Response("Gone", { status: 410 });
			},
		);

		const response = await handler(new Request("http://localhost/example"), context);
		await response.text();

		expect(response.status).toBe(410);
		const logs = lines.map((line) => JSON.parse(line));
		expect(logs[0]).toMatchObject({
			level: "ERROR",
			event: "request_failed",
			msg: "Response with status 410",
		});
	});

	test("logs an action failure for a data request with its final status", async () => {
		const scope = setupTestEnvironment();
		const lines = captureTestLogs(scope, LOG_LEVEL.INFO);
		const context = new RouterContextProvider();
		context.set(services, scope);

		const response = await routeHandler(() => {
			throw new Error("Action failed");
		})(new Request("http://localhost/example.data", { method: "POST" }), context);
		await response.text();

		expect(response.status).toBe(500);
		const logs = lines.map((line) => JSON.parse(line));
		expect(logs).toHaveLength(2);
		expect(logs[0]).toMatchObject({ level: "ERROR", msg: "Action failed" });
		expect(logs[1]).toMatchObject({
			level: "INFO",
			method: "POST",
			path: "/example.data",
			status: 500,
			requestId: logs[0].requestId,
		});
	});

	test("keeps HTML and HEAD rendering behavior", async () => {
		const scope = setupTestEnvironment();
		const lines = captureTestLogs(scope, LOG_LEVEL.INFO);
		const handler = routeHandler(() => null);
		const makeContext = () => {
			const context = new RouterContextProvider();
			context.set(services, scope.clone());
			return context;
		};

		const html = await handler(new Request("http://localhost/example"), makeContext());
		const head = await handler(
			new Request("http://localhost/example", { method: "HEAD" }),
			makeContext(),
		);

		expect(html.status).toBe(200);
		expect(html.headers.get("content-type")).toBe("text/html");
		expect(await html.text()).toContain("<p>Ready</p>");
		expect(head.status).toBe(200);
		expect(await head.text()).toBe("");
		expect(lines).toHaveLength(2);
	});

	test("logs a rendering failure once and returns the error boundary", async () => {
		const scope = setupTestEnvironment();
		const lines = captureTestLogs(scope, LOG_LEVEL.INFO);
		const context = new RouterContextProvider();
		context.set(services, scope);
		const handler = routeHandler(
			() => null,
			() => {
				throw new Error("Render failed");
			},
		);

		const response = await handler(new Request("http://localhost/example"), context);
		const html = await response.text();

		expect(response.status).toBe(500);
		expect(html).toContain("<p>Failed</p>");
		const logs = lines.map((line) => JSON.parse(line));
		expect(logs).toHaveLength(2);
		expect(logs[0]).toMatchObject({ level: "ERROR", msg: "Render failed" });
		expect(logs[1]).toMatchObject({ status: 500, requestId: logs[0].requestId });
	});
});

/**
 * Runs a small route through the installed framework and the application's
 * server entry. This includes error handling and final response generation.
 */
function routeHandler(loader: LoaderFunction, component = () => <p>Ready</p>, path = "*") {
	const build: ServerBuild = {
		entry: { module: { default: handleRequest, handleError } },
		routes: {
			root: {
				id: "root",
				path,
				module: {
					middleware: [requestLogging],
					loader,
					action: loader,
					default: component,
					ErrorBoundary: () => <p>Failed</p>,
				},
			},
		},
		assets: {
			entry: { imports: [], module: "" },
			routes: {
				root: {
					id: "root",
					path,
					module: "",
					hasLoader: true,
					hasAction: true,
					hasClientLoader: false,
					hasClientAction: false,
					hasClientMiddleware: false,
					hasErrorBoundary: true,
					clientActionModule: undefined,
					clientLoaderModule: undefined,
					clientMiddlewareModule: undefined,
					hydrateFallbackModule: undefined,
				},
			},
			url: "",
			version: "test",
		},
		publicPath: "/",
		assetsBuildDirectory: "build/client",
		future: {},
		ssr: true,
		// oxlint-disable-next-line typescript/no-deprecated -- The installed ServerBuild still requires this property.
		isSpaMode: false,
		prerender: [],
		routeDiscovery: { mode: "initial", manifestPath: "/__manifest" },
	};

	return createRequestHandler(build, "production");
}
