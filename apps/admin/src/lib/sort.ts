/** A value a table column sorts by. Empty values always go last. */
export type SortValue = string | number | null | undefined;

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/**
 * Sorts rows for a table sorted in the browser. `sort` is a column key such as "name",
 * or "-name" for descending; `columns` says how to read each column from a row.
 */
export function sortRows<T>(rows: T[], sort: string, columns: Record<string, (row: T) => SortValue>): T[] {
	const desc = sort.startsWith("-");
	const read = columns[sort.replace(/^-/, "")];
	if (!read) return rows;
	return [...rows].sort((a, b) => {
		const x = read(a);
		const y = read(b);
		const xEmpty = x == null || x === "";
		const yEmpty = y == null || y === "";
		if (xEmpty || yEmpty) return xEmpty === yEmpty ? 0 : xEmpty ? 1 : -1;
		const order = typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y));
		return desc ? -order : order;
	});
}

/** True when any of the given texts contains the search, ignoring case. */
export function matches(search: string, ...texts: (string | null | undefined)[]): boolean {
	const q = search.trim().toLowerCase();
	return !q || texts.some((t) => t?.toLowerCase().includes(q));
}
