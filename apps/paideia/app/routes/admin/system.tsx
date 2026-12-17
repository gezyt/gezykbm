import {
	Alert,
	Badge,
	Box,
	Code,
	Container,
	Group,
	Paper,
	Progress,
	Stack,
	Text,
	Title,
} from "@mantine/core";
import { useInterval } from "@mantine/hooks";
import { useRevalidator } from "react-router";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import { tryGetLatestVersion } from "@paideia/paideia-backend";
import {
	detectSystemResources,
	getServerTimezone,
} from "server/utils/bun-system-resources";
import { ForbiddenResponse } from "app/utils/router/responses";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import type { Route } from "./+types/system";

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loader = createRouteLoader()(async ({ context }) => {
	const userSession = context.get(userContextKey);

	if (!userSession?.isAuthenticated) {
		throw new ForbiddenResponse("Unauthorized");
	}

	const currentUser =
		userSession.effectiveUser || userSession.authenticatedUser;

	if (currentUser.role !== "admin") {
		throw new ForbiddenResponse(
			"Hanya admin yang dapat melihat informasi sistem",
		);
	}

	// Get platform info and Bun version from global context (static, detected at startup)
	const { platformInfo, bunVersion, bunRevision, packageVersion } =
		context.get(globalContextKey);

	// Detect system resources (dynamic, needs to be refreshed)
	const systemResources = await detectSystemResources();

	// Get server timezone
	const serverTimezone = getServerTimezone();

	// Check for latest version from Docker Hub
	const versionInfo = await tryGetLatestVersion({
		currentVersion: packageVersion,
	}).getOrNull();

	return {
		platformInfo,
		systemResources,
		bunVersion,
		bunRevision,
		packageVersion,
		serverTimezone,
		versionInfo,
	};
});

// Type definitions for client-side use
type PlatformDetectionResult =
	Route.ComponentProps["loaderData"]["platformInfo"];
type SystemResources = Route.ComponentProps["loaderData"]["systemResources"];
// Utility functions for client-side use
function formatBytes(bytes: number): string {
	if (bytes === 0) return "0 B";

	const k = 1024;
	const sizes = ["B", "KB", "MB", "GB", "TB"];
	const i = Math.floor(Math.log(bytes) / Math.log(k));

	return `${parseFloat((bytes / k ** i).toFixed(1))} ${sizes[i]}`;
}

function getResourceStatus(percentage: number): "good" | "warning" | "error" {
	if (percentage < 70) return "good";
	if (percentage < 85) return "warning";
	return "error";
}

const confidenceBadgeColorMap = {
	high: "green",
	medium: "yellow",
	low: "red",
};

function PlatformInfoSection({
	platformInfo,
}: {
	platformInfo: PlatformDetectionResult;
}) {
	return (
		<Paper withBorder shadow="sm" p="md" radius="md">
			<Stack gap="md">
				<Group justify="space-between">
					<Title order={2}>Deteksi Platform</Title>
					<Group gap="xs">
						<Badge color={platformInfo.detected ? "green" : "red"}>
							{platformInfo.detected ? "Terdeteksi" : "Tidak Terdeteksi"}
						</Badge>
						<Badge color={confidenceBadgeColorMap[platformInfo.confidence]}>
							Keyakinan: {platformInfo.confidence === "high" ? "Tinggi" : platformInfo.confidence === "medium" ? "Sedang" : "Rendah"}
						</Badge>
					</Group>
				</Group>

				<Box>
					<Text size="sm" fw={500} c="dimmed">
						Platform
					</Text>
					<Text size="lg" fw={600}>
						{platformInfo.platform}
					</Text>
				</Box>

				{platformInfo.info.region && (
					<Box>
						<Text size="sm" fw={500} c="dimmed">
							Wilayah
						</Text>
						<Text>{platformInfo.info.region}</Text>
					</Box>
				)}

				{platformInfo.info.instanceId && (
					<Box>
						<Text size="sm" fw={500} c="dimmed">
							ID Instans
						</Text>
						<Text>{platformInfo.info.instanceId}</Text>
					</Box>
				)}

				{platformInfo.info.appName && (
					<Box>
						<Text size="sm" fw={500} c="dimmed">
							Nama Aplikasi
						</Text>
						<Text>{platformInfo.info.appName}</Text>
					</Box>
				)}

				{platformInfo.info.version && (
					<Box>
						<Text size="sm" fw={500} c="dimmed">
							Versi
						</Text>
						<Text>{platformInfo.info.version}</Text>
					</Box>
				)}

				{Object.keys(platformInfo.info.metadata).length > 0 && (
					<Box>
						<Text size="sm" fw={500} c="dimmed" mb="xs">
							Metadata
						</Text>
						<Stack gap="xs">
							{Object.entries(platformInfo.info.metadata)
								.filter(([_, value]) => value)
								.slice(0, 5)
								.map(([key, value]) => (
									<Group key={key} gap="xs">
										<Text size="sm" c="dimmed">
											{key}:
										</Text>
										<Text size="sm">{value}</Text>
									</Group>
								))}
						</Stack>
					</Box>
				)}
			</Stack>
		</Paper>
	);
}

