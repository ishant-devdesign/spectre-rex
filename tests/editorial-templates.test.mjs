import assert from "node:assert/strict";
import { test } from "node:test";
import {
  EDITORIAL_STARTERS, getEditorialStarter, materializeEditorialStarter,
  copyTemplateContent, signalPublishIssue,
} from "../src/lib/editorial-templates.ts";

test("all five editorial starters create distinct editable headings and blank writing blocks", () => {
  assert.equal(EDITORIAL_STARTERS.length, 5);
  const starterIds = new Set();
  for (const starter of EDITORIAL_STARTERS) {
    assert.ok(!starterIds.has(starter.id));
    starterIds.add(starter.id);
    assert.equal(getEditorialStarter(starter.id), starter);
    const content = materializeEditorialStarter(starter);
    assert.equal(content.title, "");
    assert.equal(content.heroImage, "");
    assert.equal(content.blocks[0].type, "paragraph");
    assert.equal(content.blocks[0].size, "lead");
    assert.deepEqual(content.blocks.filter((b) => b.type === "title").map((b) => b.text), starter.sections.map((s) => s.heading));
    assert.equal(content.blocks.length, 1 + starter.sections.length * 2);
    assert.equal(new Set(content.blocks.map((b) => b.id)).size, content.blocks.length);
    assert.ok(signalPublishIssue("A real Signal headline", content.blocks));
  }
  assert.equal(getEditorialStarter("invalid"), undefined);
});

test("independent drafts do not share block identities or nested content", () => {
  const source = {
    title: null, subtitle: "A subtitle", summary: null, heroImage: null,
    blocks: [{ id: "old", type: "list", ordered: false, items: ["Original"] }],
  };
  const first = copyTemplateContent(source);
  const second = copyTemplateContent(source);
  assert.equal(first.title, "");
  assert.equal(first.subtitle, "A subtitle");
  assert.notEqual(first.blocks[0].id, source.blocks[0].id);
  assert.notEqual(first.blocks[0].id, second.blocks[0].id);
  first.blocks[0].items[0] = "Edited";
  assert.equal(source.blocks[0].items[0], "Original");
  assert.equal(second.blocks[0].items[0], "Original");
  const starter = EDITORIAL_STARTERS[0];
  assert.notEqual(materializeEditorialStarter(starter).blocks[0].id, materializeEditorialStarter(starter).blocks[0].id);
});

test("a starter cannot be published while title or body is just a scaffold", () => {
  const draft = materializeEditorialStarter(EDITORIAL_STARTERS[0]);
  assert.ok(signalPublishIssue("Untitled signal", draft.blocks));
  assert.ok(signalPublishIssue("   ", draft.blocks));
  assert.ok(signalPublishIssue("A real title", draft.blocks));
  draft.blocks[0].text = "A concrete, useful introduction to the article.";
  assert.equal(signalPublishIssue("A real title", draft.blocks), null);
  assert.equal(signalPublishIssue("An image editorial", [{ id: "image", type: "image", src: "https://example.com/image.png", alt: "", caption: "" }]), null);
});
