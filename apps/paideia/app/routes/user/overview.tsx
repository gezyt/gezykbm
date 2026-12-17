import {
	Alert,
	Avatar,
	Button,
	Card,
	Container,
	Grid,
	Group,
	Paper,
	Select,
	Stack,
	Text,
	Textarea,
	TextInput,
	Title,
} from "@mantine/core";
import { Dropzone, IMAGE_MIME_TYPE } from "@mantine/dropzone";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import {
	IconBooks,
	IconEye,
	IconNotes,
	IconPhoto,
	IconTrophy,
	IconUpload,
	IconUserCheck,
	IconX,
} from "@tabler/icons-react";
import { parseAsStringEnum } from "nuqs/server";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import { userProfileContextKey } from "server/contexts/user-profile-context";
import { tryUpdateUser } from "@paideia/paideia-backend";
import z from "zod";
import { useImpersonate } from "~/routes/user/profile";
import {
	badRequest,
	ForbiddenResponse,
	NotFoundResponse,
	ok,
	StatusCode,
	unauthorized,
} from "app/utils/router/responses";
import type { Route } from "./+types/overview";
import {
	typeCreateActionRpc,
	createActionMap,
} from "app/utils/router/action-utils";
import { typeCreateLoader } from "app/utils/router/loader-utils";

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
		userSession.effectiveUser ?? userSession.authenticatedUser;

	// Get user ID from route params, or use current user
	const userId = params.id ? Number(params.id) : currentUser.id;

	// Check if user can access this data
	if (userId !== currentUser.id && currentUser.role !== "admin") {
		throw new ForbiddenResponse("Anda hanya dapat melihat data Anda sendiri");
	}

	// Fetch the user profile
	const profileUser = userProfileContext.profileUser;

	// Handle avatar - could be Media object or just ID
	const avatarUrl = profileUser.avatarUrl;

	// Check if this is the first user (id === 1)
	const isFirstUser = profileUser.id === 1;
	// Check if the profile user is an admin
	const isProfileUserAdmin = profileUser.role === "admin";

	// Get permissions from context
	const {
		canImpersonate: impersonatePermission,
		firstName: firstNamePermission,
		lastName: lastNamePermission,
		email: emailPermission,
		bio: bioPermission,
		avatar: avatarPermission,
		role: rolePermission,
		canEdit,
	} = userProfileContext.permissions;

	return {
		user: {
			id: profileUser.id,
			firstName: profileUser.firstName ?? "",
			lastName: profileUser.lastName ?? "",
			bio: profileUser.bio ?? "",
			email: profileUser.email,
			role: profileUser.role,
			avatarUrl,
		},
		currentUser: {
			id: currentUser.id,
			role: currentUser.role,
		},
		isOwnData: userId === currentUser.id,
		isAdmin: currentUser.role === "admin",
		canImpersonate: impersonatePermission.allowed,
		isFirstUser,
		isProfileUserAdmin,
		userProfile: userProfileContext,
		firstNamePermission,
		lastNamePermission,
		emailPermission,
		bioPermission,
		avatarPermission,
		rolePermission,
		canEdit,
		params,
	};
})!;

enum Action {
	Update = "update",
}

// Define search params for user profile update (used in actions)
export const userOverviewSearchParams = {
	action: parseAsStringEnum(Object.values(Action)),
};

const createActionRpc = typeCreateActionRpc<Route.ActionArgs>({
	route: "/user/overview/:id?",
});

const createUpdateActionRpc = createActionRpc({
	formDataSchema: z.object({
		firstName: z.string(),
		lastName: z.string(),
		bio: z.string(),
		avatar: z.file().nullish(),
		email: z.email().nullish(),
		role: z
			.enum([
				"student",
				"instructor",
				"content-manager",
				"analytics-viewer",
				"admin",
			])
			.nullish(),
	}),
	method: "POST",
	action: Action.Update,
});

