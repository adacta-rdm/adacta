import { toolDirectory } from "./internal/toolDirectory.ts";

/**
 * The support code of the end-to-end tests, such as the server that they
 * start. Playwright and `start:e2e` load it.
 */
export const kind = toolDirectory("e2e", []);