const statusColorMap = {
	good: "green",
	warning: "yellow",
	error: "red",
};

function SystemResourcesSection({
	systemResources,
	serverTimezone,
}: {
	systemResources: SystemResources;
	serverTimezone: string;
}) {
	const memoryStatus = getResourceStatus(systemResources.memory.percentage);
	const diskStatus = systemResources.disk
		? getResourceStatus(systemResources.disk.percentage)
		: "good";

	const formatUptime = (seconds: number): string => {
		const days = Math.floor(seconds / 86400);
		const hours = Math.floor((seconds % 86400) / 3600);
		const minutes = Math.floor((seconds % 3600) / 60);
		const secs = Math.floor(seconds % 60);

		const parts = [];
		if (days > 0) parts.push(`${days}d`);
		if (hours > 0) parts.push(`${hours}h`);
		if (minutes > 0) parts.push(`${minutes}m`);
		if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);

		return parts.join(" ");
	};

	return (
		<Paper withBorder shadow="sm" p="md" radius="md">
			<Stack gap="md">
				<Title order={2}>Sumber Daya Sistem</Title>

				{/* Memory */}
				<Box>
					<Group justify="space-between" mb="xs">
						<Text size="sm" fw={500}>
							Memori
						</Text>
						<Badge color={statusColorMap[memoryStatus]}>
							{systemResources.memory.percentage.toFixed(1)}% terpakai
						</Badge>
					</Group>
					<Progress
						value={systemResources.memory.percentage}
						color={statusColorMap[memoryStatus]}
						size="lg"
						mb="xs"
					/>
					<Group gap="xl">
						<Box>
							<Text size="xs" c="dimmed">
								Total
							</Text>
							<Text size="sm" fw={500}>
								{formatBytes(systemResources.memory.total)}
							</Text>
						</Box>
						<Box>
							<Text size="xs" c="dimmed">
								Terpakai
							</Text>
							<Text size="sm" fw={500}>
								{formatBytes(systemResources.memory.used)}
							</Text>
						</Box>
						<Box>
							<Text size="xs" c="dimmed">
								Available
							</Text>
							<Text size="sm" fw={500}>
								{formatBytes(systemResources.memory.available)}
							</Text>
						</Box>
					</Group>
				</Box>

				{/* CPU */}
				<Box>
					<Text size="sm" fw={500} mb="xs">
						CPU
					</Text>
					<Group gap="xl">
						<Box>
							<Text size="xs" c="dimmed">
								Inti
							</Text>
							<Text size="sm" fw={500}>
								{systemResources.cpu.cores}
							</Text>
						</Box>
						<Box>
							<Text size="xs" c="dimmed">
								Arsitektur
							</Text>
							<Text size="sm" fw={500}>
								{systemResources.cpu.architecture}
							</Text>
						</Box>
						{systemResources.cpu.model && (
							<Box>
								<Text size="xs" c="dimmed">
									Model
								</Text>
								<Text size="sm" fw={500}>
									{systemResources.cpu.model}
								</Text>
							</Box>
						)}
					</Group>
				</Box>

				{/* Disk */}
				{systemResources.disk && (
					<Box>
						<Group justify="space-between" mb="xs">
							<Text size="sm" fw={500}>
								Disk
							</Text>
							<Badge color={statusColorMap[diskStatus]}>
								{systemResources.disk.percentage.toFixed(1)}% terpakai
							</Badge>
						</Group>
						<Progress
							value={systemResources.disk.percentage}
							color={statusColorMap[diskStatus]}
							size="lg"
							mb="xs"
						/>
						<Group gap="xl">
							<Box>
								<Text size="xs" c="dimmed">
									Total
								</Text>
								<Text size="sm" fw={500}>
									{formatBytes(systemResources.disk.total)}
								</Text>
							</Box>
							<Box>
								<Text size="xs" c="dimmed">
									Terpakai
								</Text>
								<Text size="sm" fw={500}>
									{formatBytes(systemResources.disk.used)}
								</Text>
							</Box>
							<Box>
								<Text size="xs" c="dimmed">
									Available
								</Text>
								<Text size="sm" fw={500}>
									{formatBytes(systemResources.disk.available)}
								</Text>
							</Box>
						</Group>
					</Box>
				)}

				{/* OS */}
				<Box>
					<Text size="sm" fw={500} mb="xs">
						Sistem Operasi
					</Text>
					<Group gap="xl">
						<Box>
							<Text size="xs" c="dimmed">
								Platform
							</Text>
							<Text size="sm" fw={500}>
								{systemResources.os.platform}
							</Text>
						</Box>
						{systemResources.os.distribution && (
							<Box>
								<Text size="xs" c="dimmed">
									Distribusi
								</Text>
								<Text size="sm" fw={500}>
									{systemResources.os.distribution}
								</Text>
							</Box>
						)}
						{systemResources.os.version && (
							<Box>
								<Text size="xs" c="dimmed">
									Versi
								</Text>
								<Text size="sm" fw={500}>
									{systemResources.os.version}
								</Text>
							</Box>
						)}
						{systemResources.os.codename && (
							<Box>
								<Text size="xs" c="dimmed">
									Nama Kode
								</Text>
								<Text size="sm" fw={500}>
									{systemResources.os.codename}
								</Text>
							</Box>
						)}
					</Group>
				</Box>

				{/* Server Timezone */}
				<Box>
					<Text size="sm" fw={500} c="dimmed">
						Zona Waktu Server
					</Text>
					<Text size="lg" fw={600}>
						{serverTimezone}
					</Text>
				</Box>

				{/* Uptime */}
				<Box>
					<Text size="sm" fw={500} c="dimmed">
						Waktu Aktif
					</Text>
					<Text size="lg" fw={600}>
						{formatUptime(systemResources.uptime)}
					</Text>
				</Box>

				{/* Load Average */}
				{systemResources.loadAverage && (
					<Box>
						<Text size="sm" fw={500} mb="xs">
							Rata-rata Beban
						</Text>
						<Group gap="xl">
							<Box>
								<Text size="xs" c="dimmed">
									1 min
								</Text>
								<Text size="sm" fw={500}>
									{systemResources.loadAverage[0]?.toFixed(2)}
								</Text>
							</Box>
							<Box>
								<Text size="xs" c="dimmed">
									5 min
								</Text>
								<Text size="sm" fw={500}>
									{systemResources.loadAverage[1]?.toFixed(2)}
								</Text>
							</Box>
							<Box>
								<Text size="xs" c="dimmed">
									15 min
								</Text>
								<Text size="sm" fw={500}>
									{systemResources.loadAverage[2]?.toFixed(2)}
								</Text>
							</Box>
						</Group>
					</Box>
				)}
			</Stack>
		</Paper>
	);
}

