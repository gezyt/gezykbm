import {
	Alert,
	Badge,
	Box,
	Button,
	Group,
	Paper,
	Progress,
	Stack,
	Switch,
	Table,
	Text,
	Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useEffect, useState } from "react";
import { useRevalidator } from "react-router";
import { DefaultErrorBoundary } from "app/components/default-error-boundary";
import {
	createActionMap,
	typeCreateActionRpc,
} from "app/utils/router/action-utils";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import { formatDateTimeForDisplay } from "app/utils/date-utils";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import {
	DirectorySyncError,
	getDirectorySyncProgress,
	getDirectorySyncStatus,
	isDirectorySyncRunning,
	runDirectorySync,
	setDirectoryAutoEnabled,
	type DirectorySyncReport,
} from "@paideia/paideia-backend";
import { z } from "zod";
import {
	badRequest,
	ForbiddenResponse,
	forbidden,
	InternalServerErrorResponse,
	ok,
	StatusCode,
	unauthorized,
} from "app/utils/router/responses";
import type { Route } from "./+types/sinkronisasi";

enum Action {
	Simulasi = "simulasi",
	Sinkronisasi = "sinkronisasi",
	Otomatis = "otomatis",
}

// Keadaan sinkronisasi (koleksi directory-sync-state) sebagaimana
// ditampilkan; backend mengembalikan dokumen mentah, jadi loader
// menormalkannya menjadi bentuk tetap yang aman diserialkan.
interface KeadaanSinkronisasi {
	status: string | null;
	lastVersion: number | null;
	centralVersion: number | null;
	lastCheckedAt: string | null;
	lastSyncedAt: string | null;
	failedRows: number;
	autoEnabled: boolean;
	message: string | null;
	lastTrigger: string | null;
	initialManualSyncAt: string | null;
}

interface RiwayatSinkronisasi {
	id: string;
	trigger: string;
	mode: string;
	status: string;
	message: string | null;
	startedAt: string | null;
	finishedAt: string | null;
	createdAt: string | null;
}

type HasilSinkronisasi =
	| { success: true; report: DirectorySyncReport; status: number }
	| { success: true; started: boolean; status: number }
	| { success: false; error: string; status: number };

function teksAtauNull(value: unknown): string | null {
	return typeof value === "string" && value !== "" ? value : null;
}

