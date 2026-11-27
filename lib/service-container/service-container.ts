/**
 * @file A small dependency-injection container.
 *
 * - Lazy. A registration records only how to build a service. `get` builds it
 *   on the first request, at most once per container, and caches it.
 * - By type, along the inheritance chain. An instance answers to its class and
 *   to every ancestor class. An abstract class can therefore be the key of its
 *   only subclass. `get` throws when two instances or subclasses answer.
 * - Global, with scopes that cost little. The static methods act on one
 *   container for the process. `clone` makes a scope, for example for one
 *   request. A scope shares the built services, and its own changes do not
 *   reach the global container.
 *
 * A scope copies the instances and parameters but finds registrations through
 * its parent. A decorator registers a service when its module is evaluated,
 * and that can happen after a scope exists.
 */

import type { Constructor } from "type-fest";

import {
	SERVICE_FACTORY,
	isFactoryService,
	isParameter,
	type ServiceKey,
	type Parameter,
	type AbstractConstructor,
	type FactoryService,
	type InstanceTypes,
	type Dependency,
} from "./keys.ts";

export class ServiceContainer {
	private static global: ServiceContainer = new ServiceContainer();

	/** Only the registrations of this container. `findMetadata` also searches the parents. */
	private metadata: MetadataMap;

	/** Used only to find registrations. Configuring this container does not change the parent. */
	private parent: ServiceContainer | undefined;

	private byType = new Map<Function, object[]>();

	/**
	 * Separate from `byType`, because a parameter has no inheritance chain. The
	 * key is the token itself, not its description: a lookup with another token
	 * throws instead of returning a value of another type.
	 */
	private parameters = new Map<Parameter<unknown>, unknown>();

	constructor() {
		this.metadata = new Map();

		// The global container is undefined while its own static initializer runs, making
		// that first container the root. Containers created later inherit global metadata.
		this.parent = ServiceContainer.global;

		this.set(this);
	}

	private findMetadata(Service: ServiceKey<any>): ServiceMetadata | undefined {
		return this.metadata.get(Service) ?? this.parent?.findMetadata(Service);
	}

	/**
	 * Registers a service without the decorator: for a class that cannot carry
	 * one, such as a third-party class, or for a hand-written factory. The
	 * factory receives the container, so a scoped container resolves its own
	 * services and parameters.
	 */
	static configure<T extends object>(
		Constructor: ServiceKey<T>,
		factory: (container: ServiceContainer) => T,
	): void;

	static configure<T extends object, U extends Dependency[]>(
		Constructor: Constructor<T, InstanceTypes<U>>,
		dependencyTypes: U,
	): void;
	static configure<T extends object, U extends Dependency[]>(
		Factory: FactoryService<T, InstanceTypes<U>>,
		dependencyTypes: U,
	): void;
	static configure<T extends object, U extends Dependency[]>(
		Service: ServiceKey<T>,
		dependencyTypesOrFactory: U | ((container: ServiceContainer) => T),
	): void {
		return ServiceContainer.global.configureService(Service, dependencyTypesOrFactory);
	}

	/** See the instance method `get`. */
	static get<T extends object>(Service: ServiceKey<T>): T {
		return ServiceContainer.global.get(Service);
	}

	/** See the instance method `set`. */
	static set<T extends object>(serviceInstance: T): T;
	static set<T extends object>(Factory: FactoryService<T>, serviceInstance: T): T;
	static set<T extends object>(FactoryOrInstance: FactoryService<T> | T, serviceInstance?: T): T {
		return serviceInstance === undefined
			? ServiceContainer.global.set(FactoryOrInstance as T)
			: ServiceContainer.global.set(FactoryOrInstance as FactoryService<T>, serviceInstance);
	}

	static setParameter<T>(param: Parameter<T>, value: T): void {
		ServiceContainer.global.setParameter(param, value);
	}

	static getParameter<T>(param: Parameter<T>): T {
		return ServiceContainer.global.getParameter(param);
	}

