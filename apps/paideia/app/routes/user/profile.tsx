import {
	Anchor,
	Avatar,
	Badge,
	Button,
	Container,
	Group,
	Paper,
	Stack,
	Text,
	Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconUserCheck } from "@tabler/icons-react";
import { href, Link, redirect } from "react-router";
import { globalContextKey } from "server/contexts/global-context";
import { userProfileContextKey } from "server/contexts/user-profile-context";
import { tryFindUserById } from "@paideia/paideia-backend";
import { setImpersonationCookie } from "~/utils/cookie";
import { z } from "zod";
import {
	badRequest,
	notFound,
	NotFoundResponse,
	StatusCode,
} from "app/utils/router/responses";
import type { Route } from "./+types/profile";
import {
	typeCreateActionRpc,
	createActionMap,
} from "app/utils/router/action-utils";
import { typeCreateLoader } from "app/utils/router/loader-utils";

enum Action {
	Impersonate = "impersonate",
}

const createLoaderInstance = typeCreateLoader<Route.LoaderArgs>();
const createRouteLoader = createLoaderInstance({});

export const loader = createRouteLoader(async ({ context, params }) => {
	const userProfileContext = context.get(userProfileContextKey);

	if (!userProfileContext) {
		throw new NotFoundResponse("User profile context not found");
	}

	// Use effectiveUser if impersonating, otherwise use authenticatedUser
	const currentUser = userProfileContext.currentUser;

	// Get user ID from route params, or use current user
	const userId = params.id ? Number(params.id) : currentUser.id;

	// Check if user can edit this profile
	const editPermission = userProfileContext.permissions.canEdit;

	// Check if user can impersonate
	const impersonatePermission = userProfileContext.permissions.canImpersonate;

	return {
		user: userProfileContext.profileUser,
		enrollments: userProfileContext.enrollments,
		isOwnProfile: userId === currentUser.id,
		canEdit: editPermission.allowed,
		canImpersonate: impersonatePermission.allowed,
		params,
	};
})!;

const createActionRpc = typeCreateActionRpc<Route.ActionArgs>({
	route: "/user/profile/:id?",
});

const createImpersonateActionRpc = createActionRpc({
	formDataSchema: z.object({
		redirectTo: z.string().optional(),
	}),
	method: "POST",
	action: Action.Impersonate,
});

const impersonateAction = createImpersonateActionRpc.createAction(
	async ({ context, formData, request, params }) => {
		const { payload, requestInfo, payloadRequest } =
			context.get(globalContextKey);
		const userProfileContext = context.get(userProfileContextKey);

		if (!userProfileContext) {
			return notFound({ error: "User profile context not found" });
		}

		if (!params.id) {
			return badRequest({
				error:
					"ID pengguna tujuan diperlukan karena Anda menyamar sebagai pengguna lain",
			});
		}

		if (params.id === userProfileContext.currentUser.id) {
			return badRequest({ error: "Anda tidak dapat menyamar sebagai diri sendiri" });
		}

		// Verify the target user exists and is not an admin
		const targetUserResult = await tryFindUserById({
			payload,
			userId: params.id,
			req: payloadRequest,
		});

		if (!targetUserResult.ok) {
			return badRequest({ error: "Pengguna tujuan tidak ditemukan" });
		}

		const targetUser = targetUserResult.value;
		if (targetUser.role === "admin") {
			return badRequest({ error: "Tidak dapat menyamar sebagai pengguna admin" });
		}

		// Get redirect URL from data, default to "/"
		const redirectTo = formData.redirectTo || "/";

		// Set impersonation cookie and redirect
		return redirect(redirectTo, {
			headers: {
				"Set-Cookie": setImpersonationCookie(
					params.id,
					requestInfo.domainUrl,
					request.headers,
					payload,
				),
			},
		});
	},
);

export const useImpersonate =
	createImpersonateActionRpc.createHook<typeof impersonateAction>();

const [action] = createActionMap({
	[Action.Impersonate]: impersonateAction,
});

export { action };

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
	const actionData = await serverAction();

	if (actionData?.status === StatusCode.BadRequest) {
		notifications.show({
			title: "Galat",
			message: actionData?.error,
			color: "red",
		});
	}
	// Impersonation actions redirect, so no notification needed

	return actionData;
}

