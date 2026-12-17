import {
	dragAndDropFeature,
	expandAllFeature,
	hotkeysCoreFeature,
	selectionFeature,
	syncDataLoaderFeature,
} from "@headless-tree/core";
import { useTree } from "@headless-tree/react";
import {
	ActionIcon,
	Badge,
	Box,
	Button,
	Container,
	Group,
	Modal,
	Paper,
	Select,
	Stack,
	Text,
	TextInput,
	Title,
	Tooltip,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useIsFirstRender } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
	IconChevronDown,
	IconChevronRight,
	IconLibraryMinus,
	IconLibraryPlus,
} from "@tabler/icons-react";
import { useNuqsSearchParams } from "app/utils/router/search-params-utils";
import { parseAsInteger, parseAsStringEnum } from "nuqs/server";
import { useEffect } from "react";
import { href, Link } from "react-router";
import { typeCreateActionRpc } from "app/utils/router/action-utils";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import { z } from "zod";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import {
	type FlatNode,
	flattenCategories,
	tryDeleteCategory,
	tryFindCategoryById,
	tryFindSubcategories,
	tryGetCategoryAncestors,
	tryGetCategoryTree,
	tryGetTotalNestedCoursesCount,
	tryUpdateCategory,
} from "@paideia/paideia-backend";
import { useReorderCategories } from "~/routes/api/category-reorder";
import {
	badRequest,
	ForbiddenResponse,
	ok,
	StatusCode,
	unauthorized,
} from "app/utils/router/responses";
import type { Route } from "./+types/categories";
import { createActionMap } from "app/utils/router/action-utils";

export type { Route };

enum Action {
	Edit = "edit",
	Delete = "delete",
}

// Define search params for category actions (used in actions)
export const categoryActionSearchParams = {
	action: parseAsStringEnum(Object.values(Action)),
};

// Define search params for loader
export const loaderSearchParams = {
	categoryId: parseAsInteger,
	edit: parseAsInteger,
};

const createActionRpc = typeCreateActionRpc<Route.ActionArgs>({
	route: "/admin/categories",
});

const editCategoryRpc = createActionRpc({
	formDataSchema: z.object({
		categoryId: z.coerce.number(),
		name: z.string().optional(),
		parent: z.coerce.number().nullish(),
	}),
	method: "POST",
	action: Action.Edit,
});

const deleteCategoryRpc = createActionRpc({
	formDataSchema: z.object({
		categoryId: z.coerce.number(),
	}),
	method: "POST",
	action: Action.Delete,
});

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loader = createRouteLoader({
	searchParams: loaderSearchParams,
})(async ({ context, searchParams }) => {
	const { payload, payloadRequest } = context.get(globalContextKey);
	const userSession = context.get(userContextKey);

	if (!userSession?.isAuthenticated) {
		throw new ForbiddenResponse("Unauthorized");
	}

	const currentUser =
		userSession.effectiveUser || userSession.authenticatedUser;
	if (currentUser.role !== "admin") {
		throw new ForbiddenResponse("Hanya admin yang dapat mengelola kategori");
	}

	const treeResult = await tryGetCategoryTree({
		payload,
		overrideAccess: true,
		req: payloadRequest,
	}).getOrElse(() => {
		throw new ForbiddenResponse("Gagal mengambil kategori");
	});

	const flat = flattenCategories(treeResult);
	// count courses without category (uncategorized)
	const uncategorizedCountRes = await payload.count({
		collection: "courses",
		where: { category: { exists: false } },
		overrideAccess: true,
		req: payloadRequest,
	});
	const uncategorizedCount = uncategorizedCountRes.totalDocs;
	// selected category details
	const categoryIdParam = searchParams.categoryId;
	let selectedCategory: {
		id: number;
		name: string;
		directCoursesCount: number;
		directSubcategoriesCount: number;
		totalNestedCoursesCount: number;
		ancestors: { id: number; name: string }[];
		parentId: number | null;
	} | null = null;
	if (categoryIdParam) {
		const idNum = Number(categoryIdParam);
		if (!Number.isNaN(idNum)) {
			const catRes = await tryFindCategoryById({
				payload,
				categoryId: idNum,
				overrideAccess: true,
				req: payloadRequest,
			});
			if (catRes.ok) {
				const directCoursesCountRes = await payload.count({
					collection: "courses",
					where: { category: { equals: idNum } },
					overrideAccess: true,
				});
				const [subRes, totalRes, ancestorsRes] = await Promise.all([
					tryFindSubcategories({
						payload,
						parentId: idNum,
						overrideAccess: true,
						req: payloadRequest,
					}),
					tryGetTotalNestedCoursesCount({
						payload,
						categoryId: idNum,
						overrideAccess: true,
						req: payloadRequest,
					}),
					tryGetCategoryAncestors({
						payload,
						categoryId: idNum,
						overrideAccess: true,
						req: payloadRequest,
					}),
				]);
				const parentField = catRes.value.parent;
				selectedCategory = {
					id: idNum,
					name: catRes.value.name,
					directCoursesCount: directCoursesCountRes.totalDocs,
					directSubcategoriesCount: subRes.ok ? subRes.value.length : 0,
					totalNestedCoursesCount: totalRes.ok ? totalRes.value : 0,
					ancestors: ancestorsRes.ok
						? ancestorsRes.value.map((a) => ({ id: a.id, name: a.name }))
						: [],
					parentId:
						typeof parentField === "number"
							? parentField
							: (parentField?.id ?? null),
				};
			}
		}
	}

	return { flat, selectedCategory, uncategorizedCount, searchParams };
});

