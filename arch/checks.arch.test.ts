/**
 * Fails when a check at the level `error` has findings in the repository.
 * Warnings and recommendations appear in the output of `bun run lint`.
 * Therefore their tests are skipped here.
 */
import { beforeAll, describe, expect, test } from "bun:test";
import { resolve } from "node:path";

import allChecks from "~/arch/checks";
import { formatChecks } from "~/arch/checks/formatChecks.ts";
import type { SourceFile } from "~/arch/graph/SourceFile.ts";
import { readSourceGraph } from "~/arch/graph/readSourceGraph.ts";

describe("architecture checks", () => {
	let files: SourceFile[];

	beforeAll(() => {
		files = readSourceGraph(resolve(import.meta.dir, ".."));
	});

	for (const check of allChecks) {
		test.skipIf(check.level !== "error")(check.name, () => {
			const findings = check.run(files);

			expect(findings, formatChecks([{ check, findings }])).toEqual([]);
		});
	}
});
