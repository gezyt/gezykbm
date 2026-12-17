import { Box, Group, Stack, Text, Tooltip } from "@mantine/core";
import { IconPlusMinus } from "@tabler/icons-react";

export function WeightDisplay({
	weight,
	adjustedWeight,
	extraCredit,
	isCategory = false,
	autoWeightedZero = false,
}: {
	weight: number | null;
	adjustedWeight: number | null;
	extraCredit?: boolean;
	isCategory?: boolean;
	autoWeightedZero?: boolean;
}) {
	const hasWeight = weight !== null;
	const hasAdjustedWeight = adjustedWeight !== null;
	const weightsMatch =
		hasWeight && hasAdjustedWeight && Math.abs(weight - adjustedWeight) < 0.01;

	let displayText: string;
	let tooltipContent: React.ReactNode;

	// Special handling for auto-weighted-0 categories
	if (autoWeightedZero && isCategory && !hasWeight) {
		displayText = "otomatis (0%)";
		tooltipContent = (
			<Stack gap="xs">
				<div>
					<Text size="xs" fw={700}>
						Tidak ada bobot yang ditentukan
					</Text>
				</div>
				<div>
					<Text size="xs">
						Kategori ini tidak memiliki item selain nilai tambahan dan diperlakukan sebagai bobot 0%.
						Kategori ini tidak ikut dalam distribusi bobot.
					</Text>
				</div>
			</Stack>
		);
	} else if (hasWeight && hasAdjustedWeight) {
		if (weightsMatch) {
			displayText = `${weight.toFixed(2)}%`;
			tooltipContent = (
				<Stack gap="xs">
					<div>
						<Text size="xs" fw={700}>
							Bobot yang ditentukan: {weight.toFixed(2)}%
						</Text>
					</div>
					<div>
						<Text size="xs">Bobot yang disesuaikan: {adjustedWeight.toFixed(2)}%</Text>
					</div>
				</Stack>
			);
		} else {
			displayText = `${weight.toFixed(2)}% (${adjustedWeight.toFixed(2)}%)`;
			tooltipContent = (
				<Stack gap="xs">
					<div>
						<Text size="xs" fw={700}>
							Bobot yang ditentukan: {weight.toFixed(2)}%
						</Text>
					</div>
					<div>
						<Text size="xs">Bobot yang disesuaikan: {adjustedWeight.toFixed(2)}%</Text>
					</div>
					<div>
						<Text size="xs">
							Bobot yang disesuaikan berbeda dari bobot yang ditentukan karena
							bobot didistribusikan agar berjumlah 100% pada tingkat ini.
						</Text>
					</div>
				</Stack>
			);
		}
	} else if (!hasWeight && hasAdjustedWeight) {
		displayText = `otomatis (${adjustedWeight.toFixed(2)}%)`;
		tooltipContent = (
			<Stack gap="xs">
				<div>
					<Text size="xs" fw={700}>
						Tidak ada bobot yang ditentukan
					</Text>
				</div>
				<div>
					<Text size="xs">Bobot yang disesuaikan: {adjustedWeight.toFixed(2)}%</Text>
				</div>
				<div>
					<Text size="xs">
						Bobot ini dihitung secara otomatis untuk memastikan semua bobot berjumlah
						100% pada tingkat ini.
					</Text>
				</div>
			</Stack>
		);
	} else {
		displayText = "otomatis (0%)";
		tooltipContent = (
			<Stack gap="xs">
				<div>
					<Text size="xs">Tidak ada bobot yang ditentukan</Text>
				</div>
				<div>
					<Text size="xs">Tidak ada bobot yang disesuaikan yang dihitung</Text>
				</div>
			</Stack>
		);
	}

	// Build the weight display content
	const weightContent = (
		<Group gap={4} align="center" wrap="nowrap">
			<Text size="sm">{displayText}</Text>
			{extraCredit && (
				<Tooltip
					label={
						<Stack gap="xs">
							<Text size="xs" fw={700}>
								Nilai Tambahan
							</Text>
							<Text size="xs">
								{isCategory
									? "Kategori ini ditandai sebagai nilai tambahan. Kategori nilai tambahan tidak ikut dalam distribusi bobot dan memungkinkan total melebihi 100%."
									: "Item ini ditandai sebagai nilai tambahan. Item nilai tambahan tidak ikut dalam distribusi bobot dan memungkinkan total kategori di atas 100%."}
							</Text>
						</Stack>
					}
					withArrow
					multiline
					w={300}
				>
					<IconPlusMinus size={16} style={{ cursor: "help" }} />
				</Tooltip>
			)}
		</Group>
	);

	// Always show tooltip if adjusted weight exists and is different from weight, or if auto-weighted-0
	if (
		autoWeightedZero ||
		(hasAdjustedWeight && (!hasWeight || !weightsMatch))
	) {
		return (
			<Tooltip label={tooltipContent} withArrow multiline w={300}>
				<Box style={{ cursor: "help" }}>{weightContent}</Box>
			</Tooltip>
		);
	}

	return weightContent;
}

export function OverallWeightDisplay({
	overallWeight,
	weightExplanation,
	extraCredit,
}: {
	overallWeight: number | null;
	weightExplanation: string | null;
	extraCredit?: boolean;
}) {
	if (overallWeight === null) {
		return <Text size="sm">0%</Text>;
	}

	return (
		<Tooltip
			label={
				<Stack gap="xs">
					<div>
						<Text size="xs" fw={700}>
							Bobot efektif: {overallWeight.toFixed(2)}% dari kursus
						</Text>
					</div>
					{weightExplanation ? (
						<div>
							<Text size="xs" fw={700} mb={4}>
								Perhitungan:
							</Text>
							<Text size="xs">{weightExplanation}</Text>
						</div>
					) : (
						<Text size="xs">
							Ini adalah bobot efektif item ini dalam perhitungan nilai kursus
							secara keseluruhan.
						</Text>
					)}
				</Stack>
			}
			withArrow
			multiline
			w={400}
		>
			<Group>
				<Text size="sm" style={{ cursor: "help" }}>
					{overallWeight.toFixed(2)}%
				</Text>

				{/* {extraCredit && (
					<IconPlusMinus size={16} style={{ cursor: "help" }} />
				)} */}
			</Group>
		</Tooltip>
	);
}
