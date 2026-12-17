import {
	Alert,
	Button,
	Card,
	Container,
	FileButton,
	Group,
	Paper,
	Stack,
	Text,
	Textarea,
	Title,
} from "@mantine/core";
import {
	IconAlertTriangle,
	IconCopy,
	IconDownload,
	IconRefresh,
	IconTrash,
	IconUpload,
} from "@tabler/icons-react";
import { courseContextKey } from "server/contexts/course-context";
import { enrolmentContextKey } from "server/contexts/enrolment-context";
import { userContextKey } from "server/contexts/user-context";
import { permissions } from "@paideia/paideia-backend";
import { ForbiddenResponse } from "app/utils/router/responses";
import type { Route } from "./+types/course.$id.backup";
import { typeCreateLoader } from "app/utils/router/loader-utils";

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loader = createRouteLoader()(async ({ context, params }) => {
	const userSession = context.get(userContextKey);
	const courseContext = context.get(courseContextKey);
	const enrolmentContext = context.get(enrolmentContextKey);
	if (!userSession?.isAuthenticated) {
		throw new ForbiddenResponse("Tidak diizinkan");
	}

	// Get course view data using the course context
	if (!courseContext) {
		throw new ForbiddenResponse("Kursus tidak ditemukan atau akses ditolak");
	}

	const currentUser =
		userSession.effectiveUser || userSession.authenticatedUser;

	// Check if user can see course backup
	const canSeeBackup = permissions.course.canSeeBackup(
		{
			id: currentUser.id,
			role: currentUser.role,
		},
		enrolmentContext?.enrolment
			? {
					role: enrolmentContext.enrolment.role,
				}
			: undefined,
	);

	if (!canSeeBackup) {
		throw new ForbiddenResponse(
			"Anda tidak memiliki izin untuk melihat cadangan kursus",
		);
	}

	return {
		course: courseContext.course,
		params,
	};
});

export default function CourseBackupPage({ loaderData }: Route.ComponentProps) {
	const { course } = loaderData;
	const title = `Penggunaan Ulang Kursus | ${course.title} | GezyKBM`;

	return (
		<Container size="lg" py="xl">
			<title>{title}</title>
			<meta name="description" content="Pengelolaan penggunaan ulang dan cadangan kursus" />
			<meta
				property="og:title"
				content={`Penggunaan Ulang Kursus | ${course.title} | GezyKBM`}
			/>
			<meta
				property="og:description"
				content="Pengelolaan penggunaan ulang dan cadangan kursus"
			/>

			<Stack gap="xl">
				<div>
					<Title order={1} mb="xs">
						Penggunaan Ulang Kursus
					</Title>
					<Text c="dimmed">
						Kelola cadangan, impor, dan penggunaan ulang kursus untuk{" "}
						{course.title}
					</Text>
				</div>

				{/* Import Section */}
				<Card withBorder shadow="sm" p="lg">
					<Stack gap="md">
						<Group gap="sm">
							<IconUpload size={24} />
							<Title order={3}>Impor</Title>
						</Group>
						<Text c="dimmed" size="sm">
							Impor isi kursus dari berkas cadangan atau kursus lain.
						</Text>
						<Group>
							<FileButton
								accept=".zip,.json"
								multiple={false}
								onChange={(file) => {
									// TODO: Handle file import
									console.log("Import file:", file);
								}}
							>
								{(props) => (
									<Button
										{...props}
										leftSection={<IconUpload size={16} />}
										variant="light"
									>
										Impor dari Berkas
									</Button>
								)}
							</FileButton>
							<Button leftSection={<IconCopy size={16} />} variant="light">
								Impor dari Kursus
							</Button>
						</Group>
					</Stack>
				</Card>

				{/* Backup Section */}
				<Card withBorder shadow="sm" p="lg">
					<Stack gap="md">
						<Group gap="sm">
							<IconDownload size={24} />
							<Title order={3}>Cadangan</Title>
						</Group>
						<Text c="dimmed" size="sm">
							Buat cadangan isi kursus saat ini untuk diunduh atau
							dipulihkan nanti.
						</Text>
						<div>
							<Button leftSection={<IconDownload size={16} />} variant="filled">
								Buat Cadangan
							</Button>
						</div>
						<Paper withBorder p="md" bg="gray.0">
							<Text size="sm" fw={500} mb="xs">
								Cadangan Terbaru
							</Text>
							<Text size="sm" c="dimmed">
								Belum ada cadangan yang tersedia.
							</Text>
						</Paper>
					</Stack>
				</Card>

				{/* Restore Section */}
				<Card withBorder shadow="sm" p="lg">
					<Stack gap="md">
						<Group gap="sm">
							<IconRefresh size={24} />
							<Title order={3}>Pulihkan</Title>
						</Group>
						<Text c="dimmed" size="sm">
							Pulihkan isi kursus dari cadangan sebelumnya. Ini akan mengganti
							isi saat ini.
						</Text>
						<Alert
							icon={<IconAlertTriangle size={16} />}
							title="Peringatan"
							color="yellow"
						>
							Memulihkan dari cadangan akan menimpa isi kursus saat ini.
							Pertimbangkan membuat cadangan sebelum memulihkan.
						</Alert>
						<Group>
							<FileButton
								accept=".zip,.json"
								multiple={false}
								onChange={(file) => {
									// TODO: Handle file restore
									console.log("Restore file:", file);
								}}
							>
								{(props) => (
									<Button
										{...props}
										leftSection={<IconRefresh size={16} />}
										variant="light"
										color="yellow"
									>
										Pulihkan dari Berkas
									</Button>
								)}
							</FileButton>
						</Group>
					</Stack>
				</Card>

				{/* Copy Course Section */}
				<Card withBorder shadow="sm" p="lg">
					<Stack gap="md">
						<Group gap="sm">
							<IconCopy size={24} />
							<Title order={3}>Salin Kursus</Title>
						</Group>
						<Text c="dimmed" size="sm">
							Buat duplikat kursus ini dengan seluruh isi dan strukturnya.
						</Text>
						<Textarea
							label="Judul Kursus Baru"
							placeholder="Masukkan judul untuk kursus salinan"
							description="Kosongkan untuk membuat otomatis dengan awalan 'Salinan dari'"
						/>
						<div>
							<Button leftSection={<IconCopy size={16} />} variant="light">
								Salin Kursus
							</Button>
						</div>
					</Stack>
				</Card>

				{/* Reset Section */}
				<Card withBorder shadow="sm" p="lg">
					<Stack gap="md">
						<Group gap="sm">
							<IconTrash size={24} />
							<Title order={3}>Atur Ulang</Title>
						</Group>
						<Text c="dimmed" size="sm">
							Atur ulang isi dan data kursus. Tindakan ini tidak dapat dibatalkan.
						</Text>
						<Alert
							icon={<IconAlertTriangle size={16} />}
							title="Zona Berbahaya"
							color="red"
						>
							<Stack gap="sm">
								<Text size="sm">
									Mengatur ulang akan menghapus permanen seluruh isi kursus, pengumpulan
									siswa, dan nilai. Tindakan ini tidak dapat dibatalkan.
								</Text>
								<Group>
									<Button
										leftSection={<IconTrash size={16} />}
										variant="light"
										color="red"
									>
										Atur Ulang Isi Kursus
									</Button>
									<Button
										leftSection={<IconTrash size={16} />}
										variant="filled"
										color="red"
									>
										Atur Ulang Semuanya
									</Button>
								</Group>
							</Stack>
						</Alert>
					</Stack>
				</Card>
			</Stack>
		</Container>
	);
}
