import type { Check } from "./Check.ts";

// The directories that each layer may import. app/routes/ is left out, because
// a route may import everything.
const allowedImports: Record<string, string[]> = {
	"lib/": ["lib/"],
	"app/lib/": ["app/lib/", "lib/"],
	"app/services/": ["app/services/", "app/lib/", "lib/"],
	"app/components/": ["app/components/", "app/lib/", "lib/"],
};

/**
 * A file imports only what its layer may know. For example, a file in
 * `app/lib/` may not import a file in `app/services/`. Type imports count.
 * A file in another directory is not checked.
 */
export const layers: Check = {
	name: "layers",
	level: "warn",
	advice:
		'A file imports only what its layer may know. lib/ imports lib/. app/lib/ imports app/lib/ and lib/. app/services/ imports app/services/, app/lib/, and lib/. app/components/ imports app/components/, app/lib/, and lib/. Type imports count. Pass the value in as an argument, move the shared code down one layer, or move the file to the layer that it needs. See "Layers" in CONVENTIONS.md.',

	run(files) {
		return files.flatMap(({ path, imports }) => {
			const allowed = Object.entries(allowedImports).find(([layer]) => path.startsWith(layer))?.[1];
			if (!allowed) return [];

			return imports
				.filter((target) => /^(app|lib)\//.test(target))
				.filter((target) => !allowed.some((layer) => target.startsWith(layer)))
				.map((target) => ({ file: path, detail: `imports ${target}` }));
		});
	},
};
