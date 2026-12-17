import {
	ActionIcon,
	Avatar,
	Badge,
	Box,
	Button,
	Checkbox,
	Group,
	Input,
	Menu,
	Modal,
	MultiSelect,
	Paper,
	Select,
	Stack,
	Table,
	Text,
	Textarea,
	Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useClipboard, useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
	IconCheck,
	IconCopy,
	IconDots,
	IconDownload,
	IconMail,
	IconSend,
	IconTrash,
	IconUserPlus,
} from "@tabler/icons-react";
import { useState } from "react";
import { Link } from "react-router";
import {
	getEnrollmentStatusBadgeColor,
	getEnrollmentStatusLabel,
	getEnrolmentRoleBadgeColor,
	getRoleLabel,
} from "../../../utils/course-view-utils";
import type { Route } from "app/routes/course.$id.participants/route";
import { DeleteEnrollmentButton } from "./delete-enrollment-modal";
import { EditEnrollmentButton } from "./edit-enrollment-modal";
import { getRouteUrl } from "app/utils/router/search-params-utils";
import type { SearchUser } from "~/routes/api/search-users";
import { SearchUserCombobox } from "~/routes/api/search-users";
import { useEnrollUser } from "../route";

type Enrollment = NonNullable<Route.ComponentProps["loaderData"]["enrolment"]>;

interface EnrollmentsSectionProps {
	courseId: number;
	enrollments: Enrollment[];
	currentUserRole: string;
	availableGroups: Array<{ value: string; label: string }>;
	enrolledUserIds: number[];
}

interface EnrollUserButtonProps {
	courseId: number;
	enrolledUserIds: number[];
	availableGroups: Array<{ value: string; label: string }>;
	disabled?: boolean;
}

function EnrollUserButton({
	courseId,
	enrolledUserIds,
	availableGroups,
	disabled = false,
}: EnrollUserButtonProps) {
	const [opened, { open, close }] = useDisclosure(false);
	const { submit: enrollUser, isLoading: isEnrolling } = useEnrollUser();

	const form = useForm({
		mode: "uncontrolled",
		initialValues: {
			selectedUsers: [] as SearchUser[],
			role: null as string | null,
			status: null as string | null,
			groups: [] as string[],
		},
		validate: {
			selectedUsers: (value) =>
				value.length === 0 ? "Minimal satu pengguna harus dipilih" : null,
			role: (value) => (!value ? "Peran wajib diisi" : null),
			status: (value) => (!value ? "Status wajib diisi" : null),
		},
	});

	const handleSubmit = form.onSubmit(async (values) => {
		// Submit each user enrollment
		for (const user of values.selectedUsers) {
			await enrollUser({
				values: {
					userId: user.id,
					role: values.role as Enrollment["role"],
					status: values.status as Enrollment["status"],
					groups: values.groups.map(Number),
				},
				params: { courseId: courseId },
			});
		}
		form.reset();
		close();
	});

	return (
		<>
			<Button
				leftSection={<IconUserPlus size={16} />}
				onClick={open}
				disabled={disabled || isEnrolling}
			>
				Daftarkan Pengguna
			</Button>
			<Modal
				opened={opened}
				onClose={close}
				title="Daftarkan Pengguna"
				centered
				size="md"
			>
				<form onSubmit={handleSubmit}>
					<Stack gap="md">
						<SearchUserCombobox
							value={form.getValues().selectedUsers}
							onChange={(users) => {
								form.setFieldValue("selectedUsers", users);
							}}
							placeholder="Cari dan pilih pengguna untuk didaftarkan..."
							excludeUserIds={enrolledUserIds}
							disabled={isEnrolling}
						/>
						<Select
							label="Peran"
							placeholder="Pilih peran"
							data={[
								{ value: "student", label: "Siswa" },
								{ value: "teacher", label: "Guru" },
								{ value: "ta", label: "Asisten Guru" },
								{ value: "manager", label: "Manajer" },
							]}
							key={form.key("role")}
							{...form.getInputProps("role")}
							disabled={isEnrolling}
						/>
						<Select
							label="Status"
							placeholder="Pilih status"
							data={[
								{ value: "active", label: "Aktif" },
								{ value: "inactive", label: "Tidak Aktif" },
								{ value: "completed", label: "Selesai" },
								{ value: "dropped", label: "Berhenti" },
							]}
							key={form.key("status")}
							{...form.getInputProps("status")}
							disabled={isEnrolling}
						/>
						<MultiSelect
							label="Kelompok"
							placeholder="Pilih kelompok (opsional)"
							data={availableGroups}
							key={form.key("groups")}
							{...form.getInputProps("groups")}
							disabled={isEnrolling}
							searchable
							clearable
						/>
						<Group justify="flex-end" gap="sm">
							<Button variant="default" onClick={close}>
								Batal
							</Button>
							<Button type="submit" loading={isEnrolling}>
								Daftarkan {form.getValues().selectedUsers.length} Pengguna
								{""}
							</Button>
						</Group>
					</Stack>
				</form>
			</Modal>
		</>
	);
}

