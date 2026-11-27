/**
 * The names of the architecture checks that are one test each. Their tests
 * and `switched-off.ts` take the names from here. A test of the list finds an
 * entry that names no check.
 */
export const checkNames = {
	placement: "every file is located where its kind or its importers place it",
	directorySize: "no directory holds more than 20 source files",
	layers: "each layer imports only the layers it may know",
	deadCode: "every file is an entry point or is used by a file that is used",
} as const;

/**
 * The name of the check that every file of an anchored kind is in its home.
 */
export function locationCheck(name: string, home: string): string {
	return `every ${name} is located in ${home}`;
}