// Shared authorization check
const checkAuthorization = (context: Route.ActionArgs["context"]) => {
	const userSession = context.get(userContextKey);

	if (!userSession?.isAuthenticated) {
		return unauthorized({ error: "Unauthorized" });
	}

	const currentUser =
		userSession.effectiveUser || userSession.authenticatedUser;
	if (currentUser.role !== "admin") {
		return badRequest({ error: "Hanya admin yang dapat mengelola kategori" });
	}

	return null;
};

const editCategoryAction = editCategoryRpc.createAction(
	async ({ context, formData, request }) => {
		const { payload } = context.get(globalContextKey);

		const authError = checkAuthorization(context);
		if (authError) return authError;

		const categoryId = formData.categoryId;
		if (!Number.isFinite(categoryId)) {
			return badRequest({ error: "ID kategori tidak valid" });
		}

		const parentValue = formData.parent === null ? undefined : formData.parent;

		const updateRes = await tryUpdateCategory({
			payload,
			categoryId,
			req: request,
			name: formData.name,
			parent: parentValue,
		});

		if (!updateRes.ok) {
			return badRequest({ error: updateRes.error.message });
		}

		return ok({ success: true });
	},
);

const useEditCategory = editCategoryRpc.createHook<typeof editCategoryAction>();

const deleteCategoryAction = deleteCategoryRpc.createAction(
	async ({ context, formData }) => {
		const { payload, payloadRequest } = context.get(globalContextKey);

		const authError = checkAuthorization(context);
		if (authError) return authError;

		const categoryId = formData.categoryId;
		if (!Number.isFinite(categoryId)) {
			return badRequest({ error: "ID kategori tidak valid" });
		}

		// Wrap multi-mutation ops in a transaction

		const delRes = await tryDeleteCategory({
			payload,
			categoryId,
			req: payloadRequest,
		});
		if (!delRes.ok) {
			return badRequest({ error: delRes.error.message });
		}

		return ok({ success: true });
	},
);

const useDeleteCategory =
	deleteCategoryRpc.createHook<typeof deleteCategoryAction>();

// Export hooks for use in components
export { useEditCategory, useDeleteCategory };

const [action] = createActionMap({
	[Action.Edit]: editCategoryAction,
	[Action.Delete]: deleteCategoryAction,
});

export { action };

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
	const actionData = await serverAction();

	if (actionData?.status === StatusCode.BadRequest) {
		notifications.show({
			title: "Kesalahan",
			message: actionData.error,
			color: "red",
		});
	}

	if (actionData?.status === StatusCode.Ok) {
		notifications.show({
			title: "Berhasil",
			message: "Kategori diperbarui",
			color: "green",
		});
	}

	return actionData;
}

