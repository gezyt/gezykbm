import { Button, Select, Stack, Title } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useAddQuestion } from "app/routes/user/module/edit-setting/route";

interface AddQuestionFormProps {
	moduleId: number;
	pageId: string;
	nestedQuizId?: string;
}

export function AddQuestionForm({
	moduleId,
	pageId,
	nestedQuizId,
}: AddQuestionFormProps) {
	const { submit: addQuestion, isLoading } = useAddQuestion();

	const form = useForm({
		initialValues: {
			type: "multiple-choice" as const,
		},
	});

	const handleSubmit = (values: typeof form.values) => {
		addQuestion({
			params: { moduleId },
			values: {
				pageId,
				questionType: values.type,
				nestedQuizId,
			},
		});
		form.reset();
	};

	return (
		<form onSubmit={form.onSubmit(handleSubmit)}>
			<Stack gap="md">
				<Title order={5}>Tambah Soal</Title>
				<Select
					{...form.getInputProps("type")}
					label="Jenis Soal"
					data={[
						{ value: "multiple-choice", label: "Pilihan Ganda" },
						{ value: "choice", label: "Pilihan (Pilihan Ganda)" },
						{ value: "short-answer", label: "Jawaban Singkat" },
						{ value: "long-answer", label: "Jawaban Panjang" },
						{ value: "article", label: "Artikel" },
						{ value: "fill-in-the-blank", label: "Isian" },
						{ value: "ranking", label: "Peringkat" },
						{
							value: "single-selection-matrix",
							label: "Matriks Pilihan Tunggal",
						},
						{
							value: "multiple-selection-matrix",
							label: "Matriks Pilihan Ganda",
						},
						{ value: "whiteboard", label: "Papan Tulis" },
					]}
				/>
				<Button type="submit" loading={isLoading}>
					Tambah Soal
				</Button>
			</Stack>
		</form>
	);
}
