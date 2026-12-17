import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Payload } from "payload";

/**
 * Format error message with hint if available
 */
function parseError(err: unknown, msg: string): string {
	let formattedMsg = `${msg}`;
	if (err instanceof Error) {
		formattedMsg += ` ${err.message}.`;
		if ("hint" in err && typeof err.hint === "string") {
			formattedMsg += ` ${err.hint}.`;
		}
	}
	return formattedMsg;
}

/**
 * Escape SQL string value for use in INSERT statements (MariaDB).
 * Backslash harus di-escape juga, bukan hanya kutip tunggal.
 */
function escapeSqlValue(value: unknown): string {
	if (value === null || value === undefined) {
		return "NULL";
	}
	if (typeof value === "boolean") {
		return value ? "1" : "0";
	}
	if (typeof value === "number" || typeof value === "bigint") {
		return String(value);
	}
	if (value instanceof Date) {
		// DATETIME(3) UTC, format 'YYYY-MM-DD HH:mm:ss.SSS'
		return `'${value.toISOString().slice(0, 23).replace("T", " ")}'`;
	}
	if (Buffer.isBuffer(value)) {
		return `X'${value.toString("hex")}'`;
	}
	const text =
		typeof value === "object" ? JSON.stringify(value) : String(value);
	return `'${text.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
}

export type DumpResult = {
	success: boolean;
	outputPath?: string;
	error?: string;
};

/**
 * Dump database MariaDB ke file SQL lewat koneksi Payload.
 * Struktur tabel diambil dari SHOW CREATE TABLE, data ditulis
 * sebagai INSERT berkelompok. Untuk backup produksi tetap
 * disarankan mariadb-dump eksternal; ini untuk kemudahan admin.
 */
export async function dumpDatabase({
	payload,
	outputPath,
}: {
	payload: Payload;
	outputPath?: string;
}): Promise<DumpResult> {
	if (payload.db.name !== "mysql") {
		return {
			success: false,
			error: "Database dump is only supported for MariaDB/MySQL databases",
		};
	}

	try {
		const adapter = payload.db;

		const dataDir = "paideia_data";
		await mkdir(dataDir, { recursive: true });

		const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
		const filename = outputPath || `paideia-dump-${timestamp}.sql`;
		const finalOutputPath = join(dataDir, filename);

		console.log(
			`Starting database dump using Drizzle ORM to ${finalOutputPath}`,
		);

		const sqlParts: string[] = [];
		sqlParts.push("-- Paideia Database Dump");
		sqlParts.push(`-- Generated: ${new Date().toISOString()}`);
		sqlParts.push("-- Database: MariaDB/MySQL");
		sqlParts.push("");
		sqlParts.push("SET FOREIGN_KEY_CHECKS = 0;");
		sqlParts.push("");

		const tablesResult = await adapter.execute({
			drizzle: adapter.drizzle as any,
			raw: `
				SELECT table_name
				FROM information_schema.tables
				WHERE table_schema = DATABASE()
					AND table_type = 'BASE TABLE'
				ORDER BY table_name;
			`,
		});
		const tables = tablesResult.rows as Array<{ table_name: string }>;

		for (const table of tables) {
			const tableName = table.table_name;

			const createResult = await adapter.execute({
				drizzle: adapter.drizzle as any,
				raw: `SHOW CREATE TABLE \`${tableName}\`;`,
			});
			const createRow = createResult.rows[0] as
				| Record<string, string>
				| undefined;
			const createSql = createRow?.["Create Table"];

			sqlParts.push(`-- Table: ${tableName}`);
			sqlParts.push(`DROP TABLE IF EXISTS \`${tableName}\`;`);
			if (createSql) {
				sqlParts.push(`${createSql};`);
			}
			sqlParts.push("");

			const columnsResult = await adapter.execute({
				drizzle: adapter.drizzle as any,
				raw: `
					SELECT column_name
					FROM information_schema.columns
					WHERE table_schema = DATABASE()
						AND table_name = '${tableName}'
					ORDER BY ordinal_position;
				`,
			});
			const columns = (
				columnsResult.rows as Array<{ column_name: string }>
			).map((col) => col.column_name);

			const dataResult = await adapter.execute({
				drizzle: adapter.drizzle as any,
				raw: `SELECT * FROM \`${tableName}\`;`,
			});
			const rows = dataResult.rows as Array<Record<string, unknown>>;

			const batchSize = 1000;
			for (let i = 0; i < rows.length; i += batchSize) {
				const batch = rows.slice(i, i + batchSize);
				const columnNames = columns.map((col) => `\`${col}\``).join(", ");
				sqlParts.push(
					`INSERT INTO \`${tableName}\` (${columnNames}) VALUES`,
				);
				const valueRows = batch.map((row) => {
					const values = columns
						.map((col) => escapeSqlValue(row[col]))
						.join(", ");
					return `  (${values})`;
				});
				sqlParts.push(valueRows.join(",\n") + ";");
				sqlParts.push("");
			}
		}

		sqlParts.push("SET FOREIGN_KEY_CHECKS = 1;");
		sqlParts.push("");

		await writeFile(finalOutputPath, sqlParts.join("\n"), "utf-8");
		console.log(`Database dump completed successfully: ${finalOutputPath}`);

		return { success: true, outputPath: finalOutputPath };
	} catch (err) {
		const errorMessage = parseError(err, "Failed to dump database");
		console.error(errorMessage, err);
		return { success: false, error: errorMessage };
	}
}
