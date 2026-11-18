import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Writes a `.env` for development into the directory and returns true. The
 * file sets a random `ADACTA_AUTH_SECRET` and the user `ADACTA_DEV_USER`. If
 * `.env` exists, the function returns false and does not change the file.
 */
export function initDev(directory: string): boolean {
	const contents = [
		"# Local development only. Do not use this file for a deployment.",
		`ADACTA_AUTH_SECRET=${randomBytes(32).toString("hex")}`,
		"ADACTA_DEV_USER=dev@adacta.test",
		"",
	].join("\n");

	// The "wx" flag fails when the file exists. A check before the write could
	// miss a file that another process creates in between.
	try {
		writeFileSync(join(directory, ".env"), contents, { flag: "wx", mode: 0o600 });
	} catch (error) {
		if (error instanceof Error && "code" in error && error.code === "EEXIST") return false;
		throw error;
	}

	return true;
}