function angkaAtauNull(value: unknown): number | null {
	return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function normalkanKeadaan(state: object | null): KeadaanSinkronisasi | null {
	if (!state) return null;
	const doc = state as Record<string, unknown>;
	return {
		status: teksAtauNull(doc.status),
		lastVersion: angkaAtauNull(doc.lastVersion),
		centralVersion: angkaAtauNull(doc.centralVersion),
		lastCheckedAt: teksAtauNull(doc.lastCheckedAt),
		lastSyncedAt: teksAtauNull(doc.lastSyncedAt),
		failedRows: angkaAtauNull(doc.failedRows) ?? 0,
		// Belum pernah dimatikan berarti otomatis menyala (bawaan).
		autoEnabled: doc.autoEnabled !== false,
		message: teksAtauNull(doc.message),
		lastTrigger: teksAtauNull(doc.lastTrigger),
		initialManualSyncAt: teksAtauNull(doc.initialManualSyncAt),
	};
}

function normalkanRiwayat(runs: object[]): RiwayatSinkronisasi[] {
	return runs.map((run, index) => {
		const doc = run as Record<string, unknown>;
		return {
			id: String(doc.id ?? index),
			trigger: teksAtauNull(doc.trigger) ?? "-",
			mode: teksAtauNull(doc.mode) ?? "penuh",
			status: teksAtauNull(doc.status) ?? "-",
			message: teksAtauNull(doc.message),
			startedAt: teksAtauNull(doc.startedAt),
			finishedAt: teksAtauNull(doc.finishedAt),
			createdAt: teksAtauNull(doc.createdAt),
		};
	});
}

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loader = createRouteLoader()(async ({ context }) => {
	const { payload, envVars } = context.get(globalContextKey);
	const userSession = context.get(userContextKey);

	if (!userSession?.isAuthenticated) {
		throw new ForbiddenResponse("Unauthorized");
	}
	const currentUser =
		userSession.effectiveUser ?? userSession.authenticatedUser;
	if (!currentUser || currentUser.role !== "admin") {
		throw new ForbiddenResponse("Hanya admin yang dapat mengakses area ini");
	}

	let statusSinkronisasi: Awaited<ReturnType<typeof getDirectorySyncStatus>>;
	try {
		statusSinkronisasi = await getDirectorySyncStatus({ payload });
	} catch (error) {
		throw new InternalServerErrorResponse(
			`Gagal mengambil keadaan sinkronisasi Directory: ${
				error instanceof Error ? error.message : String(error)
			}`,
		);
	}

	return {
		configured: statusSinkronisasi.configured,
		autoSyncEnvEnabled: envVars.GEZYLOGIN_AUTO_SYNC.enabled,
		state: normalkanKeadaan(statusSinkronisasi.state),
		runs: normalkanRiwayat(statusSinkronisasi.runs),
		progress: getDirectorySyncProgress(),
	};
});

const createActionRpc = typeCreateActionRpc<Route.ActionArgs>({
	route: "/admin/sinkronisasi",
});

// Penjaga admin bersama untuk semua action di halaman ini:
// mengembalikan respons penolakan, atau null bila admin.
function cekAdmin(userSessionMentah: unknown) {
	const userSession = userSessionMentah as {
		isAuthenticated?: boolean;
		effectiveUser?: { role?: string | null } | null;
		authenticatedUser?: { role?: string | null } | null;
	} | null;
	if (!userSession?.isAuthenticated) {
		return unauthorized({ success: false, error: "Unauthorized" });
	}
	const currentUser =
		userSession.effectiveUser ?? userSession.authenticatedUser;
	if (!currentUser) {
		return unauthorized({ success: false, error: "Unauthorized" });
	}
	if (currentUser.role !== "admin") {
		return forbidden({
			success: false,
			error: "Hanya admin yang dapat mengakses area ini",
		});
	}
	return null;
}

async function jalankanSinkronisasi(args: {
	payload: Parameters<typeof runDirectorySync>[0]["payload"];
	dryRun: boolean;
}) {
	if (!args.dryRun) {
		// Sinkron penuh berjalan di latar: menulis ratusan baris
		// melewati batas timeout Cloudflare (524) bila ditunggu di
		// dalam request. Hasilnya tercatat di riwayat halaman ini.
		if (isDirectorySyncRunning()) {
			return ok({ success: true, started: false });
		}
		void runDirectorySync({
			payload: args.payload,
			dryRun: false,
			trigger: "manual",
		}).catch((error) => {
			console.error("Sinkronisasi Directory manual gagal:", error);
		});
		return ok({ success: true, started: true });
	}
	try {
		const report = await runDirectorySync({
			payload: args.payload,
			dryRun: args.dryRun,
			trigger: "manual",
		});
		return ok({ success: true, report });
	} catch (error) {
		const pesan =
			error instanceof DirectorySyncError || error instanceof Error
				? error.message
				: String(error);
		return badRequest({ success: false, error: pesan });
	}
}

const simulasiRpc = createActionRpc({
	formDataSchema: z.object({}),
	method: "POST",
	action: Action.Simulasi,
});

const simulasiAction = simulasiRpc.createAction(async ({ context }) => {
	const { payload } = context.get(globalContextKey);
	const ditolak = cekAdmin(context.get(userContextKey));
	if (ditolak) return ditolak;
	return jalankanSinkronisasi({ payload, dryRun: true });
});

const useSimulasi = simulasiRpc.createHook<typeof simulasiAction>();

const sinkronisasiRpc = createActionRpc({
	formDataSchema: z.object({}),
	method: "POST",
	action: Action.Sinkronisasi,
});

const sinkronisasiAction = sinkronisasiRpc.createAction(async ({ context }) => {
	const { payload } = context.get(globalContextKey);
	const ditolak = cekAdmin(context.get(userContextKey));
	if (ditolak) return ditolak;
	return jalankanSinkronisasi({ payload, dryRun: false });
});

const useSinkronisasi = sinkronisasiRpc.createHook<typeof sinkronisasiAction>();

const otomatisRpc = createActionRpc({
	formDataSchema: z.object({
		enabled: z.boolean(),
	}),
	method: "POST",
	action: Action.Otomatis,
});

const otomatisAction = otomatisRpc.createAction(
	async ({ context, formData }) => {
		const { payload } = context.get(globalContextKey);
		const ditolak = cekAdmin(context.get(userContextKey));
		if (ditolak) return ditolak;

		try {
			await setDirectoryAutoEnabled({
				payload,
				enabled: formData.enabled,
			});
		} catch (error) {
			return badRequest({
				success: false,
				error: error instanceof Error ? error.message : String(error),
			});
		}

		return ok({ success: true, autoEnabled: formData.enabled });
	},
);

const useOtomatis = otomatisRpc.createHook<typeof otomatisAction>();

const [action] = createActionMap({
	[Action.Simulasi]: simulasiAction,
	[Action.Sinkronisasi]: sinkronisasiAction,
	[Action.Otomatis]: otomatisAction,
});

export { action };

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
	const actionData = await serverAction();

	if (actionData?.status === StatusCode.Ok) {
		if ("report" in actionData && actionData.report) {
			const report = actionData.report as DirectorySyncReport;
			const totalGagal = Object.values(report.counts).reduce(
				(sum, counts) => sum + counts.gagal,
				0,
			);
			notifications.show({
				title: report.dryRun
					? "Simulasi sinkronisasi selesai"
					: "Sinkronisasi Directory selesai",
				message: `Periode ${report.periodLabel}${
					totalGagal > 0
						? `, ${totalGagal} baris gagal — lihat rincian di halaman ini.`
						: ", tanpa baris gagal."
				}`,
				color: totalGagal > 0 ? "yellow" : "green",
			});
		} else if ("started" in actionData) {
			notifications.show({
				title: actionData.started
					? "Sinkronisasi Directory dimulai"
					: "Sinkronisasi Directory sudah berjalan",
				message:
					"Proses berjalan di latar server. Muat ulang halaman ini beberapa menit lagi untuk melihat riwayat hasilnya.",
				color: "blue",
			});
		} else if ("autoEnabled" in actionData) {
			notifications.show({
				title: actionData.autoEnabled
					? "Sinkronisasi otomatis dinyalakan"
					: "Sinkronisasi otomatis dimatikan",
				message: actionData.autoEnabled
					? "Data master akan mengikuti GezyLogin secara otomatis."
					: "Data master hanya berubah lewat sinkronisasi manual.",
				color: "green",
			});
		}
	} else if (
		actionData?.status === StatusCode.BadRequest ||
		actionData?.status === StatusCode.Unauthorized ||
		actionData?.status === StatusCode.Forbidden
	) {
		notifications.show({
			title: "Sinkronisasi Directory gagal",
			message: actionData?.error || "Terjadi kesalahan yang tidak diketahui",
			color: "red",
		});
	}

	return actionData;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
	return <DefaultErrorBoundary error={error} />;
}

