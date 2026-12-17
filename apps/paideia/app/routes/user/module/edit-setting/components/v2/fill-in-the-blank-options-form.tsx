import { Button, Stack, Text, TextInput, Title } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useUpdateFillInTheBlankQuestion } from "app/routes/user/module/edit-setting/route";
import type { Question } from "./types";
import { parseFillInTheBlank } from "~/utils/fill-in-the-blank-utils";

interface FillInTheBlankOptionsFormProps {
	moduleId: number;
	question: Extract<Question, { type: "fill-in-the-blank" }>;
	nestedQuizId?: string;
}

export function FillInTheBlankOptionsForm({
	moduleId,
	question,
	nestedQuizId,
}: FillInTheBlankOptionsFormProps) {
	const { submit: updateQuestionOptions, isLoading } =
		useUpdateFillInTheBlankQuestion();

	const parsed = parseFillInTheBlank(question.prompt || "");
	const form = useForm({
		initialValues: {
			correctAnswers: question.correctAnswers || {},
		},
	});

	return (
		<form
			onSubmit={form.onSubmit((values) => {
				updateQuestionOptions({
					params: { moduleId },
					values: {
						questionId: question.id,
						options: {
							correctAnswers: values.correctAnswers,
						},
						nestedQuizId,
					},
				});
			})}
		>
			<Stack gap="md">
				<Title order={5}>Jawaban Benar untuk Isian</Title>
				<Text size="sm" c="dimmed">
					Gunakan <code>{"{{blank_id}}"}</code> di perintah untuk menandai posisi isian
					kosong.
				</Text>
				{parsed.uniqueBlankIds.length > 0 ? (
					<Stack gap="xs">
						{parsed.uniqueBlankIds.map((blankId) => (
							<TextInput
								key={blankId}
								{...form.getInputProps(`correctAnswers.${blankId}`)}
								label={`Isian: ${blankId}`}
								placeholder={`Jawaban untuk ${blankId}`}
							/>
						))}
					</Stack>
				) : (
					<Text size="sm" c="dimmed">
						Tambahkan penanda {"{{blank_id}}"} ke perintah di atas
					</Text>
				)}
				<Button type="submit" loading={isLoading}>
					Simpan Jawaban
				</Button>
			</Stack>
		</form>
	);
}
