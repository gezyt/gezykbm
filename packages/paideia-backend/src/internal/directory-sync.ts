import type { Payload } from "payload";
import { envVars } from "../env";
import {
	getSsoConfig,
	mapGezyLoginRoles,
	randomBase64url,
	type GezyKbmRole,
} from "./sso-gezylogin";

/**
 * Sinkronisasi Directory GezyLogin -> GezyKBM (satu arah, pusat
 * menang), mengikuti pola GezyTeach/GezyCBT yang sudah terbukti.
 *
 * Hanya data master yang disentuh: mapel menjadi course-categories,
 * kelas menjadi directory-classes, guru/murid menjadi users,
 * enrolmen menjadi directoryClassCode murid, dan penugasan guru
 * menjadi directory-teacher-assignments. Kursus, enrollment kursus,
 * nilai, media, kata sandi pengguna lama, dan sesi tidak disentuh.
 *
 * Modul ini diekspor dari index.ts sehingga bisa tertarik ke bundel
 * klien: jangan memakai node:crypto/Buffer, WebCrypto saja.
 */

export class DirectorySyncError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "DirectorySyncError";
	}
}

export interface DirectorySyncCounts {
	dibuat: number;
	diperbarui: number;
	dilewati: number;
	gagal: number;
}

export interface DirectorySyncReportError {
	entitas: string;
	kunci: string;
	pesan: string;
}

export interface DirectorySyncReport {
	counts: Record<string, DirectorySyncCounts>;
	errors: DirectorySyncReportError[];
	periodLabel: string;
	dryRun: boolean;
}

const ENTITAS = [
	"mapel",
	"kelas",
	"guru",
	"siswa",
	"enrolmen",
	"penugasan",
] as const;

const DIRECTORY_PATH = "/api/directory";
const PLACEHOLDER_EMAIL_DOMAIN = "@sso.gezykbm.invalid";
const PESAN_KREDENSIAL_BELUM =
	"Kredensial Directory belum terkonfigurasi: isi GEZYLOGIN_CLIENT_SECRET dan jadikan klien GezyKBM confidential di Panel Admin GezyLogin.";
const PESAN_KREDENSIAL_DITOLAK =
	"Kredensial Directory ditolak GezyLogin. Periksa GEZYLOGIN_CLIENT_ID, GEZYLOGIN_CLIENT_SECRET, dan status confidential klien GezyKBM di Panel Admin GezyLogin.";
const PESAN_SEDANG_BERJALAN = "Sinkronisasi sedang berjalan";
const JEDA_MINIMUM_MS = 30_000;
const TIMEOUT_CEK_MS = 5_000;

// --- Fungsi murni (diuji di directory-sync.test.ts) ---

/** Normalisasi email pusat: huruf kecil, tanpa spasi tepi, null bila tidak sah. */
export function normalizeEmail(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const email = value.trim().toLowerCase();
	if (!email || /\s/.test(email)) return null;
	const at = email.indexOf("@");
	if (at <= 0 || at !== email.lastIndexOf("@") || at === email.length - 1) {
		return null;
	}
	if (!email.slice(at + 1).includes(".")) return null;
	return email;
}

/** Ambil nilai identity bertipe tertentu (mis. "NIP", "email") dari profil pusat. */
export function pickIdentity(
	identities:
		| readonly { type?: unknown; value?: unknown }[]
		| null
		| undefined,
	type: string,
): string | null {
	if (!Array.isArray(identities)) return null;
	const wanted = type.trim().toLowerCase();
	for (const identity of identities) {
		if (!identity || typeof identity !== "object") continue;
		if (String(identity.type ?? "").trim().toLowerCase() !== wanted) continue;
		const value =
			typeof identity.value === "string" || typeof identity.value === "number"
				? String(identity.value).trim()
				: "";
		if (value) return value;
	}
	return null;
}

/** Baca nomor versi Directory dari badan respons { version }. */
export function parseDirectoryVersion(body: unknown): number | null {
	if (!body || typeof body !== "object") return null;
	const raw = (body as Record<string, unknown>).version;
	const version =
		typeof raw === "number"
			? raw
			: typeof raw === "string" && raw.trim() !== ""
				? Number(raw)
				: Number.NaN;
	if (!Number.isFinite(version) || version < 0) return null;
	return version;
}

/**
 * Baris gagal untuk laporan ke pusat: jumlah gagal per entitas,
 * tetapi tidak kurang dari jumlah error tercatat (error bisa ada
 * tanpa baris gagal, mis. profil guru gagal diambil namun barisnya
 * tetap tersinkron dari data teachers).
 */
export function countFailedRows(report: DirectorySyncReport): number {
	const totalGagal = Object.values(report.counts).reduce(
		(sum, counts) => sum + counts.gagal,
		0,
	);
	return Math.max(totalGagal, report.errors.length);
}

export type DirectoryAutoSyncDecision =
	| "menunggu"
	| "manual"
	| "terapkan"
	| "mutakhir";

/**
 * Keputusan sinkronisasi otomatis sesudah versi pusat diketahui:
 * gerbang sinkronisasi manual awal belum lewat -> menunggu;
 * otomatis dimatikan admin -> manual; versi pusat lebih baru (atau
 * dipaksa, atau belum pernah tersinkron) -> terapkan; selain itu
 * mutakhir.
 */
export function decideAutoSync(args: {
	gatePassed: boolean;
	autoEnabled: boolean;
	force?: boolean;
	centralVersion: number | null;
	lastVersion: number | null;
}): DirectoryAutoSyncDecision {
	if (!args.gatePassed) return "menunggu";
	if (!args.autoEnabled) return "manual";
	if (args.force) return "terapkan";
	if (args.centralVersion === null) return "mutakhir";
	if (args.lastVersion === null) return "terapkan";
	return args.centralVersion > args.lastVersion ? "terapkan" : "mutakhir";
}

/**
 * Verifikasi tanda tangan ketukan (webhook) GezyLogin:
 * HMAC-SHA256 hex atas badan mentah, awalan "sha256=" diterima.
 * Secret kosong berarti ketukan tidak diautentikasi (true), sama
 * seperti pola GezyTeach.
 */
export async function verifyKnockSignature(
	rawBody: string,
	header: string | null,
	secret: string,
): Promise<boolean> {
	if (!secret) return true;
	if (!header) return false;
	const given = header
		.trim()
		.replace(/^sha256=/i, "")
		.trim()
		.toLowerCase();
	if (!/^[0-9a-f]+$/.test(given)) return false;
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
		new TextEncoder().encode(rawBody),
	);
	const expected = [...new Uint8Array(signature)]
		.map((byte) => byte.toString(16).padStart(2, "0"))
		.join("");
	// Perbandingan waktu-tetap agar tidak bocor lewat timing.
	let diff = given.length ^ expected.length;
	const length = Math.max(given.length, expected.length);
	for (let i = 0; i < length; i++) {
		diff |= (given.charCodeAt(i) || 0) ^ (expected.charCodeAt(i) || 0);
	}
	return diff === 0;
}

