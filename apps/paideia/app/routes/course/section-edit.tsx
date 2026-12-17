import {
	Button,
	Container,
	Divider,
	Group,
	Paper,
	Stack,
	Text,
	Textarea,
	TextInput,
	Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { modals } from "@mantine/modals";
import { IconCheck, IconTrash } from "@tabler/icons-react";
import { href, Link } from "react-router";
import { courseContextKey } from "server/contexts/course-context";
import { courseSectionContextKey } from "server/contexts/course-section-context";
import { userContextKey } from "server/contexts/user-context";
import { useDeleteCourseSection } from "~/routes/api/section-delete";
import { useUpdateCourseSection } from "~/routes/api/section-update";
import { ForbiddenResponse, ok } from "app/utils/router/responses";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import type { Route } from "./+types/section-edit";

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loader = createRouteLoader()(async ({ context }) => {
	const userSession = context.get(userContextKey);
	const courseContext = context.get(courseContextKey);
	const courseSectionContext = context.get(courseSectionContextKey);

	if (!userSession?.isAuthenticated) {
		throw new ForbiddenResponse("Tidak Diizinkan");
	}

	// Get course context to ensure user has access to this course
	if (!courseContext) {
		throw new ForbiddenResponse("Kursus tidak ditemukan atau akses ditolak");
	}

	// Get section context from layout
	if (!courseSectionContext) {
		throw new ForbiddenResponse("Bagian tidak ditemukan atau akses ditolak");
	}

	return ok({
		section: courseSectionContext,
		course: courseContext.course,
	});
});

type DangerZoneProps = {
	section: Route.ComponentProps["loaderData"]["section"];
	course: Route.ComponentProps["loaderData"]["course"];
};

function DangerZone({ section, course }: DangerZoneProps) {
	const { submit: deleteSection, isLoading: isDeleting } =
		useDeleteCourseSection();

	const handleDelete = () => {
		modals.openConfirmModal({
			title: "Hapus Bagian",
			children: (
				<Text size="sm">
					Apakah Anda yakin ingin menghapus bagian ini? Tindakan ini tidak dapat
					dibatalkan. Bagian ini tidak boleh memiliki subbagian atau modul
					aktivitas agar dapat dihapus.
				</Text>
			),
			labels: { confirm: "Hapus", cancel: "Batal" },
			confirmProps: { color: "red" },
			onConfirm: () => {
				deleteSection({
					values: {
						sectionId: section.id,
						courseId: course.id,
					},
				});
			},
		});
	};

	return (
		<Paper
			withBorder
			shadow="sm"
			p="xl"
			style={{ borderColor: "var(--mantine-color-red-6)" }}
		>
			<Stack gap="md">
				<div>
					<Title order={3} c="red">
						Zona Berbahaya
					</Title>
					<Text size="sm" c="dimmed" mt="xs">
						Tindakan yang tidak dapat dibatalkan dan merusak
					</Text>
				</div>

				<Divider color="red" />

				<Group justify="space-between" align="flex-start">
					<div style={{ flex: 1 }}>
						<Text fw={500} mb="xs">
							Hapus bagian ini
						</Text>
						<Text size="sm" c="dimmed">
							Setelah Anda menghapus bagian, tidak ada jalan kembali. Pastikan
							keputusan Anda. Bagian ini tidak boleh memiliki subbagian atau
							modul aktivitas agar dapat dihapus.
						</Text>
					</div>
					<Button
						color="red"
						variant="light"
						leftSection={<IconTrash size={16} />}
						onClick={handleDelete}
						loading={isDeleting}
						style={{ minWidth: "150px" }}
					>
						Hapus Bagian
					</Button>
				</Group>
			</Stack>
		</Paper>
	);
}

export default function SectionEditPage({ loaderData }: Route.ComponentProps) {
	const { section, course } = loaderData;
	const { submit: updateSection, isLoading } = useUpdateCourseSection();

	const form = useForm({
		mode: "uncontrolled",
		initialValues: {
			title: section.title,
			description: section.description || "",
		},
		validate: {
			title: (value) => {
				if (!value || value.trim().length === 0) {
					return "Judul wajib diisi";
				}
				if (value.length > 255) {
					return "Judul harus kurang dari 255 karakter";
				}
				return null;
			},
		},
	});

	const handleSubmit = form.onSubmit((values) => {
		updateSection({
			values: {
				sectionId: section.id,
				title: values.title,
				description: values.description || undefined,
			},
		});
	});

	const title = `Ubah ${section.title} | ${course.title} | GezyKBM`;

	return (
		<Container size="xl" py="xl">
			<title>{title}</title>
			<meta
				name="description"
				content={`Ubah bagian ${section.title} di ${course.title}`}
			/>
			<meta property="og:title" content={title} />
			<meta
				property="og:description"
				content={`Ubah bagian ${section.title} di ${course.title}`}
			/>

			<Stack gap="xl">
				<Paper withBorder shadow="sm" p="xl">
					<form onSubmit={handleSubmit}>
						<Stack gap="md">
							<TextInput
								label="Judul Bagian"
								placeholder="Masukkan judul bagian"
								required
								key={form.key("title")}
								{...form.getInputProps("title")}
							/>

							<Textarea
								label="Deskripsi"
								placeholder="Masukkan deskripsi bagian (opsional)"
								key={form.key("description")}
								{...form.getInputProps("description")}
							/>

							<Group justify="flex-end" mt="md">
								<Button
									component={Link}
									to={href("/course/section/:sectionId", {
										sectionId: String(section.id),
									})}
									variant="light"
									disabled={isLoading}
								>
									Batal
								</Button>
								<Button
									type="submit"
									loading={isLoading}
									leftSection={<IconCheck size={16} />}
								>
									Simpan Perubahan
								</Button>
							</Group>
						</Stack>
					</form>
				</Paper>

				<DangerZone section={section} course={course} />
			</Stack>
		</Container>
	);
}
