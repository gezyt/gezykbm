// Shim browser untuk payload-db-mysql.
// Skema hasil generate mengimpor datetime/json dari paket ini, dan
// indeks backend menariknya ke bundel klien. Di browser adapter
// database tidak pernah dipakai; yang dibutuhkan hanya supaya
// build tidak menarik kode server Payload ke bundel klien.
const columnBuilder = () => {
	const builder: Record<string, unknown> = {};
	const chain = () => builder;
	builder.default = chain;
	builder.notNull = chain;
	builder.primaryKey = chain;
	builder.unique = chain;
	builder.references = chain;
	builder.$type = chain;
	return builder;
};

export const datetime = columnBuilder;
export const json = columnBuilder;

export function mysqlAdapter(): never {
	throw new Error("payload-db-mysql tidak tersedia di browser");
}

export default { mysqlAdapter, datetime, json };
