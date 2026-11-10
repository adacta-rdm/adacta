import { describe, expect, test } from "bun:test";

import { sharedFirstWord } from "~/arch/checks/sharedFirstWord.ts";
import { sourceFile } from "~/arch/testUtils/sourceFile.ts";

describe("sharedFirstWord", () => {
	test("reports two topics in a library that share a first word", () => {
		const files = [sourceFile("app/lib/pid-trace.ts"), sourceFile("app/lib/pid-layout.ts")];

		const findings = sharedFirstWord.run(files);

		expect(findings).toEqual([
			{ file: "app/lib", detail: "pid: pid-layout, pid-trace. Move them to app/lib/pid/." },
		]);
	});

	test("treats a run of capitals as one word", () => {
		const files = [
			sourceFile("app/components/PIDEditor.tsx"),
			sourceFile("app/components/PIDSymbol.tsx"),
			sourceFile("app/components/pid-symbols/Valve.tsx"),
		];

		const findings = sharedFirstWord.run(files);

		expect(findings).toMatchObject([{ file: "app/components" }]);
	});

	test("needs three entries in app/components", () => {
		const files = [
			sourceFile("app/components/ListPanel.tsx"),
			sourceFile("app/components/ListTable.tsx"),
		];

		const findings = sharedFirstWord.run(files);

		expect(findings).toEqual([]);
	});

	test("counts a directory with several files once", () => {
		const files = [sourceFile("app/lib/pid/a.ts"), sourceFile("app/lib/pid/b.ts")];

		const findings = sharedFirstWord.run(files);

		expect(findings).toEqual([]);
	});

	// A service is a class. Its name is no topic that groups it with others.
	test("ignores app/services", () => {
		const files = [
			sourceFile("app/services/UserA.ts"),
			sourceFile("app/services/UserB.ts"),
			sourceFile("app/services/UserC.ts"),
		];

		const findings = sharedFirstWord.run(files);

		expect(findings).toEqual([]);
	});
});