// --- Pembantu umum ---

type Doc = Record<string, unknown> & { id: number };

function asRecord(value: unknown): Record<string, unknown> {
	return value && typeof value === "object" && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: {};
}

function asArray(value: unknown): Record<string, unknown>[] {
	return Array.isArray(value)
		? value.filter(
				(item): item is Record<string, unknown> =>
					Boolean(item) && typeof item === "object" && !Array.isArray(item),
			)
		: [];
}

function str(value: unknown): string {
	return typeof value === "string" || typeof value === "number"
		? String(value).trim()
		: "";
}

function strOrNull(value: unknown): string | null {
	const text = str(value);
	return text === "" ? null : text;
}

/** Nilai relasi Payload pada depth 0 adalah id; pada depth > 0 objek. */
function relationId(value: unknown): number | null {
	if (typeof value === "number") return value;
	if (value && typeof value === "object") {
		const id = (value as Record<string, unknown>).id;
		if (typeof id === "number") return id;
	}
	return null;
}

function fetchTimeoutMs(): number {
	const raw = Number(
		envVars.GEZYLOGIN_FETCH_TIMEOUT_MS.value ??
			envVars.GEZYLOGIN_FETCH_TIMEOUT_MS.default,
	);
	return Number.isFinite(raw) && raw > 0 ? raw : 15_000;
}

async function mapWithConcurrency<T, R>(
	items: readonly T[],
	limit: number,
	fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
	const results: R[] = new Array(items.length);
	let next = 0;
	const workers = Array.from(
		{ length: Math.min(limit, items.length) },
		async () => {
			while (next < items.length) {
				const index = next++;
				results[index] = await fn(items[index] as T, index);
			}
		},
	);
	await Promise.all(workers);
	return results;
}

function pesanError(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

function ringkasanLaporan(report: DirectorySyncReport): string {
	const total = { dibuat: 0, diperbarui: 0, dilewati: 0, gagal: 0 };
	for (const counts of Object.values(report.counts)) {
		total.dibuat += counts.dibuat;
		total.diperbarui += counts.diperbarui;
		total.dilewati += counts.dilewati;
		total.gagal += counts.gagal;
	}
	const dasar = `Sinkronisasi Directory periode ${report.periodLabel}: ${total.dibuat} dibuat, ${total.diperbarui} diperbarui, ${total.dilewati} dilewati, ${total.gagal} gagal.`;
	return report.errors.length > 0
		? `${dasar} ${report.errors.length} error tercatat.`
		: dasar;
}

// --- Akses Directory pusat ---

async function getDirectoryToken(
	fetchFn: typeof fetch,
	timeoutMs: number = fetchTimeoutMs(),
): Promise<string> {
	const config = getSsoConfig();
	if (!config.clientSecret) {
		throw new DirectorySyncError(PESAN_KREDENSIAL_BELUM);
	}
	let response: Response;
	try {
		response = await fetchFn(`${config.baseUrl}/oauth/token`, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				grant_type: "client_credentials",
				client_id: config.clientId,
				client_secret: config.clientSecret,
				scope: "directory:read",
			}),
			signal: AbortSignal.timeout(timeoutMs),
		});
	} catch (error) {
		throw new DirectorySyncError(
			`Gagal menghubungi GezyLogin untuk mengambil token Directory: ${pesanError(error)}`,
		);
	}
	if (!response.ok) throw new DirectorySyncError(PESAN_KREDENSIAL_DITOLAK);
	const body = asRecord(await response.json().catch(() => null));
	const token = str(body.access_token);
	if (!token) throw new DirectorySyncError(PESAN_KREDENSIAL_DITOLAK);
	return token;
}

async function directoryGet(
	fetchFn: typeof fetch,
	token: string,
	path: string,
	timeoutMs: number = fetchTimeoutMs(),
): Promise<Record<string, unknown>> {
	const config = getSsoConfig();
	let response: Response;
	try {
		response = await fetchFn(`${config.baseUrl}${DIRECTORY_PATH}${path}`, {
			headers: { authorization: `Bearer ${token}` },
			signal: AbortSignal.timeout(timeoutMs),
		});
	} catch (error) {
		throw new DirectorySyncError(
			`Gagal menghubungi Directory GezyLogin (${path}): ${pesanError(error)}`,
		);
	}
	if (!response.ok) {
		throw new DirectorySyncError(
			`Permintaan Directory ${path} gagal (${response.status}).`,
		);
	}
	const body: unknown = await response.json().catch(() => null);
	if (!body || typeof body !== "object" || Array.isArray(body)) {
		throw new DirectorySyncError(
			`Respons Directory ${path} tidak berbentuk objek JSON.`,
		);
	}
	return body as Record<string, unknown>;
}

interface CentralTeacher {
	sub: string;
	name: string;
	username: string;
	nip: string;
	profile: Record<string, unknown> | null;
}

interface CentralStudent {
	sub: string;
	name: string;
	username: string;
	nis: string;
	classCode: string;
}

interface CentralData {
	periodId: string;
	periodLabel: string;
	subjects: Record<string, unknown>[];
	classes: Record<string, unknown>[];
	teachers: CentralTeacher[];
	students: CentralStudent[];
	enrollments: Record<string, unknown>[];
	assignments: Record<string, unknown>[];
}

