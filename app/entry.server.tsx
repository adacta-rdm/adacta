import { isbot } from "isbot";
import { renderToReadableStream } from "react-dom/server";
import {
	isRouteErrorResponse,
	ServerRouter,
	type EntryContext,
	type HandleErrorFunction,
	type RouterContextProvider,
} from "react-router";

import { services } from "~/app/.server/context.ts";
import { Logger } from "~/lib/logger/Logger.ts";

export const streamTimeout = 5_000;

export default async function handleRequest(
	request: Request,
	responseStatusCode: number,
	responseHeaders: Headers,
	routerContext: EntryContext,
	loadContext: RouterContextProvider,
) {
	// https://httpwg.org/specs/rfc9110.html#HEAD
	if (request.method.toUpperCase() === "HEAD") {
		return new Response(null, {
			status: responseStatusCode,
			headers: responseHeaders,
		});
	}

	let shellRendered = false;
	let userAgent = request.headers.get("user-agent");

	const body = await renderToReadableStream(
		<ServerRouter context={routerContext} url={request.url} />,
		{
			signal: AbortSignal.timeout(streamTimeout + 1000),
			onError(error: unknown) {
				responseStatusCode = 500;
				// Log streaming rendering errors from inside the shell. Don't log
				// errors encountered during initial shell rendering since they'll
				// reject and get logged in handleDocumentRequest.
				if (shellRendered) {
					handleError(error, { request, context: loadContext, params: {} });
				}
			},
		},
	);
	shellRendered = true;

	// Ensure requests from bots and SPA Mode renders wait for all content to load before responding
	// https://react.dev/reference/react-dom/server/renderToPipeableStream#waiting-for-all-content-to-load-for-crawlers-and-static-generation
	if ((userAgent && isbot(userAgent)) || routerContext.isSpaMode) {
		await body.allReady;
	}

	responseHeaders.set("Content-Type", "text/html");
	return new Response(body, {
		headers: responseHeaders,
		status: responseStatusCode,
	});
}

/**
 * React Router reports an error here after it has handled it. This function
 * writes the same errors as React Router's default, which calls
 * `console.error`, but through the logger. For example, a 404 for an unknown
 * address is written with its reason "No route matches URL". An aborted
 * request writes nothing, because the client has left.
 */
export const handleError: HandleErrorFunction = (error, { request, context }) => {
	if (request.signal.aborted) return;

	// The default writes the error inside a route error response, which holds
	// the reason of a 404. The public type of the response omits this field.
	const reported =
		isRouteErrorResponse(error) && "error" in error && error.error ? error.error : error;

	const logger = context.get(services).get(Logger);
	logger
		.bind({
			event: "request_failed",
			stack: reported instanceof Error ? (reported.stack ?? null) : null,
		})
		.error(describe(reported));
};

/**
 * A message names an error by its message and a response by its status. For
 * example, a thrown 410 response is written as "Response with status 410".
 * Other values are converted to a string.
 */
function describe(reported: unknown): string {
	if (reported instanceof Error) return reported.message;
	if (reported instanceof Response) return `Response with status ${reported.status}`;

	return String(reported);
}
