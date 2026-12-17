import type { LoaderFunctionArgs } from "react-router";
import { href, redirect } from "react-router";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import { SSO_SESSION_COOKIE } from "@paideia/paideia-backend";
import { removeCookie, removeImpersonationCookie } from "~/utils/cookie";
import { UnauthorizedResponse } from "app/utils/router/responses";

const createRouteLoader = typeCreateLoader<LoaderFunctionArgs>();

export const loader = createRouteLoader()(async ({ context, request }) => {
	const payload = context.get(globalContextKey).payload;
	const requestInfo = context.get(globalContextKey).requestInfo;
	const userSession = context.get(userContextKey);
	if (!userSession?.isAuthenticated) {
		throw new UnauthorizedResponse("Tidak diizinkan");
	}

	// Remove both the login cookie and impersonation cookie
	const loginCookieRemoval = removeCookie(
		requestInfo.domainUrl,
		request.headers,
		payload,
	);

	const impersonationCookieRemoval = removeImpersonationCookie(
		requestInfo.domainUrl,
		request.headers,
		payload,
	);

	// Redirect to login with both cookies removed, termasuk cookie
	// sesi SSO GezyLogin.
	return redirect(href("/login"), {
		headers: [
			["Set-Cookie", loginCookieRemoval],
			["Set-Cookie", impersonationCookieRemoval],
			[
				"Set-Cookie",
				`${SSO_SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`,
			],
		],
	});
});
