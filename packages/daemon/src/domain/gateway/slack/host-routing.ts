// Cross-host routing fix, Phase A (deterministic stopgap): authored keyword rules in
// slack-connector.json route a Slack-inbound message to a HOST, out-of-band of the destination
// seat (a queue destination is still a local-only identifier — see the PR description for the
// one schema change neither phase avoids). Keyword-only matching, zero fuzzy guessing: a rule
// either fires exactly or it doesn't, and "doesn't" always falls through to the existing default.
// Precedence: authored rule > classifier guess. Phase C (gated on this phase's rule coverage
// being proven) is what adds a classifier guess to fall through to; until then, "no rule fires"
// falls straight to today's behavior.
export interface HostRoutingRule {
  /** Case-insensitive substring to find in the inbound message text. */
  keyword: string;
  /** The host this message routes to (an entry in `rig host list`), carried out-of-band via --host. */
  host: string;
}

const RULE_KEYS = new Set(["keyword", "host"]);

/** Fields this version does not know, per rule ("hostRouting[0].policy"). A config written by a
 *  newer OpenRig can carry them; reading it ignores them, same as unsupportedChannelMapFields. */
export function unsupportedHostRoutingFields(cfg: { hostRouting?: unknown }): string[] {
  if (!Array.isArray(cfg.hostRouting)) return [];
  return cfg.hostRouting.flatMap((entry, index) => entry && typeof entry === "object" && !Array.isArray(entry)
    ? Object.keys(entry).filter((key) => !RULE_KEYS.has(key)).map((key) => `hostRouting[${index}].${key}`)
    : []);
}

/** Validate authored host-routing rules. Throws one teaching error naming the offending rule.
 *  `allowUnknownFields` is for READING a config (a field a newer OpenRig wrote is ignored there,
 *  and reported by unsupportedHostRoutingFields), same convention as validateChannelMap. */
export function validateHostRouting(cfg: { hostRouting?: unknown }, opts: { allowUnknownFields?: boolean } = {}): void {
  const rules = cfg.hostRouting;
  if (rules === undefined) return;
  if (!Array.isArray(rules)) throw new Error("hostRouting must be an array of { keyword, host } rules");
  const seen = new Set<string>();
  for (const [index, entry] of rules.entries()) {
    const where = `hostRouting[${index}]`;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) throw new Error(`${where} must be an object { keyword, host }`);
    const unknown = Object.keys(entry).filter((key) => !RULE_KEYS.has(key));
    if (unknown.length && !opts.allowUnknownFields) {
      throw new Error(
        `${where} has unsupported field(s) ${unknown.join(", ")}: slack-connector.json was written by a newer ` +
        `OpenRig version. Upgrade OpenRig, or edit the file by hand to remove them; nothing was changed.`,
      );
    }
    const { keyword, host } = entry as Record<string, unknown>;
    if (typeof keyword !== "string" || !keyword.trim()) throw new Error(`${where}.keyword must be a non-empty string (not just whitespace — it would match any multiword message)`);
    if (typeof host !== "string" || !host.trim()) throw new Error(`${where}.host must be a non-empty string (an entry in 'rig host list')`);
    const key = keyword.toLowerCase();
    if (seen.has(key)) throw new Error(`hostRouting has two entries for keyword '${keyword}': edit slack-connector.json by hand and keep one`);
    seen.add(key);
  }
}

export interface HostRouteMatch {
  host: string;
  rule: HostRoutingRule;
}

/**
 * Phase A lookup: the first authored rule (in file order) whose keyword appears case-insensitively
 * in `text`, or null when none match. A null result is not a guess — it's "this phase has nothing
 * to say", and the caller falls through to whatever it already does (Phase A adds no new default).
 */
export function resolveHostRoute(rules: readonly HostRoutingRule[] | undefined, text: string | undefined): HostRouteMatch | null {
  if (!rules?.length || !text) return null;
  const haystack = text.toLowerCase();
  for (const rule of rules) {
    if (haystack.includes(rule.keyword.toLowerCase())) return { host: rule.host, rule };
  }
  return null;
}
