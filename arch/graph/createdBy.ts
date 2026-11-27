import ts from "typescript";

/**
 * Follows a factory call through chained calls, for example sqliteView().as().
 */
export function createdBy(expression: ts.Expression | undefined, factory: string): boolean {
	let current = expression;
	while (current && (ts.isCallExpression(current) || ts.isPropertyAccessExpression(current)))
		current = current.expression;
	return !!current && ts.isIdentifier(current) && current.text === factory;
}
