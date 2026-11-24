import type { MiddlewareFunction } from "react-router";

import { services } from "~/app/services.server.ts";
import { Security } from "~/app/services/Security.ts";
import { Logger } from "~/lib/logger/Logger.ts";

/**
 * Binds the request ID before downstream services resolve their logger.
 * The response has its final status when the downstream middleware returns.
 */
export const requestLogging: MiddlewareFunction<Response> = async ({ request, context }, next) => {
	const started = performance.now();
	const scope = context.get(services);
	const logger = scope.get(Logger).bind({ requestId: crypto.randomUUID() });
	scope.set(logger);

	const response = await next();

	logger
		.bind({
			event: "request_completed",
			method: request.method,
			path: new URL(request.url).pathname,
			status: response.status,
			userId: scope.get(Security).optionalUserId ?? null,
			durationMs: Math.round(performance.now() - started),
		})
		.info("Request completed");

	return response;
};
