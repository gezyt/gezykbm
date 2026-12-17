import { describe, expect, test } from "bun:test";
import {
	countFailedRows,
	decideAutoSync,
	normalizeEmail,
	parseDirectoryVersion,
	pickIdentity,
	verifyKnockSignature,
	type DirectorySyncReport,
} from "./directory-sync";

describe("normalizeEmail", () => {
	test("huruf kecil dan spasi tepi dibuang", () => {
		expect(normalizeEmail("  Guru@Sekolah.sch.ID ")).toBe(
			"guru@sekolah.sch.id",
		);
	});

	test("nilai kosong atau tidak sah menjadi null", () => {
		expect(normalizeEmail("")).toBeNull();
		expect(normalizeEmail("   ")).toBeNull();
		expect(normalizeEmail(null)).toBeNull();
		expect(normalizeEmail(undefined)).toBeNull();
		expect(normalizeEmail(42)).toBeNull();
		expect(normalizeEmail("tanpa-at")).toBeNull();
		expect(normalizeEmail("@sekolah.sch.id")).toBeNull();
		expect(normalizeEmail("guru@")).toBeNull();
		expect(normalizeEmail("guru@sekolah")).toBeNull();
		expect(normalizeEmail("gu ru@sekolah.sch.id")).toBeNull();
		expect(normalizeEmail("guru@a@sekolah.sch.id")).toBeNull();
	});
});

describe("pickIdentity", () => {
	const identities = [
		{ type: "NIP", value: "198001012005011001" },
		{ type: "email", value: " guru@sekolah.sch.id " },
		{ type: "NISN", value: "" },
	];

	test("mengambil nilai menurut tipe, tidak peka huruf besar/kecil", () => {
		expect(pickIdentity(identities, "NIP")).toBe("198001012005011001");
		expect(pickIdentity(identities, "nip")).toBe("198001012005011001");
		expect(pickIdentity(identities, "EMAIL")).toBe("guru@sekolah.sch.id");
	});

	test("tipe tidak ada, nilai kosong, atau daftar kosong menjadi null", () => {
		expect(pickIdentity(identities, "NISN")).toBeNull();
		expect(pickIdentity(identities, "telepon")).toBeNull();
		expect(pickIdentity([], "NIP")).toBeNull();
		expect(pickIdentity(null, "NIP")).toBeNull();
		expect(pickIdentity(undefined, "NIP")).toBeNull();
	});
});

describe("parseDirectoryVersion", () => {
	test("membaca versi angka dan string angka", () => {
		expect(parseDirectoryVersion({ version: 12 })).toBe(12);
		expect(parseDirectoryVersion({ version: 0 })).toBe(0);
		expect(parseDirectoryVersion({ version: "13" })).toBe(13);
	});

	test("badan tidak sah menjadi null", () => {
		expect(parseDirectoryVersion(null)).toBeNull();
		expect(parseDirectoryVersion("12")).toBeNull();
		expect(parseDirectoryVersion({})).toBeNull();
		expect(parseDirectoryVersion({ version: "abc" })).toBeNull();
		expect(parseDirectoryVersion({ version: "" })).toBeNull();
		expect(parseDirectoryVersion({ version: -1 })).toBeNull();
		expect(parseDirectoryVersion({ version: Number.NaN })).toBeNull();
	});
});

