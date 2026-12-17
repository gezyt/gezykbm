import {
	ActionIcon,
	Avatar,
	Button,
	ColorInput,
	Group,
	Modal,
	NumberInput,
	Paper,
	Select,
	Stack,
	Table,
	Text,
	Textarea,
	TextInput,
	Title,
	Tooltip,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { DefaultErrorBoundary } from "app/components/default-error-boundary";
import { useState } from "react";
import { href, Link } from "react-router";
import { z } from "zod";
import {
	typeCreateActionRpc,
	createActionMap,
} from "app/utils/router/action-utils";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import { courseContextKey } from "server/contexts/course-context";
import { enrolmentContextKey } from "server/contexts/enrolment-context";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import { tryCreateGroup, tryDeleteGroup } from "@paideia/paideia-backend";
import { permissions } from "@paideia/paideia-backend";
import {
	badRequest,
	ForbiddenResponse,
	ok,
	StatusCode,
	unauthorized,
} from "app/utils/router/responses";
import type { Route } from "./+types/course.$id.groups";

export type { Route };

type Enrollment = NonNullable<Route.ComponentProps["loaderData"]["enrolment"]>;

enum Action {
	CreateGroup = "createGroup",
	DeleteGroup = "deleteGroup",
}

const createActionRpc = typeCreateActionRpc<Route.ActionArgs>({
	route: "/course/:courseId/groups",
});

const createGroupRpc = createActionRpc({
	formDataSchema: z.object({
		name: z.string().min(1, "Nama kelompok wajib diisi"),
		description: z.string().optional(),
		parent: z.string().optional(),
		color: z.string().optional(),
		maxMembers: z.coerce.number().optional(),
	}),
	method: "POST",
	action: Action.CreateGroup,
});

const deleteGroupRpc = createActionRpc({
	formDataSchema: z.object({
		groupId: z.coerce.number(),
	}),
	method: "POST",
	action: Action.DeleteGroup,
});

function GroupMemberList({ members }: { members: Enrollment[] }) {
	if (members.length === 0) {
		return (
			<Text size="sm" c="dimmed">
				Tidak ada anggota
			</Text>
		);
	}

	const displayLimit = 5;
	const displayMembers = members.slice(0, displayLimit);
	const remainingCount = members.length - displayLimit;

	return (
		<Group gap="xs">
			<Avatar.Group spacing="sm">
				{displayMembers.map((member) => (
					<Tooltip
						key={member.id}
						label={member.user.firstName + " " + member.user.lastName}
						withArrow
					>
						<Avatar
							component={Link}
							to={href("/user/profile/:id?", {
								id: String(member.user.id),
							})}
							size="sm"
							color="blue"
							radius="xl"
						>
							{member.user.firstName?.charAt(0) ??
								member.user.lastName?.charAt(0)}
						</Avatar>
					</Tooltip>
				))}
			</Avatar.Group>
			{remainingCount > 0 && (
				<Text size="xs" c="dimmed">
					+{remainingCount} lainnya
				</Text>
			)}
		</Group>
	);
}

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loader = createRouteLoader()(async ({ context }) => {
	const userSession = context.get(userContextKey);
	const enrolmentContext = context.get(enrolmentContextKey);
	const courseContext = context.get(courseContextKey);

	if (!userSession?.isAuthenticated) {
		throw new ForbiddenResponse("Tidak diizinkan");
	}

	// Get course view data using the course context
	if (!courseContext) {
		throw new ForbiddenResponse("Kursus tidak ditemukan atau akses ditolak");
	}

	const currentUser =
		userSession.effectiveUser || userSession.authenticatedUser;

	// Check if user can manage groups
	const canManage = permissions.course.canManageGroups(
		currentUser,
		enrolmentContext?.enrolment,
	).allowed;

	return {
		course: courseContext.course,
		groups: courseContext.course.groups,
		enrolment: enrolmentContext?.enrolment,
		currentUser: currentUser,
		canManage,
	};
});

const createGroupAction = createGroupRpc.createAction(
	async ({ context, formData, params }) => {
		const { payload, payloadRequest } = context.get(globalContextKey);
		const userSession = context.get(userContextKey);
		const { courseId } = params;

		if (!userSession?.isAuthenticated) {
			return unauthorized({ error: "Tidak diizinkan" });
		}

		const createResult = await tryCreateGroup({
			payload,
			name: formData.name,
			course: Number(courseId),
			parent: formData.parent ? Number(formData.parent) : undefined,
			description: formData.description || undefined,
			color: formData.color || undefined,
			maxMembers: formData.maxMembers,
			isActive: true,
			req: payloadRequest,
		});

		if (!createResult.ok) {
			return badRequest({ error: createResult.error.message });
		}

		return ok({ success: true, message: "Kelompok berhasil dibuat" });
	},
);

const useCreateGroup = createGroupRpc.createHook<typeof createGroupAction>();

const deleteGroupAction = deleteGroupRpc.createAction(
	async ({ context, formData }) => {
		const { payload, payloadRequest } = context.get(globalContextKey);
		const userSession = context.get(userContextKey);

		if (!userSession?.isAuthenticated) {
			return unauthorized({ error: "Tidak diizinkan" });
		}

		const deleteResult = await tryDeleteGroup({
			payload,
			groupId: formData.groupId,
			req: payloadRequest,
		});

		if (!deleteResult.ok) {
			return badRequest({ error: deleteResult.error.message });
		}

		return ok({ success: true, message: "Kelompok berhasil dihapus" });
	},
);

const useDeleteGroup = deleteGroupRpc.createHook<typeof deleteGroupAction>();

// Export hooks for use in components
export { useCreateGroup, useDeleteGroup };

const [action] = createActionMap({
	[Action.CreateGroup]: createGroupAction,
	[Action.DeleteGroup]: deleteGroupAction,
});

export { action };

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
	const actionData = await serverAction();

	if (actionData?.status === StatusCode.Ok) {
		notifications.show({
			title: "Berhasil",
			message: actionData.message,
			color: "green",
		});
	} else if (
		actionData?.status === StatusCode.BadRequest ||
		actionData?.status === StatusCode.Unauthorized
	) {
		notifications.show({
			title: "Kesalahan",
			message: actionData.error,
			color: "red",
		});
	}
	return actionData;
}

