import { redirect } from "react-router";
import {
	buildAuthorizeUrl,
	createPkcePair,
	getSsoConfig,
	randomBase64url,
	signSsoState,
	SSO_STATE_COOKIE,
} from "@paideia/paideia-backend";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import type { Route } from "./+types/start";

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

/**
 * Mulai login SSO GezyLogin. Dipakai tombol di halaman masuk dan
 * kartu portal GezyLogin (sso_start_url).
 */
export const loader = createRouteLoader()(async () => {
	const state = randomBase64url(32);
	const { verifier, challenge } = await createPkcePair();
	const secure = getSsoConfig().publicUrl.startsWith("https://");

	return redirect(buildAuthorizeUrl({ state, challenge }), {
		headers: [
			[
				"Set-Cookie",
				`${SSO_STATE_COOKIE}=${await signSsoState({ state, verifier })}; HttpOnly; SameSite=Lax; Path=/; Max-Age=600${secure ? "; Secure" : ""}`,
			],
		],
	});
});
