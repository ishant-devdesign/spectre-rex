import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  defaultIncubator,
  blankIncubatorStage,
  validateIncubator,
  publicIncubator,
  clampRevealed,
  validIncubatorLink,
  validIncubatorImage,
} from "../src/lib/incubator-model.ts";
import { drawIncubatorDragon } from "../src/lib/incubator-dragon.ts";
const config = () => ({
  ...defaultIncubator(),
  enabled: true,
  unlockedCount: 1,
  stages: [
    {
      ...blankIncubatorStage("teaser"),
      title: "A pulse",
      body: "Released clue",
    },
    {
      ...blankIncubatorStage("locked-final", true),
      title: "SECRET PROJECT",
      body: "SECRET STORY",
      link: "/projects/secret",
      linkLabel: "Read secret",
      image: "/assets/img/secret.webp",
      imageAlt: "Secret artwork",
    },
  ],
});
test("factory default is inactive, valid, and announces nothing", () => {
  assert.equal(validateIncubator(defaultIncubator()).ok, true);
  assert.equal(publicIncubator(defaultIncubator()), null);
});
test("public projection never serializes unreleased stage fields or identifiers", () => {
  const p = publicIncubator(config());
  assert.equal(p.total, 2);
  assert.equal(p.stages.length, 1);
  assert.deepEqual(
    p.stages.map((s) => s.id),
    ["teaser"],
  );
  assert.doesNotMatch(JSON.stringify(p), /SECRET|secret|locked-final/);
  assert.equal(clampRevealed(999, p), 1);
  assert.equal(clampRevealed(-30, p), 0);
  assert.equal(clampRevealed(NaN, p), 0);
});
test("release count controls final hatch; sealed campaign is not empty fallback", () => {
  const p = publicIncubator({ ...config(), unlockedCount: 0 });
  assert.equal(p.total, 2);
  assert.deepEqual(p.stages, []);
  assert.equal(clampRevealed(10, p), 0);
  const all = publicIncubator({ ...config(), unlockedCount: 2 });
  assert.equal(all.stages.at(-1).type, "Final reveal");
  assert.equal(clampRevealed(2, all), 2);
  assert.equal(publicIncubator({ ...config(), enabled: false }), null);
});
test("invalid release order, duplicate IDs, count, taps or missing released copy fail closed", () => {
  for (const bad of [
    { ...config(), unlockedCount: 3 },
    { ...config(), unlockedCount: -1 },
    { ...config(), unlockedCount: 1.5 },
    { ...config(), enabled: "yes" },
    { ...config(), stages: config().stages.reverse() },
    {
      ...config(),
      stages: [{ ...config().stages[0], title: "" }, config().stages[1]],
    },
    {
      ...config(),
      stages: [{ ...config().stages[0], taps: 21 }, config().stages[1]],
    },
    {
      ...config(),
      stages: [config().stages[0], { ...config().stages[1], id: "teaser" }],
    },
    {
      ...config(),
      stages: [config().stages[0], { ...config().stages[1], imageAlt: "" }],
    },
  ]) {
    assert.equal(validateIncubator(bad).ok, false);
    assert.equal(publicIncubator(bad), null);
  }
});
test("safe link and studio-media policy rejects token leaks, executable URLs and other hosts", () => {
  assert.equal(validIncubatorLink("/projects/my-game"), true);
  assert.equal(
    validIncubatorLink("https://store.steampowered.com/app/123/example/"),
    true,
  );
  for (const invalid of [
    "javascript:alert(1)",
    "//evil.example/x",
    "https://user:secret@foo.example/x",
    "/projects/../admin",
    "http://foo.example/x",
  ])
    assert.equal(validIncubatorLink(invalid), false, invalid);
  const media =
    "https://twfoqaulrwruoniuvhmx.supabase.co/storage/v1/object/public/media/uploads/2026-12/photo.webp";
  assert.equal(validIncubatorImage(media), true);
  assert.equal(validIncubatorImage("/assets/img/photo.webp"), true);
  for (const x of [
    media + "?token=private",
    media.replace("public/media", "sign/media"),
    media.replace("webp", "svg"),
    media.replace("supabase.co", "supabase.co.evil.example"),
    "https://external.example/photo.webp",
    "data:image/png;base64,abc",
    "/assets/../private.png",
  ])
    assert.equal(validIncubatorImage(x), false, x);
});
test("SQL is additive and owner-only; no fictional campaign enabled; actions check auth and revision", () => {
  const sql = readFileSync(
    new URL("../supabase/incubator-settings.sql", import.meta.url),
    "utf8",
  );
  assert.match(sql, /"enabled":false/);
  assert.match(sql, /enable row level security/);
  assert.match(
    sql,
    /revoke all on table public.incubator_settings from PUBLIC, anon, authenticated/,
  );
  assert.match(sql, /on conflict \(id\) do nothing/);
  const action = readFileSync(
    new URL("../src/app/(admin)/admin/incubator/actions.ts", import.meta.url),
    "utf8",
  );
  assert.ok(
    action.indexOf("await assertAdmin()") <
      action.indexOf("validateIncubator(input)"),
  );
  assert.match(action, /eq\(incubatorSettings\.revision,\s*revision\)/);
});
test("pixel renderer produces a deterministic seated sprite, fire wipe and idle puff with reduced motion still", () => {
  function draw(time, intro, reduced) {
    const pixels = [];
    const ctx = {
      fillStyle: "",
      clearRect() {},
      fillRect(x, y, w, h) {
        pixels.push([this.fillStyle, x, y, w, h]);
      },
    };
    const canvas = {
      width: 80,
      height: 64,
      getContext() {
        return ctx;
      },
    };
    drawIncubatorDragon(canvas, time, intro, "ice", reduced);
    return pixels;
  }
  const seated = draw(0, false, true);
  assert.ok(seated.length > 100);
  assert.deepEqual(seated, draw(9000, false, true));
  const fire = draw(1650, true, false);
  assert.ok(fire.some((x) => x[0] === "#ffb751" || x[0] === "#e96d28"));
  assert.notDeepEqual(fire, seated);
  const puff = draw(2800, false, false);
  assert.ok(puff.some((x) => x[0] === "#ef8837"));
  assert.notDeepEqual(puff, draw(1200, false, false));
});
test("legacy scroll stages safely normalize to taps without changing ID or required count", () => {
  const c = config();
  c.stages[0] = { ...c.stages[0], trigger: "scroll", taps: 4 };
  const validated = validateIncubator(c);
  assert.equal(validated.ok, true);
  assert.equal(validated.config.stages[0].trigger, "tap");
  assert.equal(validated.config.stages[0].id, c.stages[0].id);
  assert.equal(publicIncubator(c).stages[0].taps, 4);
  assert.equal(publicIncubator(c).stages[0].trigger, "tap");
});
test("inactive Projects uses the Dragon Den, while active campaigns retain the reveal experience", () => {
  const route = readFileSync(new URL("../src/app/(site)/projects/page.tsx", import.meta.url), "utf8");
  assert.match(route, /incubator \? <IncubatorReveal config=\{incubator\} \/> : <DragonDen \/>/);
  const den = readFileSync(new URL("../src/components/sections/DragonDen.tsx", import.meta.url), "utf8");
  assert.match(den, /No active reveal/);
  assert.match(den, /Greet Rex/);
  assert.doesNotMatch(den, /sessionStorage|localStorage|document\.cookie/);
});