async function fetchCentralData(
	fetchFn: typeof fetch,
	report: DirectorySyncReport,
): Promise<CentralData> {
	const token = await getDirectoryToken(fetchFn);

	const periodBody = await directoryGet(fetchFn, token, "/periods/active");
	const period = periodBody.period;
	if (!period || typeof period !== "object" || Array.isArray(period)) {
		throw new DirectorySyncError(
			"Periode aktif Directory tidak ditemukan di GezyLogin; sinkronisasi dibatalkan.",
		);
	}
	const periodRecord = period as Record<string, unknown>;
	const periodId = str(periodRecord.id);
	const periodLabel =
		`${str(periodRecord.academic_year)} ${str(periodRecord.semester)}`.trim();
	report.periodLabel = periodLabel;
	const periodQuery = `period_id=${encodeURIComponent(periodId)}`;

	const subjectsBody = await directoryGet(
		fetchFn,
		token,
		"/subjects?active=0",
	);
	const classesBody = await directoryGet(
		fetchFn,
		token,
		`/classes?${periodQuery}`,
	);
	const teachersBody = await directoryGet(
		fetchFn,
		token,
		`/teachers?${periodQuery}`,
	);

	const subjects = asArray(subjectsBody.subjects);
	const classes = asArray(classesBody.classes);

	// Baris teachers adalah baris penugasan; dedupe per sub.
	const teacherByKey = new Map<string, CentralTeacher>();
	for (const row of asArray(teachersBody.teachers)) {
		const sub = str(row.sub);
		const username = str(row.username);
		const key = sub || username;
		if (!key || teacherByKey.has(key)) continue;
		teacherByKey.set(key, {
			sub,
			name: str(row.name),
			username,
			nip: str(row.nip),
			profile: null,
		});
	}
	const teachers = [...teacherByKey.values()];

	// Profil guru paralel maks 10; satu gagal tidak menggagalkan
	// semua, baris teachers tetap dipakai sebagai cadangan.
	await mapWithConcurrency(teachers, 10, async (teacher) => {
		if (!teacher.sub) return;
		try {
			const body = await directoryGet(
				fetchFn,
				token,
				`/users/${encodeURIComponent(teacher.sub)}`,
			);
			const user = asRecord(body.user);
			teacher.profile = Object.keys(user).length > 0 ? user : null;
			if (!teacher.profile) {
				report.errors.push({
					entitas: "guru",
					kunci: teacher.sub,
					pesan: "Profil guru di Directory kosong; memakai data baris teachers.",
				});
			}
		} catch (error) {
			report.errors.push({
				entitas: "guru",
				kunci: teacher.sub,
				pesan: `Profil guru gagal diambil, memakai data baris teachers: ${pesanError(error)}`,
			});
		}
	});

	// Murid per kelas paralel maks 8; profil siswa tidak diambil
	// (peran student pasti, hemat request). Satu kelas gagal
	// dicatat lalu lanjut ke kelas lain.
	const studentsPerClass = await mapWithConcurrency(classes, 8, async (kelas) => {
		const classId = str(kelas.id);
		const classCode = str(kelas.code);
		if (!classId) return [] as CentralStudent[];
		try {
			const body = await directoryGet(
				fetchFn,
				token,
				`/classes/${encodeURIComponent(classId)}/students`,
			);
			return asArray(body.students).map((row) => ({
				sub: str(row.sub),
				name: str(row.name),
				username: str(row.username),
				nis: str(row.nis),
				classCode,
			}));
		} catch (error) {
			report.counts.siswa!.gagal += 1;
			report.errors.push({
				entitas: "siswa",
				kunci: classCode || classId,
				pesan: `Daftar siswa kelas gagal diambil: ${pesanError(error)}`,
			});
			return [] as CentralStudent[];
		}
	});
	const studentByKey = new Map<string, CentralStudent>();
	for (const student of studentsPerClass.flat()) {
		const key = student.sub || student.nis || student.username;
		if (!key || studentByKey.has(key)) continue;
		studentByKey.set(key, student);
	}

	const enrollmentsBody = await directoryGet(
		fetchFn,
		token,
		`/student-enrollments?${periodQuery}`,
	);
	const assignmentsBody = await directoryGet(
		fetchFn,
		token,
		`/teacher-assignments?${periodQuery}`,
	);

	return {
		periodId,
		periodLabel,
		subjects,
		classes,
		teachers,
		students: [...studentByKey.values()],
		enrollments: asArray(enrollmentsBody.enrollments),
		assignments: asArray(assignmentsBody.assignments),
	};
}

// --- Akses Payload (slug koleksi baru belum ada di payload-types) ---

async function findAllDocs(payload: Payload, collection: string): Promise<Doc[]> {
	const result = await payload.find({
		collection: collection as never,
		pagination: false,
		depth: 0,
		overrideAccess: true,
	});
	return result.docs as unknown as Doc[];
}

async function findFirstDoc(
	payload: Payload,
	collection: string,
	sort = "createdAt",
): Promise<Doc | null> {
	const result = await payload.find({
		collection: collection as never,
		limit: 1,
		sort,
		depth: 0,
		overrideAccess: true,
	});
	return (result.docs[0] as unknown as Doc | undefined) ?? null;
}

async function createDoc(
	payload: Payload,
	collection: string,
	data: Record<string, unknown>,
): Promise<Doc> {
	const doc = await payload.create({
		collection: collection as never,
		data: data as never,
		depth: 0,
		overrideAccess: true,
	});
	return doc as unknown as Doc;
}

async function updateDoc(
	payload: Payload,
	collection: string,
	id: number,
	data: Record<string, unknown>,
): Promise<Doc> {
	const doc = await payload.update({
		collection: collection as never,
		id,
		data: data as never,
		depth: 0,
		overrideAccess: true,
	});
	return doc as unknown as Doc;
}

async function deleteDoc(
	payload: Payload,
	collection: string,
	id: number,
): Promise<void> {
	await payload.delete({
		collection: collection as never,
		id,
		overrideAccess: true,
	});
}

async function upsertSyncState(
	payload: Payload,
	data: Record<string, unknown>,
): Promise<Doc> {
	const existing = await findFirstDoc(payload, "directory-sync-state");
	if (existing) {
		return updateDoc(payload, "directory-sync-state", existing.id, data);
	}
	return createDoc(payload, "directory-sync-state", data);
}

