import type { CollectionConfig } from "payload";

// Koleksi benih sinkronisasi Directory GezyLogin (satu arah, pusat
// menang). Data ini cermin data master pusat, bukan data operasional
// GezyKBM: kelas master dan penugasan guru disimpan sebagai benih
// pengelompokan, riwayat/state untuk halaman admin + otomatis.

const adminOnly = {
	read: ({ req }: { req: { user?: { role?: string | null } | null } }) =>
		req.user?.role === "admin",
	create: ({ req }: { req: { user?: { role?: string | null } | null } }) =>
		req.user?.role === "admin",
	update: ({ req }: { req: { user?: { role?: string | null } | null } }) =>
		req.user?.role === "admin",
	delete: ({ req }: { req: { user?: { role?: string | null } | null } }) =>
		req.user?.role === "admin",
};

export const DirectoryClasses = {
	slug: "directory-classes" as const,
	labels: { singular: "Kelas Directory", plural: "Kelas Directory" },
	access: adminOnly,
	fields: [
		{
			name: "directoryClassId",
			type: "text",
			required: true,
			unique: true,
			index: true,
			label: "ID Kelas Directory",
		},
		{ name: "code", type: "text", required: true, index: true, label: "Kode" },
		{ name: "name", type: "text", required: true, label: "Nama" },
		{ name: "periodLabel", type: "text", label: "Periode" },
		{ name: "status", type: "text", defaultValue: "ACTIVE", label: "Status" },
	],
} as const satisfies CollectionConfig;

export const DirectoryTeacherAssignments = {
	slug: "directory-teacher-assignments" as const,
	labels: {
		singular: "Penugasan Guru Directory",
		plural: "Penugasan Guru Directory",
	},
	access: adminOnly,
	fields: [
		{
			name: "directoryAssignmentId",
			type: "text",
			required: true,
			unique: true,
			index: true,
			label: "ID Penugasan Directory",
		},
		{
			name: "teacher",
			type: "relationship",
			relationTo: "users",
			required: true,
			label: "Guru",
		},
		{ name: "subjectCode", type: "text", index: true, label: "Kode Mapel" },
		{ name: "classCode", type: "text", index: true, label: "Kode Kelas" },
		{ name: "periodLabel", type: "text", index: true, label: "Periode" },
	],
} as const satisfies CollectionConfig;

export const DirectorySyncRuns = {
	slug: "directory-sync-runs" as const,
	labels: {
		singular: "Riwayat Sinkronisasi Directory",
		plural: "Riwayat Sinkronisasi Directory",
	},
	access: adminOnly,
	fields: [
		{ name: "trigger", type: "text", required: true, label: "Pemicu" },
		{
			name: "mode",
			type: "select",
			required: true,
			defaultValue: "penuh",
			options: [
				{ label: "Simulasi", value: "simulasi" },
				{ label: "Penuh", value: "penuh" },
			],
			label: "Mode",
		},
		{ name: "status", type: "text", required: true, label: "Status" },
		{ name: "counts", type: "json", label: "Hitungan" },
		{ name: "errors", type: "json", label: "Error" },
		{ name: "message", type: "textarea", label: "Pesan" },
		{ name: "startedAt", type: "date", label: "Mulai" },
		{ name: "finishedAt", type: "date", label: "Selesai" },
	],
} as const satisfies CollectionConfig;

export const DirectorySyncState = {
	slug: "directory-sync-state" as const,
	labels: {
		singular: "Keadaan Sinkronisasi Directory",
		plural: "Keadaan Sinkronisasi Directory",
	},
	access: adminOnly,
	fields: [
		{ name: "lastVersion", type: "number", label: "Versi Terakhir Tersinkron" },
		{ name: "centralVersion", type: "number", label: "Versi Pusat Terakhir" },
		{ name: "lastCheckedAt", type: "date", label: "Cek Terakhir" },
		{ name: "lastSyncedAt", type: "date", label: "Sinkron Terakhir" },
		{ name: "status", type: "text", label: "Status" },
		{ name: "failedRows", type: "number", defaultValue: 0, label: "Baris Gagal" },
		{
			name: "autoEnabled",
			type: "checkbox",
			defaultValue: true,
			label: "Sinkronisasi Otomatis",
		},
		{ name: "message", type: "textarea", label: "Pesan" },
		{ name: "lastTrigger", type: "text", label: "Pemicu Terakhir" },
		{
			name: "initialManualSyncAt",
			type: "date",
			label: "Sinkronisasi Manual Awal",
		},
		{
			name: "waitingReportedVersion",
			type: "number",
			label: "Versi Menunggu Terlapor",
		},
	],
} as const satisfies CollectionConfig;