	/**
	 * Discards the built services and parameters of the global container and
	 * keeps its registrations, so that one test does not see the services of
	 * another.
	 */
	static reset() {
		const metadata = ServiceContainer.global.metadata;
		const fresh = new ServiceContainer();

		// The constructor makes the old global the parent. The new global must be a root.
		fresh.metadata = metadata;
		fresh.parent = undefined;

		ServiceContainer.global = fresh;
	}

	/** A scope of the global container, for example for one request. See `clone`. */
	static clone(): ServiceContainer {
		return ServiceContainer.global.clone();
	}

	/** See the static `configure`. */
	configure<T extends object>(
		Constructor: ServiceKey<T>,
		factory: (container: ServiceContainer) => T,
	): void;

	configure<T extends object, U extends Dependency[]>(
		Constructor: Constructor<T, InstanceTypes<U>>,
		dependencyTypes: U,
	): void;
	configure<T extends object, U extends Dependency[]>(
		Factory: FactoryService<T, InstanceTypes<U>>,
		dependencyTypes: U,
	): void;

	configure<T extends object, U extends Dependency[]>(
		Service: ServiceKey<T>,
		dependencyTypesOrFactory: U | ((container: ServiceContainer) => T),
	): void {
		this.configureService(Service, dependencyTypesOrFactory);
	}

	private configureService(
		Service: ServiceKey<any>,
		dependencyTypesOrFactory: Dependency[] | ((container: ServiceContainer) => object),
	): void {
		if (typeof dependencyTypesOrFactory === "function") {
			this.metadata.set(Service, dependencyTypesOrFactory);
		} else {
			this.metadata.set(Service, { dependencies: dependencyTypesOrFactory });
		}

		// Factory services use their function identity as an exact key; unlike
		// constructors, their JavaScript prototype chain does not describe service
		// inheritance.
		if (isFactoryService(Service)) return;
		const Constructor = Service as AbstractConstructor<any>;

		let Class: AbstractConstructor<any> | null = Object.getPrototypeOf(
			Constructor,
		) as AbstractConstructor<any> | null;

		while (Class) {
			let metadata = this.metadata.get(Class);

			if (!metadata) {
				const inherited = this.findMetadata(Class);

				if (inherited && !("descendents" in inherited)) {
					// An ancestor with its own construction rule keeps no list of concrete
					// descendants. There is therefore nothing to extend at this level.
					Class = Object.getPrototypeOf(Class) as AbstractConstructor<any> | null;
					continue;
				}

				// An inherited descendant list belongs to the parent. Copy it before adding the
				// local registration so configuration does not leak into the parent container.
				metadata = { descendents: inherited ? [...inherited.descendents] : [] };
				this.metadata.set(Class, metadata);
			}

			if ("descendents" in metadata) {
				metadata.descendents.push(Constructor);
			}

			Class = Object.getPrototypeOf(Class) as AbstractConstructor<any> | null;
		}
	}

	/**
	 * Builds the service on the first request and caches it. Throws when the key
	 * is not registered, or when more than one instance or subclass answers to it.
	 */
	get<T extends object>(ServiceConstructor: ServiceKey<T>): T;

