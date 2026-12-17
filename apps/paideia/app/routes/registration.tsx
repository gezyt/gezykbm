import {
	Alert,
	Anchor,
	Button,
	Container,
	Paper,
	PasswordInput,
	Stack,
	Text,
	TextInput,
	Title,
} from "@mantine/core";
import { isEmail, useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { IconAlertTriangle } from "@tabler/icons-react";
import { href, Link, redirect } from "react-router";
import { typeCreateActionRpc } from "app/utils/router/action-utils";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import { tryGetRegistrationSettings } from "@paideia/paideia-backend";
import {
	tryGetUserCount,
	tryRegisterFirstUser,
	tryRegisterUser,
} from "@paideia/paideia-backend";
import { devConstants } from "@paideia/paideia-backend";
import { z } from "zod";
import { setCookie } from "~/utils/cookie";
import {
	badRequest,
	ForbiddenResponse,
	InternalServerErrorResponse,
} from "app/utils/router/responses";
import type { Route } from "./+types/registration";

export async function loader({ context }: Route.LoaderArgs) {
	const { payload, envVars, payloadRequest } = context.get(globalContextKey);
	const userSession = context.get(userContextKey);

	const userCount = await tryGetUserCount({
		payload,
		// ! this is a system request, we don't care about access control
		overrideAccess: true,
		req: payloadRequest,
	}).getOrElse(() => {
		throw new InternalServerErrorResponse("Gagal mengambil jumlah pengguna");
	});

	const isFirstUser = userCount === 0;
	const isSandboxMode = envVars.SANDBOX_MODE.enabled;

	// Respect registration settings unless creating the first user

	// if user already login, redirect to dashboard
	if (userSession?.isAuthenticated) {
		return redirect(href("/"));
	}

	const settingsResult = await tryGetRegistrationSettings({
		payload,
		// ! this is a system request, we don't care about access control
		overrideAccess: true,
		req: payloadRequest,
	}).getOrElse(() => {
		throw new ForbiddenResponse("Gagal mengambil pengaturan pendaftaran");
	});

	const registrationDisabled = settingsResult.disableRegistration;

	// console.log("registrationDisabled", registrationDisabled);

	if (registrationDisabled && !isFirstUser) {
		throw new ForbiddenResponse("Pendaftaran dinonaktifkan");
	}

	return {
		NODE_ENV: process.env.NODE_ENV,
		DEV_CONSTANTS: devConstants,
		isFirstUser,
		registrationDisabled,
		isSandboxMode,
	};
}

const createActionRpc = typeCreateActionRpc<Route.ActionArgs>({
	route: "/registration",
});

const registerRpc = createActionRpc({
	formDataSchema: z.object({
		email: z.email(),
		password: z.string().min(8),
		firstName: z.string().min(1),
		lastName: z.string().min(1),
	}),
	method: "POST",
});

const registerAction = registerRpc.createAction(
	async ({ context, formData, request }) => {
		const { payload, requestInfo, envVars, payloadRequest } =
			context.get(globalContextKey);

		// Determine if first user
		const userCountResult = await tryGetUserCount({
			payload,
			// ! this is a system request, we don't care about access control
			overrideAccess: true,
			req: payloadRequest,
		});
		if (!userCountResult.ok) {
			return badRequest({
				success: false,
				error: userCountResult.error.message,
			});
		}
		const userCount = userCountResult.value;
		const isFirstUser = userCount === 0;
		const isSandboxMode = envVars.SANDBOX_MODE.enabled;

		// Respect registration settings unless creating the first user
		const settingsResult = await tryGetRegistrationSettings({
			payload,
			// ! this has override access because it is a system request, we don't care about access control
			overrideAccess: true,
			req: payloadRequest,
		});
		if (
			settingsResult.ok &&
			settingsResult.value.disableRegistration &&
			!isFirstUser
		) {
			return badRequest({
				success: false,
				error: "Pendaftaran dinonaktifkan",
			});
		}

		// For first user, register as admin; otherwise regular registration
		if (isFirstUser) {
			const result = await tryRegisterFirstUser({
				payload,
				email: formData.email,
				password: formData.password,
				firstName: formData.firstName,
				lastName: formData.lastName,
				// ! this is a system request, we don't care about access control
				overrideAccess: true,
				req: payloadRequest,
			});

			if (!result.ok) {
				return badRequest({ success: false, error: result.error.message });
			}

			const { token, exp } = result.value;
			return redirect(href("/"), {
				headers: {
					"Set-Cookie": setCookie(
						token,
						exp,
						requestInfo.domainUrl,
						request.headers,
						payload,
					),
				},
			});
		}

		// In sandbox mode, all registrations get admin role
		const registrationRole = isSandboxMode ? "admin" : "student";

		const result = await tryRegisterUser({
			payload,
			email: formData.email,
			password: formData.password,
			firstName: formData.firstName,
			lastName: formData.lastName,
			role: registrationRole,
			// ! this is a system request, we don't care about access control
			overrideAccess: true,
			req: payloadRequest,
		});

		if (!result.ok) {
			return badRequest({ success: false, error: result.error.message });
		}

		const { token, exp } = result.value;
		return redirect(href("/"), {
			headers: {
				"Set-Cookie": setCookie(
					token,
					exp,
					requestInfo.domainUrl,
					request.headers,
					payload,
				),
			},
		});
	},
);

const useRegister = registerRpc.createHook<typeof registerAction>();

// Export hook for use in component
export { useRegister };

export const action = registerAction;

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
	const actionData = await serverAction();

	if (actionData?.success) {
		notifications.show({
			title: "Pendaftaran berhasil",
			message: "Selamat datang di GezyKBM!",
			color: "green",
		});
	} else if ("error" in actionData) {
		notifications.show({
			title: "Pendaftaran gagal",
			message: actionData?.error,
			color: "red",
		});
	}
	return actionData;
}

