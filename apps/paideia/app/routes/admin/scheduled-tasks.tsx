import {
	Badge,
	Box,
	Container,
	Paper,
	Stack,
	Table,
	Text,
	Title,
	Tooltip,
} from "@mantine/core";
import { useInterval } from "@mantine/hooks";
import { DefaultErrorBoundary } from "app/components/default-error-boundary";
import { useRevalidator } from "react-router";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import { tryGetScheduledTasks } from "@paideia/paideia-backend";
import {
	ForbiddenResponse,
	InternalServerErrorResponse,
} from "app/utils/router/responses";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import type { Route } from "./+types/scheduled-tasks";

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loader = createRouteLoader()(async ({ context }) => {
	const { payload } = context.get(globalContextKey);
	const userSession = context.get(userContextKey);

	if (!userSession?.isAuthenticated) {
		throw new ForbiddenResponse("Unauthorized");
	}

	const currentUser =
		userSession.effectiveUser || userSession.authenticatedUser;

	if (currentUser.role !== "admin") {
		throw new ForbiddenResponse(
			"Hanya admin yang dapat melihat tugas terjadwal",
		);
	}

	const scheduledTasksResult = await tryGetScheduledTasks(payload);

	if (!scheduledTasksResult.ok) {
		throw new InternalServerErrorResponse(
			`Gagal mengambil tugas terjadwal: ${scheduledTasksResult.error.message}`,
		);
	}

	return scheduledTasksResult.value;
});

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
	return <DefaultErrorBoundary error={error} />;
}

function getStatusBadge(status: string) {
	switch (status) {
		case "pending":
			return (
				<Tooltip label="Tugas menunggu waktu eksekusi terjadwalnya">
					<Badge color="blue">Menunggu</Badge>
				</Tooltip>
			);
		case "processing":
			return (
				<Tooltip label="Tugas sedang dieksekusi">
					<Badge color="yellow">Diproses</Badge>
				</Tooltip>
			);
		case "completed":
			return (
				<Tooltip label="Tugas telah berhasil diselesaikan">
					<Badge color="green">Selesai</Badge>
				</Tooltip>
			);
		case "failed":
			return (
				<Tooltip label="Tugas gagal selama eksekusi. Periksa detail kesalahan untuk informasi lebih lanjut">
					<Badge color="red">Gagal</Badge>
				</Tooltip>
			);
		case "expired":
			return (
				<Tooltip label="Waktu terjadwal tugas telah lewat tetapi tugas belum dieksekusi. Tugas mungkin menunggu diambil oleh pemroses pekerjaan">
					<Badge color="orange">Kedaluwarsa</Badge>
				</Tooltip>
			);
		default:
			return <Badge color="gray">{status}</Badge>;
	}
}

import { formatDateTimeForDisplay } from "app/utils/date-utils";

function getTaskName(taskSlug: string | null): string {
	if (!taskSlug) return "Tidak diketahui";
	if (taskSlug === "autoSubmitQuiz") {
		return "Kirim Kuis Otomatis";
	}
	if (taskSlug === "sandboxReset") {
		return "Atur Ulang Sandbox";
	}
	return `Tugas: ${taskSlug}`;
}

export default function ScheduledTasksPage({
	loaderData,
}: Route.ComponentProps) {
	const {
		scheduledTasks,
		totalPending,
		totalProcessing,
		totalCompleted,
		totalFailed,
		totalExpired,
	} = loaderData;
	const revalidator = useRevalidator();

	useInterval(
		() => {
			revalidator.revalidate();
		},
		1000,
		{ autoInvoke: true },
	);

	const rows = scheduledTasks.map((task) => (
		<Table.Tr key={task.id}>
			<Table.Td>
				<Text size="sm" fw={500}>
					{getTaskName(task.taskSlug)}
				</Text>
			</Table.Td>
			<Table.Td>
				<Text size="sm">{task.taskSlug || "-"}</Text>
			</Table.Td>
			<Table.Td>
				<Text size="sm">{task.queue || "-"}</Text>
			</Table.Td>
			<Table.Td>
				<Text size="sm">
					{formatDateTimeForDisplay(task.waitUntil, { style: "medium" })}
				</Text>
			</Table.Td>
			<Table.Td>{getStatusBadge(task.status)}</Table.Td>
			<Table.Td>
				<Text size="sm">
					{formatDateTimeForDisplay(task.createdAt, { style: "medium" })}
				</Text>
			</Table.Td>
			<Table.Td>
				<Text size="sm">
					{formatDateTimeForDisplay(task.completedAt, { style: "medium" })}
				</Text>
			</Table.Td>
		</Table.Tr>
	));

	return (
		<Container size="xl" py="xl">
			<title>Tugas Terjadwal | Administrasi Situs | GezyKBM</title>
			<meta
				name="description"
				content="Lihat dan kelola tugas serta pekerjaan terjadwal"
			/>
			<meta
				property="og:title"
				content="Tugas Terjadwal | Administrasi Situs | GezyKBM"
			/>
			<meta
				property="og:description"
				content="Lihat dan kelola tugas serta pekerjaan terjadwal"
			/>

			<Stack gap="lg">
				<div>
					<Title order={1}>Tugas Terjadwal</Title>
					<Text c="dimmed" size="sm" mt="xs">
						Pekerjaan satu kali yang dijadwalkan untuk waktu eksekusi tertentu
					</Text>
				</div>

				{/* Statistics */}
				<Paper p="md" withBorder>
					<Stack gap="sm">
						<Title order={3} size="h4">
							Statistik
						</Title>
						<Box style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
							<Tooltip label="Tugas yang menunggu waktu eksekusi terjadwalnya">
								<Badge color="blue" size="lg">
									Menunggu: {totalPending}
								</Badge>
							</Tooltip>
							<Tooltip label="Tugas yang sedang dieksekusi">
								<Badge color="yellow" size="lg">
									Diproses: {totalProcessing}
								</Badge>
							</Tooltip>
							<Tooltip label="Tugas yang telah berhasil diselesaikan">
								<Badge color="green" size="lg">
									Selesai: {totalCompleted}
								</Badge>
							</Tooltip>
							<Tooltip label="Tugas yang gagal selama eksekusi">
								<Badge color="red" size="lg">
									Gagal: {totalFailed}
								</Badge>
							</Tooltip>
							<Tooltip label="Tugas yang waktu terjadwalnya telah lewat tetapi belum dieksekusi">
								<Badge color="orange" size="lg">
									Kedaluwarsa: {totalExpired}
								</Badge>
							</Tooltip>
						</Box>
					</Stack>
				</Paper>

				{/* Scheduled Tasks Table */}
				<Paper p="md" withBorder>
					{scheduledTasks.length > 0 ? (
						<Table>
							<Table.Thead>
								<Table.Tr>
									<Table.Th>Nama Tugas</Table.Th>
									<Table.Th>Slug Tugas</Table.Th>
									<Table.Th>Antrean</Table.Th>
									<Table.Th>Dijadwalkan Untuk</Table.Th>
									<Table.Th>Status</Table.Th>
									<Table.Th>Dibuat Pada</Table.Th>
									<Table.Th>Selesai Pada</Table.Th>
								</Table.Tr>
							</Table.Thead>
							<Table.Tbody>{rows}</Table.Tbody>
						</Table>
					) : (
						<Box p="md" style={{ textAlign: "center" }}>
							<Text c="dimmed">Tidak ada tugas terjadwal yang ditemukan</Text>
						</Box>
					)}
				</Paper>
			</Stack>
		</Container>
	);
}
