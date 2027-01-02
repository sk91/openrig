// The Press measured on a phone: the frame keeps the screen's height between the bars (never its 240px floor) while stacked missed
// notices take one folded line, and a computer keeps today's plain stacked lines.
import home from "/web/places/home/index.mjs";

const XSS = "<img src=x onerror=alert(1)>";
const D = "2026-12-03";
const piece = (kind, slug, title, extra = {}) => ({ kind, date: D, slug, rev: 1, revs: [1], title, author: `${slug ?? "lead"}-lead@harbor`, at: `${D}T14:00:00Z`, source: "press",
  link: kind === "front-page" ? `/home/${D}/front-page` : `/home/${D}/${kind === "journal" ? "journals" : "posts"}/${slug}`, ...extra });
const missed = ["front", "post", "front", "post"].map((p, i) => ({ piece: p, seat: `writer-${i}@qa`, at: `${D}T06:45:0${i}.000Z`, ended: true, why: "prompt", tz: "UTC" }));
const spine = () => {
  const day = { date: D, front: piece("front-page", null, "Front"), journals: [], other: [piece("post", "weekend", `Weekend ${XSS}`)], broken: [], count: 5 };
  return { ok: true, today: D, groups: [{ key: "today", label: "Today", days: [{ date: D, label: "Thu 3 Dec", day }] }], opening: `/home/${D}/front-page`, has: { front: true, journals: false }, empty: false, strays: [], missed };
};
const front = { ok: true, date: D, kind: "front-page", crumbs: [], alsoIn: [], brokenHere: [],
  piece: { ...piece("front-page", null, "Front"), newest: 1 }, frame: `/api/places/home/press/frame/${D}/front-page?r=1` };
const ctxOf = () => ({ lead: "lead@harbor", href: (r) => "#" + encodeURIComponent(JSON.stringify(r)),
  api: async (p) => (p.includes("/piece/") ? front : p.includes("/agents") ? { agents: [] } : spine()) });
const shown = (el) => { const cs = getComputedStyle(el); return cs.display !== "none" && el.getBoundingClientRect().height > 0; };

window.harness = {};
window.harness.run = async () => {
  const out = [], check = (name, ok, detail = {}) => out.push({ name, ok: !!ok, detail: JSON.stringify(detail).slice(0, 600) });
  // The phone: the real home route, four missed notices stacked above the front page's frame.
  const phone = document.querySelector("#narrow #main");
  await home.main(phone, {}, ctxOf(), new AbortController().signal);
  const frame = phone.querySelector(".press-framed"), lines = [...phone.querySelectorAll(".press-missed")], fold = phone.querySelector(".press-missed-fold");
  const h = frame?.getBoundingClientRect().height ?? 0, between = innerHeight - 52;
  check("phone: the Press frame is the screen's height between the bars, never its floor", Math.abs(h - between) <= 2 && h > 240 + 100, { height: h, betweenBars: between, viewport: innerHeight, floor: 240 });
  check("phone: four stacked notices take one folded line, not one row each", !!fold && shown(fold) && lines.length === 4 && lines.every((l) => !shown(l)) && fold.open === false, { fold: fold?.textContent ?? "NO FOLD", lines: lines.length, hidden: lines.filter((l) => !shown(l)).length });
  if (fold) fold.open = true; await new Promise(requestAnimationFrame);
  check("phone: opening the fold shows the notices themselves", !!fold && fold.open === true && lines.every((l) => shown(l)) && lines.length === 4, { shown: lines.filter((l) => shown(l)).length });
  // The computer: today's plain stacked lines stay; no fold.
  const desk = document.querySelector("#wide #wide-main");
  await home.main(desk, {}, ctxOf(), new AbortController().signal);
  const dlines = [...desk.querySelectorAll(".press-missed")], dfold = desk.querySelector(".press-missed-fold");
  check("computer: today's plain stacked lines stay, with no fold", dlines.length === 4 && dlines.every((l) => shown(l)) && (!dfold || getComputedStyle(dfold).display === "none"), { lines: dlines.length, shown: dlines.filter((l) => shown(l)).length, foldDisplay: dfold ? getComputedStyle(dfold).display : "none" });
  return out;
};
window.harnessReady = true;