	get<T extends [ServiceKey<object>, ServiceKey<object>, ...ServiceKey<object>[]]>(
		...ServiceConstructors: T
	): InstanceTypes<T>;
	get<T extends object>(...ServiceConstructors: ServiceKey<T>[]): T | T[] {
		if (ServiceConstructors.length > 1) {
			return ServiceConstructors.map((ServiceConstructor) => this.get(ServiceConstructor));
		}

		const [ServiceConstructor] = ServiceConstructors;
		const services = this.byType.get(ServiceConstructor);

		if (!services) {
			const metadata = this.findMetadata(ServiceConstructor);
			if (!metadata) {
				throw new ServiceNotConfiguredError(ServiceConstructor);
			}

			if (typeof metadata === "function") {
				const instance = metadata(this) as T;
				return isFactoryService(ServiceConstructor)
					? this.set(ServiceConstructor, instance)
					: this.set(instance);
			}

			if ("dependencies" in metadata) {
				const dependencyInstances = metadata.dependencies.map((dep) =>
					isParameter(dep) ? this.getParameter(dep) : this.get(dep),
				);

				if (isFactoryService(ServiceConstructor)) {
					const instance = ServiceConstructor(...dependencyInstances);
					this.byType.set(ServiceConstructor, [instance]);
					return instance as T;
				}

				return this.set(new (ServiceConstructor as Constructor<T>)(...dependencyInstances));
			}

			// An abstract key: build its only registered subclass.
			const descendents = metadata.descendents;

			if (descendents.length === 0) {
				throw new ServiceImplementationNotFoundError(ServiceConstructor);
			}

			if (descendents.length > 1) {
				throw new MultipleServiceImplementationsError(ServiceConstructor, descendents);
			}

			return this.set(this.get(descendents[0] as Constructor<T>));
		}

		if (services.length > 1) {
			throw new MultipleServiceInstancesError(ServiceConstructor, services);
		}

		return services[0] as T;
	}

	/**
	 * With one argument, the instance answers to its class and every ancestor
	 * class. The two-argument form exists for a factory service: its result is
	 * a plain object, for example a test double, whose constructor cannot name
	 * the factory that it replaces.
	 */
	set<T extends object>(serviceInstance: T): T;
	set<T extends object>(Factory: FactoryService<T>, serviceInstance: T): T;
	set<T extends object>(FactoryOrInstance: FactoryService<T> | T, keyedInstance?: T): T {
		if (keyedInstance !== undefined) {
			this.byType.set(FactoryOrInstance as FactoryService<T>, [keyedInstance]);
			return keyedInstance;
		}

		const serviceInstance = FactoryOrInstance as T;
		let Constructor: Function | null = serviceInstance.constructor;

		// A new instance replaces the old instance of the same class. Remove the old
		// one also under the ancestor classes, or a request for an ancestor becomes
		// ambiguous. When the class already has several instances, it is not clear
		// which one to replace, so nothing is removed.

		const oldServices = this.byType.get(Constructor);
		if (oldServices && oldServices.length === 1) {
			for (const [key, value] of this.byType) {
				this.byType.set(
					key,
					value.filter((instance) => instance !== oldServices[0]),
				);
			}
		}

		this.byType.set(Constructor, [serviceInstance]);

		Constructor = Object.getPrototypeOf(Constructor) as Function | null;

		while (Constructor) {
			let serviceList = this.byType.get(Constructor);
			if (!serviceList) {
				serviceList = [];
				this.byType.set(Constructor, serviceList);
			}

			// The same instance twice would make the type ambiguous.
			if (!serviceList.includes(serviceInstance)) serviceList.push(serviceInstance);

			Constructor = Object.getPrototypeOf(Constructor) as Function | null;
		}

		return serviceInstance;
	}

	setParameter<T>(param: Parameter<T>, value: T): void {
		this.parameters.set(param, value);
	}

	getParameter<T>(param: Parameter<T>): T {
		if (!this.parameters.has(param)) {
			throw new ServiceParameterNotSetError(param);
		}
		// `setParameter<T>` is the only writer, and it accepts only a `T`.
		return this.parameters.get(param) as T;
	}

	/**
	 * A scope that shares the built services and sees the registrations of this
	 * container. `set`, `configure`, and `setParameter` on the scope do not
	 * change this container.
	 */
	clone(): ServiceContainer {
		const cloned = new ServiceContainer();

		// Existing service objects are intentionally shared. Copy each containing array because
		// `set` mutates these arrays when registering an instance under its ancestor types.
		cloned.byType = new Map(
			Array.from(this.byType, ([Service, instances]) => [Service, [...instances]]),
		);
		cloned.parameters = new Map(this.parameters);

		// Resolve metadata through the parent so registrations made after cloning remain visible.
		// Calls to `configure` still write locally and therefore override inherited metadata.
		cloned.parent = this;

		return cloned;
	}
}

