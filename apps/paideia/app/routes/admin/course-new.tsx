import {
	Button,
	Container,
	Group,
	Paper,
	Select,
	Stack,
	Textarea,
	TextInput,
	Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { redirect } from "react-router";
import { typeCreateActionRpc } from "app/utils/router/action-utils";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import { tryCreateCourse } from "@paideia/paideia-backend";
import { tryFindAllCategories } from "@paideia/paideia-backend";
import { z } from "zod";
import {
	badRequest,
	ForbiddenResponse,
	InternalServerErrorResponse,
	ok,
	StatusCode,
	unauthorized,
} from "app/utils/router/responses";
import type { Route } from "./+types/course-new";
// biome-ignore lint/style/noRestrictedImports: it is ok because only using for course status
import type { Course } from "@paideia/paideia-backend";

const createActionRpc = typeCreateActionRpc<Route.ActionArgs>({
	route: "/admin/course/new",
});

const createCourseRpc = createActionRpc({
	formDataSchema: z.object({
		title: z.string().min(1, "Judul wajib diisi"),
		slug: z
			.string()
			.min(1, "Slug wajib diisi")
			.regex(
				/^[a-z0-9-]+$/,
				"Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung",
			),
		description: z.string().min(1, "Deskripsi wajib diisi"),
		status: z.enum(["draft", "published", "archived"]),
		category: z.coerce.number().optional().nullable(),
	}),
	method: "POST",
});

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loader = createRouteLoader()(async ({ context }) => {
	const { payload, payloadRequest } = context.get(globalContextKey);
	const userSession = context.get(userContextKey);

	if (!userSession?.authenticatedUser) {
		throw new ForbiddenResponse("Unauthorized");
	}

	if (
		userSession.authenticatedUser.role !== "admin" &&
		userSession.authenticatedUser.role !== "content-manager"
	) {
		throw new ForbiddenResponse(
			"Hanya admin dan pengelola konten yang dapat membuat kursus",
		);
	}

	// Fetch categories for the dropdown
	const categoriesResult = await tryFindAllCategories({
		payload,
		req: payloadRequest,
		sort: "name",
	}).getOrElse(() => {
		throw new InternalServerErrorResponse("Gagal mengambil kategori");
	});

	return {
		success: true,
		categories: categoriesResult.map((cat) => ({
			value: cat.id.toString(),
			label: cat.name,
		})),
	};
});

const createCourseAction = createCourseRpc.createAction(
	async ({ context, formData }) => {
		const { payload, payloadRequest } = context.get(globalContextKey);
		const userSession = context.get(userContextKey);
		if (!userSession?.isAuthenticated) {
			return unauthorized({
				success: false,
				error: "Unauthorized",
			});
		}
		const currentUser =
			userSession.effectiveUser || userSession.authenticatedUser;

		// Create course
		const createResult = await tryCreateCourse({
			payload,
			data: {
				title: formData.title,
				slug: formData.slug,
				description: formData.description,
				status: formData.status,
				createdBy: currentUser.id,
				category: formData.category ?? undefined,
			},
			req: payloadRequest,
		});

		if (!createResult.ok) {
			return badRequest({
				success: false,
				error: createResult.error.message,
			});
		}

		return ok({
			success: true,
			message: "Kursus berhasil dibuat",
			id: createResult.value.id,
		});
	},
);

const useCreateCourse = createCourseRpc.createHook<typeof createCourseAction>();

// Export hook for use in components
export { useCreateCourse };

export const action = createCourseAction;

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
	const actionData = await serverAction();

	if (actionData?.success) {
		if (actionData.status === StatusCode.Ok) {
			notifications.show({
				title: "Kursus dibuat",
				message: "Kursus telah berhasil dibuat",
				color: "green",
			});
			// Redirect to the newly created course's view page
			return redirect(`/course/${actionData.id}`);
		}
	} else if (
		actionData.status === StatusCode.BadRequest ||
		actionData.status === StatusCode.Unauthorized
	) {
		notifications.show({
			title: "Gagal membuat",
			message: actionData?.error,
			color: "red",
		});
	}
	return actionData;
}

export default function NewCoursePage({ loaderData }: Route.ComponentProps) {
	const { submit: createCourse, isLoading } = useCreateCourse();

	const form = useForm({
		mode: "uncontrolled",
		initialValues: {
			title: "",
			slug: "",
			description: "",
			status: "draft" as Course["status"],
			category: "",
		},
		validate: {
			title: (value) => (!value ? "Judul wajib diisi" : null),
			slug: (value) => {
				if (!value) return "Slug wajib diisi";
				if (!/^[a-z0-9-]+$/.test(value)) {
					return "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung";
				}
				return null;
			},
			description: (value) => (!value ? "Deskripsi wajib diisi" : null),
			status: (value) => (!value ? "Status wajib diisi" : null),
		},
	});

	const handleSubmit = form.onSubmit((values) => {
		createCourse({
			values: {
				title: values.title,
				slug: values.slug,
				description: values.description,
				status: values.status ?? "draft",
				...(values.category && { category: Number(values.category) }),
			},
		});
	});

	return (
		<Container size="sm" py="xl">
			<title>Buat Kursus Baru | GezyKBM</title>
			<meta name="description" content="Buat kursus baru di GezyKBM" />
			<meta property="og:title" content="Buat Kursus Baru | GezyKBM" />
			<meta
				property="og:description"
				content="Buat kursus baru di GezyKBM"
			/>

			<Paper withBorder shadow="md" p="xl" radius="md">
				<Title order={2} mb="xl">
					Buat Kursus Baru
				</Title>

				<form method="POST" onSubmit={handleSubmit}>
					<Stack gap="lg">
						<TextInput
							{...form.getInputProps("title")}
							key={form.key("title")}
							label="Judul"
							placeholder="Pengantar Ilmu Komputer"
							required
						/>

						<TextInput
							{...form.getInputProps("slug")}
							key={form.key("slug")}
							label="Slug"
							placeholder="cs-101-spring-2025"
							required
							description="Hanya huruf kecil, angka, dan tanda hubung"
						/>

						<Textarea
							{...form.getInputProps("description")}
							key={form.key("description")}
							label="Deskripsi"
							placeholder="Masukkan deskripsi kursus"
							required
							minRows={4}
							maxRows={8}
						/>

						<Select
							{...form.getInputProps("status")}
							key={form.key("status")}
							label="Status"
							placeholder="Pilih status"
							required
							data={[
								{ value: "draft", label: "Draf" },
								{ value: "published", label: "Terbit" },
								{ value: "archived", label: "Diarsipkan" },
							]}
						/>

						<Select
							{...form.getInputProps("category")}
							key={form.key("category")}
							label="Kategori"
							placeholder="Pilih kategori (opsional)"
							data={loaderData.categories}
							clearable
						/>

						<Group justify="flex-end" mt="md">
							<Button type="submit" loading={isLoading} disabled={isLoading}>
								Buat Kursus
							</Button>
						</Group>
					</Stack>
				</form>
			</Paper>
		</Container>
	);
}
