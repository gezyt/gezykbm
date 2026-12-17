import { Container, Paper, Text, Title } from "@mantine/core";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import { courseContextKey } from "server/contexts/course-context";
import { userContextKey } from "server/contexts/user-context";
import { ForbiddenResponse } from "app/utils/router/responses";
import type { Route } from "./+types/course.$id.bin";

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loader = createRouteLoader()(async ({ context }) => {
	const userSession = context.get(userContextKey);
	const courseContext = context.get(courseContextKey);

	if (!userSession?.isAuthenticated) {
		throw new ForbiddenResponse("Tidak diizinkan");
	}

	// Get course view data using the course context
	if (!courseContext) {
		throw new ForbiddenResponse("Kursus tidak ditemukan atau akses ditolak");
	}

	// Check if user can see course bin (permission is already calculated in course context)
	if (!courseContext.permissions.canSeeBin.allowed) {
		throw new ForbiddenResponse(
			"Anda tidak memiliki izin untuk melihat tempat sampah kursus",
		);
	}

	// TODO: Fetch deleted items data
	return {
		deletedItems: [], // Placeholder data
	};
});

export default function CourseBinPage({ loaderData }: Route.ComponentProps) {
	return (
		<Container size="lg" py="xl">
			<title>Tempat Sampah | Kursus | GezyKBM</title>
			<meta name="description" content="Tempat sampah kursus" />
			<meta property="og:title" content="Tempat Sampah | Kursus | GezyKBM" />
			<meta property="og:description" content="Tempat sampah kursus" />

			<Paper withBorder shadow="md" p="xl" radius="md">
				<Title order={2} mb="md">
					Tempat Sampah
				</Title>
				<Text c="dimmed">
					Halaman ini akan berisi item yang dihapus yang dapat dipulihkan.
				</Text>
			</Paper>
		</Container>
	);
}
