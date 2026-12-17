import {
	ActionIcon,
	Button,
	Group,
	Stack,
	Text,
	TextInput,
	Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import {
	IconArrowDown,
	IconArrowUp,
	IconPlus,
	IconTrash,
} from "@tabler/icons-react";
import { DefaultErrorBoundary } from "app/components/default-error-boundary";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import {
	tryGetAppearanceSettings,
	tryUpdateAppearanceSettings,
} from "@paideia/paideia-backend";
import { z } from "zod";
import {
	ForbiddenResponse,
	forbidden,
	ok,
	StatusCode,
	unauthorized,
} from "app/utils/router/responses";
import type { Route } from "./+types/appearance";
import { typeCreateActionRpc } from "app/utils/router/action-utils";

type AppearanceGlobal = {
	id: number;
	additionalCssStylesheets?: Array<{ url: string }>;
};

export async function loader({ context }: Route.LoaderArgs) {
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

	const settings = await tryGetAppearanceSettings({
		payload,
		// ! this is a system request, we don't care about access control
		overrideAccess: true,
		req: payloadRequest,
	});

	if (!settings.ok) {
		throw new ForbiddenResponse("Gagal mengambil pengaturan tampilan");
	}

	return { settings: settings.value };
}

const createActionRpc = typeCreateActionRpc<Route.ActionArgs>({
	route: "/admin/appearance",
});

const updateAppearanceSettingsRpc = createActionRpc({
	formDataSchema: z.object({
		additionalCssStylesheets: z
			.array(
				z.object({
					url: z.url("Harus berupa URL yang valid"),
				}),
			)
			.optional(),
	}),
	method: "POST",
});

const updateAppearanceSettingsAction = updateAppearanceSettingsRpc.createAction(
	async ({ context, formData }) => {
		const { payload, payloadRequest } = context.get(globalContextKey);
		const userSession = context.get(userContextKey);

		if (!userSession?.isAuthenticated) {
			return unauthorized({ error: "Unauthorized" });
		}
		const currentUser =
			userSession.effectiveUser ?? userSession.authenticatedUser;
		if (currentUser.role !== "admin") {
			return forbidden({ error: "Hanya admin yang dapat mengakses area ini" });
		}

		const updateResult = await tryUpdateAppearanceSettings({
			payload,
			data: {
				additionalCssStylesheets: formData.additionalCssStylesheets?.map(
					(sheet) => sheet.url.toString(),
				),
			},
			req: payloadRequest,
		});

		if (!updateResult.ok) {
			return forbidden({ error: updateResult.error.message });
		}

		return ok({
			success: true as const,
			settings: updateResult.value as unknown as AppearanceGlobal,
		});
	},
);

const useUpdateAppearanceSettings =
	updateAppearanceSettingsRpc.createHook<
		typeof updateAppearanceSettingsAction
	>();

// Export hook for use in components
export { useUpdateAppearanceSettings };

export const action = updateAppearanceSettingsAction;

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
	const actionData = await serverAction();

	if (actionData?.status === StatusCode.Ok) {
		notifications.show({
			title: "Pengaturan tampilan diperbarui",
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
			message: actionData.error,
			color: "red",
		});
	}

	return actionData;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
	return <DefaultErrorBoundary error={error} />;
}