// Batch email button component with integrated modal
interface BatchEmailButtonProps {
	selectedEnrollments: Enrollment[];
	onEmailSent?: () => void;
}

function BatchEmailButton({
	selectedEnrollments,
	onEmailSent,
}: BatchEmailButtonProps) {
	const [opened, setOpened] = useState(false);
	const form = useForm({
		mode: "uncontrolled",
		initialValues: {
			subject: "",
			message: "",
		},
		validate: {
			subject: (value) =>
				value.trim().length === 0 ? "Subjek wajib diisi" : null,
			message: (value) =>
				value.trim().length === 0 ? "Pesan wajib diisi" : null,
		},
	});

	const recipients = selectedEnrollments.map((e) => ({
		name: e.user.firstName + " " + e.user.lastName,
		email: e.user.email || "",
	}));

	const handleSubmit = form.onSubmit((values) => {
		// TODO: Implement actual email sending via API
		console.log(
			"Sending email to:",
			selectedEnrollments.map((e) => e.user.email),
		);
		console.log("Subject:", values.subject);
		console.log("Message:", values.message);

		notifications.show({
			title: "BELUM DIIMPLEMENTASIKAN",
			message: `Fitur ini belum diimplementasikan.`,
			color: "red",
		});

		form.reset();
		setOpened(false);
		onEmailSent?.();
	});

	if (selectedEnrollments.length === 0) {
		return null;
	}

	return (
		<>
			<Button
				variant="light"
				leftSection={<IconMail size={16} />}
				onClick={() => setOpened(true)}
				size="sm"
			>
				Email yang Dipilih
			</Button>
			<Modal
				opened={opened}
				onClose={() => setOpened(false)}
				title="Kirim Email"
				size="lg"
			>
				<form onSubmit={handleSubmit}>
					<Stack gap="md">
						<Box>
							<Text size="sm" fw={500} mb="xs">
								Penerima ({recipients.length})
							</Text>
							<Paper withBorder p="sm" bg="gray.0">
								<Group gap="xs">
									{recipients.map((recipient) => (
										<Badge key={recipient.email} size="sm" variant="light">
											{recipient.name}
										</Badge>
									))}
								</Group>
							</Paper>
						</Box>

						<Input.Wrapper label="Subjek" required>
							<Input
								placeholder="Masukkan subjek email..."
								{...form.getInputProps("subject")}
							/>
						</Input.Wrapper>

						<Textarea
							label="Pesan"
							placeholder="Masukkan pesan Anda..."
							minRows={6}
							required
							{...form.getInputProps("message")}
						/>

						<Group justify="flex-end" gap="xs">
							<Button variant="default" onClick={() => setOpened(false)}>
								Batal
							</Button>
							<Button type="submit" leftSection={<IconSend size={16} />}>
								Kirim Email
							</Button>
						</Group>
					</Stack>
				</form>
			</Modal>
		</>
	);
}

