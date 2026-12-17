import {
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
import { Link, redirect } from "react-router";
import { typeCreateActionRpc } from "app/utils/router/action-utils";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import { tryGetRegistrationSettings } from "@paideia/paideia-backend";
import { tryGetUserCount, tryLogin } from "@paideia/paideia-backend";
import { devConstants } from "@paideia/paideia-backend";
import { z } from "zod";
import { setCookie } from "~/utils/cookie";
import {
	badRequest,
	InternalServerErrorResponse,
} from "app/utils/router/responses";
import type { Route } from "./+types/login";
import { getRouteUrl } from "app/utils/router/search-params-utils";

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loader = createRouteLoader()(async ({ context, request }) => {
	const { payloadRequest } = context.get(globalContextKey);
	// Mock loader - just return some basic data
	const userSession = context.get(userContextKey);

	if (userSession?.isAuthenticated) {
		return redirect(
			getRouteUrl("/", {
				searchParams: {},
			}),
		);
	}

	const { payload } = context.get(globalContextKey);

	const [userCount, settingsResult] = await Promise.all([
		tryGetUserCount({
			payload,
			// ! this is a system request, we dont care about access control
			overrideAccess: true,
			req: payloadRequest,
		}).getOrElse(() => {
			throw new InternalServerErrorResponse("Gagal mengambil jumlah pengguna");
		}),
		tryGetRegistrationSettings({
			payload,
			// ! this is a system request, we don't care about access control
			overrideAccess: true,
			req: payloadRequest,
		}).getOrElse(() => {
			throw new InternalServerErrorResponse(
				"Gagal mengambil pengaturan pendaftaran",
			);
		}),
	]);

	if (userCount === 0) {
		return redirect(getRouteUrl("/registration", {}));
	}

	const registrationDisabled = settingsResult.disableRegistration;

	return {
		user: null,
		message: "Selamat datang di halaman masuk",
		ssoError: new URL(request.url).searchParams.get("error"),
		NODE_ENV: process.env.NODE_ENV,
		DEV_CONSTANTS: devConstants,
		registrationDisabled,
	};
});

const loginSchema = z.object({
	email: z.email(),
	password: z.string().min(6),
});

const createActionRpc = typeCreateActionRpc<Route.ActionArgs>({
	route: "/login",
});

const loginRpc = createActionRpc({
	formDataSchema: loginSchema,
	method: "POST",
});

const loginAction = loginRpc.createAction(
	async ({ context, formData, request }) => {
		const { payload, requestInfo } = context.get(globalContextKey);
		const userSession = context.get(userContextKey);
		if (userSession?.isAuthenticated) {
			return redirect(getRouteUrl("/", { searchParams: {} }));
		}

		const loginResult = await tryLogin({
			payload,
			email: formData.email,
			password: formData.password,
			req: request,
		});

		if (!loginResult.ok) {
			return badRequest({
				success: false,
				error: "Email atau kata sandi salah",
			});
		}

		const { token, exp } = loginResult.value;

		return redirect(getRouteUrl("/", { searchParams: {} }), {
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

const useLogin = loginRpc.createHook<typeof loginAction>();

// Export hook for use in component
export { useLogin };

export const action = loginAction;

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
	const actionData = await serverAction();

	if (actionData?.success) {
		notifications.show({
			title: "Berhasil masuk",
			message: "Anda sekarang sudah masuk",
		});
	} else if ("error" in actionData) {
		notifications.show({
			title: "Gagal masuk",
			message: actionData?.error,
		});
	}
	return actionData;
}

export default function LoginPage({ loaderData }: Route.ComponentProps) {
	const { message, NODE_ENV, DEV_CONSTANTS, registrationDisabled, ssoError } =
		loaderData;
	const { submit: login, isLoading } = useLogin();
	const form = useForm({
		mode: "uncontrolled",
		cascadeUpdates: true,
		initialValues: {
			email: "",
			password: "",
		},
		validate: {
			email: isEmail("Email tidak valid"),
			password: (value) =>
				value.length < 6 ? "Kata sandi harus minimal 6 karakter" : null,
		},
	});

	const handleAutoFill = () => {
		form.setValues({
			email: DEV_CONSTANTS.ADMIN_EMAIL,
			password: DEV_CONSTANTS.ADMIN_PASSWORD,
		});
	};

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
			<title>Masuk | GezyKBM</title>
			<meta
				name="description"
				content="Masuk ke Paideia, Sistem Manajemen Pembelajaran"
			/>
			<meta property="og:title" content="Masuk | GezyKBM" />
			<meta
				property="og:description"
				content="Masuk ke Paideia, Sistem Manajemen Pembelajaran"
			/>

			<Paper
				withBorder
				shadow="md"
				p="lg"
				radius="md"
				style={{ width: 400, margin: "0 auto" }}
			>
				<Title order={1} ta="center" mb="md">
					Masuk
				</Title>
				<Text ta="center" mb="lg">
					{message}
				</Text>

				{ssoError && (
					<Text ta="center" c="red" size="sm" mb="md">
						{ssoError}
					</Text>
				)}

				<Button
					component="a"
					href="/api/v1/auth/sso/start"
					fullWidth
					size="lg"
					variant="light"
					mb="md"
				>
					Masuk dengan GezyLogin
				</Button>

				<Text ta="center" c="dimmed" size="sm" mb="md">
					atau masuk dengan email
				</Text>

				{NODE_ENV === "development" && (
					<Button
						onClick={handleAutoFill}
						variant="light"
						color="gray"
						fullWidth
						mb="md"
						size="sm"
					>
						🚀 Isi Otomatis (Khusus Dev)
					</Button>
				)}

				<form
					onSubmit={form.onSubmit(async (values) => {
						await login({
							values: {
								email: values.email,
								password: values.password,
							},
						});
					})}
				>
					<TextInput
						{...form.getInputProps("email")}
						key={form.key("email")}
						label="Email"
						placeholder="Masukkan email Anda"
						type="email"
						required
						mb="md"
					/>

					<PasswordInput
						{...form.getInputProps("password")}
						key={form.key("password")}
						label="Kata Sandi"
						placeholder="Masukkan kata sandi Anda"
						required
						mb="lg"
					/>

					<Stack gap="sm">
						<Button type="submit" fullWidth size="lg" loading={isLoading}>
							Masuk
						</Button>
						{!registrationDisabled && (
							<Text ta="center" c="dimmed" size="sm">
								<Anchor
									component={Link}
									to={getRouteUrl("/registration", {})}
									underline="always"
								>
									Buat akun
								</Anchor>
							</Text>
						)}
					</Stack>
				</form>
			</Paper>
		</Container>
	);
}
