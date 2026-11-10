/**
 * Returns the lowercase words of a file or directory name. A run of capitals
 * counts as one word. For example, `PIDEditor` returns `pid` and `editor`, and
 * `note-form-data` returns `note`, `form`, and `data`.
 */
export function nameWords(name: string) {
	return (name.match(/[A-Z]+(?![a-z])|[A-Z]?[a-z0-9]+/g) ?? []).map((word) => word.toLowerCase());
}
