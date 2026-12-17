import {
	Alert,
	Badge,
	Box,
	Button,
	Paper,
	Stack,
	Table,
	Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import type { Migration as MigrationType } from "@paideia/paideia-backend/server";
import { typeCreateActionRpc } from "app/utils/router/action-utils";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import {
	badRequest,
	ForbiddenResponse,
	ok,
	StatusCode,
	unauthorized,
} from "app/utils/router/responses";
import type { Route } from "./+types/migrations";

enum Action {
	Dump = "dump",
}

const createActionRpc = typeCreateActionRpc<Route.ActionArgs>({
	route: "/admin/migrations",
});

const dumpRpc = createActionRpc({
	method: "POST",
	action: Action.Dump,
});

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loader = createRouteLoader()(async ({ context }) => {
	const { getMigrationStatus, migrations } = await import(
		"@paideia/paideia-backend/server"
	);
	const { payload } = context.get(globalContextKey);
	const userSession = context.get(userContextKey);

	if (!userSession?.isAuthenticated) {
		throw new ForbiddenResponse("Unauthorized");
	}

	const currentUser =
		userSession.effectiveUser || userSession.authenticatedUser;

	if (currentUser.role !== "admin") {
		throw new ForbiddenResponse("Hanya admin yang dapat melihat migrasi");
	}

	const statuses = await getMigrationStatus({
		payload,
		migrations: migrations as MigrationType[],
	});

	return {
		statuses: statuses || [],
	};
});

const dumpAction = dumpRpc.createAction(async ({ context }) => {
	const { dumpDatabase } = await import("@paideia/paideia-backend/server");
	const { payload } = context.get(globalContextKey);
	const userSession = context.get(userContextKey);

	if (!userSession?.isAuthenticated) {
		return unauthorized({ error: "Unauthorized" });
	}

	const currentUser =
		userSession.effectiveUser || userSession.authenticatedUser;

	if (currentUser.role !== "admin") {
		return unauthorized({
			error: "Hanya admin yang dapat men-dump basis data",
		});
	}

	const result = await dumpDatabase({ payload });

	if (!result.success) {
		return badRequest({ error: result.error || "Gagal men-dump basis data" });
	}

	return ok({
		success: true,
		message: `Dump basis data selesai: ${result.outputPath}`,
		outputPath: result.outputPath,
	});
});

const useDumpDatabase = dumpRpc.createHook<typeof dumpAction>();

// Export hook for use in components
export { useDumpDatabase };

export const action = dumpAction;

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
	const actionData = await serverAction();

	if (actionData?.status === StatusCode.Ok) {
		notifications.show({
			title: "Berhasil",
			message: actionData.message,
			color: "green",
		});
	} else if (
		actionData?.status === StatusCode.BadRequest ||
		actionData?.status === StatusCode.Unauthorized
	) {
		notifications.show({
			title: "Kesalahan",
			message: actionData.error,
			color: "red",
		});
	}
	return actionData;
}

function DumpDatabaseButton() {
	const { submit: dumpDatabase, isLoading } = useDumpDatabase();
	return (
		<Button
			onClick={() => dumpDatabase({ values: {} })}
			disabled={isLoading}
			loading={isLoading}
		>
			Dump Basis Data
		</Button>
	);
}

export default function MigrationsPage({ loaderData }: Route.ComponentProps) {
	const { statuses } = loaderData;

	const rows = statuses.map((status) => (
		<Table.Tr key={status.Name}>
			<Table.Td>{status.Name}</Table.Td>
			<Table.Td>
				{status.Batch !== null ? (
					<Badge variant="light" color="blue">
						Batch {status.Batch}
					</Badge>
				) : (
					<Badge variant="light" color="gray">
						-
					</Badge>
				)}
			</Table.Td>
			<Table.Td>
				{status.Ran.toLowerCase() === "yes" ? (
					<Badge color="green">Sudah Dijalankan</Badge>
				) : (
					<Badge color="red">Belum Dijalankan</Badge>
				)}
			</Table.Td>
		</Table.Tr>
	));

	return (
		<Box pt="xl">
			<title>Migrasi Basis Data | GezyKBM</title>
			<meta
				name="description"
				content="Lihat status migrasi basis data di GezyKBM"
			/>
			<meta property="og:title" content="Migrasi Basis Data | GezyKBM" />
			<meta
				property="og:description"
				content="Lihat status migrasi basis data di GezyKBM"
			/>

			<Stack gap="lg">
				<Box
					style={{
						display: "flex",
						justifyContent: "space-between",
						alignItems: "center",
					}}
				>
					<Title order={1}>Migrasi Basis Data</Title>
					<DumpDatabaseButton />
				</Box>

				<Alert variant="light" color="blue" title="Tentang Migrasi">
					<Stack gap="xs">
						<div>
							Anda tidak perlu khawatir tentang migrasi. Migrasi diterapkan
							secara otomatis ketika server dimulai.
						</div>
						<div>
							<strong>Penting:</strong> Migrasi tidak dapat dilakukan melalui
							UI. Hanya administrator server dengan akses server yang dapat
							melakukan migrasi, dan migrasi harus dilakukan melalui CLI
							Paideia.
						</div>
						<div>
							<strong>Perintah CLI:</strong>
							<ul style={{ marginTop: "0.5rem", marginBottom: 0 }}>
								<li>
									<code>paideia migrate up</code> - Menjalankan semua migrasi
									yang belum diterapkan untuk memperbarui skema basis data
								</li>
								<li>
									<code>paideia migrate fresh</code> - Menghapus semua entitas
									basis data dan menjalankan ulang semua migrasi dari awal
								</li>
							</ul>
						</div>
					</Stack>
				</Alert>

				<Paper p="md" withBorder>
					<Table>
						<Table.Thead>
							<Table.Tr>
								<Table.Th>Nama Migrasi</Table.Th>
								<Table.Th>Batch</Table.Th>
								<Table.Th>Status</Table.Th>
							</Table.Tr>
						</Table.Thead>
						<Table.Tbody>
							{rows.length > 0 ? (
								rows
							) : (
								<Table.Tr>
									<Table.Td colSpan={3} style={{ textAlign: "center" }}>
										Tidak ada migrasi yang ditemukan
									</Table.Td>
								</Table.Tr>
							)}
						</Table.Tbody>
					</Table>
				</Paper>
			</Stack>
		</Box>
	);
}
