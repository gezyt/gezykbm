import { describe, expect, test } from "bun:test";
import {
	createPkcePair,
	mapGezyLoginRoles,
	readCookie,
	signSsoSession,
	signSsoState,
	verifySsoSession,
	verifySsoState,
} from "./sso-gezylogin";

const SECRET = "rahasia-uji";

describe("SSO GezyLogin", () => {
	test("PKCE challenge adalah SHA256 verifier (S256)", async () => {
		const { verifier, challenge } = await createPkcePair();
		expect(verifier.length).toBeGreaterThanOrEqual(43);
		const digest = await crypto.subtle.digest(
			"SHA-256",
			new TextEncoder().encode(verifier),
		);
		const expected = btoa(String.fromCharCode(...new Uint8Array(digest)))
			.replace(/\+/g, "-")
			.replace(/\//g, "_")
			.replace(/=+$/, "");
		expect(challenge).toBe(expected);
	});

	test("state cookie lolos verifikasi dan menolak yang diubah", async () => {
		const cookie = await signSsoState(
			{ state: "abc", verifier: "verifier-uji" },
			SECRET,
		);
		expect((await verifySsoState(cookie, SECRET))?.state).toBe("abc");
		expect(await verifySsoState(cookie, "rahasia-lain")).toBeNull();
		expect(await verifySsoState(`${cookie}x`, SECRET)).toBeNull();
		expect(await verifySsoState(null, SECRET)).toBeNull();
	});

	test("state cookie kedaluwarsa setelah 10 menit", async () => {
		const now = Date.now();
		const cookie = await signSsoState(
			{ state: "abc", verifier: "v" },
			SECRET,
			now,
		);
		expect(
			await verifySsoState(cookie, SECRET, now + 9 * 60 * 1000),
		).not.toBeNull();
		expect(
			await verifySsoState(cookie, SECRET, now + 11 * 60 * 1000),
		).toBeNull();
	});

	test("pemetaan peran GezyLogin ke GezyKBM", () => {
		expect(mapGezyLoginRoles(["superadmin"])).toBe("admin");
		expect(mapGezyLoginRoles(["admin"])).toBe("admin");
		expect(mapGezyLoginRoles(["guru"])).toBe("instructor");
		expect(mapGezyLoginRoles(["murid"])).toBe("student");
		expect(mapGezyLoginRoles(["ortu"])).toBeNull();
		expect(mapGezyLoginRoles([])).toBeNull();
	});

	test("token sesi lolos verifikasi, kedaluwarsa, dan menolak palsu", async () => {
		const now = Date.now();
		const token = await signSsoSession(42, SECRET, now);
		expect((await verifySsoSession(token, SECRET, now))?.id).toBe(42);
		expect(
			await verifySsoSession(token, SECRET, now + 13 * 60 * 60 * 1000),
		).toBeNull();
		expect(await verifySsoSession(token, "rahasia-lain", now)).toBeNull();
		expect(
			await verifySsoSession("bukan.token.valid", SECRET, now),
		).toBeNull();
	});

	test("readCookie membaca cookie yang diminta", () => {
		const headers = new Headers({
			cookie: "lain=1; gezykbm-sso=token-uji; x=2",
		});
		expect(readCookie(headers, "gezykbm-sso")).toBe("token-uji");
		expect(readCookie(headers, "tidak-ada")).toBeNull();
	});
});
