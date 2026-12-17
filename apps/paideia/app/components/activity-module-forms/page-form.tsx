import { Button, Stack, Textarea, TextInput, Title } from "@mantine/core";
import { type UseFormReturnType, useForm } from "@mantine/form";
import { useFormWatchForceUpdate } from "app/utils/ui/form-utils";
import { SimpleRichTextEditor } from "../rich-text/simple-rich-text-editor";
import type { PageFormInitialValues as EditPageFormInitialValues } from "app/routes/user/module/edit-setting/route";
import type { PageFormInitialValues as NewPageFormInitialValues } from "app/routes/user/module/new";
import type { Simplify, UnionToIntersection } from "type-fest";

type PageFormData = Simplify<
	UnionToIntersection<NewPageFormInitialValues | EditPageFormInitialValues>
>;

interface PageFormProps {
	initialValues?: Partial<PageFormData>;
	onSubmit: (values: PageFormData) => void;
	isLoading?: boolean;
}

export function PageForm({
	initialValues,
	onSubmit,
	isLoading,
}: PageFormProps) {
	const form = useForm({
		mode: "uncontrolled",
		cascadeUpdates: true,
		initialValues: {
			title: initialValues?.title ?? "",
			description: initialValues?.description ?? "",
			content: initialValues?.content ?? "",
		},
		validate: {
			title: (value: string) =>
				value.trim().length === 0 ? "Judul wajib diisi" : null,
		},
	});

	return (
		<form onSubmit={form.onSubmit(onSubmit)}>
			<Stack gap="md">
				<TextInput
					{...form.getInputProps("title")}
					key={form.key("title")}
					label="Judul"
					placeholder="Masukkan judul modul"
					required
					withAsterisk
				/>

				<Textarea
					{...form.getInputProps("description")}
					key={form.key("description")}
					label="Deskripsi"
					placeholder="Masukkan deskripsi modul"
					minRows={3}
				/>

				<div>
					<Title order={5} mb="xs">
						Isi Halaman
					</Title>
					<PageContentEditor form={form} />
				</div>

				<Button type="submit" size="lg" mt="lg" loading={isLoading}>
					Simpan
				</Button>
			</Stack>
		</form>
	);
}

function PageContentEditor({
	form,
}: {
	form: UseFormReturnType<PageFormData>;
}) {
	const content = useFormWatchForceUpdate(form, "content");
	return (
		<div>
			<SimpleRichTextEditor
				content={content || ""}
				placeholder="Masukkan isi halaman..."
				onChange={(html) => {
					form.setFieldValue("content", html);
				}}
			/>
		</div>
	);
}