const useAutoRefresh = (interval: number = 1000) => {
	const revalidator = useRevalidator();
	useInterval(
		() => {
			revalidator.revalidate();
		},
		interval,
		{ autoInvoke: true },
	);

	return { state: revalidator.state };
};

export default function SystemPage({ loaderData }: Route.ComponentProps) {
	const {
		platformInfo,
		systemResources,
		bunVersion,
		bunRevision,
		packageVersion,
		serverTimezone,
		versionInfo,
	} = loaderData;
	const { state: _isRevalidating } = useAutoRefresh(1000);

	return (
		<Container size="xl" py="xl">
			<title>Informasi Sistem | Admin | GezyKBM</title>
			<meta
				name="description"
				content="Lihat informasi sistem dan platform untuk GezyKBM"
			/>
			<meta
				property="og:title"
				content="Informasi Sistem | Admin | GezyKBM"
			/>
			<meta
				property="og:description"
				content="Lihat informasi sistem dan platform untuk GezyKBM"
			/>

			<Stack gap="lg">
				<Group justify="space-between" align="flex-start">
					<div>
						<Title order={1}>Informasi Sistem</Title>
						<Text c="dimmed" size="sm">
							Lihat informasi deteksi platform dan sumber daya sistem
						</Text>
					</div>
					{/* {isRevalidating && (
						<Badge color="green" variant="light">
							Refreshing...
						</Badge>
					)} */}
				</Group>

				{versionInfo?.isUpdateAvailable && (
					<Alert
						title="Pembaruan Tersedia"
						color="blue"
						variant="light"
						radius="md"
					>
						<Stack gap="xs">
							<Text size="sm">
								Versi GezyKBM yang lebih baru tersedia. Versi saat ini:{" "}
								<Code>{packageVersion}</Code>, Versi terbaru:{" "}
								<Code>{versionInfo.latestVersion}</Code>
							</Text>
							<Box>
								<Text size="sm" fw={500} mb="xs">
									Untuk memperbarui:
								</Text>
								<Stack gap="xs">
									<Text size="sm" component="div">
										<strong>Pengguna Docker:</strong>
									</Text>
									<Code block>
										docker compose pull{`\n`}
										docker compose up -d{`\n`}
										docker image prune -f
									</Code>
									<Text size="sm" component="div" mt="xs">
										<strong>Penerapan lain:</strong> Silakan periksa{" "}
										<a
											href="https://docs.paideialms.com/en/upgrade/"
											target="_blank"
											rel="noopener noreferrer"
										>
											https://docs.paideialms.com/en/upgrade/
										</a>
									</Text>
								</Stack>
							</Box>
						</Stack>
					</Alert>
				)}

				{versionInfo && !versionInfo.isUpdateAvailable && (
					<Alert
						title="Sudah Terbaru"
						color="green"
						variant="light"
						radius="md"
					>
						<Text size="sm">
							Anda menjalankan versi terbaru GezyKBM (
							<Code>{packageVersion}</Code>).
						</Text>
					</Alert>
				)}

				<PlatformInfoSection platformInfo={platformInfo} />
				<SystemResourcesSection
					systemResources={systemResources}
					serverTimezone={serverTimezone}
				/>

				<Paper withBorder shadow="sm" p="md" radius="md">
					<Stack gap="md">
						<Title order={2}>Bun Runtime</Title>
						<Group gap="xl">
							<Box>
								<Text size="xs" c="dimmed">
									Versi
								</Text>
								<Text size="sm" fw={500}>
									{bunVersion}
								</Text>
							</Box>
							<Box>
								<Text size="xs" c="dimmed">
									Revisi
								</Text>
								<Text size="sm" fw={500} style={{ fontFamily: "monospace" }}>
									{bunRevision}
								</Text>
							</Box>
						</Group>
					</Stack>
				</Paper>

				<Paper withBorder shadow="sm" p="md" radius="md">
					<Stack gap="md">
						<Group justify="space-between">
							<Title order={2}>Aplikasi</Title>
							{versionInfo && !versionInfo.isUpdateAvailable && (
								<Badge color="green" variant="light">
									Terbaru
								</Badge>
							)}
						</Group>
						<Box>
							<Text size="xs" c="dimmed">
								Versi
							</Text>
							<Text size="sm" fw={500}>
								{packageVersion}
							</Text>
						</Box>
					</Stack>
				</Paper>
			</Stack>
		</Container>
	);
}