export default function ProfilePage({ loaderData }: Route.ComponentProps) {
	const { user, enrollments, isOwnProfile, canEdit, canImpersonate } =
		loaderData;
	const fullName = `${user.firstName} ${user.lastName}`.trim() || "Anonim";
	const { submit: impersonate, isLoading } = useImpersonate();

	// Sort enrollments: active first, then by enrolledAt date (newest first)
	const sortedEnrollments = [...enrollments].sort((a, b) => {
		// Active enrollments first
		if (a.status === "active" && b.status !== "active") return -1;
		if (a.status !== "active" && b.status === "active") return 1;
		// Then sort by enrolledAt (newest first)
		const dateA = a.enrolledAt ? new Date(a.enrolledAt).getTime() : 0;
		const dateB = b.enrolledAt ? new Date(b.enrolledAt).getTime() : 0;
		return dateB - dateA;
	});

	return (
		<Container size="md" py="xl">
			<title>{`${fullName} | Profil | GezyKBM`}</title>
			<meta
				name="description"
				content={`Lihat informasi profil ${isOwnProfile ? "Anda" : fullName}`}
			/>
			<meta
				property="og:title"
				content={`${fullName} | Profil | GezyKBM`}
			/>
			<meta
				property="og:description"
				content={`Lihat informasi profil ${isOwnProfile ? "Anda" : fullName}`}
			/>

			<Stack gap="xl">
				<Paper withBorder shadow="md" p="xl" radius="md">
					<Stack align="center" gap="lg">
						<Avatar
							src={user.avatarUrl}
							alt={fullName}
							size={120}
							radius={120}
						/>
						<div style={{ textAlign: "center" }}>
							<Title order={2} mb="xs">
								{fullName}
							</Title>
							{isOwnProfile && (
								<Text size="sm" c="dimmed" mb="md">
									Profil Anda
								</Text>
							)}
						</div>
						{user.bio && (
							<div style={{ width: "100%" }}>
								<Text size="sm" fw={600} mb="xs">
									Bio
								</Text>
								<Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
									{user.bio}
								</Text>
							</div>
						)}
						<Group gap="md" w="100%">
							{canEdit && (
								<Button
									component={Link}
									to={href("/user/overview/:id?", {
										id: user.id.toString(),
									})}
									variant="light"
								>
									Ubah Profil
								</Button>
							)}
							{canImpersonate && (
								<Button
									variant="light"
									color="orange"
									onClick={() =>
										impersonate({
											params: {
												id: user.id,
											},
											values: {},
										})
									}
									loading={isLoading}
									leftSection={<IconUserCheck size={16} />}
								>
									Menyamar sebagai Pengguna
								</Button>
							)}
						</Group>
					</Stack>
				</Paper>

				{/* Activity Modules Section */}
				<Paper withBorder shadow="md" p="xl" radius="md">
					<Group justify="space-between" align="center">
						<div>
							<Title order={3} mb="xs">
								Modul Aktivitas
							</Title>
							<Text size="sm" c="dimmed">
								Lihat modul aktivitas {isOwnProfile ? "Anda" : "mereka"}
							</Text>
						</div>
						<Button
							component={Link}
							to={isOwnProfile ? "/user/modules" : `/user/modules/${user.id}`}
							variant="light"
						>
							Lihat Modul
						</Button>
					</Group>
				</Paper>

				{/* Courses Section */}
				<Paper withBorder shadow="md" p="xl" radius="md">
					<Stack gap="md">
						<div>
							<Title order={3} mb="xs">
								Kursus
							</Title>
							<Text size="sm" c="dimmed">
								Pendaftaran kursus {isOwnProfile ? "Anda" : "mereka"}
							</Text>
						</div>
						{sortedEnrollments.length > 0 ? (
							<Stack gap="xs">
								{sortedEnrollments.map((enrollment) => {
									const isActive = enrollment.status === "active";
									const courseLink = href("/course/:courseId", {
										courseId: enrollment.course.id.toString(),
									});

									return (
										<Group
											key={enrollment.id}
											justify="space-between"
											align="center"
											wrap="nowrap"
										>
											<Group gap="sm" style={{ flex: 1 }} wrap="nowrap">
												<Anchor
													component={Link}
													to={courseLink}
													size="sm"
													c={isActive ? undefined : "dimmed"}
													style={{
														textDecoration: isActive ? undefined : "none",
													}}
												>
													{enrollment.course.title}
												</Anchor>
												<Badge
													size="sm"
													variant="light"
													color={
														enrollment.status === "active"
															? "green"
															: enrollment.status === "completed"
																? "blue"
																: enrollment.status === "dropped"
																	? "red"
																	: "gray"
													}
												>
													{enrollment.status === "active"
														? "Aktif"
														: enrollment.status === "completed"
															? "Selesai"
															: enrollment.status === "dropped"
																? "Keluar"
																: "Tidak Aktif"}
												</Badge>
												{enrollment.role !== "student" && (
													<Badge size="sm" variant="outline" color="grape">
														{enrollment.role === "teacher"
															? "Guru"
															: enrollment.role === "ta"
																? "Asisten Guru"
																: "Pengelola"}
													</Badge>
												)}
											</Group>
										</Group>
									);
								})}
							</Stack>
						) : (
							<Text size="sm" c="dimmed">
								Tidak ada pendaftaran kursus
							</Text>
						)}
					</Stack>
				</Paper>

				{/* Notes Link */}
				<Paper withBorder shadow="md" p="xl" radius="md">
					<Group justify="space-between" align="center">
						<div>
							<Title order={3} mb="xs">
								Catatan
							</Title>
							<Text size="sm" c="dimmed">
								Lihat catatan dan aktivitas {isOwnProfile ? "Anda" : "mereka"}
							</Text>
						</div>
						<Button
							component={Link}
							to={isOwnProfile ? "/user/notes" : `/user/notes/${user.id}`}
							variant="light"
						>
							Lihat Catatan
						</Button>
					</Group>
				</Paper>
			</Stack>
		</Container>
	);
}