describe("decideAutoSync", () => {
	test("gerbang manual awal belum lewat selalu menunggu", () => {
		expect(
			decideAutoSync({
				gatePassed: false,
				autoEnabled: true,
				centralVersion: 5,
				lastVersion: null,
			}),
		).toBe("menunggu");
		expect(
			decideAutoSync({
				gatePassed: false,
				autoEnabled: false,
				force: true,
				centralVersion: 5,
				lastVersion: 1,
			}),
		).toBe("menunggu");
	});

	test("otomatis dimatikan admin menjadi manual, termasuk saat dipaksa", () => {
		expect(
			decideAutoSync({
				gatePassed: true,
				autoEnabled: false,
				centralVersion: 5,
				lastVersion: 1,
			}),
		).toBe("manual");
		expect(
			decideAutoSync({
				gatePassed: true,
				autoEnabled: false,
				force: true,
				centralVersion: 5,
				lastVersion: 1,
			}),
		).toBe("manual");
	});

	test("versi pusat lebih baru atau belum pernah tersinkron diterapkan", () => {
		expect(
			decideAutoSync({
				gatePassed: true,
				autoEnabled: true,
				centralVersion: 5,
				lastVersion: 4,
			}),
		).toBe("terapkan");
		expect(
			decideAutoSync({
				gatePassed: true,
				autoEnabled: true,
				centralVersion: 5,
				lastVersion: null,
			}),
		).toBe("terapkan");
	});

	test("paksa menerapkan walau versi sama", () => {
		expect(
			decideAutoSync({
				gatePassed: true,
				autoEnabled: true,
				force: true,
				centralVersion: 5,
				lastVersion: 5,
			}),
		).toBe("terapkan");
	});

	test("versi sama atau lebih lama berarti mutakhir", () => {
		expect(
			decideAutoSync({
				gatePassed: true,
				autoEnabled: true,
				centralVersion: 5,
				lastVersion: 5,
			}),
		).toBe("mutakhir");
		expect(
			decideAutoSync({
				gatePassed: true,
				autoEnabled: true,
				centralVersion: 4,
				lastVersion: 5,
			}),
		).toBe("mutakhir");
		expect(
			decideAutoSync({
				gatePassed: true,
				autoEnabled: true,
				centralVersion: null,
				lastVersion: 5,
			}),
		).toBe("mutakhir");
	});
});

describe("verifyKnockSignature", () => {
	const secret = "rahasia-ketukan-uji";
	const body = JSON.stringify({ version: 7, trigger: "knock" });

	async function tandaTangan(rawBody: string, kunci: string): Promise<string> {
		const key = await crypto.subtle.importKey(
			"raw",
			new TextEncoder().encode(kunci),
			{ name: "HMAC", hash: "SHA-256" },
			false,
			["sign"],
		);
		const signature = await crypto.subtle.sign(
			"HMAC",
			key,
			new TextEncoder().encode(rawBody),
		);
		return [...new Uint8Array(signature)]
			.map((byte) => byte.toString(16).padStart(2, "0"))
			.join("");
	}

	test("tanda tangan sah diterima, dengan atau tanpa awalan sha256=", async () => {
		const hex = await tandaTangan(body, secret);
		expect(await verifyKnockSignature(body, hex, secret)).toBe(true);
		expect(await verifyKnockSignature(body, `sha256=${hex}`, secret)).toBe(
			true,
		);
		expect(
			await verifyKnockSignature(body, `sha256=${hex.toUpperCase()}`, secret),
		).toBe(true);
	});

	test("tanda tangan palsu, badan diubah, atau header kosong ditolak", async () => {
		const hex = await tandaTangan(body, secret);
		expect(await verifyKnockSignature(body, hex, "rahasia-lain")).toBe(false);
		expect(await verifyKnockSignature(`${body} `, hex, secret)).toBe(false);
		expect(await verifyKnockSignature(body, null, secret)).toBe(false);
		expect(await verifyKnockSignature(body, "", secret)).toBe(false);
		expect(await verifyKnockSignature(body, "bukan-hex", secret)).toBe(false);
	});

	test("secret kosong berarti ketukan tidak diautentikasi", async () => {
		expect(await verifyKnockSignature(body, null, "")).toBe(true);
		expect(await verifyKnockSignature(body, "apa pun", "")).toBe(true);
	});
});

describe("countFailedRows", () => {
	function laporan(
		gagalPerEntitas: number[],
		jumlahError: number,
	): DirectorySyncReport {
		const counts: DirectorySyncReport["counts"] = {};
		gagalPerEntitas.forEach((gagal, index) => {
			counts[`entitas${index}`] = {
				dibuat: 0,
				diperbarui: 0,
				dilewati: 0,
				gagal,
			};
		});
		return {
			counts,
			errors: Array.from({ length: jumlahError }, (_, index) => ({
				entitas: "guru",
				kunci: String(index),
				pesan: "gagal",
			})),
			periodLabel: "2026/2027 Genap",
			dryRun: false,
		};
	}

	test("menjumlahkan gagal semua entitas", () => {
		expect(countFailedRows(laporan([1, 2, 0, 3], 2))).toBe(6);
		expect(countFailedRows(laporan([0, 0], 0))).toBe(0);
	});

	test("tidak kurang dari jumlah error tercatat", () => {
		expect(countFailedRows(laporan([1, 0], 4))).toBe(4);
	});
});