export class ServiceContainerError extends Error {
	constructor(message: string) {
		super(`ServiceContainer: ${message}`);
		this.name = new.target.name;
	}
}

export class ServiceNotConfiguredError extends ServiceContainerError {
	constructor(public readonly service: ServiceKey<any>) {
		super(
			`Could not determine dependencies of service "${service.name}" while attempting to instantiate. Did you forget to decorate the class with @Service?`,
		);
	}
}

export class ServiceParameterNotSetError extends ServiceContainerError {
	constructor(public readonly parameter: Parameter<unknown>) {
		super(`No parameter "${parameter.description}" set on this container.`);
	}
}

export class ServiceImplementationNotFoundError extends ServiceContainerError {
	constructor(public readonly service: ServiceKey<any>) {
		super(`Cannot unambiguously resolve service for type "${service.name}".`);
	}
}

export class MultipleServiceImplementationsError extends ServiceContainerError {
	public readonly implementations: readonly AbstractConstructor<any>[];

	constructor(
		public readonly service: ServiceKey<any>,
		implementations: readonly AbstractConstructor<any>[],
	) {
		super(`Cannot unambiguously resolve service for type "${service.name}".`);
		this.implementations = [...implementations];
	}
}

export class MultipleServiceInstancesError extends ServiceContainerError {
	public readonly instances: readonly object[];

	constructor(
		public readonly service: ServiceKey<any>,
		instances: readonly object[],
	) {
		super(
			`Cannot unambiguously resolve service for type "${service.name}": Multiple services of that type defined.`,
		);
		this.instances = [...instances];
	}
}

/**
 * A factory, the dependencies of a constructor, or for an abstract class the
 * subclasses that were registered. `get` builds a subclass only when exactly one
 * is registered.
 */
type ServiceMetadata =
	| ((container: ServiceContainer) => any)
	| { dependencies: Dependency[] }
	| { descendents: AbstractConstructor<any>[] };

type MetadataMap = Map<ServiceKey<any>, ServiceMetadata>;

/**
 * Registers a class with the global container when its module is evaluated.
 * The class is built only on the first `get`.
 *
 * @example
 * ```ts
 * const RepositoryName = parameter<string>("repo")
 *
 * @Service(DatabaseConnection, RepositoryName)
 * class Repository {
 *   constructor(connection: DatabaseConnection, repo: string) {}
 * }
 * ```
 */
export function Service<T extends Array<Dependency>>(...dependencies: T) {
	return function decorator(ServiceConstructor: new (...args: InstanceTypes<T>) => any) {
		ServiceContainer.configure(ServiceConstructor, dependencies);
	};
}

/**
 * Registers a factory and returns it as its own service key. Because the key is
 * the function and not the class of its result, two factories can return plain
 * objects without colliding. A direct call of the returned function bypasses the
 * container and its cache.
 *
 * @example
 * ```ts
 * const Auth = service(DatabaseConnection, AppConfig)(
 *   (database, config) => createAuth(database, config),
 * );
 *
 * const auth = ServiceContainer.get(Auth);
 * ```
 */
export function service<T extends Array<Dependency>>(...dependencies: T) {
	return function registerFactory<TFactory extends (...dependencies: InstanceTypes<T>) => object>(
		factory: TFactory,
	): TFactory & FactoryService<ReturnType<TFactory>, InstanceTypes<T>> {
		Object.defineProperty(factory, SERVICE_FACTORY, { value: true });
		const factoryService = factory as TFactory &
			FactoryService<ReturnType<TFactory>, InstanceTypes<T>>;
		ServiceContainer.configure(factoryService, dependencies);
		return factoryService;
	};
}
