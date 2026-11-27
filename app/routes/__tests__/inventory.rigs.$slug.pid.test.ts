import { describe, expect, test } from "bun:test";

import { eq } from "drizzle-orm";

import type { PIDGraph, PIDGraphNode } from "~/app/lib/PID.ts";
import { copyPIDSubgraph, instantiatePIDClipboard } from "~/app/lib/PIDClipboard.ts";
import * as pidRoute from "~/app/routes/inventory.rigs.$slug.pid.tsx";
import { action, loader } from "~/app/routes/inventory.rigs.$slug.pid.tsx";
import { ApplicationDatabase } from "~/app/services/ApplicationDatabase.ts";
import { Security } from "~/app/services/Security.ts";
import { createMiddlewareArgs } from "~/app/testUtils/createMiddlewareArgs.ts";
import { setupTestRequestScope } from "~/app/testUtils/test-environment.ts";
import {
	createTestManufacturer,
	createTestProduct,
	createTestEquipment,
	createTestPIDNode,
	createTestRig,
} from "~/app/testUtils/testRecords.ts";
import { testRoute } from "~/app/testUtils/testRoute.ts";
import { Equipment } from "~/drizzle/schema/Equipment.ts";
import { PIDNode } from "~/drizzle/schema/PIDNode.ts";
import { Rig } from "~/drizzle/schema/Rig.ts";
import type { ServiceContainer } from "~/lib/service-container/service-container.ts";

const graph: PIDGraph = {
	nodes: [
		{
			id: "feed-bottle",
			kind: "gas-bottle",
			label: "Feed gas",
			secondaryLabel: null,
			parentId: null,
			inletCount: 1,
			orientation: 0,
			position: { x: 120, y: 160 },
		},
		{
			id: "inlet-valve",
			kind: "valve",
			label: "Inlet valve",
			secondaryLabel: null,
			parentId: null,
			inletCount: 1,
			orientation: 1,
			position: { x: 260, y: 160 },
		},
	],
	edges: [
		{
			id: "feed-line",
			kind: "pipe",
			endArrow: true,
			arrowPositions: [25, 75],
			weight: 1,
			material: "stainless steel 1.4571",
			innerDiameter: { value: 4, unit: "mm" },
			outerDiameter: { value: 6, unit: "mm" },
			length: { value: 1.5, unit: "m" },
			source: "feed-bottle",
			target: "inlet-valve",
			sourceHandle: "outlet",
			targetHandle: "inlet",
		},
	],
};