export function EnrollmentsSection({
	enrollments,
	courseId,
	currentUserRole,
	availableGroups,
	enrolledUserIds,
}: EnrollmentsSectionProps) {
	const [selectedRows, setSelectedRows] = useState<number[]>([]);
	const clipboard = useClipboard({ timeout: 2000 });

	const allRowIds = enrollments.map((e) => e.id);
	const allSelected =
		allRowIds.length > 0 && selectedRows.length === allRowIds.length;
	const someSelected = selectedRows.length > 0 && !allSelected;

	const handleSelectAll = () => {
		setSelectedRows(allSelected ? [] : allRowIds);
	};

	const handleSelectRow = (enrollmentId: number, checked: boolean) => {
		setSelectedRows(
			checked
				? [...selectedRows, enrollmentId]
				: selectedRows.filter((id) => id !== enrollmentId),
		);
	};

	// Get selected enrollments
	const selectedEnrollments = enrollments.filter((e) =>
		selectedRows.includes(e.id),
	);

	const handleEmailSent = () => {
		setSelectedRows([]);
	};

	// CSV export functionality
	const handleBatchExport = () => {
		const headers = [
			"Nama",
			"Email",
			"Peran",
			"Status",
			"Kelompok",
			"ID Pengguna",
			"ID Pendaftaran",
		];

		const rows = selectedEnrollments.map((enrollment) => [
			enrollment.user.firstName + " " + enrollment.user.lastName,
			enrollment.user.email || "",
			getRoleLabel(enrollment.role),
			getEnrollmentStatusLabel(enrollment.status),
			enrollment.groups.map((g) => g.name).join("; "),
			enrollment.user.id.toString(),
			enrollment.id.toString(),
		]);

		// Create CSV content
		const csvContent = [
			headers.join(","),
			...rows.map((row) =>
				row
					.map((cell) => {
						// Escape quotes and wrap in quotes if contains comma, quote, or newline
						const escaped = cell.replace(/"/g, '""');
						return /[",\n]/.test(escaped) ? `"${escaped}"` : escaped;
					})
					.join(","),
			),
		].join("\n");

		// Create blob and download
		const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
		const link = document.createElement("a");
		const url = URL.createObjectURL(blob);

		link.setAttribute("href", url);
		link.setAttribute(
			"download",
			`enrollments-export-${new Date().toISOString().split("T")[0]}.csv`,
		);
		link.style.visibility = "hidden";

		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);

		notifications.show({
			title: "Ekspor Berhasil",
			message: `Mengekspor ${selectedEnrollments.length} pendaftaran ke CSV`,
			color: "green",
		});

		setSelectedRows([]);
	};

	const handleBatchDelete = () => {
		console.log("Delete selected enrollments:", selectedRows);
		// TODO: Implement batch delete functionality
	};

	// Copy email addresses to clipboard
	const handleCopyEmails = () => {
		const emails = selectedEnrollments
			.map((e) => e.user.email)
			.filter(Boolean)
			.join(", ");

		clipboard.copy(emails);

		notifications.show({
			title: "Disalin ke Papan Klip",
			message: `Menyalin ${selectedEnrollments.length} alamat email`,
			color: "green",
		});
	};

	return (
		<Paper withBorder shadow="sm" p="xl" radius="md">
			<Stack gap="lg">
				<Group justify="space-between">
					<Group gap="md">
						<Title order={2}>Pendaftaran</Title>
						{selectedRows.length > 0 && (
							<Badge size="lg" variant="filled">
								{selectedRows.length} dipilih
							</Badge>
						)}
					</Group>
					<Group gap="xs">
						{selectedRows.length > 0 && (
							<>
								<BatchEmailButton
									selectedEnrollments={selectedEnrollments}
									onEmailSent={handleEmailSent}
								/>
								<Button
									variant="light"
									color={clipboard.copied ? "teal" : undefined}
									leftSection={
										clipboard.copied ? (
											<IconCheck size={16} />
										) : (
											<IconCopy size={16} />
										)
									}
									onClick={handleCopyEmails}
									size="sm"
								>
									{clipboard.copied ? "Disalin!" : "Salin Email"}
								</Button>
								<Button
									variant="light"
									leftSection={<IconDownload size={16} />}
									onClick={handleBatchExport}
									size="sm"
								>
									Ekspor CSV
								</Button>
								<Menu position="bottom-end">
									<Menu.Target>
										<ActionIcon variant="light" size="lg">
											<IconDots size={18} />
										</ActionIcon>
									</Menu.Target>
									<Menu.Dropdown>
										<Menu.Item
											color="red"
											leftSection={<IconTrash size={16} />}
											onClick={handleBatchDelete}
										>
											Hapus yang Dipilih
										</Menu.Item>
									</Menu.Dropdown>
								</Menu>
							</>
						)}
						{currentUserRole === "admin" && (
							<EnrollUserButton
								courseId={courseId}
								enrolledUserIds={enrolledUserIds}
								availableGroups={availableGroups}
							/>
						)}
					</Group>
				</Group>

				{enrollments.length === 0 ? (
					<Text c="dimmed" ta="center" py="xl">
						Belum ada pengguna yang terdaftar di kursus ini.
					</Text>
				) : (
					<Box style={{ overflowX: "auto" }}>
						<Table striped highlightOnHover>
							<Table.Thead>
								<Table.Tr>
									<Table.Th style={{ width: 40 }}>
										<Checkbox
											aria-label="Pilih semua baris"
											checked={allSelected}
											indeterminate={someSelected}
											onChange={handleSelectAll}
										/>
									</Table.Th>
									<Table.Th>Nama</Table.Th>
									<Table.Th>Email</Table.Th>
									<Table.Th>Peran</Table.Th>
									<Table.Th>Status</Table.Th>
									<Table.Th>Kelompok</Table.Th>
									<Table.Th>Akses Terakhir</Table.Th>
									{currentUserRole === "admin" && <Table.Th>Tindakan</Table.Th>}
								</Table.Tr>
							</Table.Thead>
							<Table.Tbody>
								{enrollments.map((enrollment) => {
									const email = enrollment.user.email || "Tidak diketahui";
									const fullName =
										enrollment.user.firstName + " " + enrollment.user.lastName;
									const isSelected = selectedRows.includes(enrollment.id);

									return (
										<Table.Tr
											key={enrollment.id}
											bg={
												isSelected
													? "var(--mantine-color-blue-light)"
													: undefined
											}
										>
											<Table.Td>
												<Checkbox
													aria-label="Pilih baris"
													checked={isSelected}
													onChange={(event) =>
														handleSelectRow(
															enrollment.id,
															event.currentTarget.checked,
														)
													}
												/>
											</Table.Td>
											<Table.Td>
												<Group gap="sm">
													<Avatar size="sm" color="blue">
														{fullName.charAt(0)}
													</Avatar>
													<Text
														fw={500}
														component={Link}
														to={getRouteUrl(
															"/course/:courseId/participants/profile",
															{
																params: { courseId: courseId.toString() },
																searchParams: { userId: enrollment.user.id },
															},
														)}
													>
														{fullName}
													</Text>
												</Group>
											</Table.Td>
											<Table.Td>
												<Text size="sm">{email}</Text>
											</Table.Td>
											<Table.Td>
												<Badge
													color={getEnrolmentRoleBadgeColor(enrollment.role)}
													variant="light"
												>
													{getRoleLabel(enrollment.role)}
												</Badge>
											</Table.Td>
											<Table.Td>
												<Badge
													color={getEnrollmentStatusBadgeColor(
														enrollment.status,
													)}
												>
													{getEnrollmentStatusLabel(enrollment.status)}
												</Badge>
											</Table.Td>
											<Table.Td>
												{enrollment.groups.length > 0 ? (
													<Group gap="xs">
														{enrollment.groups.map((group) => (
															<Badge
																key={group.id}
																size="sm"
																styles={{
																	root: {
																		"--badge-bg": group.color,
																	},
																}}
															>
																{group.name}
															</Badge>
														))}
													</Group>
												) : (
													<Text size="sm" c="dimmed">
														Tidak ada kelompok
													</Text>
												)}
											</Table.Td>
											<Table.Td>
												<Text size="sm" c="dimmed">
													Tidak pernah
												</Text>
											</Table.Td>
											{currentUserRole === "admin" && (
												<Table.Td>
													<Group gap="xs">
														<EditEnrollmentButton
															enrollment={enrollment}
															courseId={courseId}
															availableGroups={availableGroups}
														/>
														<DeleteEnrollmentButton
															enrollmentId={enrollment.id}
															courseId={courseId}
														/>
													</Group>
												</Table.Td>
											)}
										</Table.Tr>
									);
								})}
							</Table.Tbody>
						</Table>
					</Box>
				)}
			</Stack>
		</Paper>
	);
}