export default function AdminCategoriesPage({
	loaderData,
}: Route.ComponentProps) {
	const { flat, selectedCategory, uncategorizedCount, searchParams } =
		loaderData;
	const setQueryParams = useNuqsSearchParams(loaderSearchParams);
	const categoryId = searchParams.categoryId;
	const setCategoryId = (id: number | null) => {
		setQueryParams({ categoryId: id });
	};

	const { submit: reorderCategories, isLoading } = useReorderCategories();

	const tree = useTree<FlatNode>({
		rootItemId: "root",
		getItemName: (item) => item.getItemData().name,
		isItemFolder: () => true,
		canReorder: true,
		canDrop: () => true,
		onDrop: async (items, target) => {
			if (items.length !== 1) {
				notifications.show({
					title: "Tidak didukung",
					message: "Hanya pemindahan satu item yang didukung",
					color: "red",
				});
				return;
			}
			const sourceId = items[0]!.getId();
			const targetId = target.item.getId();

			if (targetId === "root") {
				notifications.show({
					title: "Tidak didukung",
					message: "Memindahkan ke akar tidak didukung",
					color: "yellow",
				});
				return;
			}
			if (
				!("insertionIndex" in target || "childIndex" in target) &&
				targetId === "uncategorized"
			) {
				notifications.show({
					title: "Tidak didukung",
					message: "Seret kursus ke kategori melalui alat kursus",
					color: "yellow",
				});
				return;
			}

			// Determine new parent based on drop location
			// - Drop inside item => new parent is that item
			// - Drop above/below item => new parent is the item's current parent
			let newParent: string | null = null;
			if ("insertionIndex" in target || "childIndex" in target) {
				// above/below
				const tId = target.item.getId();
				newParent = flat[tId]?.parentId ?? null;
			} else {
				// inside
				newParent = targetId;
			}

			// Map to server payload: null for top-level (uncategorized)
			const mappedNewParentId =
				newParent === null ? null : Number(newParent.substring(1));

			await reorderCategories({
				values: {
					sourceId: Number(sourceId.substring(1)),
					newParentId: mappedNewParentId,
				},
			});
		},
		indent: 20,
		dataLoader: {
			getItem: (id: string) => {
				if (id === "root") {
					return {
						id: "root",
						name: "Akar",
						parentId: null,
						children: [
							"uncategorized",
							...Object.keys(flat).filter((k) => flat[k]!.parentId === null),
						],
						directCoursesCount: 0,
						totalNestedCoursesCount: 0,
					};
				}
				if (id === "uncategorized") {
					return {
						id: "uncategorized",
						name: "Tanpa Kategori",
						parentId: "root",
						children: [],
						directCoursesCount: uncategorizedCount,
						totalNestedCoursesCount: uncategorizedCount,
					} as unknown as FlatNode; // virtual node compatible with tree usage
				}
				return flat[id]!;
			},
			getChildren: (id: string) => {
				if (id === "root")
					return [
						"uncategorized",
						...Object.keys(flat).filter((k) => flat[k]!.parentId === null),
					];
				if (id === "uncategorized") return [];
				return flat[id]?.children ?? [];
			},
		},
		features: [
			syncDataLoaderFeature,
			selectionFeature,
			hotkeysCoreFeature,
			dragAndDropFeature,
			expandAllFeature,
		],
	});

	const items = tree.getItems();

	const isFirstRender = useIsFirstRender();

	// biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
	useEffect(() => {
		if (isLoading || isFirstRender) return;
		tree.rebuildTree();
	}, [isLoading, JSON.stringify(flat)]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
	useEffect(() => {
		tree.expandAll();
	}, []);

	const isUncategorizedSelected =
		typeof categoryId === "number" && Number.isNaN(categoryId);

	const TreePanel = (
		<Paper withBorder shadow="sm" p="md" radius="md">
			<Box mb="sm">
				<Group>
					<ActionIcon
						variant="light"
						size="sm"
						onClick={() => tree.expandAll()}
						aria-label="Bentangkan semua"
					>
						<IconLibraryPlus stroke={1.5} />
					</ActionIcon>
					<ActionIcon
						variant="light"
						size="sm"
						onClick={() => tree.collapseAll()}
						aria-label="Ciutkan semua"
					>
						<IconLibraryMinus stroke={1.5} />
					</ActionIcon>
				</Group>
			</Box>
			<div {...tree.getContainerProps()}>
				{items.map((item) => {
					const d = item.getItemData();
					const isFolder = true;
					const _viewCoursesTo =
						d.id === "uncategorized"
							? href("/admin/courses") +
								"?query=" +
								encodeURIComponent("category:none")
							: href("/admin/courses") +
								"?query=" +
								encodeURIComponent(`category:"${d.name}"`);

					const badges = (
						<Group gap={4} wrap="nowrap" align="center">
							<Tooltip label="Kursus langsung di kategori ini" withArrow>
								<Badge size="xs" color="blue" variant="light">
									{d.directCoursesCount}
								</Badge>
							</Tooltip>
							<Tooltip label="Total kursus termasuk subkategori" withArrow>
								<Badge size="xs" color="grape" variant="light">
									{d.totalNestedCoursesCount}
								</Badge>
							</Tooltip>
							<Button
								size="compact-xs"
								variant="light"
								onClick={(e) => {
									e.stopPropagation();
									setCategoryId(Number(d.id.substring(1)));
								}}
							>
								Lihat
							</Button>
							{/* <Button
								size="compact-xs"
								variant="light"
								component={Link}
								to={viewCoursesTo}
								onClick={(e) => e.stopPropagation()}
							>
								View courses
							</Button> */}
						</Group>
					);
					return (
						<Box
							key={item.getId()}
							{...item.getProps()}
							style={{
								marginLeft: `${item.getItemMeta().level * 20}px`,
								display: "flex",
								alignItems: "center",
								gap: "8px",
								padding: "4px 8px",
								borderRadius: 4,
							}}
						>
							{isFolder && (
								<ActionIcon
									size="xs"
									variant="transparent"
									onClick={(e) => {
										e.stopPropagation();
										item.isExpanded() ? item.collapse() : item.expand();
									}}
									aria-label={item.isExpanded() ? "Ciutkan" : "Bentangkan"}
								>
									{item.isExpanded() ? (
										<IconChevronDown size={12} />
									) : (
										<IconChevronRight size={12} />
									)}
								</ActionIcon>
							)}
							<Text size="sm" style={{ flex: 1 }}>
								{d.name}
							</Text>
							{badges}
						</Box>
					);
				})}
				<div
					style={{
						...tree.getDragLineStyle(),
						backgroundColor: "var(--mantine-color-blue-6)",
						height: 2,
					}}
				/>
			</div>
		</Paper>
	);

	const DetailsPanel = selectedCategory ? (
		<Paper withBorder shadow="sm" p="md" radius="md">
			<Stack gap="sm">
				<Title order={3}>{selectedCategory.name}</Title>
				<Text size="sm" c="dimmed">
					ID: {selectedCategory.id}
				</Text>
				<Group gap="md">
					<Badge variant="light" color="blue">
						Kursus langsung: {selectedCategory.directCoursesCount}
					</Badge>
					<Badge variant="light" color="grape">
						Total kursus: {selectedCategory.totalNestedCoursesCount}
					</Badge>
					<Badge variant="light" color="gray">
						Subkategori langsung: {selectedCategory.directSubcategoriesCount}
					</Badge>
				</Group>
				<EditDeleteControls
					flat={flat}
					selectedCategory={selectedCategory}
					onCleared={() => setCategoryId(null)}
					searchParams={searchParams}
				/>
			</Stack>
		</Paper>
	) : null;

	const UncategorizedDetailsPanel = isUncategorizedSelected ? (
		<Paper withBorder shadow="sm" p="md" radius="md">
			<Stack gap="sm">
				<Title order={3}>Tanpa Kategori</Title>
				<Group gap="md">
					<Badge variant="light" color="blue">
						Kursus langsung: {uncategorizedCount}
					</Badge>
					<Badge variant="light" color="grape">
						Total kursus: {uncategorizedCount}
					</Badge>
				</Group>
				<Text size="sm" c="dimmed">
					Ini adalah kategori virtual yang mewakili kursus yang tidak memiliki
					kategori yang ditetapkan.
				</Text>
				<Group justify="space-between" mt="sm">
					<Button
						size="xs"
						variant="default"
						onClick={() => setCategoryId(null)}
					>
						Bersihkan
					</Button>
				</Group>
			</Stack>
		</Paper>
	) : null;

	return (
		<Container size="xl" py="xl">
			<title>Kategori | Admin | GezyKBM</title>
			<meta name="description" content="Kelola kategori kursus" />
			<meta property="og:title" content="Kategori | Admin | GezyKBM" />
			<meta property="og:description" content="Kelola kategori kursus" />

			<Stack gap="lg">
				<Group justify="space-between">
					<Title order={1}>Kategori</Title>
					<Button component={Link} to={href("/admin/category/new")}>
						Tambah Kategori
					</Button>
				</Group>

				{selectedCategory || isUncategorizedSelected ? (
					<Group align="flex-start" grow>
						<Box style={{ flex: 3 }}>{TreePanel}</Box>
						<Box style={{ flex: 2 }}>
							{selectedCategory ? DetailsPanel : UncategorizedDetailsPanel}
						</Box>
					</Group>
				) : (
					TreePanel
				)}
			</Stack>
		</Container>
	);
}

function EditDeleteControls({
	flat,
	selectedCategory,
	onCleared,
	searchParams,
}: {
	flat: Record<string, FlatNode>;
	selectedCategory: any;
	onCleared: () => void;
	searchParams: { edit: number | null };
}) {
	const nameToken = selectedCategory.name.trim().toLowerCase();
	const coursesByNameTo =
		href("/admin/courses") +
		"?query=" +
		encodeURIComponent(`category:"${nameToken}"`);

	return (
		<Group justify="space-between" mt="sm">
			<Button size="xs" variant="default" onClick={onCleared}>
				Bersihkan
			</Button>
			<Group gap="xs">
				<Button
					component={Link}
					to={coursesByNameTo}
					variant="subtle"
					size="xs"
				>
					Lihat kursus
				</Button>
				<EditCategoryButton
					flat={flat}
					categoryId={selectedCategory.id}
					categoryName={selectedCategory.name}
					categoryParentId={selectedCategory.parentId}
					editOpened={searchParams.edit === selectedCategory.id}
				/>
				<DeleteCategoryButton categoryId={selectedCategory.id} />
			</Group>
		</Group>
	);
}

function EditCategoryButton({
	flat,
	categoryId,
	categoryName,
	categoryParentId,
	editOpened,
}: {
	flat: Record<string, FlatNode>;
	categoryId: number;
	categoryName: string;
	categoryParentId: number | null;
	editOpened: boolean;
}) {
	const { submit: editCategory, isLoading: isEditing } = useEditCategory();
	const setQueryParams = useNuqsSearchParams(loaderSearchParams);

	const parentOptions = Object.values(flat)
		.filter((n) => n.id !== `c${categoryId}`)
		.filter((n) => n.id !== "root")
		.map((n) => ({ value: n.id.substring(1), label: n.name }));

	const form = useForm({
		mode: "uncontrolled",
		initialValues: { name: "", parent: "" },
	});

	const handleOpen = () => {
		setQueryParams({ edit: categoryId });
	};

	const handleClose = () => {
		setQueryParams({ edit: null });
	};

	const handleSubmit = async (values: {
		name: string;
		parent?: string | null;
	}) => {
		const parentValue = values.parent;
		const parent =
			parentValue == null || parentValue === "" ? null : Number(parentValue);
		await editCategory({
			values: {
				categoryId,
				name: values.name || undefined,
				parent,
			},
		});
		handleClose();
	};

	// biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
	useEffect(() => {
		if (!editOpened) return;
		const initialParent =
			categoryParentId != null ? String(categoryParentId) : "";
		form.setInitialValues({
			name: categoryName,
			parent: initialParent,
		});
		form.reset();
	}, [editOpened, categoryName, categoryParentId]);

	return (
		<>
			<Button size="xs" variant="light" onClick={handleOpen}>
				Ubah
			</Button>

			<Modal
				opened={editOpened}
				onClose={handleClose}
				title="Ubah Kategori"
				centered
			>
				<form onSubmit={form.onSubmit(handleSubmit)}>
					<Stack>
						<TextInput
							{...form.getInputProps("name")}
							key={form.key("name")}
							label="Nama"
							required
						/>
						<Select
							{...form.getInputProps("parent")}
							key={form.key("parent")}
							label="Induk"
							placeholder="Pilih induk (opsional)"
							data={parentOptions}
							clearable
						/>
						<Group justify="flex-end">
							<Button variant="default" onClick={handleClose} type="button">
								Batal
							</Button>
							<Button type="submit" loading={isEditing} disabled={isEditing}>
								Simpan
							</Button>
						</Group>
					</Stack>
				</form>
			</Modal>
		</>
	);
}

function DeleteCategoryButton({ categoryId }: { categoryId: number }) {
	const { submit: deleteCategory, isLoading: isDeleting } = useDeleteCategory();

	const handleDelete = async () => {
		const confirmed = window.confirm(
			"Menghapus kategori ini akan membuat kursus-kursusnya tanpa kategori. Tindakan ini tidak dapat dibatalkan. Apakah Anda yakin ingin menghapus kategori ini?",
		);

		if (!confirmed) {
			return;
		}

		await deleteCategory({
			values: {
				categoryId,
			},
		});
	};

	return (
		<Button
			size="xs"
			variant="light"
			color="red"
			onClick={handleDelete}
			loading={isDeleting}
			disabled={isDeleting}
		>
			Hapus
		</Button>
	);
}