const updateAction = createUpdateActionRpc.createAction(
	async ({ context, params, formData }) => {
		const { payload, payloadRequest } = context.get(globalContextKey);
		const userSession = context.get(userContextKey);

		if (!userSession?.isAuthenticated) {
			return unauthorized({
				success: false,
				error: "Tidak berwenang",
			});
		}

		const currentUser =
			userSession.effectiveUser ?? userSession.authenticatedUser;

		const userId = params.id ? Number(params.id) : currentUser.id;

		if (userId !== currentUser.id && currentUser.role !== "admin") {
			return unauthorized({
				success: false,
				error: "Hanya admin yang dapat mengubah pengguna lain",
			});
		}

		const isAdmin = currentUser.role === "admin";
		const isFirstUser = userId === 1;

		// Prevent first user from changing their admin role
		if (isFirstUser && formData.role && formData.role !== "admin") {
			return badRequest({
				success: false,
				error: "Pengguna pertama tidak dapat mengubah peran adminnya",
			});
		}

		// Build update data
		const updateData = {
			firstName: formData.firstName,
			lastName: formData.lastName,
			email: formData.email ?? undefined,
			bio: formData.bio,
			avatar: formData.avatar ?? undefined,
			role: formData.role ?? undefined,
		};

		// Only admins can update email and role
		if (isAdmin && formData.email !== null && formData.email !== undefined) {
			updateData.email = formData.email;
		}

		const updateResult = await tryUpdateUser({
			payload,
			userId: userId,
			data: updateData,
			req: payloadRequest,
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
			message: "Profil berhasil diperbarui",
		});
	},
);

const useUpdateUser = createUpdateActionRpc.createHook<typeof updateAction>();

const [action] = createActionMap({
	[Action.Update]: updateAction,
});

export { action };

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
	const actionData = await serverAction();

	if (actionData?.status === StatusCode.Ok) {
		notifications.show({
			title: "Profil diperbarui",
			message:
				actionData.message || "Profil Anda berhasil diperbarui",
			color: "green",
		});
	} else if (
		actionData.status === StatusCode.BadRequest ||
		actionData.status === StatusCode.Unauthorized
	) {
		notifications.show({
			title: "Pembaruan gagal",
			message: actionData?.error || "Gagal memperbarui profil",
			color: "red",
		});
	}

	return actionData;
}

interface ImpersonateButtonProps {
	userId: number;
}

function ImpersonateButton({ userId }: ImpersonateButtonProps) {
	const { submit: impersonate, isLoading: isImpersonating } = useImpersonate();

	return (
		<Button
			variant="light"
			color="orange"
			onClick={() =>
				impersonate({
					params: {
						id: userId,
					},
					values: {},
				})
			}
			loading={isImpersonating}
			leftSection={<IconUserCheck size={16} />}
		>
			Menyamar sebagai Pengguna
		</Button>
	);
}