export const ErrorBoundary = ({ error }: Route.ErrorBoundaryProps) => {
	return <DefaultErrorBoundary error={error} />;
};

interface CreateGroupModalProps {
	courseId: number;
	groups: Route.ComponentProps["loaderData"]["groups"];
}

function CreateGroupModal({ courseId, groups }: CreateGroupModalProps) {
	const { submit: createGroup, isLoading: isCreatingGroup } = useCreateGroup();
	const [opened, { open: openCreateModal, close: closeCreateModal }] =
		useDisclosure(false);

	// Form states
	const [groupName, setGroupName] = useState("");
	const [groupDescription, setGroupDescription] = useState("");
	const [groupParent, setGroupParent] = useState<string | null>(null);
	const [groupColor, setGroupColor] = useState("");
	const [groupMaxMembers, setGroupMaxMembers] = useState<number | string>("");

	const handleCreateGroup = async () => {
		if (!groupName) return;

		await createGroup({
			values: {
				name: groupName,
				description: groupDescription || undefined,
				parent: groupParent || undefined,
				color: groupColor || undefined,
				maxMembers: groupMaxMembers ? Number(groupMaxMembers) : undefined,
			},
			params: { courseId },
		});
		closeCreateModal();
		setGroupName("");
		setGroupDescription("");
		setGroupParent(null);
		setGroupColor("");
		setGroupMaxMembers("");
	};

	// Prepare parent group options
	const parentGroupOptions = groups.map((group) => ({
		value: group.id.toString(),
		label: `${group.name} (${group.path})`,
	}));

	return (
		<>
			<Button
				leftSection={<IconPlus size={16} />}
				onClick={openCreateModal}
				loading={isCreatingGroup}
			>
				Buat Kelompok
			</Button>

			<Modal
				opened={opened}
				onClose={closeCreateModal}
				title="Buat Kelompok"
				size="md"
			>
				<Stack gap="md">
					<TextInput
						label="Nama Kelompok"
						placeholder="Masukkan nama kelompok"
						required
						value={groupName}
						onChange={(e) => setGroupName(e.currentTarget.value)}
					/>

					<Textarea
						label="Deskripsi"
						placeholder="Masukkan deskripsi kelompok (opsional)"
						value={groupDescription}
						onChange={(e) => setGroupDescription(e.currentTarget.value)}
						rows={3}
					/>

					<Select
						label="Kelompok Induk"
						placeholder="Pilih kelompok induk (opsional)"
						data={parentGroupOptions}
						value={groupParent}
						onChange={setGroupParent}
						clearable
						searchable
					/>

					<ColorInput
						label="Warna"
						placeholder="Pilih warna (opsional)"
						value={groupColor}
						onChange={setGroupColor}
					/>

					<NumberInput
						label="Jumlah Anggota Maksimum"
						placeholder="Kosongkan untuk tanpa batas"
						value={groupMaxMembers}
						onChange={setGroupMaxMembers}
						min={1}
					/>

					<Group justify="flex-end" mt="md">
						<Button variant="subtle" onClick={closeCreateModal}>
							Batal
						</Button>
						<Button
							onClick={handleCreateGroup}
							disabled={!groupName}
							loading={isCreatingGroup}
						>
							Buat Kelompok
						</Button>
					</Group>
				</Stack>
			</Modal>
		</>
	);
}

