import {
	Alert,
	Button,
	Container,
	Paper,
	Radio,
	Stack,
	Text,
	Textarea,
	TextInput,
	Title,
} from "@mantine/core";
import { isEmail, useForm } from "@mantine/form";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import {
	IconAlertTriangle,
	IconInfoCircle,
	IconMail,
} from "@tabler/icons-react";
import { href } from "react-router";
import { typeCreateActionRpc } from "app/utils/router/action-utils";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import { trySendEmail } from "@paideia/paideia-backend";
import { z } from "zod";
import {
	badRequest,
	ForbiddenResponse,
	ok,
	StatusCode,
} from "app/utils/router/responses";
import type { Route } from "./+types/test-email";

const createActionRpc = typeCreateActionRpc<Route.ActionArgs>({
	route: "/admin/test-email",
});

const predefinedSchema = z.object({
	messageType: z.literal("predefined"),
	recipient: z.email("Alamat email tidak valid"),
});

const customSchema = z.object({
	messageType: z.literal("custom"),
	recipient: z.email("Alamat email tidak valid"),
	subject: z.string().min(1, "Subjek wajib diisi"),
	body: z.string().min(1, "Isi wajib diisi"),
});

const actionSchema = z.discriminatedUnion("messageType", [
	predefinedSchema,
	customSchema,
]);

const sendTestEmailRpc = createActionRpc({
	formDataSchema: actionSchema,
	method: "POST",
});

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loader = createRouteLoader()(async ({ context }) => {
	const { envVars } = context.get(globalContextKey);
	const userSession = context.get(userContextKey);

	if (!userSession?.isAuthenticated) {
		throw new ForbiddenResponse("Anda harus masuk terlebih dahulu");
	}

	const currentUser =
		userSession.effectiveUser || userSession.authenticatedUser;

	if (currentUser.role !== "admin") {
		throw new ForbiddenResponse("Hanya admin yang dapat mengakses halaman ini");
	}

	// Check if email is configured
	const resendConfigured = !!envVars.RESEND_API_KEY.value;
	const smtpConfigured =
		!!envVars.SMTP_HOST.value &&
		!!envVars.SMTP_USER.value &&
		!!envVars.SMTP_PASS.value;
	const emailConfigured = resendConfigured || smtpConfigured;

	// if (!emailConfigured) {
	// 	throw new NotFoundResponse(
	// 		"Email is not configured. Please configure SMTP settings in environment variables.",
	// 	);
	// }

	return {
		emailProvider: resendConfigured ? "resend" : smtpConfigured ? "smtp" : null,
		resendApiKeySet: resendConfigured,
		fromAddress:
			envVars.EMAIL_FROM_ADDRESS.value ??
			envVars.EMAIL_FROM_ADDRESS.default ??
			"",
		fromName:
			envVars.EMAIL_FROM_NAME.value ?? envVars.EMAIL_FROM_NAME.default ?? "",
		smtpHost: envVars.SMTP_HOST.value || "",
		smtpUser: envVars.SMTP_USER.value || "",
		emailConfigured,
	};
});

const sendTestEmailAction = sendTestEmailRpc.createAction(
	async ({ context, formData }) => {
		const { payload, platformInfo, payloadRequest } =
			context.get(globalContextKey);
		const userSession = context.get(userContextKey);

		if (!userSession?.isAuthenticated) {
			return badRequest({
				success: false,
				error: "Anda harus masuk terlebih dahulu",
			});
		}

		const currentUser =
			userSession.effectiveUser || userSession.authenticatedUser;

		if (currentUser.role !== "admin") {
			return badRequest({
				success: false,
				error: "Hanya admin yang dapat mengirim email uji",
			});
		}

		let subject: string;
		let body: string;

		if (formData.messageType === "predefined") {
			const now = new Date().toISOString();
			subject = "Email uji dari GezyKBM";
			body = `
			<html>
				<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
					<h2 style="color: #2c5282;">Email Uji dari GezyKBM</h2>
					<p>Ini adalah email uji untuk memverifikasi konfigurasi email Anda.</p>
					<hr style="border: 1px solid #e2e8f0; margin: 20px 0;">
					<h3 style="color: #4a5568;">Informasi Sistem</h3>
					<ul style="list-style: none; padding: 0;">
						<li><strong>Waktu Server:</strong> ${now}</li>
						<li><strong>Platform:</strong> ${platformInfo.platform}</li>
						<li><strong>Lingkungan:</strong> ${process.env.NODE_ENV || "unknown"}</li>
						<li><strong>Dikirim Oleh:</strong> ${currentUser.email}</li>
					</ul>
					<hr style="border: 1px solid #e2e8f0; margin: 20px 0;">
					<p style="color: #718096; font-size: 14px;">
						Jika Anda menerima email ini, konfigurasi SMTP Anda berfungsi dengan benar.
					</p>
				</body>
			</html>
		`;
		} else {
			subject = formData.subject;
			body = `
			<html>
				<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
					${formData.body.replace(/\n/g, "<br>")}
				</body>
			</html>
		`;
		}

		const result = await trySendEmail({
			payload,
			to: formData.recipient,
			subject,
			html: body,
			req: payloadRequest,
		});

		if (!result.ok) {
			return badRequest({
				success: false,
				error: result.error.message,
			});
		}

		return ok({
			success: true,
			message: `Email uji berhasil dikirim ke ${formData.recipient}`,
		});
	},
);