export default function RegistrationView({ loaderData }: Route.ComponentProps) {
	const {
		NODE_ENV,
		DEV_CONSTANTS,
		isFirstUser,
		registrationDisabled,
		isSandboxMode,
	} = loaderData;

	return (
		<Container
			size="sm"
			py="xl"
			style={{
				height: "100vh",
				flex: 1,
				display: "flex",
				justifyContent: "center",
				alignItems: "center",
			}}
		>
			<title>Daftar | GezyKBM</title>
			<meta name="description" content="Buat akun GezyKBM Anda" />
			<meta property="og:title" content="Daftar | GezyKBM" />
			<meta
				property="og:description"
				content="Buat akun GezyKBM Anda"
			/>

			<Paper
				withBorder
				shadow="md"
				p="lg"
				radius="md"
				style={{ width: 400, margin: "0 auto" }}
			>
				<Stack gap="md">
					<Title order={1} ta="center">
						Daftar
					</Title>
					{isSandboxMode && (
						<Alert
							icon={<IconAlertTriangle size={20} />}
							title="Mode Sandbox Aktif"
							color="yellow"
							variant="light"
						>
							<Text size="sm">
								<strong>Peringatan:</strong> Mode sandbox saat ini aktif. Anda
								akan otomatis menerima peran admin setelah mendaftar, dan Anda
								dapat bebas mengubah peran sistem Anda. Ini dimaksudkan untuk pengujian
								dan pengembangan saja. Data bersifat sementara dan akan
								diatur ulang setiap tengah malam.
							</Text>
						</Alert>
					)}
					{isFirstUser && (
						<Alert color="green" title="Pengguna pertama">
							Anda sedang membuat akun pertama. Akun ini akan diberi akses
							admin.
						</Alert>
					)}
					<RegistrationClient
						NODE_ENV={NODE_ENV}
						DEV_CONSTANTS={DEV_CONSTANTS}
					/>
					{!registrationDisabled && !isFirstUser && (
						<Text ta="center" c="dimmed" size="sm" style={{ marginTop: "4px" }}>
							<Anchor component={Link} to={href("/login")} underline="always">
								Sudah punya akun? Masuk
							</Anchor>
						</Text>
					)}
				</Stack>
			</Paper>
		</Container>
	);
}

export function RegistrationClient({
	NODE_ENV,
	DEV_CONSTANTS,
}: {
	NODE_ENV: string | undefined;
	DEV_CONSTANTS: typeof devConstants;
}) {
	const { submit: register, isLoading } = useRegister();

	const form = useForm({
		mode: "uncontrolled",
		initialValues: {
			email: "",
			password: "",
			confirmPassword: "",
			firstName: "",
			lastName: "",
		},
		validate: {
			email: isEmail("Email tidak valid"),
			password: (value) =>
				value.length < 8 ? "Kata sandi harus minimal 8 karakter" : null,
			confirmPassword: (value, values) =>
				value !== values.password ? "Kata sandi tidak cocok" : null,
			firstName: (value) => (!value ? "Nama depan wajib diisi" : null),
			lastName: (value) => (!value ? "Nama belakang wajib diisi" : null),
		},
	});

	const handleAutoFill = () => {
		form.setValues({
			email: DEV_CONSTANTS.ADMIN_EMAIL,
			password: DEV_CONSTANTS.ADMIN_PASSWORD,
			confirmPassword: DEV_CONSTANTS.ADMIN_PASSWORD,
			firstName: "Admin",
			lastName: "User",
		});
	};

	return (
		<form
			onSubmit={form.onSubmit(async (values) => {
				await register({
					values: {
						email: values.email,
						password: values.password,
						firstName: values.firstName,
						lastName: values.lastName,
					},
				});
			})}
			style={{ display: "flex", flexDirection: "column", gap: "16px" }}
		>
			{NODE_ENV === "development" && (
				<Button
					onClick={handleAutoFill}
					variant="light"
					color="gray"
					fullWidth
					size="sm"
				>
					🚀 Isi Otomatis (Khusus Dev)
				</Button>
			)}

			<TextInput
				{...form.getInputProps("email")}
				key={form.key("email")}
				label="Email"
				placeholder="Masukkan email Anda"
				required
			/>

			<TextInput
				{...form.getInputProps("firstName")}
				key={form.key("firstName")}
				label="Nama Depan"
				placeholder="Masukkan nama depan Anda"
				required
			/>

			<TextInput
				{...form.getInputProps("lastName")}
				key={form.key("lastName")}
				label="Nama Belakang"
				placeholder="Masukkan nama belakang Anda"
				required
			/>

			<PasswordInput
				{...form.getInputProps("password")}
				key={form.key("password")}
				label="Kata Sandi"
				placeholder="Masukkan kata sandi Anda"
				required
			/>

			<PasswordInput
				{...form.getInputProps("confirmPassword")}
				key={form.key("confirmPassword")}
				label="Konfirmasi Kata Sandi"
				placeholder="Konfirmasi kata sandi Anda"
				required
			/>

			<Button type="submit" loading={isLoading} style={{ marginTop: "16px" }}>
				Buat Akun
			</Button>
		</form>
	);
}
