import type { Payload } from "payload";
import { envVars } from "../env";

/**
 * SSO GezyLogin untuk GezyKBM (OAuth2 Authorization Code + PKCE S256),
 * mengikuti pola GezyTeach/GezyCBT. Modul ini tidak mengimpor koleksi
 * agar tidak sirkular dengan collections/users.ts yang memakai
 * strategi autentikasi dari sini.
 */

export const SSO_STATE_COOKIE = "gezykbm-sso-state";
export const SSO_SESSION_COOKIE = "gezykbm-sso";
const STATE_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export type GezyKbmRole =
	| "admin"
	| "content-manager"
	| "analytics-viewer"
	| "instructor"
	| "student";

export interface GezyLoginUserinfo {
	sub: string;
	name: string;
	username: string;
	roles: string[];
	school?: string;
}

// WebCrypto agar modul ini aman tertarik ke bundel klien Vite;
// tersedia di Bun maupun browser.

function bytesToBase64url(bytes: Uint8Array): string {
	let binary = "";
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary)
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=+$/, "");
}

function base64url(data: Uint8Array | string): string {
	return bytesToBase64url(
		typeof data === "string" ? new TextEncoder().encode(data) : data,
	);
}

function base64urlToString(value: string): string {
	const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
	const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
	const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
	return new TextDecoder().decode(bytes);
}

export function randomBase64url(byteLength: number): string {
	return base64url(crypto.getRandomValues(new Uint8Array(byteLength)));
}

async function sha256Base64url(data: string): Promise<string> {
	const digest = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(data),
	);
	return bytesToBase64url(new Uint8Array(digest));
}

async function hmac(data: string, secret: string): Promise<string> {
	const key = await crypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(secret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"],
	);
	const signature = await crypto.subtle.sign(
		"HMAC",
		key,
		new TextEncoder().encode(data),
	);
	return bytesToBase64url(new Uint8Array(signature));
}

function safeEqual(a: string, b: string): boolean {
	const ba = new TextEncoder().encode(a);
	const bb = new TextEncoder().encode(b);
	let diff = ba.length ^ bb.length;
	const length = Math.max(ba.length, bb.length);
	for (let i = 0; i < length; i++) {
		diff |= (ba[i] ?? 0) ^ (bb[i] ?? 0);
	}
	return diff === 0;
}

function payloadSecret(): string {
	return envVars.PAYLOAD_SECRET.value ?? "";
}

// --- PKCE ---

export async function createPkcePair(): Promise<{
	verifier: string;
	challenge: string;
}> {
	const verifier = randomBase64url(32);
	// challenge = base64url(SHA256(verifier)) sesuai RFC 7636 S256
	return { verifier, challenge: await sha256Base64url(verifier) };
}

// --- State cookie bertanda tangan (state + verifier + exp) ---

export interface SsoStatePayload {
	state: string;
	verifier: string;
	exp: number;
}

export async function signSsoState(
	payload: Omit<SsoStatePayload, "exp">,
	secret: string = payloadSecret(),
	now: number = Date.now(),
): Promise<string> {
	const body = base64url(
		JSON.stringify({ ...payload, exp: now + STATE_TTL_MS }),
	);
	return `${body}.${await hmac(body, secret)}`;
}

export async function verifySsoState(
	cookieValue: string | null | undefined,
	secret: string = payloadSecret(),
	now: number = Date.now(),
): Promise<SsoStatePayload | null> {
	if (!cookieValue) return null;
	const [body, signature] = cookieValue.split(".");
	if (!body || !signature || !safeEqual(signature, await hmac(body, secret))) {
		return null;
	}
	try {
		const parsed = JSON.parse(base64urlToString(body)) as SsoStatePayload;
		if (!parsed.state || !parsed.verifier || parsed.exp < now) return null;
		return parsed;
	} catch {
		return null;
	}
}

// --- Token sesi lokal (JWT HS256 sederhana) ---

export async function signSsoSession(
	userId: number,
	secret: string = payloadSecret(),
	now: number = Date.now(),
): Promise<string> {
	const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
	const body = base64url(
		JSON.stringify({ id: userId, exp: Math.floor((now + SESSION_TTL_MS) / 1000) }),
	);
	return `${header}.${body}.${await hmac(`${header}.${body}`, secret)}`;
}

export async function verifySsoSession(
	token: string | null | undefined,
	secret: string = payloadSecret(),
	now: number = Date.now(),
): Promise<{ id: number } | null> {
	if (!token) return null;
	const parts = token.split(".");
	if (parts.length !== 3) return null;
	const [header, body, signature] = parts as [string, string, string];
	if (!safeEqual(signature, await hmac(`${header}.${body}`, secret))) {
		return null;
	}
	try {
		const parsed = JSON.parse(base64urlToString(body)) as {
			id?: unknown;
			exp?: unknown;
		};
		if (typeof parsed.id !== "number" || typeof parsed.exp !== "number") {
			return null;
		}
		if (parsed.exp * 1000 < now) return null;
		return { id: parsed.id };
	} catch {
		return null;
	}
}

export function readCookie(
	headers: Headers,
	name: string,
): string | null {
	const cookie = headers.get("cookie");
	if (!cookie) return null;
	for (const part of cookie.split(";")) {
		const [key, ...rest] = part.trim().split("=");
		if (key === name) return decodeURIComponent(rest.join("="));
	}
	return null;
}

// --- Konfigurasi & URL otorisasi ---

