/**
 * @file The keys of the service container: service classes, factory services,
 * and parameter tokens. A dependency list mixes all three, so each kind carries
 * a brand that resolution can test.
 */

const PARAMETER = Symbol("ServiceContainer.parameter");

/**
 * Marks a function as a factory service. A class constructor is also a
 * function, so `typeof` cannot tell the two apart.
 */
export const SERVICE_FACTORY = Symbol("ServiceContainer.serviceFactory");

export type FactoryService<T extends object, TArguments extends unknown[] = any[]> = ((
	...arguments_: TArguments
) => T) & {
	readonly [SERVICE_FACTORY]: true;
};

export type ServiceKey<T extends object> = AbstractConstructor<T> | FactoryService<T>;

export function isFactoryService(value: unknown): value is FactoryService<object> {
	return typeof value === "function" && SERVICE_FACTORY in value;
}

/**
 * The key of a value that is not a service, for example a number, an object
 * without a class, or a third-party instance.
 *
 * `_type` is never assigned. It only carries `T`, so that `getParameter(token)`
 * returns `T` without a cast.
 *
 * The container compares tokens by identity. Define each token once as a
 * shared constant. A token built again at a call site does not find the value.
 */
export interface Parameter<T> {
	readonly [PARAMETER]: true;
	/** Appears only in error messages. Two tokens with one description are still distinct. */
	readonly description: string;
	readonly _type?: T;
}

/**
 * Give `T` here, for example `parameter<string>("repo")`. No read site then
 * needs a type argument.
 */
export function parameter<T>(description: string): Parameter<T> {
	return { [PARAMETER]: true, description };
}

export function isParameter(value: unknown): value is Parameter<unknown> {
	return typeof value === "object" && value !== null && PARAMETER in value;
}

/** Abstract, so that an abstract class can be the key of its subclasses. */
export type AbstractConstructor<T, TArguments extends unknown[] = any[]> = abstract new (
	...arguments_: TArguments
) => T;

export type InstanceTypes<T extends [...any[]]> = {
	[Index in keyof T]: T[Index] extends AbstractConstructor<infer U>
		? U
		: T[Index] extends Parameter<infer V>
			? V
			: T[Index] extends FactoryService<infer U>
				? U
				: T[Index];
};

/**
 * An entry of a dependency list. Through `InstanceTypes`, TypeScript checks the
 * list against the parameters of the constructor or the factory.
 */
export type Dependency = AbstractConstructor<any> | FactoryService<any> | Parameter<unknown>;
