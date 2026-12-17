import {
	Button,
	Checkbox,
	MultiSelect,
	NumberInput,
	Stack,
	Textarea,
	TextInput,
	Title,
} from "@mantine/core";
import type { UseFormReturnType } from "@mantine/form";
import { useForm } from "@mantine/form";

import {
	PRESET_FILE_TYPE_OPTIONS,
	presetValuesToFileTypes,
} from "~/utils/file-types";
import { useFormWatchForceUpdate } from "app/utils/ui/form-utils";
import type { AssignmentFormInitialValues as NewAssignmentFormInitialValues } from "app/routes/user/module/new";
import type { AssignmentFormInitialValues as EditAssignmentFormInitialValues } from "app/routes/user/module/edit-setting/route";
import type { Simplify, UnionToIntersection } from "type-fest";
import { FormableSimpleRichTextEditor } from "../form-components/formable-simple-rich-text-editor";

type AssignmentFormData = Simplify<
	UnionToIntersection<
		NewAssignmentFormInitialValues | EditAssignmentFormInitialValues
	>
>;

interface AssignmentFormProps {
	initialValues?: Partial<AssignmentFormData>;
	onSubmit: (values: AssignmentFormData) => void;
	isLoading?: boolean;
}

const useAssignmentForm = (
	initialValues: Partial<AssignmentFormProps["initialValues"]>,
) => {
	const form = useForm({
		mode: "uncontrolled",
		cascadeUpdates: true,
		initialValues: {
			title: initialValues?.title || "",
			description: initialValues?.description || "",
			assignmentInstructions: initialValues?.assignmentInstructions || "",
			assignmentRequireTextSubmission:
				initialValues?.assignmentRequireTextSubmission || false,
			assignmentRequireFileSubmission:
				initialValues?.assignmentRequireFileSubmission || false,
			assignmentAllowedFileTypes:
				initialValues?.assignmentAllowedFileTypes || [],
			assignmentMaxFileSize: initialValues?.assignmentMaxFileSize || 10,
			assignmentMaxFiles: initialValues?.assignmentMaxFiles || 5,
		},
		validate: {
			title: (value) =>
				value.trim().length === 0 ? "Judul wajib diisi" : null,
		},
	});

	return form;
};

export function AssignmentForm({
	initialValues,
	onSubmit,
	isLoading,
}: AssignmentFormProps) {
	const form = useAssignmentForm(initialValues ?? {});
	const requireFileSubmission = useFormWatchForceUpdate(
		form,
		"assignmentRequireFileSubmission",
	);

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

				<Title order={4} mt="md">
					Pengaturan Tugas
				</Title>

				<FormableSimpleRichTextEditor
					form={form}
					key={form.key("assignmentInstructions")}
					formKey={"assignmentInstructions"}
					label="Petunjuk"
					placeholder="Masukkan petunjuk tugas..."
				/>

				<Checkbox
					{...form.getInputProps("assignmentRequireTextSubmission", {
						type: "checkbox",
					})}
					key={form.key("assignmentRequireTextSubmission")}
					label="Wajibkan pengumpulan teks"
				/>

				<Checkbox
					{...form.getInputProps("assignmentRequireFileSubmission", {
						type: "checkbox",
					})}
					key={form.key("assignmentRequireFileSubmission")}
					label="Wajibkan pengumpulan berkas"
				/>

				{requireFileSubmission && <FileSubmissionSettings form={form} />}

				<Button type="submit" size="lg" mt="lg" loading={isLoading}>
					Simpan
				</Button>
			</Stack>
		</form>
	);
}

function FileSubmissionSettings({
	form,
}: {
	form: UseFormReturnType<AssignmentFormData>;
}) {
	const selectedFileTypes = useFormWatchForceUpdate(
		form,
		"assignmentAllowedFileTypes",
	);

	// Get file type details for display
	const fileTypeDetails =
		selectedFileTypes && selectedFileTypes.length > 0
			? presetValuesToFileTypes(selectedFileTypes)
			: [];

	return (
		<Stack gap="md">
			<Title order={5}>Konfigurasi Pengumpulan Berkas</Title>

			<MultiSelect
				{...form.getInputProps("assignmentAllowedFileTypes")}
				key={form.key("assignmentAllowedFileTypes")}
				label="Jenis Berkas yang Diizinkan"
				description={`Pilih jenis berkas yang dapat dikumpulkan siswa. ${fileTypeDetails.length > 0 ? `Terpilih: ${fileTypeDetails.length} jenis berkas` : ""}`}
				placeholder="Pilih jenis berkas"
				data={PRESET_FILE_TYPE_OPTIONS.map((opt) => ({
					value: opt.value,
					label: opt.label,
				}))}
				searchable
				clearable
			/>

			<NumberInput
				{...form.getInputProps("assignmentMaxFileSize")}
				key={form.key("assignmentMaxFileSize")}
				label="Ukuran Berkas Maksimum (MB)"
				description="Ukuran maksimum untuk setiap berkas yang diunggah"
				placeholder="10"
				min={1}
				max={100}
			/>

			<NumberInput
				{...form.getInputProps("assignmentMaxFiles")}
				key={form.key("assignmentMaxFiles")}
				label="Jumlah Berkas Maksimum"
				description="Jumlah maksimum berkas yang dapat diunggah siswa"
				placeholder="5"
				min={1}
				max={20}
			/>
		</Stack>
	);
}
