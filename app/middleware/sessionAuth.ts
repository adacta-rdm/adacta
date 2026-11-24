import { redirect, type MiddlewareFunction } from "react-router";

import { services } from "~/app/services.server.ts";
import { BetterAuth } from "~/app/services/BetterAuth.ts";
import { Security } from "~/app/services/Security.ts";
import { Env } from "~/lib/env/Env.ts";

/**
 * Establishes the request's user from its Better Auth session cookie.
 *
 * In development, ADACTA_DEV_USER may name the email of an existing user to
 * sign in as. The first request creates a Better Auth session and redirects
 * back with its cookie. Every other request without a session is redirected
 * to the login page.
 */
export const sessionAuth: ((
	args: Parameters<MiddlewareFunction<Response>>[0],
	next: Parameters<MiddlewareFunction<Response>>[1],
) => Promise<Response>) &
	MiddlewareFunction<Response> = async ({ request, context }, next) => {
	const container = context.get(services);
	const [env, auth, security] = container.get(Env, BetterAuth, Security);

	const { response: session, headers } = await auth.api.getSession({
		headers: request.headers,
		returnHeaders: true,
	});

	if (session) {
		security.setCurrentUserId(session.user.id);
		const response = await next();

		// Better Auth renews the browser cookie when it extends the session.
		for (const cookie of headers.getSetCookie()) response.headers.append("Set-Cookie", cookie);
		return response;
	}

	// An API key must not create a browser session through development sign-in.
	if (request.headers.has("x-api-key"))
		throw new Response("A browser session is required.", { status: 401, headers });

	// The bypass is a development convenience and is never read in production.
	const devUserEmail =
		import.meta.env.NODE_ENV === "production"
			? undefined
			: env.string("ADACTA_DEV_USER", undefined);

	if (devUserEmail === undefined) {
		throw redirect("/login", { headers });
	}

	const response = await auth.api.createDevelopmentSession({
		headers: request.headers,
		asResponse: true,
	});
	if (!response.ok) {
		const result = (await response.json()) as { message?: string };
		throw new Error(result.message ?? "Development sign-in failed.");
	}

	// The next request carries the same session that account operations require.
	const url = new URL(request.url);
	throw redirect(url.pathname + url.search, { status: 303, headers: response.headers });
};
