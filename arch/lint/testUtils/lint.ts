import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";

import oxlintConfig from "~/oxlint.config.ts";

/**
 * A diagnostic of oxlint, reduced to what a test checks.
 */
interface Finding {
	file: string;
	rule: string;
	line: number;
	message: string;
}

/**
 * Writes each sample to its path in a new directory and lints the directory
 * with one rule of the Adacta plugin. The rule uses its overrides from
 * oxlint.config.ts. For example, a sample under `__tests__/` is exempt from
 * `one-export`.
 */
export async function lint(rule: string, samples: Record<string, string>): Promise<Finding[]> {
	const root = await mkdtemp(join(tmpdir(), "adacta-lint-"));

	try {
		for (const [path, code] of Object.entries(samples)) {
			await mkdir(dirname(join(root, path)), { recursive: true });
			await writeFile(join(root, path), code);
		}

		// Only this rule runs. Therefore no other rule reports anything about the samples.
		const config = join(root, ".oxlintrc.json");
		const plugin = resolve(import.meta.dir, "../adacta.ts");
		const ruleName = `adacta/${rule}`;
		await writeFile(
			config,
			JSON.stringify({
				jsPlugins: [plugin],
				categories: { correctness: "off" },
				rules: { [ruleName]: "error" },
				overrides: oxlintConfig.overrides
					.filter((override) => ruleName in override.rules)
					.map((override) => ({
						files: override.files,
						rules: Object.fromEntries(
							Object.entries(override.rules).filter(([name]) => name === ruleName),
						),
					})),
			}),
		);

		// oxlint matches the paths of the overrides from its working directory.
		const oxlint = resolve(import.meta.dir, "../../../node_modules/.bin/oxlint");
		const run = Bun.spawn([oxlint, "-c", config, "--format", "json", root], {
			cwd: root,
			stdout: "pipe",
		});
		const output = (await new Response(run.stdout).json()) as {
			diagnostics: {
				filename: string;
				code: string;
				message: string;
				labels: { span: { line: number } }[];
			}[];
		};

		const status = await run.exited;
		if (status !== 0 && status !== 1) throw new Error(`oxlint exited with status ${status}.`);

		return output.diagnostics.map((diagnostic) => ({
			// A relative diagnostic path starts at the working directory of oxlint.
			file: relative(root, resolve(root, diagnostic.filename)),
			rule: diagnostic.code,
			line: diagnostic.labels[0]!.span.line,
			message: diagnostic.message,
		}));
	} finally {
		await rm(root, { recursive: true, force: true });
	}
}