interface DeleteGroupActionIconProps {
	groupId: number;
	courseId: number;
}

function DeleteGroupActionIcon({
	groupId,
	courseId,
}: DeleteGroupActionIconProps) {
	const { submit: deleteGroup, isLoading: isDeletingGroup } = useDeleteGroup();

	const handleDeleteGroup = async () => {
		if (
			window.confirm(
				"Apakah Anda yakin ingin menghapus kelompok ini? Tindakan ini tidak dapat dibatalkan.",
			)
		) {
			await deleteGroup({
				values: {
					groupId,
				},
				params: { courseId },
			});
		}
	};
	return (
		<ActionIcon
			color="red"
			variant="subtle"
			onClick={handleDeleteGroup}
			loading={isDeletingGroup}
		>
			<IconTrash size={16} />
		</ActionIcon>
	);
}

export default function CourseGroupsPage({ loaderData }: Route.ComponentProps) {
	const { groups, course, canManage } = loaderData;

	// Get group members with their details
	const getGroupMembers = (groupId: number) => {
		return course.enrollments.filter((enrollment) =>
			enrollment.groups.some((group) => group.id === groupId),
		);
	};

	return (
		<Stack gap="md">
			<Group justify="space-between">
				<Title order={3}>Kelompok Kursus</Title>
				{canManage && <CreateGroupModal courseId={course.id} groups={groups} />}
			</Group>

			{groups.length === 0 ? (
				<Paper p="xl" withBorder>
					<Text c="dimmed" ta="center">
						Belum ada kelompok yang dibuat. Klik "Buat Kelompok" untuk menambahkannya.
					</Text>
				</Paper>
			) : (
				<Paper withBorder>
					<Table striped highlightOnHover>
						<Table.Thead>
							<Table.Tr>
								<Table.Th>Nama</Table.Th>
								<Table.Th>Jalur</Table.Th>
								<Table.Th>Deskripsi</Table.Th>
								<Table.Th>Anggota</Table.Th>
								{canManage && <Table.Th>Tindakan</Table.Th>}
							</Table.Tr>
						</Table.Thead>
						<Table.Tbody>
							{groups.map((group) => (
								<Table.Tr key={group.id}>
									<Table.Td>
										<Group gap="xs">
											{group.color && (
												<div
													style={{
														width: 12,
														height: 12,
														borderRadius: "50%",
														backgroundColor: group.color,
													}}
												/>
											)}
											<Text fw={500}>{group.name}</Text>
										</Group>
									</Table.Td>
									<Table.Td>
										<Text size="sm" c="dimmed">
											{group.path}
										</Text>
									</Table.Td>
									<Table.Td>
										<Text size="sm" lineClamp={1}>
											{group.description || "-"}
										</Text>
									</Table.Td>
									<Table.Td>
										<GroupMemberList members={getGroupMembers(group.id)} />
									</Table.Td>
									{canManage && (
										<Table.Td>
											<DeleteGroupActionIcon
												groupId={group.id}
												courseId={course.id}
											/>
										</Table.Td>
									)}
								</Table.Tr>
							))}
						</Table.Tbody>
					</Table>
				</Paper>
			)}
		</Stack>
	);
}
