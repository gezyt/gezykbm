import {
	Button,
	Container,
	Group,
	Paper,
	Select,
	Stack,
	Text,
	Textarea,
	TextInput,
	Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { parseAsInteger } from "nuqs/server";
import { href, redirect, useNavigate } from "react-router";
import { typeCreateActionRpc } from "app/utils/router/action-utils";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import { z } from "zod";
import { courseContextKey } from "server/contexts/course-context";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import {
	tryCreateSection,
	tryFindSectionsByCourse,
} from "@paideia/paideia-backend";
import { permissions } from "@paideia/paideia-backend";
import {
	badRequest,
	ForbiddenResponse,
	StatusCode,
	unauthorized,
} from "app/utils/router/responses";
import type { Route } from "./+types/section-new";
import { getRouteUrl } from "app/utils/router/search-params-utils";

// Define search params for parent section prefill
export const loaderSearchParams = {
	parentSection: parseAsInteger,
};

const createActionRpc = typeCreateActionRpc<Route.ActionArgs>({
	route: "/course/:courseId/section/new",
});

const createSectionRpc = createActionRpc({
	formDataSchema: z.object({
		title: z.string().min(1, "Judul bagian wajib diisi"),
		description: z.string().min(1, "Deskripsi bagian wajib diisi"),
		parentSection: z.string().optional(),
	}),
	method: "POST",
});

const createSectionAction = createSectionRpc.createAction(
	async ({ context, formData, params }) => {
		const { payload, payloadRequest } = context.get(globalContextKey);
		const userSession = context.get(userContextKey);
		const { courseId } = params;

		if (!userSession?.isAuthenticated) {
			return unauthorized({ error: "Tidak Diizinkan" });
		}

		const parentSectionId =
			formData.parentSection && formData.parentSection !== ""
				? Number.parseInt(formData.parentSection, 10)
				: undefined;

		if (formData.parentSection && Number.isNaN(parentSectionId)) {
			return badRequest({ error: "ID bagian induk tidak valid" });
		}

		// Create the section
		const result = await tryCreateSection({
			payload,
			data: {
				course: Number(courseId),
				title: formData.title.trim(),
				description: formData.description.trim(),
				parentSection: parentSectionId,
			},
			req: payloadRequest,
			overrideAccess: false,
		});

		if (!result.ok) {
			return badRequest({ error: result.error.message });
		}

		const newSection = result.value;

		// Redirect to the new section page
		return redirect(
			href("/course/section/:sectionId", {
				sectionId: newSection.id.toString(),
			}),
		);
	},
);

const useCreateSection =
	createSectionRpc.createHook<typeof createSectionAction>();

// Export hook for use in component
export { useCreateSection };

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loader = createRouteLoader({
	searchParams: loaderSearchParams,
})(async ({ context, params, searchParams }) => {
	const userSession = context.get(userContextKey);
	const courseContext = context.get(courseContextKey);
	const { courseId } = params;

	if (!userSession?.isAuthenticated) {
		throw new ForbiddenResponse("Tidak Diizinkan");
	}
	if (!courseContext) {
		throw new ForbiddenResponse("Kursus tidak ditemukan atau akses ditolak");
	}

	const currentUser =
		userSession.effectiveUser || userSession.authenticatedUser;

	// Check if user can edit sections
	const editPermission = permissions.course.section.canEdit(
		currentUser,
		courseContext.course.enrollments.map((enrollment) => ({
			userId: enrollment.user.id,
			role: enrollment.role,
		})),
	);

	if (!editPermission.allowed) {
		throw new ForbiddenResponse(editPermission.reason);
	}

	// Fetch all sections for parent dropdown
	const { payload, payloadRequest } = context.get(globalContextKey);
	const sectionsResult = await tryFindSectionsByCourse({
		payload,
		courseId: courseId,
		req: payloadRequest,
		overrideAccess: false,
	});

	const sections = sectionsResult.ok ? sectionsResult.value : [];

	return {
		course: courseContext.course,
		sections,
		currentUser,
		parentSectionId: searchParams.parentSection,
		searchParams,
	};
});

export const action = createSectionAction;

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
	const actionData = await serverAction();

	if (actionData?.status === StatusCode.BadRequest) {
		notifications.show({
			title: "Kesalahan",
			message:
				typeof actionData.error === "string"
					? actionData.error
					: "Gagal membuat bagian",
			color: "red",
		});
	}

	return actionData;
}

interface CreateSectionFormValues {
	title: string;
	description: string;
	parentSection: string;
}

export default function SectionNewPage({ loaderData }: Route.ComponentProps) {
	const { course, sections, parentSectionId } = loaderData;
	const navigate = useNavigate();
	const { submit: createSection, isLoading } = useCreateSection();

	const sectionOptions = [
		{ value: "", label: "Tidak Ada (Tingkat Akar)" },
		...sections.map((section) => ({
			value: section.id.toString(),
			label: section.title,
		})),
	];

	const form = useForm<CreateSectionFormValues>({
		mode: "uncontrolled",
		initialValues: {
			title: "",
			description: "",
			parentSection: parentSectionId ? parentSectionId.toString() : "",
		},
		validate: {
			title: (value) =>
				!value || value.trim().length === 0 ? "Judul bagian wajib diisi" : null,
			description: (value) =>
				!value || value.trim().length === 0
					? "Deskripsi bagian wajib diisi"
					: null,
		},
	});

	return (
		<Container size="md" py="xl">
			<title>Buat Bagian | {course.title} | GezyKBM</title>
			<meta name="description" content="Buat bagian baru" />

			<Stack gap="xl">
				<div>
					<Title order={1}>Buat Bagian Baru</Title>
					<Text c="dimmed" size="sm">
						Kursus: {course.title}
					</Text>
				</div>

				<Paper shadow="sm" p="xl" withBorder>
					<form
						onSubmit={form.onSubmit(async (values) => {
							await createSection({
								values: {
									title: values.title,
									description: values.description,
									parentSection: values.parentSection || undefined,
								},
								params: { courseId: course.id },
							});
						})}
					>
						<Stack gap="md">
							<TextInput
								{...form.getInputProps("title")}
								key={form.key("title")}
								label="Judul Bagian"
								placeholder="Masukkan judul bagian"
								required
								disabled={isLoading}
							/>

							<Textarea
								{...form.getInputProps("description")}
								key={form.key("description")}
								label="Deskripsi"
								placeholder="Masukkan deskripsi bagian"
								required
								minRows={3}
								disabled={isLoading}
							/>

							<Select
								{...form.getInputProps("parentSection")}
								key={form.key("parentSection")}
								label="Bagian Induk"
								placeholder="Pilih bagian induk (opsional)"
								data={sectionOptions}
								clearable
								disabled={isLoading}
								description="Kosongkan untuk membuat bagian tingkat akar"
							/>

							<Group justify="flex-end" mt="md">
								<Button
									variant="subtle"
									onClick={() =>
										navigate(
											getRouteUrl("/course/:courseId", {
												params: { courseId: course.id.toString() },
												searchParams: {},
											}),
										)
									}
									disabled={isLoading}
								>
									Batal
								</Button>
								<Button type="submit" loading={isLoading}>
									Buat Bagian
								</Button>
							</Group>
						</Stack>
					</form>
				</Paper>
			</Stack>
		</Container>
	);
}