describe("inventory.rigs.$slug.pid", () => {
	describe("loader", () => {
		test("reads an archived diagram with archived equipment without preparing a sidecar", async () => {
			const scope = await setupTestRequestScope();
			const rig = await createTestRig(scope);
			const equipment = await createTestEquipment(scope);
			await createTestPIDNode(scope, rig, { equipmentId: equipment.id });
			await scope
				.get(ApplicationDatabase)
				.update(Rig)
				.set({ metadataArchivedAt: new Date() })
				.where(eq(Rig.id, rig.id))
				.run();
			await scope
				.get(ApplicationDatabase)
				.update(Equipment)
				.set({ metadataArchivedAt: new Date() })
				.where(eq(Equipment.id, equipment.id))
				.run();
			const route = testRoute(scope, pidRoute, { slug: rig.slug });

			const result = await route.loader({ query: { edit: "" } });

			expect(result.data?.archivedAt).toBeInstanceOf(Date);
			expect(result.data?.graph.nodes[0]?.equipmentId).toBe(equipment.id);
			expect(result.data?.equipment[0]?.id).toBe(equipment.id);
			expect(result.data?.initialToml).toBe("");
			expect(result.data?.sidecarNodes).toEqual([]);
		});

		test("shows the equipment linked to a diagram node", async () => {
			const scope = await setupTestRequestScope();
			const rig = await createTestRig(scope);
			const equipment = await createTestEquipment(scope, { slug: "pressure-sensor" });
			await scope
				.get(ApplicationDatabase)
				.insert(PIDNode)
				.values({
					id: `pid-node-${rig.id}-sensor`,
					rigId: rig.id,
					kind: "instrument",
					label: "Sensor",
					symbolKey: "sensor",
					equipmentId: equipment.id,
					sampleId: null,
					secondaryLabel: null,
					parentNodeId: null,
					drawingOrder: 0,
					inletCount: 1,
					orientation: 0,
					positionX: 0,
					positionY: 0,
					metadataCreatorId: scope.get(Security).userId,
					metadataCreationTimestamp: new Date(),
				})
				.run();

			const [args] = createMiddlewareArgs(scope, { params: { slug: rig.slug } });
			const result = await loader(args);
			expect(result.graph.nodes[0]?.equipmentId).toBe(equipment.id);
		});

		test("starts with an empty graph", async () => {
			const scope = await setupRig();

			expect((await load(scope)).graph).toEqual({ nodes: [], edges: [] });
		});

		test("identifies linked diagram symbols omitted from the generated sidecar", async () => {
			const scope = await setupRig();
			const manufacturer = await createTestManufacturer(scope);
			const product = await createTestProduct(scope, manufacturer);
			const archivedProduct = await createTestProduct(scope, manufacturer, {
				productNumber: "Archived",
				metadataArchivedAt: new Date(),
			});
			const unclassified = await createTestEquipment(scope, {
				productId: archivedProduct.id,
				slug: "unclassified-sensor",
			});
			const withoutChannels = await createTestEquipment(scope, {
				slug: "sensor-without-channels",

				productId: product.id,
			});
			await save(scope, {
				nodes: [
					{
						...graph.nodes[0],
						id: "missing-key",
						label: "Unkeyed sensor",
						equipmentId: unclassified.id,
					},
					{
						...graph.nodes[0],
						id: "missing-product",
						label: "Unclassified sensor",
						symbolKey: "UNCLASSIFIED",
						equipmentId: unclassified.id,
					},
					{
						...graph.nodes[0],
						id: "missing-channels",
						label: "Sensor without channels",
						symbolKey: "NO_CHANNELS",
						equipmentId: withoutChannels.id,
					},
				],
				edges: [],
			});

			const result = await load(scope);

			expect(result.sidecarOmissions).toEqual([
				{ nodeId: "missing-key", label: "Unkeyed sensor", reason: "missing-symbol-key" },
				{ nodeId: "missing-product", label: "Unclassified sensor", reason: "missing-product" },
				{
					nodeId: "missing-channels",
					label: "Sensor without channels",
					reason: "missing-channels",
				},
			]);
			expect(result.initialToml).not.toContain("UNCLASSIFIED");
			expect(result.initialToml).not.toContain("NO_CHANNELS");
		});

		test("ignores symbol keys on diagram-only nodes when generating the sidecar", async () => {
			const scope = await setupRig();
			const result = await save(scope, {
				nodes: [
					{
						...graph.nodes[0],
						id: "feed-junction",
						kind: "junction",
						label: "Feed junction",
						symbolKey: "feed-junction",
					},
					{
						...graph.nodes[0],
						id: "sample-position",
						kind: "sample",
						label: "Sample position",
						symbolKey: "sample-position",
					},
				],
				edges: [],
			});
			expect(result).toBeInstanceOf(Response);

			const sidecar = await load(scope);
			expect(sidecar.sidecarOmissions).toEqual([]);
			expect(sidecar.initialToml).not.toContain("feed-junction");
			expect(sidecar.initialToml).not.toContain("sample-position");
		});
	});
	describe("action", () => {
		test("rejects a diagram change to an archived rig", async () => {
			const scope = await setupTestRequestScope();
			const rig = await createTestRig(scope);
			const node = await createTestPIDNode(scope, rig);
			await scope
				.get(ApplicationDatabase)
				.update(Rig)
				.set({ metadataArchivedAt: new Date() })
				.where(eq(Rig.id, rig.id))
				.run();
			const route = testRoute(scope, pidRoute, { slug: rig.slug });

			const result = await route.action({ graph: JSON.stringify(graph) });

			expect(result.status).toBe(409);
			expect((await route.loader()).data?.graph.nodes.map((entry) => entry.id)).toEqual([node.id]);
		});

		test("saves a keyed symbol and its pasted copy in the same rig", async () => {
			const scope = await setupRig();
			const original: PIDGraph = {
				nodes: [{ ...graph.nodes[0]!, symbolKey: "FEED" }],
				edges: [],
			};
			const pasted = instantiatePIDClipboard(
				copyPIDSubgraph(original, ["feed-bottle"])!,
				() => "pasted-node",
				{ x: 20, y: 20 },
			);
			const result = await save(scope, { nodes: [...original.nodes, ...pasted.nodes], edges: [] });
			expect(result).toBeInstanceOf(Response);
			expect((result as Response).status).toBe(303);
			expect(
				(await load(scope)).graph.nodes.map((node) => ({
					id: node.id,
					symbolKey: node.symbolKey ?? null,
				})),
			).toEqual([
				{ id: "feed-bottle", symbolKey: "FEED" },
				{ id: "pasted-node", symbolKey: null },
			]);
		});

		test("saves a graph and reloads it", async () => {
			const scope = await setupRig();

			const result = await save(scope, graph);

			expect(result).toBeInstanceOf(Response);
			expect((result as Response).status).toBe(303);
			expect((result as Response).headers.get("Location")).toBe("/inventory/rigs/ammonia-rig/pid");
			expect((await load(scope)).graph).toEqual(graph);
		});

		test("saves and reloads a large diagram", async () => {
			const scope = await setupRig();
			const valves = Array.from({ length: 30 }, (_, i) => ({
				...graph.nodes[1],
				id: `valve-${i}`,
				label: `Valve ${i}`,
				position: { x: 140 * i, y: 160 },
			}));
			const pipes = valves.slice(1).map((valve, i) => ({
				...graph.edges[0],
				id: `pipe-${i}`,
				source: valves[i].id,
				target: valve.id,
			}));
			const large = { nodes: valves, edges: pipes };

			await save(scope, large);

			expect((await load(scope)).graph).toEqual(large);
		});

		test("keeps a three-way valve's inlet count", async () => {
			const scope = await setupRig();
			const valve: PIDGraphNode = {
				...graph.nodes[1],
				kind: "three-way-valve",
				inletCount: 2,
			};

			await save(scope, { nodes: [valve], edges: [] });

			expect((await load(scope)).graph.nodes).toEqual([valve]);
		});

		test("replaces the complete graph", async () => {
			const scope = await setupRig();
			await save(scope, graph);

			await save(scope, { nodes: [graph.nodes[1]], edges: [] });

			expect((await load(scope)).graph).toEqual({ nodes: [graph.nodes[1]], edges: [] });
		});

		test("keeps the saved graph when a save fails", async () => {
			const scope = await setupRig();
			await save(scope, graph);

			// Node ids are unique across all diagrams. A node of another rig with an
			// id from the new graph therefore makes the insert fail after validation.
			const db = scope.get(ApplicationDatabase);
			const userId = scope.get(Security).userId;
			const other = await createTestRig(scope, { name: "Other rig" });
			await db
				.insert(PIDNode)
				.values({
					id: "taken-elsewhere",
					rigId: other.id,
					kind: "valve",
					label: "Taken",
					drawingOrder: 0,
					orientation: 0,
					positionX: 0,
					positionY: 0,
					metadataCreatorId: userId,
					metadataCreationTimestamp: new Date(),
				})
				.run();

			const clash = {
				nodes: [...graph.nodes, { ...graph.nodes[0], id: "taken-elsewhere" }],
				edges: [],
			};
			await save(scope, clash).catch(() => undefined);

			expect((await load(scope)).graph).toEqual(graph);
		});

		test("rejects a connection to a node outside the graph", async () => {
			const scope = await setupRig();
			const invalidGraph = {
				nodes: [graph.nodes[0]],
				edges: [{ ...graph.edges[0], target: "missing-node" }],
			};

			const result = await save(scope, invalidGraph);

			if (result instanceof Response) throw new Error("Expected action data.");
			expect(result.init?.status).toBe(400);
			expect(result.data).toEqual({ error: "The diagram contains invalid data." });
		});

		test("keeps both labels of an instrument", async () => {
			const scope = await setupRig();
			const instrument: PIDGraphNode = {
				id: "feed-flow-controller",
				kind: "instrument",
				label: "MFC",
				secondaryLabel: "H2",
				parentId: null,
				inletCount: 1,
				orientation: 0,
				position: { x: 200, y: 160 },
			};

			await save(scope, { nodes: [...graph.nodes, instrument], edges: graph.edges });

			expect((await load(scope)).graph.nodes.at(-1)).toEqual(instrument);
		});

		test("keeps a symbol that sits inside another", async () => {
			const scope = await setupRig();
			const tap: PIDGraphNode = {
				id: "reactor-tap",
				kind: "junction",
				label: "Tap",
				secondaryLabel: null,
				parentId: graph.nodes[0].id,
				inletCount: 1,
				orientation: 0,
				position: { x: 10, y: 20 },
			};

			await save(scope, { nodes: [...graph.nodes, tap], edges: graph.edges });

			expect((await load(scope)).graph.nodes.at(-1)).toEqual(tap);
		});

		test("keeps a symbol listed before the symbol it sits inside", async () => {
			const scope = await setupRig();
			const tap = { ...graph.nodes[1], id: "reactor-tap", parentId: graph.nodes[0].id };
			const childFirst = { nodes: [tap, ...graph.nodes], edges: graph.edges };

			await save(scope, childFirst);

			expect((await load(scope)).graph).toEqual(childFirst);
		});

		test("keeps a chain of nested symbols listed innermost first", async () => {
			const scope = await setupRig();
			const outer = { ...graph.nodes[0], id: "outer" };
			const middle = { ...graph.nodes[0], id: "middle", parentId: "outer" };
			const inner = { ...graph.nodes[0], id: "inner", parentId: "middle" };
			const innermostFirst = { nodes: [inner, middle, outer], edges: [] };

			await save(scope, innermostFirst);

			expect((await load(scope)).graph).toEqual(innermostFirst);
		});

		test("rejects symbols that sit inside each other", async () => {
			const scope = await setupRig();
			const first = { ...graph.nodes[0], id: "first", parentId: "second" };
			const second = { ...graph.nodes[0], id: "second", parentId: "first" };

			const result = await save(scope, { nodes: [first, second], edges: [] });

			if (result instanceof Response) throw new Error("Expected action data.");
			expect(result.init?.status).toBe(400);
		});

		test("rejects a symbol that sits inside one outside the diagram", async () => {
			const scope = await setupRig();
			const orphan = { ...graph.nodes[0], id: "orphan", parentId: "missing-node" };

			const result = await save(scope, { nodes: [...graph.nodes, orphan], edges: [] });

			if (result instanceof Response) throw new Error("Expected action data.");
			expect(result.init?.status).toBe(400);
		});

		test("rejects a symbol that sits inside itself", async () => {
			const scope = await setupRig();
			const self = { ...graph.nodes[0], parentId: graph.nodes[0].id };

			const result = await save(scope, { nodes: [self], edges: [] });

			if (result instanceof Response) throw new Error("Expected action data.");
			expect(result.init?.status).toBe(400);
		});

		test("keeps the kind of each connection", async () => {
			const scope = await setupRig();
			const others = (["jacketed", "traced", "electrical", "caption"] as const).map((kind) => ({
				...graph.edges[0],
				id: `${kind}-line`,
				kind,
				endArrow: kind === "jacketed",
				arrowPositions: [],
			}));

			await save(scope, { nodes: graph.nodes, edges: [graph.edges[0], ...others] });

			expect((await load(scope)).graph.edges.map((edge) => edge.kind)).toEqual([
				"pipe",
				"jacketed",
				"traced",
				"electrical",
				"caption",
			]);
		});

		test("keeps endpoint and mid-line arrow settings", async () => {
			const scope = await setupRig();

			await save(scope, graph);

			expect((await load(scope)).graph.edges[0]).toMatchObject({
				endArrow: true,
				arrowPositions: [25, 75],
			});
		});

		test.each([
			{ name: "an out-of-range position", edge: { ...graph.edges[0], arrowPositions: [0] } },
			{ name: "a fractional position", edge: { ...graph.edges[0], arrowPositions: [49.5] } },
			{ name: "a duplicate position", edge: { ...graph.edges[0], arrowPositions: [50, 50] } },
			{
				name: "a caption mid-line arrow",
				edge: {
					...graph.edges[0],
					kind: "caption" as const,
					endArrow: false,
					arrowPositions: [50],
				},
			},
			{
				name: "a caption endpoint arrow",
				edge: { ...graph.edges[0], kind: "caption" as const, endArrow: true, arrowPositions: [] },
			},
			{
				name: "an electrical mid-line arrow",
				edge: {
					...graph.edges[0],
					kind: "electrical" as const,
					endArrow: false,
					arrowPositions: [50],
				},
			},
			{
				name: "an electrical endpoint arrow",
				edge: {
					...graph.edges[0],
					kind: "electrical" as const,
					endArrow: true,
					arrowPositions: [],
				},
			},
		])("rejects $name", async ({ edge }) => {
			const scope = await setupRig();
			const result = await save(scope, { nodes: graph.nodes, edges: [edge] });

			if (result instanceof Response) throw new Error("Expected action data.");
			expect(result.init?.status).toBe(400);
			expect(result.data).toEqual({ error: "The diagram contains invalid data." });
		});

		test("keeps what a pipe is made of and how large it is", async () => {
			const scope = await setupRig();

			await save(scope, graph);

			expect((await load(scope)).graph.edges[0]).toMatchObject({
				material: "stainless steel 1.4571",
				innerDiameter: { value: 4, unit: "mm" },
				outerDiameter: { value: 6, unit: "mm" },
				length: { value: 1.5, unit: "m" },
			});
		});

		test("keeps a pipe whose size nobody has measured", async () => {
			const scope = await setupRig();
			const plain = {
				...graph.edges[0],
				material: null,
				innerDiameter: null,
				outerDiameter: null,
				length: null,
			};

			await save(scope, { nodes: graph.nodes, edges: [plain] });

			expect((await load(scope)).graph.edges[0]).toMatchObject({
				material: null,
				innerDiameter: null,
				outerDiameter: null,
				length: null,
			});
		});

		test("rejects a length given in an unknown unit", async () => {
			const scope = await setupRig();
			const invalidGraph = {
				nodes: graph.nodes,
				edges: [{ ...graph.edges[0], length: { value: 3, unit: "furlong" } }],
			};

			const result = await save(scope, invalidGraph);

			if (result instanceof Response) throw new Error("Expected action data.");
			expect(result.init?.status).toBe(400);
			expect(result.data).toEqual({ error: "The diagram contains invalid data." });
		});

		test("rejects a connection of an unknown kind", async () => {
			const scope = await setupRig();
			const invalidGraph = {
				nodes: graph.nodes,
				edges: [{ ...graph.edges[0], kind: "dotted" }],
			};

			const result = await save(scope, invalidGraph);

			if (result instanceof Response) throw new Error("Expected action data.");
			expect(result.init?.status).toBe(400);
			expect(result.data).toEqual({ error: "The diagram contains invalid data." });
		});

		test("rejects properties outside the graph format", async () => {
			const scope = await setupRig();
			const invalidGraph = {
				nodes: [{ ...graph.nodes[0], selected: true }],
				edges: [],
			};

			const result = await save(scope, invalidGraph);

			if (result instanceof Response) throw new Error("Expected action data.");
			expect(result.init?.status).toBe(400);
			expect(result.data).toEqual({ error: "The diagram contains invalid data." });
		});

		test("rejects an unsupported inlet count", async () => {
			const scope = await setupRig();
			const invalidGraph = {
				...graph,
				nodes: [{ ...graph.nodes[0], inletCount: 3 }],
				edges: [],
			};

			const result = await save(scope, invalidGraph);

			if (result instanceof Response) throw new Error("Expected action data.");
			expect(result.init?.status).toBe(400);
		});
	});
});

async function setupRig(): Promise<ServiceContainer> {
	const scope = await setupTestRequestScope();
	await createTestRig(scope, { name: "Ammonia rig" });

	return scope;
}

function load(scope: ServiceContainer) {
	const [args] = createMiddlewareArgs(scope, {
		params: { slug: "ammonia-rig" },
	});

	return loader(args);
}

function save(scope: ServiceContainer, value: unknown) {
	const form = new FormData();
	form.set("graph", JSON.stringify(value));
	const request = new Request("http://localhost/inventory/rigs/ammonia-rig/pid?edit", {
		method: "POST",
		body: form,
	});
	const [args] = createMiddlewareArgs(scope, {
		request,
		params: { slug: "ammonia-rig" },
	});

	return action(args);
}