export default function UserOverviewPage({ loaderData }: Route.ComponentProps) {
	const {
		user,
		isOwnData,
		isAdmin,
		canImpersonate,
		userProfile,
		firstNamePermission,
		lastNamePermission,
		emailPermission,
		bioPermission,
		avatarPermission,
		rolePermission,
		canEdit,
	} = loaderData;
	const { submit: updateUser, isLoading: isUpdating } = useUpdateUser();

	const location = useLocation();

	const [selectedFile, setSelectedFile] = useState<File | null>(null);

	const form = useForm({
		mode: "uncontrolled",
		initialValues: {
			avatar: user.avatarUrl,
			firstName: user.firstName,
			lastName: user.lastName,
			bio: user.bio,
			email: user.email,
			role: user.role ?? "student",
		},
		validate: {
			firstName: (value) => (!value ? "Nama depan wajib diisi" : null),
			lastName: (value) => (!value ? "Nama belakang wajib diisi" : null),
			email: (value) => {
				if (isAdmin) {
					if (!value) return "Email wajib diisi";
					if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
						return "Alamat email tidak valid";
					}
				}
				return null;
			},
		},
	});

	// biome-ignore lint/correctness/useExhaustiveDependencies: reset form when pathname changes
	useEffect(() => {
		// when the pathname changes, we need to set the form values to the user values
		form.setInitialValues({
			avatar: user.avatarUrl,
			firstName: user.firstName,
			lastName: user.lastName,
			bio: user.bio,
			email: user.email,
			role: user.role ?? "student",
		});
		form.reset();
	}, [location.pathname]);

	const handleDrop = (files: File[]) => {
		const file = files[0];
		if (file) {
			setSelectedFile(file);
			const reader = new FileReader();
			reader.onloadend = () => {
				form.setFieldValue("avatar", reader.result as string);
			};
			reader.readAsDataURL(file);
		}
	};

	const handleSubmit = (values: typeof form.values) => {
		updateUser({
			params: { id: user.id },
			values: {
				firstName: values.firstName,
				lastName: values.lastName,
				bio: values.bio,
				avatar: selectedFile ?? null,
				email: emailPermission.allowed ? values.email : null,
				// Only include role if user can edit role
				role: rolePermission.allowed ? values.role : null,
			},
		});
	};

	const fullName = `${user.firstName} ${user.lastName}`.trim() || "Anonim";
	const moduleCount = userProfile?.activityModules.length ?? 0;
	const enrollmentCount = userProfile?.enrollments.length ?? 0;

	const title = `${fullName} | Profil | GezyKBM`;

	return (
		<Container size="lg" py="xl">
			<title>{title}</title>
			<meta
				name="description"
				content={`Ubah profil ${isOwnData ? "Anda" : fullName}`}
			/>
			<meta property="og:title" content={title} />
			<meta
				property="og:description"
				content={`Ubah profil ${isOwnData ? "Anda" : fullName}`}
			/>

			<Stack gap="xl">
				{/* Action Buttons */}
				<Group justify="flex-end">
					<Button
						component={Link}
						to={isOwnData ? "/user/profile" : `/user/profile/${user.id}`}
						variant="light"
						leftSection={<IconEye size={16} />}
					>
						Lihat Profil Publik
					</Button>
					{canImpersonate && <ImpersonateButton userId={user.id} />}
				</Group>

				{/* Edit Profile Form */}
				<Paper withBorder shadow="md" p="xl" radius="md">
					<Title order={2} mb="xl">
						Ubah Profil
					</Title>

					{!canEdit.allowed && (
						<Alert color="red" title="Penyuntingan Dibatasi" mb="xl">
							<Text size="sm">{canEdit.reason}</Text>
						</Alert>
					)}

					<form onSubmit={form.onSubmit(handleSubmit)}>
						<Stack gap="lg">
							<div>
								<Text size="sm" fw={500} mb="xs">
									Avatar
								</Text>
								<Group gap="md">
									<Avatar
										src={form.values.avatar ?? undefined}
										alt="Profil"
										size={120}
										radius={120}
									/>
									<Dropzone
										onDrop={handleDrop}
										onReject={() => {
											notifications.show({
												title: "Unggahan gagal",
												message: "Berkas harus berupa gambar di bawah 5MB",
												color: "red",
											});
										}}
										maxSize={5 * 1024 ** 2}
										accept={IMAGE_MIME_TYPE}
										multiple={false}
										disabled={!avatarPermission.allowed}
									>
										<Group
											justify="center"
											gap="xl"
											mih={100}
											style={{ pointerEvents: "none" }}
										>
											<Dropzone.Accept>
												<IconUpload
													size={32}
													color="var(--mantine-color-blue-6)"
													stroke={1.5}
												/>
											</Dropzone.Accept>
											<Dropzone.Reject>
												<IconX
													size={32}
													color="var(--mantine-color-red-6)"
													stroke={1.5}
												/>
											</Dropzone.Reject>
											<Dropzone.Idle>
												<IconPhoto
													size={32}
													color="var(--mantine-color-dimmed)"
													stroke={1.5}
												/>
											</Dropzone.Idle>

											<div>
												<Text size="sm" inline>
													Seret gambar ke sini atau klik untuk memilih
												</Text>
												<Text size="xs" c="dimmed" inline mt={7}>
													Gambar tidak boleh melebihi 5MB
												</Text>
											</div>
										</Group>
									</Dropzone>
								</Group>
							</div>

							<TextInput
								{...form.getInputProps("firstName")}
								key={form.key("firstName")}
								label="Nama Depan"
								placeholder="Masukkan nama depan Anda"
								required
								disabled={!firstNamePermission.allowed}
								description={
									!firstNamePermission.allowed
										? firstNamePermission.reason
										: undefined
								}
							/>

							<TextInput
								{...form.getInputProps("lastName")}
								key={form.key("lastName")}
								label="Nama Belakang"
								placeholder="Masukkan nama belakang Anda"
								required
								disabled={!lastNamePermission.allowed}
								description={
									!lastNamePermission.allowed
										? lastNamePermission.reason
										: undefined
								}
							/>

							<TextInput
								{...form.getInputProps("email")}
								key={form.key("email")}
								label="Email"
								placeholder="user@example.com"
								type="email"
								required={isAdmin}
								readOnly={!emailPermission.allowed}
								disabled={!emailPermission.allowed}
								description={emailPermission.reason}
							/>

							<Select
								{...form.getInputProps("role")}
								key={form.key("role")}
								label="Peran Sistem"
								placeholder="Pilih peran pengguna"
								disabled={!rolePermission.allowed}
								required
								data={[
									{ value: "student", label: "Siswa" },
									{ value: "instructor", label: "Guru" },
									{ value: "content-manager", label: "Pengelola Konten" },
									{ value: "analytics-viewer", label: "Penampil Analitik" },
									{ value: "admin", label: "Administrator" },
								]}
								description={rolePermission.reason}
							/>

							<Textarea
								{...form.getInputProps("bio")}
								key={form.key("bio")}
								label="Bio"
								placeholder="Ceritakan tentang diri Anda"
								minRows={4}
								maxRows={8}
								disabled={!bioPermission.allowed}
								description={
									!bioPermission.allowed ? bioPermission.reason : undefined
								}
							/>

							<Group justify="flex-end" mt="md">
								<Button
									type="submit"
									loading={isUpdating}
									disabled={
										isUpdating ||
										!firstNamePermission.allowed ||
										!lastNamePermission.allowed ||
										!bioPermission.allowed ||
										!avatarPermission.allowed
									}
								>
									Simpan Perubahan
								</Button>
							</Group>
						</Stack>
					</form>
				</Paper>

				{/* Quick Stats Cards */}
				<Grid>
					<Grid.Col span={{ base: 12, sm: 4 }}>
						<Card withBorder shadow="sm" padding="lg" radius="md">
							<Group justify="space-between" mb="xs">
								<Text size="sm" fw={500}>
									Pendaftaran
								</Text>
								<IconTrophy size={20} color="var(--mantine-color-blue-6)" />
							</Group>
							<Text size="xl" fw={700} mb="md">
								{enrollmentCount}
							</Text>
							{userProfile && userProfile.enrollments.length > 0 && (
								<Stack gap="xs">
									{userProfile.enrollments.slice(0, 3).map((enrollment) => (
										<Text
											key={enrollment.id}
											size="xs"
											component={Link}
											to={`/course/${enrollment.course.id}`}
											style={{
												color: "var(--mantine-color-blue-6)",
												textDecoration: "none",
											}}
										>
											• {enrollment.course.title}
										</Text>
									))}
									{userProfile.enrollments.length > 3 && (
										<Text size="xs" c="dimmed">
											+{userProfile.enrollments.length - 3} lainnya
										</Text>
									)}
								</Stack>
							)}
							<Button
								component={Link}
								to="/course"
								variant="light"
								size="xs"
								mt="md"
								fullWidth
							>
								Lihat Semua Kursus
							</Button>
						</Card>
					</Grid.Col>

					<Grid.Col span={{ base: 12, sm: 4 }}>
						<Card withBorder shadow="sm" padding="lg" radius="md">
							<Group justify="space-between" mb="xs">
								<Text size="sm" fw={500}>
									Modul Aktivitas
								</Text>
								<IconBooks size={20} color="var(--mantine-color-green-6)" />
							</Group>
							<Text size="xl" fw={700}>
								{moduleCount}
							</Text>
							<Button
								component={Link}
								to={isOwnData ? "/user/modules" : `/user/modules/${user.id}`}
								variant="light"
								size="xs"
								mt="md"
								fullWidth
							>
								Lihat Modul
							</Button>
						</Card>
					</Grid.Col>

					<Grid.Col span={{ base: 12, sm: 4 }}>
						<Card withBorder shadow="sm" padding="lg" radius="md">
							<Group justify="space-between" mb="xs">
								<Text size="sm" fw={500}>
									Catatan
								</Text>
								<IconNotes size={20} color="var(--mantine-color-orange-6)" />
							</Group>
							<Text size="xl" fw={700}>
								-
							</Text>
							<Button
								component={Link}
								to={isOwnData ? "/user/notes" : `/user/notes/${user.id}`}
								variant="light"
								size="xs"
								mt="md"
								fullWidth
							>
								Lihat Catatan
							</Button>
						</Card>
					</Grid.Col>
				</Grid>
			</Stack>
		</Container>
	);
}
