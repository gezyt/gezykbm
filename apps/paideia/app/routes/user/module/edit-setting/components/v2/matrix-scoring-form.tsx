import { Button, NumberInput, Select, Stack, Title } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useUpdateQuestionScoring } from "app/routes/user/module/edit-setting/route";
import type { Question } from "./types";

interface MatrixScoringFormProps {
	moduleId: number;
	question: Question;
	scoring: Extract<Question["scoring"], { type: "matrix" }>;
	nestedQuizId?: string;
}

export function MatrixScoringForm({
	moduleId,
	question,
	scoring,
	nestedQuizId,
}: MatrixScoringFormProps) {
	const { submit: updateQuestionScoring, isLoading } =
		useUpdateQuestionScoring();

	const form = useForm({
		initialValues: {
			mode: scoring.mode,
			maxPoints: scoring.maxPoints,
			pointsPerRow: scoring.pointsPerRow,
		},
	});

	return (
		<form
			onSubmit={form.onSubmit((values) => {
				updateQuestionScoring({
					params: { moduleId },
					values: {
						questionId: question.id,
						scoring: {
							type: "matrix",
							mode: values.mode,
							maxPoints: values.maxPoints,
							pointsPerRow: values.pointsPerRow,
						},
						nestedQuizId,
					},
				});
			})}
		>
			<Stack gap="md">
				<Title order={5}>Penskoran</Title>
				<Select
					{...form.getInputProps("mode")}
					label="Mode Penskoran"
					data={[
						{ value: "all-or-nothing", label: "Semua atau Tidak Sama Sekali (per baris)" },
						{ value: "partial", label: "Kredit Sebagian (per baris)" },
					]}
				/>
				<NumberInput
					{...form.getInputProps("maxPoints")}
					label="Poin Maksimum"
					min={0}
				/>
				<NumberInput
					{...form.getInputProps("pointsPerRow")}
					label="Poin per Baris"
					min={0}
					step={0.1}
				/>
				<Button type="submit" loading={isLoading}>
					Simpan Penskoran
				</Button>
			</Stack>
		</form>
	);
}
