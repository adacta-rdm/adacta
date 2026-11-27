import { describe, expect, test } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";
import { createRoutesStub } from "react-router";

import * as appRoute from "~/app/routes/_app.tsx";
import * as inventoryRoute from "~/app/routes/inventory.tsx";
import { setupTestRequestScope } from "~/app/testUtils/test-environment.ts";
import {
	createTestEquipment,
	createTestPIDNode,
	createTestRig,
} from "~/app/testUtils/testRecords.ts";
import { testRoute } from "~/app/testUtils/testRoute.ts";

describe("inventory", () => {
	describe("loader", () => {
		test("groups active entries by location", async () => {
			const scope = await setupTestRequestScope();
			const rig = await createTestRig(scope, {
				building: "B3",
				room: "101",
			});
			await createTestRig(scope, { name: "Archived rig", metadataArchivedAt: new Date() });
			const route = testRoute(scope, inventoryRoute, {});

			const result = await route.loader();

			expect(result.status).toBe(200);
			const slugs = result.data?.buildings.flatMap((building) =>
				building.rooms.flatMap((room) => room.entries.map((entry) => entry.slug)),
			);
			expect(slugs).toEqual([rig.slug]);
		});

		test("leaves out equipment linked to a symbol of an active rig", async () => {
			const scope = await setupTestRequestScope();
			const rig = await createTestRig(scope, { slug: "test-stand", building: "B7", room: "12" });
			const archivedRig = await createTestRig(scope, {
				slug: "old-stand",
				metadataArchivedAt: new Date(),
			});
			const component = await createTestEquipment(scope, {
				slug: "mfc",
				building: "B7",
				room: "12",
			});
			const removed = await createTestEquipment(scope, {
				slug: "old-mfc",
				building: "B7",
				room: "12",
			});
			const balance = await createTestEquipment(scope, {
				slug: "balance",
				building: "B7",
				room: "12",
			});
			await createTestPIDNode(scope, rig, { equipmentId: component.id });
			await createTestPIDNode(scope, archivedRig, { equipmentId: removed.id });
			const route = testRoute(scope, inventoryRoute, {});

			const result = await route.loader();

			const slugs = result.data?.buildings.flatMap((building) =>
				building.rooms.flatMap((room) => room.entries.map((entry) => entry.slug)),
			);
			expect(slugs).toContain(rig.slug);
			expect(slugs).toContain(removed.slug);
			expect(slugs).toContain(balance.slug);
			expect(slugs).not.toContain(component.slug);
		});
	});

	describe("sidebar", () => {
		test.each(["rigs", "equipment"])(
			"selects only the current %s entry when slugs match",
			async (kind) => {
				const scope = await setupTestRequestScope();
				const unassigned = await createTestRig(scope, { name: "Rig without a building" });
				await createTestRig(scope, {
					slug: "balance",
					building: "B3",
					room: "101",
				});
				await createTestEquipment(scope, {
					slug: "balance",
					building: "B3",
					room: "101",
				});
				const appData = (await testRoute(scope, appRoute, {}).loader()).data!;
				const inventoryData = (await testRoute(scope, inventoryRoute, {}).loader()).data!;
				const Stub = createRoutesStub([
					{
						id: "app",
						Component: appRoute.default,
						loader: () => appData,
						children: [
							{
								id: "routes/inventory",
								path: "/inventory",
								Component: inventoryRoute.default,
								loader: () => inventoryData,
								handle: inventoryRoute.handle,
								children: [
									{ id: "routes/inventory.rigs.$slug", path: "rigs/:slug", Component: () => null },
									{
										id: "routes/inventory.equipment.$slug",
										path: "equipment/:slug",
										Component: () => null,
									},
								],
							},
						],
					},
				]);

				const html = renderToStaticMarkup(
					<Stub
						initialEntries={[`/inventory/${kind}/balance`]}
						hydrationData={{ loaderData: { app: appData, "routes/inventory": inventoryData } }}
					/>,
				);

				expect(html).toContain('aria-label="Inventory by location"');
				expect(html).not.toContain("Unassigned");
				expect(html).not.toContain(`href="/inventory/rigs/${unassigned.slug}"`);
				expect(html).toContain('href="/inventory/rigs/balance"');
				expect(html).toContain('href="/inventory/equipment/balance"');
				const activeEntries = [...html.matchAll(/<a\b[^>]*>/g)]
					.map(([tag]) => tag)
					.filter(
						(tag) =>
							tag.includes('data-current="true"') &&
							/href="\/inventory\/(rigs|equipment)\//.test(tag),
					);
				expect(activeEntries).toHaveLength(1);
				expect(activeEntries[0]).toContain(`href="/inventory/${kind}/balance"`);
				expect(html).toContain("before:left-4");
				expect(html).toContain("before:left-8");
			},
		);
	});
});
