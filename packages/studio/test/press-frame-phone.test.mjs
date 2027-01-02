// On a phone the front page's Press frame keeps the screen's height: stacked "not written yet" notices no longer eat
// the column down to the frame's 240px floor — in narrow mode the frame gets a full viewport (the shell's own
// narrow idiom for full-height panes), and two or more missed pieces collapse into one expandable line so the
// notices take one row, not one row each.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const css = fs.readFileSync(new URL("../web/places/home/home.css", import.meta.url), "utf8");

test("a phone's Press frame is the screen's height, never just its 240px floor", () => {
  const rule = /openrig-shell\[narrow\] \.press-framed\{flex:none;height:calc\(100dvh - var\(--or-topbar,52px\) - env\(safe-area-inset-bottom,0px\)\)\}/;
  assert.match(css, rule, "the narrow-mode full-viewport rule for the Press frame");
  // A 390x844 phone gives the frame 792px minus the safe area; the 240px floor is the laptop fallback, never the phone's shape.
  assert.ok(844 - 52 > 240, "a common phone's frame is far above the floor");
});

test("two or more missed pieces collapse into one expandable line; one stays today's plain line", async () => {
  const { missedTpl, MISSED_WORDS } = await import("../web/places/home/index.mjs");
  const { toHtml } = await import("./browser/tpl-string.mjs");
  const ctx = { href: (/** @type {any} */ o) => (o.needs ? "/needs" : o.agent ? `/agents/${o.agent}` : "/") };
  const M = (/** @type {any} */ o = {}) => ({ piece: "front", seat: "dev-build@starter", at: "2026-12-12T06:45:01.186Z", ended: true, why: "prompt", tz: "UTC", ...o });
  const two = toHtml(missedTpl({ missed: [M(), M({ piece: "post" })] }, ctx));
  assert.match(two, /<details class="or-disclosure press-missed-fold"/, "one collapsed disclosure");
  assert.doesNotMatch(two, /<details[^>]*\bopen\b/, "collapsed by default");
  assert.match(two, /data-press-missed="front"/, "the front-page line is inside, not dropped");
  assert.match(two, /data-press-missed="post"/, "the post line is inside, not dropped");
  assert.match(two, /2 Press pieces haven't been written yet/, "the summary line says how many");
  const one = toHtml(missedTpl({ missed: [M()] }, ctx));
  assert.doesNotMatch(one, /or-disclosure/, "a single miss keeps today's plain line");
  assert.match(one, /<p class="press-missed"/, "still the plain line, unchanged shape");
  assert.equal(toHtml(missedTpl({}, ctx)), "", "nothing missed: no line, as today");
});