function stateNumber(state: Doc | null, field: string): number | null {
	const value = state?.[field];
	return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function stateDateMs(state: Doc | null, field: string): number | null {
	const value = state?.[field];
	if (typeof value !== "string" && !(value instanceof Date)) return null;
	const ms = new Date(value).getTime();
	return Number.isFinite(ms) ? ms : null;
}

// --- Penerapan data pusat ke koleksi lokal ---

/**
 * Konteks satu kali sinkronisasi. Dokumen lokal dimuat sekali ke
 * peta memori; simulasi (dry-run) hanya mengubah peta itu (dengan
 * id virtual negatif untuk yang baru) tanpa menulis apa pun,
 * sedangkan sinkronisasi penuh menulis lewat Payload lalu
 * memperbarui peta agar langkah berikutnya melihat hasil terbaru.
 */
interface SyncContext {
	payload: Payload;
	dryRun: boolean;
	report: DirectorySyncReport;
	nextVirtualId: number;
	categoriesBySubjectId: Map<string, Doc>;
	categoriesByCode: Map<string, Doc>;
	classesByDirectoryId: Map<string, Doc>;
	classesByCode: Map<string, Doc>;
	usersByDirectoryId: Map<string, Doc>;
	usersByGezyUsername: Map<string, Doc>;
	usersByEmail: Map<string, Doc>;
	assignmentsByDirectoryId: Map<string, Doc>;
	existingAssignments: Doc[];
	/** sub pusat -> id pengguna lokal hasil sinkronisasi ini. */
	userIdBySub: Map<string, number>;
}

function indexDoc(map: Map<string, Doc>, key: unknown, doc: Doc): void {
	const text = str(key);
	if (text) map.set(text, doc);
}

async function loadSyncContext(
	payload: Payload,
	dryRun: boolean,
	report: DirectorySyncReport,
): Promise<SyncContext> {
	const [categories, classes, users, assignments] = await Promise.all([
		findAllDocs(payload, "course-categories"),
		findAllDocs(payload, "directory-classes"),
		findAllDocs(payload, "users"),
		findAllDocs(payload, "directory-teacher-assignments"),
	]);
	const ctx: SyncContext = {
		payload,
		dryRun,
		report,
		nextVirtualId: -1,
		categoriesBySubjectId: new Map(),
		categoriesByCode: new Map(),
		classesByDirectoryId: new Map(),
		classesByCode: new Map(),
		usersByDirectoryId: new Map(),
		usersByGezyUsername: new Map(),
		usersByEmail: new Map(),
		assignmentsByDirectoryId: new Map(),
		existingAssignments: assignments,
		userIdBySub: new Map(),
	};
	for (const doc of categories) {
		indexDoc(ctx.categoriesBySubjectId, doc.directorySubjectId, doc);
		indexDoc(ctx.categoriesByCode, doc.directoryCode, doc);
	}
	for (const doc of classes) {
		indexDoc(ctx.classesByDirectoryId, doc.directoryClassId, doc);
		indexDoc(ctx.classesByCode, doc.code, doc);
	}
	for (const doc of users) {
		indexUser(ctx, doc);
	}
	for (const doc of assignments) {
		indexDoc(ctx.assignmentsByDirectoryId, doc.directoryAssignmentId, doc);
	}
	return ctx;
}

function indexUser(ctx: SyncContext, doc: Doc): void {
	indexDoc(ctx.usersByDirectoryId, doc.directoryUserId, doc);
	indexDoc(ctx.usersByGezyUsername, doc.gezyUsername, doc);
	const email = normalizeEmail(doc.email);
	if (email) ctx.usersByEmail.set(email, doc);
}

function catatGagal(
	ctx: SyncContext,
	entitas: string,
	kunci: string,
	error: unknown,
): void {
	ctx.report.counts[entitas]!.gagal += 1;
	ctx.report.errors.push({ entitas, kunci, pesan: pesanError(error) });
}

/** Apakah dokumen lokal sudah sama dengan nilai yang diinginkan pusat. */
function sudahSama(doc: Doc, desired: Record<string, unknown>): boolean {
	for (const [field, value] of Object.entries(desired)) {
		const current = doc[field] ?? null;
		const wanted = value ?? null;
		if (field === "teacher") {
			if (relationId(current) !== wanted) return false;
		} else if (current !== wanted) {
			return false;
		}
	}
	return true;
}

async function simpanBaru(
	ctx: SyncContext,
	collection: string,
	data: Record<string, unknown>,
): Promise<Doc> {
	if (ctx.dryRun) {
		return { ...data, id: ctx.nextVirtualId-- };
	}
	const created = await createDoc(ctx.payload, collection, data);
	return { ...data, ...created };
}

async function simpanUbah(
	ctx: SyncContext,
	collection: string,
	doc: Doc,
	data: Record<string, unknown>,
): Promise<Doc> {
	if (!ctx.dryRun) {
		await updateDoc(ctx.payload, collection, doc.id, data);
	}
	Object.assign(doc, data);
	return doc;
}

async function syncSubjects(
	ctx: SyncContext,
	central: CentralData,
): Promise<void> {
	const counts = ctx.report.counts.mapel!;
	for (const subject of central.subjects) {
		const subjectId = str(subject.id);
		const code = str(subject.code);
		const kunci = code || subjectId || "(tanpa kode)";
		try {
			if (!subjectId && !code) {
				throw new DirectorySyncError("Mapel pusat tanpa id dan tanpa kode.");
			}
			// Mapel nonaktif tetap disinkron (nama diperbarui),
			// tidak dihapus dari kategori lokal.
			const desired: Record<string, unknown> = {
				name: str(subject.name) || code || `Mapel ${subjectId}`,
				directoryCode: code || null,
				directorySubjectId: subjectId || null,
			};
			const existing =
				(subjectId
					? ctx.categoriesBySubjectId.get(subjectId)
					: undefined) ??
				(code ? ctx.categoriesByCode.get(code) : undefined);
			if (!existing) {
				const created = await simpanBaru(
					ctx,
					"course-categories",
					desired,
				);
				indexDoc(ctx.categoriesBySubjectId, subjectId, created);
				indexDoc(ctx.categoriesByCode, code, created);
				counts.dibuat += 1;
			} else if (sudahSama(existing, desired)) {
				counts.dilewati += 1;
			} else {
				await simpanUbah(ctx, "course-categories", existing, desired);
				indexDoc(ctx.categoriesBySubjectId, subjectId, existing);
				indexDoc(ctx.categoriesByCode, code, existing);
				counts.diperbarui += 1;
			}
		} catch (error) {
			catatGagal(ctx, "mapel", kunci, error);
		}
	}
}

async function syncClasses(
	ctx: SyncContext,
	central: CentralData,
): Promise<void> {
	const counts = ctx.report.counts.kelas!;
	for (const kelas of central.classes) {
		const code = str(kelas.code);
		const directoryClassId = str(kelas.id) || code;
		const kunci = code || directoryClassId || "(tanpa kode)";
		try {
			if (!code) {
				throw new DirectorySyncError("Kelas pusat tanpa kode.");
			}
			const desired: Record<string, unknown> = {
				directoryClassId,
				code,
				name: str(kelas.name) || code,
				periodLabel: central.periodLabel,
				status: str(kelas.status) || "ACTIVE",
			};
			const existing =
				ctx.classesByDirectoryId.get(directoryClassId) ??
				ctx.classesByCode.get(code);
			if (!existing) {
				const created = await simpanBaru(ctx, "directory-classes", desired);
				indexDoc(ctx.classesByDirectoryId, directoryClassId, created);
				indexDoc(ctx.classesByCode, code, created);
				counts.dibuat += 1;
			} else if (sudahSama(existing, desired)) {
				counts.dilewati += 1;
			} else {
				await simpanUbah(ctx, "directory-classes", existing, desired);
				indexDoc(ctx.classesByDirectoryId, directoryClassId, existing);
				indexDoc(ctx.classesByCode, code, existing);
				counts.diperbarui += 1;
			}
		} catch (error) {
			catatGagal(ctx, "kelas", kunci, error);
		}
	}
	// Kelas yang hilang dari pusat tidak dihapus.
}

interface CentralPerson {
	entitas: "guru" | "siswa";
	sub: string;
	name: string;
	/** Calon gezyUsername: NIP untuk guru, NIS/NISN untuk murid. */
	username: string;
	email: string | null;
	role: GezyKbmRole | null;
	statusPusat: string;
	classCode?: string;
}

async function syncPerson(ctx: SyncContext, person: CentralPerson): Promise<void> {
	const counts = ctx.report.counts[person.entitas]!;
	const kunci = person.username || person.sub || person.email || "(tanpa kunci)";
	try {
		const existing =
			(person.sub ? ctx.usersByDirectoryId.get(person.sub) : undefined) ??
			(person.username
				? ctx.usersByGezyUsername.get(person.username)
				: undefined);

		if (person.statusPusat === "nonaktif") {
			// Nonaktif di pusat: tidak dibuat baru; yang sudah ada
			// hanya ditandai nonaktif, sisanya tidak disentuh.
			if (!existing) {
				counts.dilewati += 1;
				return;
			}
			if (existing.directoryStatus === "nonaktif") {
				counts.dilewati += 1;
			} else {
				await simpanUbah(ctx, "users", existing, {
					directoryStatus: "nonaktif",
				});
				counts.diperbarui += 1;
			}
			if (person.sub) ctx.userIdBySub.set(person.sub, existing.id);
			return;
		}

		if (!person.role) {
			// Peran pusat tidak dikenal GezyKBM (mis. ortu): dilewati.
			counts.dilewati += 1;
			return;
		}

		if (!existing) {
			if (!person.username && !person.email) {
				throw new DirectorySyncError(
					"Pengguna pusat tanpa username dan tanpa email.",
				);
			}
			const email =
				person.email ?? `${person.username}${PLACEHOLDER_EMAIL_DOMAIN}`;
			const emailOwner = ctx.usersByEmail.get(email);
			if (emailOwner) {
				throw new DirectorySyncError(
					`Email ${email} sudah dipakai pengguna lokal lain.`,
				);
			}
			const data: Record<string, unknown> = {
				email,
				// Kata sandi acak tak tertebak: akun hasil sinkronisasi
				// masuk lewat GezyLogin sampai admin menetapkan kata sandi.
				password: randomBase64url(32),
				firstName: person.name || person.username || email,
				role: person.role,
				directoryStatus: "aktif",
				_verified: true,
			};
			if (person.username) data.gezyUsername = person.username;
			if (person.sub) data.directoryUserId = person.sub;
			if (person.entitas === "siswa" && person.classCode) {
				data.directoryClassCode = person.classCode;
			}
			const created = await simpanBaru(ctx, "users", data);
			indexUser(ctx, created);
			if (person.sub) ctx.userIdBySub.set(person.sub, created.id);
			counts.dibuat += 1;
			return;
		}

		// Pengguna lama: peran mengikuti pusat, nama/email lokal
		// tidak ditimpa kecuali email penanda diganti email asli.
		const changes: Record<string, unknown> = {};
		if (existing.role !== person.role) changes.role = person.role;
		if (existing.directoryStatus !== "aktif") {
			changes.directoryStatus = "aktif";
		}
		if (!str(existing.gezyUsername) && person.username) {
			const usernameOwner = ctx.usersByGezyUsername.get(person.username);
			if (usernameOwner && usernameOwner.id !== existing.id) {
				throw new DirectorySyncError(
					`Username ${person.username} sudah dipakai pengguna lokal lain.`,
				);
			}
			changes.gezyUsername = person.username;
		}
		if (!str(existing.directoryUserId) && person.sub) {
			changes.directoryUserId = person.sub;
		}
		const emailLama = normalizeEmail(existing.email);
		if (
			person.email &&
			emailLama?.endsWith(PLACEHOLDER_EMAIL_DOMAIN) &&
			emailLama !== person.email
		) {
			const emailOwner = ctx.usersByEmail.get(person.email);
			if (emailOwner && emailOwner.id !== existing.id) {
				throw new DirectorySyncError(
					`Email ${person.email} sudah dipakai pengguna lokal lain.`,
				);
			}
			changes.email = person.email;
		}
		if (Object.keys(changes).length === 0) {
			counts.dilewati += 1;
		} else {
			await simpanUbah(ctx, "users", existing, changes);
			indexUser(ctx, existing);
			counts.diperbarui += 1;
		}
		if (person.sub) ctx.userIdBySub.set(person.sub, existing.id);
	} catch (error) {
		catatGagal(ctx, person.entitas, kunci, error);
	}
}

async function syncTeachers(
	ctx: SyncContext,
	central: CentralData,
): Promise<void> {
	for (const teacher of central.teachers) {
		const profile = teacher.profile;
		const identities = Array.isArray(profile?.identities)
			? (profile.identities as { type?: unknown; value?: unknown }[])
			: null;
		const roles = Array.isArray(profile?.roles)
			? profile.roles.map(String)
			: null;
		await syncPerson(ctx, {
			entitas: "guru",
			sub: str(profile?.sub) || teacher.sub,
			name: str(profile?.name) || teacher.name,
			username:
				pickIdentity(identities, "NIP") ??
				(teacher.nip || str(profile?.username) || teacher.username),
			email: normalizeEmail(pickIdentity(identities, "email")),
			// Tanpa profil (gagal diambil) baris teachers dianggap guru.
			role: roles ? mapGezyLoginRoles(roles) : "instructor",
			statusPusat: str(profile?.status).toLowerCase(),
		});
	}
}

async function syncStudents(
	ctx: SyncContext,
	central: CentralData,
): Promise<void> {
	for (const student of central.students) {
		await syncPerson(ctx, {
			entitas: "siswa",
			sub: student.sub,
			name: student.name,
			username: student.nis || student.username,
			email: null,
			role: "student",
			statusPusat: "aktif",
			classCode: student.classCode,
		});
	}
}

async function syncEnrollments(
	ctx: SyncContext,
	central: CentralData,
): Promise<void> {
	const counts = ctx.report.counts.enrolmen!;
	const classCodeById = new Map<string, string>();
	for (const kelas of central.classes) {
		const id = str(kelas.id);
		if (id) classCodeById.set(id, str(kelas.code));
	}
	const aktif = central.enrollments.filter((row) => !str(row.left_at));
	const keluar = central.enrollments.filter((row) => str(row.left_at));
	const siswaAktif = new Set(aktif.map((row) => str(row.student_user_id)));

	// Enrolmen aktif lebih dulu; yang sudah keluar hanya
	// mengosongkan kode kelas bila murid tidak punya enrolmen
	// aktif lain pada periode ini.
	for (const row of aktif) {
		const studentSub = str(row.student_user_id);
		const classCode = classCodeById.get(str(row.class_id)) ?? "";
		const kunci = studentSub || str(row.id) || "(tanpa kunci)";
		try {
			if (!classCode) {
				throw new DirectorySyncError(
					"Kelas enrolmen tidak ditemukan pada daftar kelas pusat.",
				);
			}
			const user = ctx.usersByDirectoryId.get(studentSub);
			if (!user) {
				throw new DirectorySyncError(
					"Siswa enrolmen tidak ditemukan di GezyKBM.",
				);
			}
			if (str(user.directoryClassCode) === classCode) {
				counts.dilewati += 1;
			} else {
				await simpanUbah(ctx, "users", user, {
					directoryClassCode: classCode,
				});
				counts.diperbarui += 1;
			}
		} catch (error) {
			catatGagal(ctx, "enrolmen", kunci, error);
		}
	}

	for (const row of keluar) {
		const studentSub = str(row.student_user_id);
		const kunci = studentSub || str(row.id) || "(tanpa kunci)";
		try {
			if (siswaAktif.has(studentSub)) {
				counts.dilewati += 1;
				continue;
			}
			const user = ctx.usersByDirectoryId.get(studentSub);
			if (!user || !str(user.directoryClassCode)) {
				counts.dilewati += 1;
				continue;
			}
			await simpanUbah(ctx, "users", user, { directoryClassCode: null });
			counts.diperbarui += 1;
		} catch (error) {
			catatGagal(ctx, "enrolmen", kunci, error);
		}
	}
}

async function syncAssignments(
	ctx: SyncContext,
	central: CentralData,
): Promise<void> {
	const counts = ctx.report.counts.penugasan!;
	const terlihat = new Set<string>();

	for (const row of central.assignments) {
		const teacherSub = str(row.teacher_user_id);
		const subjectCode = strOrNull(row.subject_code);
		const classCode = strOrNull(row.class_code);
		const directoryAssignmentId =
			str(row.id) ||
			`${teacherSub}|${subjectCode ?? ""}|${classCode ?? ""}|${central.periodLabel}`;
		// Baris yang gagal diproses tetap dianggap terlihat agar
		// tidak ikut terhapus pada langkah pembersihan di bawah.
		terlihat.add(directoryAssignmentId);
		try {
			const teacherId =
				ctx.userIdBySub.get(teacherSub) ??
				ctx.usersByDirectoryId.get(teacherSub)?.id;
			if (teacherId === undefined) {
				throw new DirectorySyncError(
					"Guru penugasan tidak ditemukan di GezyKBM.",
				);
			}
			const desired: Record<string, unknown> = {
				directoryAssignmentId,
				teacher: teacherId,
				subjectCode,
				classCode,
				periodLabel: central.periodLabel,
			};
			const existing = ctx.assignmentsByDirectoryId.get(directoryAssignmentId);
			if (!existing) {
				const created = await simpanBaru(
					ctx,
					"directory-teacher-assignments",
					desired,
				);
				indexDoc(ctx.assignmentsByDirectoryId, directoryAssignmentId, created);
				counts.dibuat += 1;
			} else if (sudahSama(existing, desired)) {
				counts.dilewati += 1;
			} else {
				await simpanUbah(
					ctx,
					"directory-teacher-assignments",
					existing,
					desired,
				);
				counts.diperbarui += 1;
			}
		} catch (error) {
			catatGagal(ctx, "penugasan", directoryAssignmentId, error);
		}
	}

	// Penugasan periode ini yang hilang dari pusat dihapus.
	// Simulasi tidak menghapus, tetapi tetap menghitungnya sebagai
	// diperbarui agar perkiraan dampaknya terlihat.
	for (const existing of ctx.existingAssignments) {
		if (str(existing.periodLabel) !== central.periodLabel) continue;
		const directoryAssignmentId = str(existing.directoryAssignmentId);
		if (terlihat.has(directoryAssignmentId)) continue;
		try {
			if (!ctx.dryRun) {
				await deleteDoc(
					ctx.payload,
					"directory-teacher-assignments",
					existing.id,
				);
			}
			ctx.assignmentsByDirectoryId.delete(directoryAssignmentId);
			counts.diperbarui += 1;
		} catch (error) {
			catatGagal(ctx, "penugasan", directoryAssignmentId, error);
		}
	}
}

// --- Sinkronisasi penuh / simulasi ---

let syncBerjalan = false;

// Kemajuan sinkronisasi yang sedang berjalan, untuk bilah kemajuan
// di halaman admin. Persen per tahap, bukan per baris.
let syncProgress: { phase: string; percent: number } | null = null;

export function getDirectorySyncProgress(): {
	running: boolean;
	phase: string | null;
	percent: number;
} {
	return {
		running: syncBerjalan,
		phase: syncProgress?.phase ?? null,
		percent: syncProgress?.percent ?? 0,
	};
}

function laporanBaru(dryRun: boolean): DirectorySyncReport {
	const counts: Record<string, DirectorySyncCounts> = {};
	for (const entitas of ENTITAS) {
		counts[entitas] = { dibuat: 0, diperbarui: 0, dilewati: 0, gagal: 0 };
	}
	return { counts, errors: [], periodLabel: "", dryRun };
}

async function catatHasilSync(args: {
	payload: Payload;
	trigger: string;
	report: DirectorySyncReport;
	startedAt: Date;
	statusRun: "selesai" | "sebagian" | "gagal";
	statusState: "berhasil" | "sebagian" | "gagal";
	message: string;
}): Promise<void> {
	await createDoc(args.payload, "directory-sync-runs", {
		trigger: args.trigger,
		mode: "penuh",
		status: args.statusRun,
		counts: args.report.counts,
		errors: args.report.errors,
		message: args.message,
		startedAt: args.startedAt.toISOString(),
		finishedAt: new Date().toISOString(),
	});
	const stateLama = await findFirstDoc(args.payload, "directory-sync-state");
	const data: Record<string, unknown> = {
		lastSyncedAt: new Date().toISOString(),
		status: args.statusState,
		failedRows: countFailedRows(args.report),
		message: args.message,
		lastTrigger: args.trigger,
	};
	// Gerbang otomatis: sinkronisasi manual penuh pertama yang
	// tidak gagal membuka jalan bagi sinkronisasi otomatis.
	if (
		args.trigger === "manual" &&
		args.statusState !== "gagal" &&
		!stateLama?.initialManualSyncAt
	) {
		data.initialManualSyncAt = new Date().toISOString();
	}
	if (stateLama) {
		await updateDoc(args.payload, "directory-sync-state", stateLama.id, data);
	} else {
		await createDoc(args.payload, "directory-sync-state", data);
	}
}

/**
 * Jalankan sinkronisasi Directory. dryRun=true adalah simulasi:
 * data pusat tetap diambil dan dihitung, tetapi tidak ada tulisan
 * apa pun (termasuk riwayat dan state). Maksimal satu sinkronisasi
 * berjalan pada satu waktu.
 */
export function isDirectorySyncRunning(): boolean {
	return syncBerjalan;
}

export async function runDirectorySync(args: {
	payload: Payload;
	dryRun?: boolean;
	trigger?: string;
	fetchFn?: typeof fetch;
}): Promise<DirectorySyncReport> {
	if (syncBerjalan) throw new DirectorySyncError(PESAN_SEDANG_BERJALAN);
	syncBerjalan = true;
	const dryRun = args.dryRun ?? false;
	const trigger = args.trigger ?? "manual";
	const fetchFn = args.fetchFn ?? fetch;
	const startedAt = new Date();
	const report = laporanBaru(dryRun);
	try {
		syncProgress = { phase: "Mengambil data dari GezyLogin", percent: 10 };
		const central = await fetchCentralData(fetchFn, report);
		const ctx = await loadSyncContext(args.payload, dryRun, report);
		syncProgress = { phase: "Menyinkronkan mata pelajaran", percent: 20 };
		await syncSubjects(ctx, central);
		syncProgress = { phase: "Menyinkronkan kelas", percent: 30 };
		await syncClasses(ctx, central);
		syncProgress = { phase: "Menyinkronkan guru", percent: 45 };
		await syncTeachers(ctx, central);
		syncProgress = { phase: "Menyinkronkan siswa", percent: 75 };
		await syncStudents(ctx, central);
		syncProgress = { phase: "Menyinkronkan enrolmen kelas", percent: 85 };
		await syncEnrollments(ctx, central);
		syncProgress = { phase: "Menyinkronkan penugasan guru", percent: 95 };
		await syncAssignments(ctx, central);

		if (!dryRun) {
			const sebagian = countFailedRows(report) > 0;
			await catatHasilSync({
				payload: args.payload,
				trigger,
				report,
				startedAt,
				statusRun: sebagian ? "sebagian" : "selesai",
				statusState: sebagian ? "sebagian" : "berhasil",
				message: ringkasanLaporan(report),
			});
		}
		return report;
	} catch (error) {
		if (!dryRun) {
			// Kegagalan total tetap dicatat agar halaman admin dan
			// gerbang otomatis melihatnya; error pencatatan tidak
			// boleh menutupi error aslinya.
			try {
				await catatHasilSync({
					payload: args.payload,
					trigger,
					report,
					startedAt,
					statusRun: "gagal",
					statusState: "gagal",
					message: `Sinkronisasi Directory gagal: ${pesanError(error)}`,
				});
			} catch {
				// abaikan, error asli diteruskan di bawah
			}
		}
		throw error;
	} finally {
		syncBerjalan = false;
		syncProgress = null;
	}
}

/** Keadaan sinkronisasi untuk halaman admin. */
export async function getDirectorySyncStatus(args: {
	payload: Payload;
}): Promise<{
	configured: boolean;
	state: object | null;
	runs: object[];
}> {
	const [state, runsResult] = await Promise.all([
		findFirstDoc(args.payload, "directory-sync-state"),
		args.payload.find({
			collection: "directory-sync-runs" as never,
			limit: 10,
			sort: "-createdAt",
			depth: 0,
			overrideAccess: true,
		}),
	]);
	return {
		configured: Boolean(getSsoConfig().clientSecret),
		state: state ?? null,
		runs: runsResult.docs as unknown as object[],
	};
}

/** Nyalakan/matikan sinkronisasi otomatis (upsert state). */
export async function setDirectoryAutoEnabled(args: {
	payload: Payload;
	enabled: boolean;
}): Promise<void> {
	await upsertSyncState(args.payload, { autoEnabled: args.enabled });
}

// --- Cek versi + sinkronisasi otomatis ---

async function laporkanStatusKePusat(args: {
	fetchFn: typeof fetch;
	version: number;
	status: string;
	failedRows: number;
	message: string;
	durationMs: number;
	trigger: string;
}): Promise<void> {
	// Best-effort: kegagalan melapor tidak menggagalkan apa pun.
	try {
		const token = await getDirectoryToken(args.fetchFn, TIMEOUT_CEK_MS);
		const config = getSsoConfig();
		await args.fetchFn(`${config.baseUrl}${DIRECTORY_PATH}/sync-status`, {
			method: "POST",
			headers: {
				"content-type": "application/json",
				authorization: `Bearer ${token}`,
			},
			body: JSON.stringify({
				version: args.version,
				status: args.status,
				failed_rows: args.failedRows,
				message: args.message.slice(0, 500),
				duration_ms: Math.max(0, Math.round(args.durationMs)),
				trigger: args.trigger,
			}),
			signal: AbortSignal.timeout(TIMEOUT_CEK_MS),
		});
	} catch {
		// abaikan
	}
}

let cekOtomatisBerjalan = false;

/**
 * Cek versi Directory pusat lalu sinkronkan bila perlu, mengikuti
 * pola GezyTeach: gerbang sinkronisasi manual awal, saklar
 * otomatis admin, jeda minimum antar sinkronisasi otomatis, versi
 * lokal hanya maju bila sinkronisasi berhasil penuh, dan laporan
 * status ke pusat secara best-effort.
 */
export async function checkAndAutoSync(args: {
	payload: Payload;
	trigger: string;
	force?: boolean;
	fetchFn?: typeof fetch;
}): Promise<{ outcome: string; message: string }> {
	if (!envVars.GEZYLOGIN_AUTO_SYNC.enabled) {
		return {
			outcome: "mati",
			message:
				"Sinkronisasi otomatis Directory dimatikan lewat GEZYLOGIN_AUTO_SYNC.",
		};
	}
	if (cekOtomatisBerjalan || syncBerjalan) {
		return { outcome: "sudah-berjalan", message: PESAN_SEDANG_BERJALAN };
	}
	cekOtomatisBerjalan = true;
	const fetchFn = args.fetchFn ?? fetch;
	const mulaiMs = Date.now();
	try {
		const state = await findFirstDoc(args.payload, "directory-sync-state");
		const lastVersion = stateNumber(state, "lastVersion");

		let centralVersion: number;
		try {
			const token = await getDirectoryToken(fetchFn, TIMEOUT_CEK_MS);
			const body = await directoryGet(
				fetchFn,
				token,
				"/version",
				TIMEOUT_CEK_MS,
			);
			const parsed = parseDirectoryVersion(body);
			if (parsed === null) {
				throw new DirectorySyncError(
					"Respons versi Directory tidak berisi nomor versi yang sah.",
				);
			}
			centralVersion = parsed;
		} catch (error) {
			const message = `Cek versi Directory gagal: ${pesanError(error)}`;
			await upsertSyncState(args.payload, {
				lastCheckedAt: new Date().toISOString(),
				status: "gagal",
				message,
				lastTrigger: args.trigger,
			}).catch(() => undefined);
			await laporkanStatusKePusat({
				fetchFn,
				version:
					stateNumber(state, "centralVersion") ?? lastVersion ?? 0,
				status: "gagal",
				failedRows: stateNumber(state, "failedRows") ?? 0,
				message,
				durationMs: Date.now() - mulaiMs,
				trigger: args.trigger,
			});
			return { outcome: "gagal-cek", message };
		}

		const keputusan = decideAutoSync({
			gatePassed: Boolean(state?.initialManualSyncAt),
			// Belum ada state berarti saklar belum pernah dimatikan.
			autoEnabled: state?.autoEnabled !== false,
			force: args.force,
			centralVersion,
			lastVersion,
		});
		const checkedAt = new Date().toISOString();

		if (keputusan === "menunggu") {
			const message =
				"Menunggu sinkronisasi manual awal dari halaman admin sebelum sinkronisasi otomatis berjalan.";
			const sudahDilaporkan =
				stateNumber(state, "waitingReportedVersion") === centralVersion;
			await upsertSyncState(args.payload, {
				lastCheckedAt: checkedAt,
				centralVersion,
				status: "menunggu",
				message,
				lastTrigger: args.trigger,
				waitingReportedVersion: centralVersion,
			});
			if (!sudahDilaporkan) {
				await laporkanStatusKePusat({
					fetchFn,
					version: centralVersion,
					status: "menunggu",
					failedRows: 0,
					message,
					durationMs: Date.now() - mulaiMs,
					trigger: args.trigger,
				});
			}
			return { outcome: "menunggu", message };
		}

		if (keputusan === "manual") {
			const message =
				"Sinkronisasi otomatis dimatikan admin; jalankan sinkronisasi manual dari halaman admin.";
			await upsertSyncState(args.payload, {
				lastCheckedAt: checkedAt,
				centralVersion,
				message,
				lastTrigger: args.trigger,
			});
			return { outcome: "manual", message };
		}

		if (keputusan === "mutakhir") {
			const message = `Data Directory sudah mutakhir (versi ${centralVersion}).`;
			await upsertSyncState(args.payload, {
				lastCheckedAt: checkedAt,
				centralVersion,
				message,
				lastTrigger: args.trigger,
			});
			return { outcome: "mutakhir", message };
		}

		// keputusan === "terapkan": jeda minimum antar sinkronisasi
		// otomatis agar ketukan beruntun tidak membebani pusat.
		const lastSyncedMs = stateDateMs(state, "lastSyncedAt");
		if (
			!args.force &&
			args.trigger !== "manual" &&
			lastSyncedMs !== null &&
			Date.now() - lastSyncedMs < JEDA_MINIMUM_MS
		) {
			const message =
				"Sinkronisasi otomatis ditunda: jeda minimum 30 detik antar sinkronisasi belum lewat.";
			await upsertSyncState(args.payload, {
				lastCheckedAt: checkedAt,
				centralVersion,
				message,
				lastTrigger: args.trigger,
			});
			return { outcome: "jeda", message };
		}

		try {
			const report = await runDirectorySync({
				payload: args.payload,
				trigger: args.trigger,
				fetchFn,
			});
			const failedRows = countFailedRows(report);
			const status = failedRows === 0 ? "berhasil" : "sebagian";
			const message = ringkasanLaporan(report);
			const data: Record<string, unknown> = {
				lastCheckedAt: checkedAt,
				centralVersion,
				status,
				failedRows,
				message,
				lastTrigger: args.trigger,
			};
			// Versi lokal hanya maju bila tidak ada baris gagal,
			// agar kegagalan sebagian dicoba lagi pada cek berikut.
			if (status === "berhasil") data.lastVersion = centralVersion;
			await upsertSyncState(args.payload, data);
			await laporkanStatusKePusat({
				fetchFn,
				version: centralVersion,
				status,
				failedRows,
				message,
				durationMs: Date.now() - mulaiMs,
				trigger: args.trigger,
			});
			return { outcome: status, message };
		} catch (error) {
			if (
				error instanceof DirectorySyncError &&
				error.message === PESAN_SEDANG_BERJALAN
			) {
				return { outcome: "sudah-berjalan", message: PESAN_SEDANG_BERJALAN };
			}
			const message = `Sinkronisasi Directory gagal: ${pesanError(error)}`;
			await upsertSyncState(args.payload, {
				lastCheckedAt: checkedAt,
				centralVersion,
				status: "gagal",
				message,
				lastTrigger: args.trigger,
			}).catch(() => undefined);
			await laporkanStatusKePusat({
				fetchFn,
				version: centralVersion,
				status: "gagal",
				failedRows: stateNumber(state, "failedRows") ?? 0,
				message,
				durationMs: Date.now() - mulaiMs,
				trigger: args.trigger,
			});
			return { outcome: "gagal", message };
		}
	} finally {
		cekOtomatisBerjalan = false;
	}
}

// --- Penjadwal otomatis ---

let penjadwalDimulai = false;

function tanpaMenahanProses(timer: unknown): void {
	if (
		timer &&
		typeof timer === "object" &&
		"unref" in timer &&
		typeof (timer as { unref: unknown }).unref === "function"
	) {
		(timer as { unref: () => void }).unref();
	}
}

/** Milidetik menuju pukul 01.00 WIB (UTC+7) berikutnya. */
function msMenujuJamSatuWib(now: number = Date.now()): number {
	const wib = new Date(now + 7 * 60 * 60 * 1000);
	const target = Date.UTC(
		wib.getUTCFullYear(),
		wib.getUTCMonth(),
		wib.getUTCDate(),
		1,
		0,
		0,
	);
	const selisih = target - wib.getTime();
	return selisih > 0 ? selisih : selisih + 24 * 60 * 60 * 1000;
}

/**
 * Mulai penjadwal sinkronisasi otomatis (sekali saja): cek 45
 * detik sesudah mulai, tiap 15 menit, dan paksa harian pukul
 * 01.00 WIB. Mati bila GEZYLOGIN_AUTO_SYNC dimatikan atau saat tes.
 */
export function startDirectoryAutoSyncScheduler(args: {
	payload: Payload;
}): void {
	if (penjadwalDimulai) return;
	if (!envVars.GEZYLOGIN_AUTO_SYNC.enabled) return;
	if (process.env.NODE_ENV === "test") return;
	penjadwalDimulai = true;

	const jalankan = (trigger: string, force = false) => {
		checkAndAutoSync({ payload: args.payload, trigger, force }).catch(
			(error) => {
				console.error(
					`[GezyKBM] Sinkronisasi otomatis Directory (${trigger}) gagal: ${pesanError(error)}`,
				);
			},
		);
	};

	tanpaMenahanProses(setTimeout(() => jalankan("mulai"), 45_000));
	tanpaMenahanProses(
		setInterval(() => jalankan("berkala"), 15 * 60 * 1000),
	);

	const jadwalkanHarian = () => {
		tanpaMenahanProses(
			setTimeout(() => {
				jalankan("harian", true);
				jadwalkanHarian();
			}, msMenujuJamSatuWib()),
		);
	};
	jadwalkanHarian();
}
