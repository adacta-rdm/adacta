/**
 * Registers the test of an architecture check under the name of the check.
 */
import { test } from "bun:test";

import { runsCheck } from "./switched-off.ts";

// A check that does not run registers no test, so that bun test shows no
// skipped tests.
export function testCheck(check: string, body: () => void): void {
	if (runsCheck(check)) test(check, body);
}
