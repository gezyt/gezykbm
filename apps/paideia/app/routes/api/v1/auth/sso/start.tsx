import { redirect } from "react-router";
import {
	buildAuthorizeUrl,
	createPkcePair,
	getSsoConfig,
	randomBase64url,
	signSsoState,
	SSO_STATE_COOKIE,
} from "@paideia/paideia-backend";
import { parseAsString } from "nuqs/server";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import type { Route } from "./+types/start";

// Portal GezyLogin menambahkan ?audience=staff|participant pada
// sso_start_url; terima parameter itu (diabaikan, peran ditentukan
// userinfo) agar loader tidak menolak permintaan portal.
export const loaderSearchParams = {
	audience: parseAsString.withDefault(""),
};

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

/**
 * Mulai login SSO GezyLogin. Dipakai tombol di halaman masuk dan
 * kartu portal GezyLogin (sso_start_url).
 */
export const loader = createRouteLoader({
	searchParams: loaderSearchParams,
})(async () => {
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
