// Phase A (deterministic stopgap) of the cross-host routing fix: authored keyword rules in
// slack-connector.json, matched in file order, zero fuzzy matching. Authored rule > classifier
// guess (Phase C doesn't exist yet, so "no rule fires" is the only fallthrough here).
import { describe, it, expect } from "vitest";
import { resolveHostRoute, validateHostRouting, unsupportedHostRoutingFields, type HostRoutingRule } from "../src/domain/gateway/slack/host-routing.js";

describe("Phase A host-routing rules", () => {
  it("a keyword found case-insensitively in the message text routes to that rule's host", () => {
    const rules: HostRoutingRule[] = [{ keyword: "kubecast", host: "cast-host" }];
    const match = resolveHostRoute(rules, "can someone look at the KubeCast deploy?");
    expect(match).toMatchObject({ host: "cast-host", rule: rules[0] });
  });

  it("no rule's keyword appears in the text: null (falls through to the existing default, never a guess)", () => {
    const rules: HostRoutingRule[] = [{ keyword: "kubecast", host: "cast-host" }];
    expect(resolveHostRoute(rules, "unrelated message")).toBeNull();
  });

  it("first matching rule wins, in authored file order", () => {
    const rules: HostRoutingRule[] = [
      { keyword: "deploy", host: "host-a" },
      { keyword: "deploy", host: "host-b" },
    ];
    expect(resolveHostRoute(rules, "deploy please")).toMatchObject({ host: "host-a" });
  });

  it("no rules configured, or no text: null, never thrown", () => {
    expect(resolveHostRoute(undefined, "deploy")).toBeNull();
    expect(resolveHostRoute([], "deploy")).toBeNull();
    expect(resolveHostRoute([{ keyword: "deploy", host: "host-a" }], undefined)).toBeNull();
  });

  it("validateHostRouting rejects a rule missing host or keyword", () => {
    expect(() => validateHostRouting({ hostRouting: [{ keyword: "deploy" } as HostRoutingRule] })).toThrow(/host/);
    expect(() => validateHostRouting({ hostRouting: [{ host: "host-a" } as HostRoutingRule] })).toThrow(/keyword/);
  });

  it("validateHostRouting rejects a whitespace-only keyword or host (truthy but matches everything or names no host)", () => {
    expect(() => validateHostRouting({ hostRouting: [{ keyword: "   ", host: "host-a" }] })).toThrow(/keyword/);
    expect(() => validateHostRouting({ hostRouting: [{ keyword: "deploy", host: "   " }] })).toThrow(/host/);
  });

  it("a whitespace-only keyword must never reach resolveHostRoute: it would match any multiword message", () => {
    // Guards the validator's intent directly, independent of whether validation ran.
    const rules: HostRoutingRule[] = [{ keyword: "   ", host: "host-a" }];
    expect(resolveHostRoute(rules, "totally unrelated message")).toBeNull();
  });

  it("validateHostRouting rejects two rules with the same keyword", () => {
    const rules: HostRoutingRule[] = [{ keyword: "deploy", host: "host-a" }, { keyword: "deploy", host: "host-b" }];
    expect(() => validateHostRouting({ hostRouting: rules })).toThrow(/two.*deploy/i);
  });

  it("unsupportedHostRoutingFields names a field this version doesn't know, by index", () => {
    const cfg = { hostRouting: [{ keyword: "deploy", host: "host-a", policy: "strict" } as unknown as HostRoutingRule] };
    expect(unsupportedHostRoutingFields(cfg)).toEqual(["hostRouting[0].policy"]);
  });
});
