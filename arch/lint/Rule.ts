// oxlint exports no type for a rule. Its RuleTester accepts one, so the type is read from there.
import type { RuleTester } from "oxlint/plugins-dev";

export type Rule = Parameters<RuleTester["run"]>[1];