const useSendTestEmail =
	sendTestEmailRpc.createHook<typeof sendTestEmailAction>();

// Export hook for use in components
export { useSendTestEmail };

export const action = sendTestEmailAction;

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
	const actionData = await serverAction();

	if (actionData?.status === StatusCode.Ok) {
		notifications.show({
			title: "Berhasil",
			message: actionData?.message || "Email berhasil dikirim",
			color: "green",
		});
	} else if (actionData?.status === StatusCode.BadRequest) {
		notifications.show({
			title: "Kesalahan",
			message: actionData?.error || "Gagal mengirim email",
			color: "red",
		});
	}
	return actionData;
}

export default function TestEmailPage({ loaderData }: Route.ComponentProps) {
	const {
		emailProvider,
		resendApiKeySet,
		fromAddress,
		fromName,
		smtpHost,
		smtpUser,
		emailConfigured,
	} = loaderData;
	const { submit: sendTestEmail, isLoading } = useSendTestEmail();

	const form = useForm({
		mode: "uncontrolled",
		initialValues: {
			messageType: "predefined",
			recipient: "",
			subject: "",
			body: "",
		},
		validate: {
			recipient: isEmail("Alamat email tidak valid"),
			subject: (value, values) =>
				values.messageType === "custom" && !value ? "Subjek wajib diisi" : null,
			body: (value, values) =>
				values.messageType === "custom" && !value ? "Isi wajib diisi" : null,
		},
	});

	const handleSubmit = async (values: typeof form.values) => {
		async function sendMail() {
			await sendTestEmail({
				values:
					values.messageType === "custom"
						? {
								messageType: "custom",
								recipient: values.recipient,
								subject: values.subject,
								body: values.body,
							}
						: {
								messageType: "predefined",
								recipient: values.recipient,
							},
			});
		}
		// If email is not configured, show confirmation modal
		if (!emailConfigured) {
			modals.openConfirmModal({
				title: "Email Belum Dikonfigurasi",
				children: (
					<Stack gap="sm">
						<Text size="sm">
							Email saat ini belum dikonfigurasi di sistem ini. Email uji akan
							gagal dikirim.
						</Text>
						<Text size="sm" fw={500}>
							Apakah Anda tetap ingin melanjutkan?
						</Text>
						<Alert color="orange" icon={<IconAlertTriangle size={16} />}>
							<Text size="xs">
								Untuk mengonfigurasi email, atur RESEND_API_KEY (untuk Resend)
								atau SMTP_HOST, SMTP_USER, dan SMTP_PASS (untuk SMTP). Secara
								opsional atur EMAIL_FROM_ADDRESS dan EMAIL_FROM_NAME untuk kedua
								penyedia.
							</Text>
						</Alert>
					</Stack>
				),
				labels: { confirm: "Lanjutkan Saja", cancel: "Batal" },
				confirmProps: { color: "orange" },
				onConfirm: sendMail,
			});
			return;
		}

		// Email is configured, send directly
		await sendMail();
	};

	const messageType = form.getValues().messageType;

	const title = "Uji Konfigurasi Email | Admin | GezyKBM";

	return (
		<Container size="md" py="xl">
			<title>{title}</title>
			<meta name="description" content="Uji konfigurasi email di GezyKBM" />
			<meta property="og:title" content={title} />
			<meta
				property="og:description"
				content="Uji konfigurasi email di GezyKBM"
			/>

			<Stack gap="xl">
				<div>
					<Title order={2}>Uji Konfigurasi Email</Title>
					<Text c="dimmed" mt="xs">
						Verifikasi pengaturan email untuk situs GezyKBM ini dengan
						mengirim pesan email uji ke alamat yang Anda tentukan.
					</Text>
				</div>

				{/* Warning when email is not configured */}
				{!emailConfigured && (
					<Alert
						icon={<IconAlertTriangle size={20} />}
						title="Email Belum Dikonfigurasi"
						color="orange"
					>
						<Text size="sm">
							Email saat ini belum dikonfigurasi di sistem ini. Email uji apa
							pun akan gagal dikirim. Untuk mengonfigurasi email, lakukan salah
							satu:
						</Text>
						<Stack gap="xs" mt="xs">
							<Text size="sm">
								<strong>Opsi 1 (Resend):</strong> Atur{" "}
								<strong>RESEND_API_KEY</strong> variabel lingkungan (secara
								opsional <strong>EMAIL_FROM_ADDRESS</strong> and{" "}
								<strong>EMAIL_FROM_NAME</strong>).
							</Text>
							<Text size="sm">
								<strong>Opsi 2 (SMTP):</strong> Atur <strong>SMTP_HOST</strong>,{" "}
								<strong>SMTP_USER</strong>, dan <strong>SMTP_PASS</strong>{" "}
								variabel lingkungan (secara opsional{" "}
								<strong>EMAIL_FROM_ADDRESS</strong> and{" "}
								<strong>EMAIL_FROM_NAME</strong>).
							</Text>
						</Stack>
					</Alert>
				)}

				{/* Email Configuration Info */}
				<Alert
					icon={<IconInfoCircle size={20} />}
					title="Konfigurasi Email Saat Ini"
					color={emailConfigured ? "blue" : "gray"}
				>
					<Stack gap="xs">
						<Text size="sm">
							<strong>Penyedia:</strong>{" "}
							{emailProvider === "resend"
								? "Resend"
								: emailProvider === "smtp"
									? "SMTP (Nodemailer)"
									: "Belum dikonfigurasi"}
						</Text>
						{emailProvider === "resend" && (
							<>
								<Text size="sm">
									<strong>Kunci API Resend:</strong>{" "}
									{resendApiKeySet
										? "✓ Diatur (tersembunyi)"
										: "(belum diatur)"}
								</Text>
								<Text size="sm">
									<strong>Alamat Pengirim:</strong> {fromAddress || "(bawaan)"}
								</Text>
								<Text size="sm">
									<strong>Nama Pengirim:</strong> {fromName || "(bawaan)"}
								</Text>
							</>
						)}
						{emailProvider === "smtp" && (
							<>
								<Text size="sm">
									<strong>Host SMTP:</strong> {smtpHost || "(belum diatur)"}
								</Text>
								<Text size="sm">
									<strong>Pengguna SMTP:</strong> {smtpUser || "(belum diatur)"}
								</Text>
								<Text size="sm">
									<strong>Alamat Pengirim:</strong> {fromAddress || "(bawaan)"}
								</Text>
								<Text size="sm">
									<strong>Nama Pengirim:</strong> {fromName || "(bawaan)"}
								</Text>
							</>
						)}
						{!emailProvider && (
							<>
								<Text size="sm">
									<strong>Alamat Pengirim:</strong>{" "}
									{fromAddress || "(bawaan, belum dikonfigurasi)"}
								</Text>
								<Text size="sm">
									<strong>Nama Pengirim:</strong>{" "}
									{fromName || "(bawaan, belum dikonfigurasi)"}
								</Text>
							</>
						)}
					</Stack>
				</Alert>

				{/* Test Email Form */}
				<Paper withBorder shadow="sm" p="xl" radius="md">
					<form onSubmit={form.onSubmit(handleSubmit)}>
						<Stack gap="md">
							<Radio.Group
								label="Jenis Pesan"
								description="Pilih antara pesan uji yang telah ditentukan atau pesan kustom"
								key={form.key("messageType")}
								{...form.getInputProps("messageType")}
							>
								<Stack mt="xs" gap="xs">
									<Radio
										value="predefined"
										label="Pesan uji yang telah ditentukan dengan informasi sistem"
									/>
									<Radio value="custom" label="Pesan kustom" />
								</Stack>
							</Radio.Group>

							<TextInput
								label="Alamat Email Penerima"
								placeholder="user@example.com"
								description="Masukkan alamat email tujuan pengiriman email uji"
								required
								leftSection={<IconMail size={16} />}
								key={form.key("recipient")}
								{...form.getInputProps("recipient")}
							/>

							{messageType === "custom" && (
								<>
									<TextInput
										label="Subjek"
										placeholder="Subjek Email Uji"
										description="Masukkan subjek untuk email uji Anda"
										required
										key={form.key("subject")}
										{...form.getInputProps("subject")}
									/>

									<Textarea
										label="Isi Pesan"
										placeholder="Masukkan pesan kustom Anda di sini..."
										description="Masukkan isi konten untuk email uji Anda"
										required
										minRows={6}
										key={form.key("body")}
										{...form.getInputProps("body")}
									/>
								</>
							)}

							<Button
								type="submit"
								loading={isLoading}
								leftSection={<IconMail size={18} />}
								fullWidth
								mt="md"
							>
								Kirim Email Uji
							</Button>
						</Stack>
					</form>
				</Paper>

				<Alert color="gray" icon={<IconInfoCircle size={20} />}>
					<Text size="sm">
						<strong>Catatan:</strong> Jika Anda menerima email uji, konfigurasi
						email Anda berfungsi dengan benar. Jika tidak, silakan periksa
						variabel lingkungan dan pengaturan penyedia email Anda (kunci API
						Resend atau kredensial SMTP).
					</Text>
				</Alert>
			</Stack>
		</Container>
	);
}
