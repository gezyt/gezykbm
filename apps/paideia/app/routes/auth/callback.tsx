import { redirect } from "react-router";
import { globalContextKey } from "server/contexts/global-context";
import {
	exchangeCodeForUserinfo,
	findOrProvisionSsoUser,
	getSsoConfig,
	mapGezyLoginRoles,
	readCookie,
	signSsoSession,
	SSO_SESSION_COOKIE,
	SSO_STATE_COOKIE,
	verifySsoState,
} from "@paideia/paideia-backend";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import type { Route } from "./+types/callback";

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

function gagal(pesan: string, secure: boolean) {
	return redirect(`/login?error=${encodeURIComponent(pesan)}`, {
		headers: [
			[
				"Set-Cookie",
				`${SSO_STATE_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure ? "; Secure" : ""}`,
			],
		],
	});
}

/**
 * Callback SSO GezyLogin: verifikasi state sekali pakai, tukar code,
 * ambil userinfo, cocokkan/buat akun, lalu pasang cookie sesi lokal.
 * Route ini di luar layout sehingga payload diambil dari global context.
 */
export const loader = createRouteLoader()(
	async ({ context, request }) => {
		const secure = getSsoConfig().publicUrl.startsWith("https://");
		const url = new URL(request.url);
		const code = url.searchParams.get("code");
		const state = url.searchParams.get("state");
		const saved = await verifySsoState(
			readCookie(request.headers, SSO_STATE_COOKIE),
		);

		if (!code || !state || !saved || saved.state !== state) {
			return gagal(
				"Sesi masuk GezyLogin tidak valid atau sudah kedaluwarsa. Silakan coba lagi.",
				secure,
			);
		}

		try {
			const userinfo = await exchangeCodeForUserinfo({
				code,
				verifier: saved.verifier,
			});
			const role = mapGezyLoginRoles(userinfo.roles);
			if (!role) {
				return gagal(
					"Peran akun GezyLogin Anda tidak diizinkan masuk ke GezyKBM.",
					secure,
				);
			}

			const { payload } = context.get(globalContextKey);
			const { id } = await findOrProvisionSsoUser({
				payload,
				userinfo,
				role,
			});

			return redirect("/", {
				headers: [
					[
						"Set-Cookie",
						`${SSO_STATE_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure ? "; Secure" : ""}`,
					],
					[
						"Set-Cookie",
						`${SSO_SESSION_COOKIE}=${await signSsoSession(id)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${12 * 60 * 60}${secure ? "; Secure" : ""}`,
					],
				],
			});
		} catch (error) {
			console.error("Callback SSO GezyLogin gagal:", error);
			return gagal(
				"Masuk lewat GezyLogin gagal. Silakan coba lagi atau masuk dengan email.",
				secure,
			);
		}
	},
);
