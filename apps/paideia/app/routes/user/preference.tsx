import {
	Button,
	Container,
	Group,
	Paper,
	Radio,
	Stack,
	Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { pick } from "es-toolkit";
import { href } from "react-router";
import { typeCreateActionRpc } from "app/utils/router/action-utils";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import { tryFindUserById, tryUpdateUser } from "@paideia/paideia-backend";
import { z } from "zod";
import {
	badRequest,
	ForbiddenResponse,
	NotFoundResponse,
	ok,
} from "app/utils/router/responses";
import type { Route } from "./+types/preference";

const createLoaderInstance = typeCreateLoader<Route.LoaderArgs>();
const createRouteLoader = createLoaderInstance({});

export const loader = createRouteLoader(async ({ context, params }) => {
	const { payload, payloadRequest } = context.get(globalContextKey);
	const userSession = context.get(userContextKey);
	const { id } = params;

	if (!userSession?.isAuthenticated) {
		throw new NotFoundResponse("Unauthorized");
	}

	// Use effectiveUser if impersonating, otherwise use authenticatedUser
	const currentUser =
		userSession.effectiveUser || userSession.authenticatedUser;

	// Determine which user to edit
	let targetUserId: number;
	if (id !== undefined) {
		// If id is provided, check if the user is admin
		if (Number(id) !== currentUser.id && currentUser.role !== "admin") {
			throw new ForbiddenResponse("Hanya admin yang dapat mengubah pengguna lain");
		}
		targetUserId = Number(id);
	} else {
		// If no id provided, edit current user
		targetUserId = currentUser.id;
	}

	// Fetch the target user
	const targetUser = await tryFindUserById({
		payload,
		userId: targetUserId,
		req: payloadRequest,
	}).getOrElse(() => {
		throw new NotFoundResponse("User not found");
	});

	return {
		user: pick(targetUser, [
			"id",
			"firstName",
			"lastName",
			"bio",
			"theme",
			"direction",
		]),
		params,
	};
})!;

const createActionRpc = typeCreateActionRpc<Route.ActionArgs>({
	route: "/user/preference/:id?",
});

const createUpdatePreferenceActionRpc = createActionRpc({
	formDataSchema: z.object({
		theme: z.enum(["light", "dark"]),
		direction: z.enum(["ltr", "rtl"]),
	}),
	method: "POST",
});

const updatePreferenceAction = createUpdatePreferenceActionRpc.createAction(
	async ({ context, formData }) => {
		const { payload, payloadRequest } = context.get(globalContextKey);
		const userSession = context.get(userContextKey);

		if (!userSession?.isAuthenticated) {
			throw new NotFoundResponse("Unauthorized");
		}

		// Use effectiveUser if impersonating, otherwise use authenticatedUser
		const currentUser =
			userSession.effectiveUser || userSession.authenticatedUser;

		// Update user theme and direction
		const updateResult = await tryUpdateUser({
			payload,
			userId: currentUser.id,
			data: {
				theme: formData.theme,
				direction: formData.direction,
			},
			req: payloadRequest,
		});

		if (!updateResult.ok) {
			return badRequest({
				success: false,
				error: "Gagal memperbarui preferensi.",
			});
		}

		return ok({ success: true });
	},
);

const useUpdateUserPreference =
	createUpdatePreferenceActionRpc.createHook<typeof updatePreferenceAction>();

// Export hook for use in components
export { useUpdateUserPreference };

export const action = updatePreferenceAction;

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
	const actionData = await serverAction();

	if (actionData?.success) {
		notifications.show({
			title: "Berhasil",
			message: "Preferensi berhasil diperbarui!",
			color: "green",
		});
	} else if (actionData && "error" in actionData) {
		notifications.show({
			title: "Galat",
			message: actionData.error as string,
			color: "red",
		});
	}

	return actionData;
}

export default function PreferencesPage({ loaderData }: Route.ComponentProps) {
	const { user } = loaderData;
	const { submit: updatePreference, isLoading } = useUpdateUserPreference();
	const form = useForm({
		mode: "uncontrolled",
		initialValues: {
			theme: loaderData.user.theme,
			direction: loaderData.user.direction ?? "ltr",
		},
	});

	const handleSubmit = form.onSubmit((values) => {
		updatePreference({
			params: {
				id: user.id,
			},
			values: {
				theme: values.theme as "light" | "dark",
				direction: values.direction as "ltr" | "rtl",
			},
		});
	});

	return (
		<Container size="lg" py="xl">
			<title>Preferensi | GezyKBM</title>
			<meta name="description" content="Kelola preferensi dan pengaturan Anda" />
			<meta property="og:title" content="Preferensi | GezyKBM" />
			<meta
				property="og:description"
				content="Kelola preferensi dan pengaturan Anda"
			/>

			<Stack gap="xl">
				<Paper withBorder shadow="md" p="xl" radius="md">
					<Title order={2} mb="md">
						Preferensi
					</Title>

					<form onSubmit={handleSubmit}>
						<Stack gap="md">
							<Radio.Group
								{...form.getInputProps("theme")}
								key={form.key("theme")}
								label="Tema"
								description="Pilih skema warna yang Anda sukai"
							>
								<Group mt="xs">
									<Radio value="light" label="Terang" />
									<Radio value="dark" label="Gelap" />
								</Group>
							</Radio.Group>

							<Radio.Group
								{...form.getInputProps("direction")}
								key={form.key("direction")}
								label="Arah Teks"
								description="Pilih arah teks yang Anda sukai"
							>
								<Group mt="xs">
									<Radio value="ltr" label="Kiri ke Kanan" />
									<Radio value="rtl" label="Kanan ke Kiri" />
								</Group>
							</Radio.Group>

							<Group justify="flex-end">
								<Button type="submit" loading={isLoading}>
									Simpan Preferensi
								</Button>
							</Group>
						</Stack>
					</form>
				</Paper>
			</Stack>
		</Container>
	);
}