export function getSsoConfig() {
	const baseUrl = (
		envVars.GEZYLOGIN_BASE_URL.value ?? envVars.GEZYLOGIN_BASE_URL.default
	).replace(/\/$/, "");
	const publicUrl = (
		envVars.GEZYKBM_PUBLIC_URL.value ?? envVars.GEZYKBM_PUBLIC_URL.default
	).replace(/\/$/, "");
	return {
		baseUrl,
		publicUrl,
		clientId:
			envVars.GEZYLOGIN_CLIENT_ID.value ??
			envVars.GEZYLOGIN_CLIENT_ID.default,
		clientSecret: envVars.GEZYLOGIN_CLIENT_SECRET.value || undefined,
		redirectUri: `${publicUrl}/auth/callback`,
	};
}

export function buildAuthorizeUrl(args: {
	state: string;
	challenge: string;
}): string {
	const config = getSsoConfig();
	const params = new URLSearchParams({
		client_id: config.clientId,
		redirect_uri: config.redirectUri,
		response_type: "code",
		scope: "openid",
		state: args.state,
		code_challenge: args.challenge,
		code_challenge_method: "S256",
	});
	return `${config.baseUrl}/oauth/authorize?${params.toString()}`;
}

// --- Tukar code & userinfo ---

export async function exchangeCodeForUserinfo(args: {
	code: string;
	verifier: string;
	fetchFn?: typeof fetch;
}): Promise<GezyLoginUserinfo> {
	const config = getSsoConfig();
	const fetchFn = args.fetchFn ?? fetch;

	const body = new URLSearchParams({
		grant_type: "authorization_code",
		code: args.code,
		client_id: config.clientId,
		redirect_uri: config.redirectUri,
		code_verifier: args.verifier,
	});
	if (config.clientSecret) body.set("client_secret", config.clientSecret);

	const tokenRes = await fetchFn(`${config.baseUrl}/oauth/token`, {
		method: "POST",
		headers: { "content-type": "application/x-www-form-urlencoded" },
		body: body.toString(),
	});
	if (!tokenRes.ok) {
		throw new Error(`Penukaran code SSO gagal (${tokenRes.status})`);
	}
	const tokenJson = (await tokenRes.json()) as { access_token?: string };
	if (!tokenJson.access_token) {
		throw new Error("Respons token SSO tidak berisi access_token");
	}

	const userRes = await fetchFn(`${config.baseUrl}/oauth/userinfo`, {
		headers: { authorization: `Bearer ${tokenJson.access_token}` },
	});
	if (!userRes.ok) {
		throw new Error(`Pengambilan userinfo SSO gagal (${userRes.status})`);
	}
	const info = (await userRes.json()) as Record<string, unknown>;
	if (!info.username) {
		throw new Error("Userinfo SSO tidak berisi username");
	}
	return {
		sub: String(info.sub ?? ""),
		name: String(info.name ?? ""),
		username: String(info.username),
		roles: Array.isArray(info.roles) ? info.roles.map(String) : [],
		school: info.school ? String(info.school) : undefined,
	};
}

// --- Pemetaan peran ---

export function mapGezyLoginRoles(roles: string[]): GezyKbmRole | null {
	if (roles.includes("superadmin") || roles.includes("admin")) return "admin";
	if (roles.includes("guru")) return "instructor";
	if (roles.includes("murid")) return "student";
	return null;
}

// --- Cari / buat pengguna (JIT provisioning) ---

export async function findOrProvisionSsoUser(args: {
	payload: Payload;
	userinfo: GezyLoginUserinfo;
	role: GezyKbmRole;
}): Promise<{ id: number; created: boolean }> {
	const { payload, userinfo, role } = args;
	const username = userinfo.username.trim();

	const byUsername = await payload.find({
		collection: "users",
		where: { gezyUsername: { equals: username } },
		limit: 1,
		overrideAccess: true,
	});
	let user = byUsername.docs[0];

	if (!user && userinfo.sub) {
		const byDirectory = await payload.find({
			collection: "users",
			where: { directoryUserId: { equals: userinfo.sub } },
			limit: 1,
			overrideAccess: true,
		});
		user = byDirectory.docs[0];
	}

	if (user) {
		// Peran mengikuti GezyLogin; nama/email lokal tidak ditimpa.
		const data: Record<string, unknown> = {};
		if (user.role !== role) data.role = role;
		if (!user.gezyUsername) data.gezyUsername = username;
		if (!user.directoryUserId && userinfo.sub) {
			data.directoryUserId = userinfo.sub;
		}
		if (Object.keys(data).length > 0) {
			await payload.update({
				collection: "users",
				id: user.id,
				data: data as never,
				overrideAccess: true,
			});
		}
		return { id: user.id, created: false };
	}

	const created = await payload.create({
		collection: "users",
		data: {
			email: `${username}@sso.gezykbm.invalid`,
			// Kata sandi acak tak tertebak: akun JIT hanya bisa masuk
			// lewat GezyLogin sampai admin menetapkan kata sandi.
			password: randomBase64url(32),
			firstName: userinfo.name || username,
			role,
			gezyUsername: username,
			directoryUserId: userinfo.sub || undefined,
			_verified: true,
		} as never,
		overrideAccess: true,
	});
	return { id: created.id, created: true };
}

// --- Strategi autentikasi Payload ---

export const gezyLoginSsoStrategy = {
	name: "gezylogin-sso",
	authenticate: async ({
		headers,
		payload,
	}: {
		headers: Headers;
		payload: Payload;
	}) => {
		const session = await verifySsoSession(
			readCookie(headers, SSO_SESSION_COOKIE),
		);
		if (!session) return { user: null };
		try {
			const user = await payload.findByID({
				collection: "users",
				id: session.id,
				overrideAccess: true,
			});
			if (!user) return { user: null };
			return {
				user: {
					...user,
					collection: "users" as const,
					_strategy: "gezylogin-sso",
				},
			};
		} catch {
			return { user: null };
		}
	},
};