const LABEL_ENTITAS: Record<string, string> = {
	mapel: "Mata pelajaran",
	kelas: "Kelas",
	guru: "Guru",
	siswa: "Siswa",
	enrolmen: "Enrolmen kelas",
	penugasan: "Penugasan guru",
};

const URUTAN_ENTITAS = [
	"mapel",
	"kelas",
	"guru",
	"siswa",
	"enrolmen",
	"penugasan",
];

const LABEL_PEMICU: Record<string, string> = {
	manual: "Manual",
	ketukan: "Ketukan pusat",
	berkala: "Berkala (15 menit)",
	harian: "Harian 01.00 WIB",
	mulai: "Saat server mulai",
};

function lencanaStatus(status: string | null) {
	switch (status) {
		case "berhasil":
		case "selesai":
			return <Badge color="green">{status}</Badge>;
		case "sebagian":
		case "menunggu":
			return <Badge color="yellow">{status}</Badge>;
		case "gagal":
			return <Badge color="red">{status}</Badge>;
		default:
			return <Badge color="gray">{status ?? "belum pernah"}</Badge>;
	}
}

function LaporanSinkronisasi({ report }: { report: DirectorySyncReport }) {
	const entitas = [
		...URUTAN_ENTITAS.filter((nama) => nama in report.counts),
		...Object.keys(report.counts).filter(
			(nama) => !URUTAN_ENTITAS.includes(nama),
		),
	];

	return (
		<Stack gap="sm">
			<Text size="sm">
				{report.dryRun
					? "Hasil simulasi (tidak ada data yang ditulis)"
					: "Hasil sinkronisasi"}{" "}
				— periode <strong>{report.periodLabel}</strong>
			</Text>
			<Table>
				<Table.Thead>
					<Table.Tr>
						<Table.Th>Entitas</Table.Th>
						<Table.Th>Dibuat</Table.Th>
						<Table.Th>Diperbarui</Table.Th>
						<Table.Th>Dilewati</Table.Th>
						<Table.Th>Gagal</Table.Th>
					</Table.Tr>
				</Table.Thead>
				<Table.Tbody>
					{entitas.map((nama) => {
						const counts = report.counts[nama];
						return (
							<Table.Tr key={nama}>
								<Table.Td>{LABEL_ENTITAS[nama] ?? nama}</Table.Td>
								<Table.Td>{counts.dibuat}</Table.Td>
								<Table.Td>{counts.diperbarui}</Table.Td>
								<Table.Td>{counts.dilewati}</Table.Td>
								<Table.Td>
									{counts.gagal > 0 ? (
										<Text c="red" fw={600} size="sm">
											{counts.gagal}
										</Text>
									) : (
										counts.gagal
									)}
								</Table.Td>
							</Table.Tr>
						);
					})}
				</Table.Tbody>
			</Table>
			{report.errors.length > 0 && (
				<Alert color="red" title={`${report.errors.length} error tercatat`}>
					<Stack gap={4}>
						{report.errors.map((error, index) => (
							<Text key={`${error.entitas}-${error.kunci}-${index}`} size="sm">
								<strong>{LABEL_ENTITAS[error.entitas] ?? error.entitas}</strong>{" "}
								({error.kunci}): {error.pesan}
							</Text>
						))}
					</Stack>
				</Alert>
			)}
		</Stack>
	);
}

