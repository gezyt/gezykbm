import { Button, Select, Stack, Title } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useToggleQuizType } from "app/routes/user/module/edit-setting/route";
import { useFormWithSyncedInitialValues } from "app/utils/ui/form-utils";

interface ToggleQuizTypeFormProps {
	moduleId: number;
	currentType: "regular" | "container";
}

export function ToggleQuizTypeForm({
	moduleId,
	currentType,
}: ToggleQuizTypeFormProps) {
	const { submit: toggleQuizType, isLoading } = useToggleQuizType();

	const initialValues = {
		newType: currentType,
	};

	const form = useForm({
		initialValues,
	});

	useFormWithSyncedInitialValues(form, initialValues);

	return (
		<form
			onSubmit={form.onSubmit((values) => {
				toggleQuizType({
					params: { moduleId },
					values: { newType: values.newType },
				});
			})}
		>
			<Stack gap="md">
				<Title order={4}>Jenis Kuis</Title>
				<Select
					{...form.getInputProps("newType")}
					label="Jenis Kuis"
					description="Pilih antara kuis reguler atau kuis wadah dengan beberapa kuis"
					data={[
						{ value: "regular", label: "Kuis Reguler" },
						{ value: "container", label: "Kuis Wadah (Beberapa Kuis)" },
					]}
				/>
				<Button type="submit" loading={isLoading} disabled={!form.isDirty()}>
					Simpan Jenis Kuis
				</Button>
			</Stack>
		</form>
	);
}
