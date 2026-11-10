/**
 * A source file as the checks see it. Paths are relative to the repository.
 * For example, `app/lib/dates.ts`.
 */
export type SourceFile = {
	path: string;
	valueExports: string[];

	/**
	 * The files of the repository that this file imports. Type imports count,
	 * because a type also carries knowledge of the file that defines it.
	 */
	imports: string[];
};
