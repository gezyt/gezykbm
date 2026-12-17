import { Alert, Container, Paper, Stack, Text, Title } from "@mantine/core";
import { IconInfoCircle } from "@tabler/icons-react";
import { userContextKey } from "server/contexts/user-context";
import { userProfileContextKey } from "server/contexts/user-profile-context";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import {
	ForbiddenResponse,
	NotFoundResponse,
} from "app/utils/router/responses";
import type { Route } from "./+types/grades";

const createLoaderInstance = typeCreateLoader<Route.LoaderArgs>();
const createRouteLoader = createLoaderInstance({});

export const loader = createRouteLoader(async ({ context, params }) => {
	const userSession = context.get(userContextKey);
	const userProfileContext = context.get(userProfileContextKey);

	if (!userSession?.isAuthenticated) {
		throw new NotFoundResponse("Unauthorized");
	}

	if (!userProfileContext) {
		throw new NotFoundResponse("User profile context not found");
	}

	// Use effectiveUser if impersonating, otherwise use authenticatedUser
	const currentUser =
		userSession.effectiveUser || userSession.authenticatedUser;

	// Get user ID from route params, or use current user
	const userId = params.id ? Number(params.id) : currentUser.id;

	// Check if user can access this data
	if (userId !== currentUser.id && currentUser.role !== "admin") {
		throw new ForbiddenResponse("Anda hanya dapat melihat data Anda sendiri");
	}

	return {
		user: {
			id: userProfileContext.profileUser.id,
			firstName: userProfileContext.profileUser.firstName,
			lastName: userProfileContext.profileUser.lastName,
		},
		isOwnData: userId === currentUser.id,
		params,
	};
})!;

export default function UserGradesPage({ loaderData }: Route.ComponentProps) {
	const { user, isOwnData } = loaderData;
	const fullName = `${user.firstName} ${user.lastName}`.trim() || "Anonim";

	return (
		<Container size="lg" py="xl">
			<title>{`${fullName} | Nilai | GezyKBM`}</title>
			<meta
				name="description"
				content={`Lihat nilai ${isOwnData ? "Anda" : fullName}`}
			/>
			<meta
				property="og:title"
				content={`${fullName} | Nilai | GezyKBM`}
			/>
			<meta
				property="og:description"
				content={`Lihat nilai ${isOwnData ? "Anda" : fullName}`}
			/>

			<Stack gap="xl">
				<Paper withBorder shadow="md" p="xl" radius="md">
					<Title order={2} mb="md">
						{isOwnData ? "Nilai Anda" : `Nilai ${fullName}`}
					</Title>

					<Alert
						variant="light"
						color="blue"
						title="Segera Hadir"
						icon={<IconInfoCircle />}
					>
						<Text size="sm">
							Fitur nilai saat ini sedang dikembangkan. Anda akan dapat
							melihat nilai {isOwnData ? "Anda" : "pengguna ini"} di semua
							kursus yang terdaftar di sini.
						</Text>
					</Alert>
				</Paper>
			</Stack>
		</Container>
	);
}
