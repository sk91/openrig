// The missed-pieces template: two or more carry both shapes (the phone folds them; a computer keeps the plain lines), one keeps today's plain line.
import test from "node:test";
import assert from "node:assert/strict";

test("two or more missed pieces fold on a phone and keep the plain lines for a computer; one stays today's plain line", async () => {
  const { missedTpl } = await import("../web/places/home/index.mjs");
  const { toHtml } = await import("./browser/tpl-string.mjs");
  const ctx = { href: (/** @type {any} */ o) => (o.needs ? "/needs" : o.agent ? `/agents/${o.agent}` : "/") };
  const M = (/** @type {any} */ o = {}) => ({ piece: "front", seat: "dev-build@starter", at: "2026-12-12T06:45:01.186Z", ended: true, why: "prompt", tz: "UTC", ...o });
  const two = toHtml(missedTpl({ missed: [M(), M({ piece: "post" })] }, ctx));
  assert.match(two, /<div class="press-missed-many">/, "one wrapper carries both shapes");
  assert.match(two, /<details class="or-disclosure press-missed-fold"><summary>2 Press pieces haven't been written yet/, "the phone's folded line, collapsed by default");
  assert.doesNotMatch(two, /<details[^>]*\bopen\b/, "collapsed by default");
  assert.match(two, /data-press-missed="front"/, "the front-page line is kept, not dropped");
  assert.match(two, /data-press-missed="post"/, "the post line is kept, not dropped");
  const one = toHtml(missedTpl({ missed: [M()] }, ctx));
  assert.doesNotMatch(one, /press-missed-many/, "a single miss keeps today's plain line");
  assert.match(one, /<p class="press-missed"/, "still the plain line, unchanged shape");
  assert.equal(toHtml(missedTpl({}, ctx)), "", "nothing missed: no line, as today");
});
