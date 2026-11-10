/**
 * Returns each group of two or more nodes that can reach each other through
 * edges (the algorithm of Tarjan). For example, when `a` has an edge to `b` and
 * `b` has an edge to `a`, the result is one group with both. A node outside
 * every cycle is in no group. An edge to an unknown node is ignored.
 */
export function stronglyConnected(edges: Map<string, Iterable<string>>) {
	const order = new Map<string, number>();
	const lowest = new Map<string, number>();
	const stack: string[] = [];
	const onStack = new Set<string>();
	const groups: string[][] = [];

	function visit(node: string) {
		order.set(node, order.size);
		lowest.set(node, order.get(node)!);
		stack.push(node);
		onStack.add(node);

		for (const target of edges.get(node)!) {
			if (!edges.has(target)) continue;

			if (!order.has(target)) {
				visit(target);
				lowest.set(node, Math.min(lowest.get(node)!, lowest.get(target)!));
			} else if (onStack.has(target)) {
				lowest.set(node, Math.min(lowest.get(node)!, order.get(target)!));
			}
		}

		// `node` is the first node that was visited in its group.
		if (lowest.get(node) !== order.get(node)) return;

		const group: string[] = [];
		let member: string;
		do {
			member = stack.pop()!;
			onStack.delete(member);
			group.push(member);
		} while (member !== node);

		if (group.length > 1) groups.push(group);
	}

	for (const node of edges.keys()) {
		if (!order.has(node)) visit(node);
	}

	return groups;
}
