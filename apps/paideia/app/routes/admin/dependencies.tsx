import { Alert, Badge, Box, Paper, Stack, Table, Title } from "@mantine/core";
import { userContextKey } from "server/contexts/user-context";
import { isD2Available } from "@paideia/paideia-backend";
import { ForbiddenResponse } from "app/utils/router/responses";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import type { Route } from "./+types/dependencies";

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loader = createRouteLoader()(async ({ context }) => {
	const userSession = context.get(userContextKey);

	if (!userSession?.isAuthenticated) {
		throw new ForbiddenResponse("Unauthorized");
	}

	const currentUser =
		userSession.effectiveUser || userSession.authenticatedUser;

	if (currentUser.role !== "admin") {
		throw new ForbiddenResponse("Hanya admin yang dapat melihat dependensi");
	}

	// Check all dependencies
	const d2Available = await isD2Available();

	return {
		dependencies: [
			{
				name: "D2 CLI",
				description: "Diperlukan untuk merender diagram D2 ke SVG",
				available: d2Available,
				installationLink: "https://d2lang.com/install",
			},
		],
	};
});

export default function DependenciesPage({ loaderData }: Route.ComponentProps) {
	const { dependencies } = loaderData;

	const rows = dependencies.map((dep) => (
		<Table.Tr key={dep.name}>
			<Table.Td>{dep.name}</Table.Td>
			<Table.Td>{dep.description}</Table.Td>
			<Table.Td>
				{dep.available ? (
					<Badge color="green">Tersedia</Badge>
				) : (
					<Badge color="red">Tidak Tersedia</Badge>
				)}
			</Table.Td>
		</Table.Tr>
	));

	const allAvailable = dependencies.every((dep) => dep.available);
	const missingDependencies = dependencies.filter((dep) => !dep.available);

	return (
		<Box pt="xl">
			<title>Dependensi CLI | GezyKBM</title>
			<meta
				name="description"
				content="Periksa status dependensi CLI di GezyKBM"
			/>
			<meta property="og:title" content="Dependensi CLI | GezyKBM" />
			<meta
				property="og:description"
				content="Periksa status dependensi CLI di GezyKBM"
			/>

			<Stack gap="lg">
				<Title order={1}>Dependensi CLI</Title>

				{!allAvailable && (
					<Alert variant="light" color="yellow" title="Dependensi yang Hilang">
						<Stack gap="xs">
							<div>
								Alat CLI berikut tidak tersedia tetapi mungkin diperlukan untuk
								fitur tertentu:
							</div>
							<ul>
								{missingDependencies.map((dep) => (
									<li key={dep.name}>
										<strong>{dep.name}</strong>: {dep.description}
										{dep.installationLink && (
											<>
												{" "}
												(
												<a
													href={dep.installationLink}
													target="_blank"
													rel="noopener noreferrer"
												>
													Panduan pemasangan
												</a>
												)
											</>
										)}
									</li>
								))}
							</ul>
						</Stack>
					</Alert>
				)}

				<Alert variant="light" color="blue" title="Tentang Dependensi CLI">
					<Stack gap="xs">
						<div>
							Beberapa fitur di GezyKBM memerlukan alat CLI eksternal yang
							terpasang di server. Halaman ini menunjukkan ketersediaan
							alat-alat tersebut.
						</div>
						<div>
							<strong>Catatan:</strong> Jika dependensi tidak tersedia, fitur
							terkait akan dinonaktifkan atau menampilkan pesan kesalahan.
						</div>
					</Stack>
				</Alert>

				<Paper p="md" withBorder>
					<Table>
						<Table.Thead>
							<Table.Tr>
								<Table.Th>Alat</Table.Th>
								<Table.Th>Deskripsi</Table.Th>
								<Table.Th>Status</Table.Th>
							</Table.Tr>
						</Table.Thead>
						<Table.Tbody>
							{rows.length > 0 ? (
								rows
							) : (
								<Table.Tr>
									<Table.Td colSpan={3} style={{ textAlign: "center" }}>
										Tidak ada dependensi yang ditemukan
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