export default function AdminSinkronisasi({
	loaderData,
}: Route.ComponentProps) {
	const { configured, autoSyncEnvEnabled, state, runs, progress } = loaderData;
	const revalidator = useRevalidator();
	// Selama sinkronisasi berjalan di latar, segarkan halaman berkala
	// agar bilah kemajuan dan riwayat bergerak sendiri.
	useEffect(() => {
		if (!progress.running) return;
		const id = setInterval(() => revalidator.revalidate(), 4000);
		return () => clearInterval(id);
	}, [progress.running, revalidator]);
	const simulasi = useSimulasi();
	const sinkronisasi = useSinkronisasi();
	const otomatis = useOtomatis();
	const [terakhir, setTerakhir] = useState<"simulasi" | "sinkronisasi" | null>(
		null,
	);

	const hasilTerakhir = (terakhir === "simulasi"
		? simulasi.data
		: terakhir === "sinkronisasi"
			? sinkronisasi.data
			: undefined) as unknown as HasilSinkronisasi | undefined;

	const sedangBerjalan = simulasi.isLoading || sinkronisasi.isLoading;
	const autoEnabled = state?.autoEnabled ?? true;

	return (
		<Stack gap="md" my="lg">
			<title>Sinkronisasi Directory | Admin | GezyKBM</title>
			<meta
				name="description"
				content="Sinkronkan data master dari Directory GezyLogin ke GezyKBM"
			/>
			<meta
				property="og:title"
				content="Sinkronisasi Directory | Admin | GezyKBM"
			/>
			<meta
				property="og:description"
				content="Sinkronkan data master dari Directory GezyLogin ke GezyKBM"
			/>

			<Title order={2}>Sinkronisasi Directory</Title>
			<Text c="dimmed" size="sm">
				Data master (mata pelajaran, kelas, guru, siswa, enrolmen, dan penugasan
				guru) disalin satu arah dari GezyLogin ke GezyKBM; pusat menang. Kursus,
				nilai, media, dan kata sandi pengguna lama tidak disentuh. Jalankan
				simulasi dulu untuk melihat hitungannya sebelum sinkronisasi sungguhan.
			</Text>

			<Paper p="md" withBorder>
				<Stack gap="sm">
					<Group gap="sm">
						<Title order={3} size="h4">
							Kredensial Directory
						</Title>
						{configured ? (
							<Badge color="green">Terkonfigurasi</Badge>
						) : (
							<Badge color="red">Belum terkonfigurasi</Badge>
						)}
					</Group>
					{configured ? (
						<Text size="sm" c="dimmed">
							GEZYLOGIN_CLIENT_SECRET sudah terisi. Bila GezyLogin menolak
							kredensial, periksa status confidential klien GezyKBM di Panel
							Admin GezyLogin.
						</Text>
					) : (
						<Alert color="yellow" title="Kredensial belum siap">
							<Text size="sm">
								Jadikan klien GezyKBM confidential di Panel Admin GezyLogin,
								rotasi secret-nya, isi GEZYLOGIN_CLIENT_SECRET di env server,
								lalu restart aplikasi. Urutan lengkapnya ada di
								docs/sinkronisasi-directory.md.
							</Text>
						</Alert>
					)}
					<Group gap="sm" mt="xs">
						<Button
							variant="light"
							loading={simulasi.isLoading}
							disabled={sedangBerjalan}
							onClick={async () => {
								setTerakhir("simulasi");
								await simulasi.submit({ values: {} });
							}}
						>
							Simulasi
						</Button>
						<Button
							loading={sinkronisasi.isLoading}
							disabled={sedangBerjalan}
							onClick={async () => {
								setTerakhir("sinkronisasi");
								await sinkronisasi.submit({ values: {} });
							}}
						>
							Sinkronisasi Sekarang
						</Button>
					</Group>
					{(sedangBerjalan || progress.running) && (
						<Stack gap={4}>
							<Progress
								value={progress.running ? Math.max(progress.percent, 5) : 5}
								animated
								striped
								size="lg"
								radius="xl"
							/>
							<Text size="sm" c="dimmed">
								{progress.phase ?? "Sinkronisasi sedang berjalan"} —{" "}
								{progress.percent}%. Halaman ini menyegar sendiri sampai
								selesai.
							</Text>
						</Stack>
					)}
					{hasilTerakhir?.success && "report" in hasilTerakhir && (
						<LaporanSinkronisasi report={hasilTerakhir.report} />
					)}
					{hasilTerakhir?.success && "started" in hasilTerakhir && (
						<Alert color="blue" title="Sinkronisasi berjalan di latar">
							<Text size="sm">
								Prosesnya berjalan di server dan bisa memakan beberapa menit.
								Muat ulang halaman ini untuk melihat riwayat hasilnya.
							</Text>
						</Alert>
					)}
					{hasilTerakhir && !hasilTerakhir.success && (
						<Alert color="red" title="Sinkronisasi Directory gagal">
							<Text size="sm">{hasilTerakhir.error}</Text>
						</Alert>
					)}
				</Stack>
			</Paper>

			<Paper p="md" withBorder>
				<Stack gap="sm">
					<Group gap="sm">
						<Title order={3} size="h4">
							Sinkronisasi Otomatis
						</Title>
						{lencanaStatus(state?.status ?? null)}
					</Group>

					{!autoSyncEnvEnabled && (
						<Alert color="yellow" title="Otomatis dimatikan lewat env">
							<Text size="sm">
								GEZYLOGIN_AUTO_SYNC=0 di server, jadi ketukan pusat, cek
								berkala, dan paksa harian tidak berjalan walaupun saklar di
								bawah menyala. Sinkronisasi manual tetap bisa.
							</Text>
						</Alert>
					)}
					{autoSyncEnvEnabled && !state?.initialManualSyncAt && (
						<Alert color="yellow" title="Menunggu sinkronisasi manual awal">
							<Text size="sm">
								Sinkronisasi otomatis baru berjalan sesudah satu sinkronisasi
								manual penuh yang tidak gagal dari halaman ini.
							</Text>
						</Alert>
					)}

					<Switch
						checked={autoEnabled}
						disabled={otomatis.isLoading}
						label={
							autoEnabled
								? "Otomatis — mengikuti perubahan GezyLogin"
								: "Manual — hanya lewat tombol di halaman ini"
						}
						onChange={async (event) => {
							await otomatis.submit({
								values: { enabled: event.currentTarget.checked },
							});
						}}
					/>

					<Table>
						<Table.Tbody>
							<Table.Tr>
								<Table.Td>Versi terakhir tersinkron</Table.Td>
								<Table.Td>{state?.lastVersion ?? "-"}</Table.Td>
							</Table.Tr>
							<Table.Tr>
								<Table.Td>Versi pusat terakhir diketahui</Table.Td>
								<Table.Td>{state?.centralVersion ?? "-"}</Table.Td>
							</Table.Tr>
							<Table.Tr>
								<Table.Td>Cek terakhir</Table.Td>
								<Table.Td>
									{formatDateTimeForDisplay(state?.lastCheckedAt, {
										style: "medium",
									})}
								</Table.Td>
							</Table.Tr>
							<Table.Tr>
								<Table.Td>Sinkron terakhir</Table.Td>
								<Table.Td>
									{formatDateTimeForDisplay(state?.lastSyncedAt, {
										style: "medium",
									})}
								</Table.Td>
							</Table.Tr>
							<Table.Tr>
								<Table.Td>Pemicu terakhir</Table.Td>
								<Table.Td>
									{state?.lastTrigger
										? (LABEL_PEMICU[state.lastTrigger] ?? state.lastTrigger)
										: "-"}
								</Table.Td>
							</Table.Tr>
							<Table.Tr>
								<Table.Td>Baris gagal</Table.Td>
								<Table.Td>{state?.failedRows ?? 0}</Table.Td>
							</Table.Tr>
							<Table.Tr>
								<Table.Td>Sinkronisasi manual awal</Table.Td>
								<Table.Td>
									{formatDateTimeForDisplay(state?.initialManualSyncAt, {
										style: "medium",
									})}
								</Table.Td>
							</Table.Tr>
						</Table.Tbody>
					</Table>
					{state?.message && (
						<Text size="sm" c="dimmed">
							{state.message}
						</Text>
					)}
				</Stack>
			</Paper>

			<Paper p="md" withBorder>
				<Stack gap="sm">
					<Title order={3} size="h4">
						Riwayat Sinkronisasi
					</Title>
					{runs.length > 0 ? (
						<Table>
							<Table.Thead>
								<Table.Tr>
									<Table.Th>Waktu</Table.Th>
									<Table.Th>Pemicu</Table.Th>
									<Table.Th>Mode</Table.Th>
									<Table.Th>Status</Table.Th>
									<Table.Th>Pesan</Table.Th>
								</Table.Tr>
							</Table.Thead>
							<Table.Tbody>
								{runs.map((run) => (
									<Table.Tr key={run.id}>
										<Table.Td>
											<Text size="sm">
												{formatDateTimeForDisplay(
													run.startedAt ?? run.createdAt,
													{ style: "medium" },
												)}
											</Text>
											{run.finishedAt && (
												<Text size="xs" c="dimmed">
													selesai{" "}
													{formatDateTimeForDisplay(run.finishedAt, {
														style: "medium",
													})}
												</Text>
											)}
										</Table.Td>
										<Table.Td>
											{LABEL_PEMICU[run.trigger] ?? run.trigger}
										</Table.Td>
										<Table.Td>
											{run.mode === "simulasi" ? "Simulasi" : "Penuh"}
										</Table.Td>
										<Table.Td>{lencanaStatus(run.status)}</Table.Td>
										<Table.Td>
											<Text size="sm">{run.message ?? "-"}</Text>
										</Table.Td>
									</Table.Tr>
								))}
							</Table.Tbody>
						</Table>
					) : (
						<Box p="md" style={{ textAlign: "center" }}>
							<Text c="dimmed">
								Belum ada riwayat sinkronisasi. Simulasi tidak dicatat di sini.
							</Text>
						</Box>
					)}
				</Stack>
			</Paper>
		</Stack>
	);
}