export default function AdminAppearance({ loaderData }: Route.ComponentProps) {
	const { submit: updateAppearanceSettings, isLoading } =
		useUpdateAppearanceSettings();
	const {
		settings: { additionalCssStylesheets },
	} = loaderData;

	const form = useForm({
		mode: "uncontrolled",
		initialValues: {
			stylesheets: additionalCssStylesheets.map((sheet) => ({
				url: sheet.url,
			})),
		},
	});

	const stylesheets = form.getValues().stylesheets;

	const addStylesheet = () => {
		form.insertListItem("stylesheets", { url: "" });
	};

	const removeStylesheet = (index: number) => {
		form.removeListItem("stylesheets", index);
	};

	const moveStylesheet = (index: number, direction: "up" | "down") => {
		if (direction === "up" && index > 0) {
			const item = stylesheets[index]!;
			form.removeListItem("stylesheets", index);
			form.insertListItem("stylesheets", item, index - 1);
		} else if (direction === "down" && index < stylesheets.length - 1) {
			const item = stylesheets[index]!;
			form.removeListItem("stylesheets", index);
			form.insertListItem("stylesheets", item, index + 1);
		}
	};

	const handleSubmit = form.onSubmit((values) => {
		// Filter out empty URLs
		const validStylesheets = values.stylesheets.filter(
			(sheet) => sheet.url && sheet.url.trim() !== "",
		);
		updateAppearanceSettings({
			values: {
				additionalCssStylesheets: validStylesheets,
			},
		});
	});

	return (
		<Stack gap="md" my="lg">
			<title>Lembar Gaya CSS Tambahan | Admin | GezyKBM</title>
			<meta
				name="description"
				content="Tambahkan URL lembar gaya CSS eksternal yang akan dimuat di semua halaman. Lembar gaya dimuat sesuai urutan yang tercantum, sehingga Anda dapat mengendalikan prioritas kaskade CSS. Hanya URL HTTP dan HTTPS yang didukung."
			/>
			<meta
				property="og:title"
				content="Lembar Gaya CSS Tambahan | Admin | GezyKBM"
			/>
			<meta
				property="og:description"
				content="Tambahkan URL lembar gaya CSS eksternal yang akan dimuat di semua halaman. Lembar gaya dimuat sesuai urutan yang tercantum, sehingga Anda dapat mengendalikan prioritas kaskade CSS. Hanya URL HTTP dan HTTPS yang didukung."
			/>
			<Title order={2}>Lembar Gaya CSS Tambahan</Title>
			<Text c="dimmed" size="sm">
				Tambahkan URL lembar gaya CSS eksternal yang akan dimuat di semua
				halaman. Lembar gaya dimuat sesuai urutan yang tercantum, sehingga Anda
				dapat mengendalikan prioritas kaskade CSS. Hanya URL HTTP dan HTTPS yang
				didukung.
			</Text>
			<form method="post" onSubmit={handleSubmit}>
				<Stack gap="sm">
					{stylesheets.map(({ url }, index) => (
						<Group
							key={`${url}-${
								// biome-ignore lint/suspicious/noArrayIndexKey: url may not be unique, index is needed
								index
							}`}
							align="flex-start"
							wrap="nowrap"
						>
							<TextInput
								{...form.getInputProps(`stylesheets.${index}.url`)}
								key={form.key(`stylesheets.${index}.url`)}
								placeholder="https://example.com/style.css"
								style={{ flex: 1 }}
								error={
									form.getValues().stylesheets[index]?.url &&
									!form
										.getValues()
										.stylesheets[index]?.url.match(/^https?:\/\/.+/)
										? "Harus berupa URL HTTP atau HTTPS yang valid"
										: undefined
								}
							/>
							<Group gap="xs" wrap="nowrap">
								<ActionIcon
									variant="subtle"
									onClick={() => moveStylesheet(index, "up")}
									disabled={index === 0}
									aria-label="Pindah ke atas"
								>
									<IconArrowUp size={16} />
								</ActionIcon>
								<ActionIcon
									variant="subtle"
									onClick={() => moveStylesheet(index, "down")}
									disabled={index === stylesheets.length - 1}
									aria-label="Pindah ke bawah"
								>
									<IconArrowDown size={16} />
								</ActionIcon>
								<ActionIcon
									variant="subtle"
									color="red"
									onClick={() => removeStylesheet(index)}
									aria-label="Hapus"
								>
									<IconTrash size={16} />
								</ActionIcon>
							</Group>
						</Group>
					))}
					<Button
						leftSection={<IconPlus size={16} />}
						variant="light"
						onClick={addStylesheet}
						type="button"
					>
						Tambah Lembar Gaya
					</Button>
					{stylesheets.length === 0 && (
						<Text c="dimmed" size="sm" ta="center" py="md">
							Belum ada lembar gaya yang dikonfigurasi. Klik "Tambah Lembar
							Gaya" untuk menambahkannya.
						</Text>
					)}
					<Group justify="flex-start" mt="sm">
						<Button type="submit" loading={isLoading}>
							Simpan perubahan
						</Button>
					</Group>
				</Stack>
			</form>
		</Stack>
	);
}
