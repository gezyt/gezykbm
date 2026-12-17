import { Button, Group, Stack, Switch, Title } from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import {
	createActionMap,
	typeCreateActionRpc,
} from "app/utils/router/action-utils";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import {
	tryGetRegistrationSettings,
	tryUpdateRegistrationSettings,
} from "@paideia/paideia-backend";
import { z } from "zod";
import {
	badRequest,
	ForbiddenResponse,
	forbidden,
	ok,
	StatusCode,
	unauthorized,
} from "app/utils/router/responses";
import type { Route } from "./+types/registration";

enum Action {
	Update = "update",
}

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loader = createRouteLoader()(async ({ context }) => {
	const { payload, payloadRequest } = context.get(globalContextKey);
	const userSession = context.get(userContextKey);

	if (!userSession?.isAuthenticated) {
		throw new ForbiddenResponse("Unauthorized");
	}
	const currentUser =
		userSession.effectiveUser ?? userSession.authenticatedUser;
	if (currentUser.role !== "admin") {
		throw new ForbiddenResponse("Hanya admin yang dapat mengakses area ini");
	}

	const settings = await tryGetRegistrationSettings({
		payload,
		req: payloadRequest,
	}).getOrElse(() => {
		throw new ForbiddenResponse("Gagal mengambil pengaturan pendaftaran");
	});

	return { settings };
});

const createActionRpc = typeCreateActionRpc<Route.ActionArgs>({
	route: "/admin/registration",
});

const updateRegistrationRpc = createActionRpc({
	formDataSchema: z.object({
		disableRegistration: z.boolean().optional(),
		showRegistrationButton: z.boolean().optional(),
	}),
	method: "POST",
	action: Action.Update,
});

const updateRegistrationAction = updateRegistrationRpc.createAction(
	async ({ context, formData }) => {
		const { payload, payloadRequest } = context.get(globalContextKey);
		const userSession = context.get(userContextKey);

		if (!userSession?.isAuthenticated) {
			return unauthorized({
				success: false,
				error: "Unauthorized",
			});
		}

		const currentUser =
			userSession.effectiveUser ?? userSession.authenticatedUser;

		if (!currentUser) {
			return unauthorized({
				success: false,
				error: "Unauthorized",
			});
		}

		if (currentUser.role !== "admin") {
			return forbidden({
				success: false,
				error: "Hanya admin yang dapat mengakses area ini",
			});
		}

		const { disableRegistration, showRegistrationButton } = formData;

		const updateResult = await tryUpdateRegistrationSettings({
			payload,
			req: payloadRequest,
			data: {
				disableRegistration,
				showRegistrationButton,
			},
			overrideAccess: false,
		});

		if (!updateResult.ok) {
			return badRequest({
				success: false,
				error: updateResult.error.message,
			});
		}

		return ok({
			success: true,
			settings: updateResult.value,
		});
	},
);

const useUpdateRegistration =
	updateRegistrationRpc.createHook<typeof updateRegistrationAction>();

// Export hook for use in component
export { useUpdateRegistration };

const [action] = createActionMap({
	[Action.Update]: updateRegistrationAction,
});

export { action };

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
	const actionData = await serverAction();

	if (actionData?.status === StatusCode.Ok) {
		notifications.show({
			title: "Pengaturan pendaftaran diperbarui",
			message: "Perubahan Anda telah disimpan.",
			color: "green",
		});
	} else if (
		actionData?.status === StatusCode.BadRequest ||
		actionData?.status === StatusCode.Unauthorized ||
		actionData?.status === StatusCode.Forbidden
	) {
		notifications.show({
			title: "Gagal memperbarui",
			message: actionData?.error || "Gagal memperbarui pengaturan pendaftaran",
			color: "red",
		});
	}

	return actionData;
}

export default function AdminRegistration({
	loaderData,
}: Route.ComponentProps) {
	const { submit: updateRegistration, isLoading } = useUpdateRegistration();
	const {
		settings: { disableRegistration, showRegistrationButton },
	} = loaderData;

	const form = useForm({
		mode: "uncontrolled",
		initialValues: {
			disableRegistration: disableRegistration,
			showRegistrationButton: showRegistrationButton,
		},
	});

	return (
		<Stack gap="md" my="lg">
			<title>Pengaturan Pendaftaran | Admin | GezyKBM</title>
			<meta name="description" content="Atur pengaturan pendaftaran pengguna" />
			<meta
				property="og:title"
				content="Pengaturan Pendaftaran | Admin | GezyKBM"
			/>
			<meta
				property="og:description"
				content="Atur pengaturan pendaftaran pengguna"
			/>
			{/* <pre>
                {JSON.stringify(loaderData, null, 2)}
            </pre> */}
			<Title order={2}>Pendaftaran</Title>
			<form
				onSubmit={form.onSubmit(async (values) => {
					await updateRegistration({
						values: {
							disableRegistration: values.disableRegistration,
							showRegistrationButton: values.showRegistrationButton,
						},
					});
				})}
			>
				<Stack gap="sm">
					<Switch
						{...form.getInputProps("disableRegistration", { type: "checkbox" })}
						key={form.key("disableRegistration")}
						label="Nonaktifkan Pendaftaran Mandiri"
					/>
					{!form.values.disableRegistration && (
						<Switch
							{...form.getInputProps("showRegistrationButton", {
								type: "checkbox",
							})}
							key={form.key("showRegistrationButton")}
							label="Tampilkan Tombol Daftar"
						/>
					)}
					<Group justify="flex-start" mt="sm">
						<Button type="submit" loading={isLoading} disabled={isLoading}>
							Simpan perubahan
						</Button>
					</Group>
				</Stack>
			</form>
		</Stack>
	);
}
