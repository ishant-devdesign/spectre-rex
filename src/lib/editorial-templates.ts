import type { Block } from "./blocks";

/** Built-in editorial structures, separate from saved project/email templates.
 * These are writing scaffolds, not ready-to-publish articles. */
type Section = { heading: string; body?: "paragraph" | "list" | "callout" };

export type EditorialStarter = {
  id: string;
  name: string;
  description: string;
  sections: readonly Section[];
};

export const EDITORIAL_STARTERS: readonly EditorialStarter[] = [
  {
    id: "starter-devlog",
    name: "Development log",
    description: "Document a real milestone, the problems behind it and what comes next.",
    sections: [
      { heading: "What changed" },
      { heading: "The problem we needed to solve" },
      { heading: "What we tried and learned" },
      { heading: "What comes next", body: "list" },
    ],
  },
  {
    id: "starter-technical-explainer",
    name: "Technical explainer",
    description: "Explain a game-development concept with practical steps and trade-offs.",
    sections: [
      { heading: "The concept in plain language" },
      { heading: "How it works" },
      { heading: "Putting it into practice", body: "list" },
      { heading: "Trade-offs and common mistakes" },
      { heading: "Further reading" },
    ],
  },
  {
    id: "starter-design-breakdown",
    name: "Game design breakdown",
    description: "Break down a mechanic, visual direction or player experience and why it works.",
    sections: [
      { heading: "The design problem" },
      { heading: "What the player experiences" },
      { heading: "How the design works" },
      { heading: "Alternative approaches" },
      { heading: "Lessons for designers", body: "list" },
    ],
  },
  {
    id: "starter-industry-analysis",
    name: "AI and industry analysis",
    description: "Unpack a current trend using evidence, benefits, limitations and a balanced conclusion.",
    sections: [
      { heading: "What is changing and why it matters" },
      { heading: "Where this helps developers" },
      { heading: "Where the risks and limits are" },
      { heading: "What teams should consider", body: "list" },
      { heading: "Sources and further reading" },
    ],
  },
  {
    id: "starter-studio-update",
    name: "Studio update",
    description: "Share a verified studio announcement with useful context and clear next steps.",
    sections: [
      { heading: "The announcement" },
      { heading: "Why it matters" },
      { heading: "What is changing" },
      { heading: "What to expect next" },
    ],
  },
] as const;

export function getEditorialStarter(id: string): EditorialStarter | undefined {
  return EDITORIAL_STARTERS.find((starter) => starter.id === id);
}

const newBlockId = () => globalThis.crypto.randomUUID();

export interface TemplateContent {
  title: string;
  subtitle: string;
  summary: string;
  heroImage: string;
  blocks: Block[];
}

/** Each draft owns independent block IDs and nested block contents. */
export function copyTemplateContent(template: {
  title?: string | null;
  subtitle?: string | null;
  summary?: string | null;
  heroImage?: string | null;
  blocks: Block[];
}): TemplateContent {
  return {
    title: template.title ?? "",
    subtitle: template.subtitle ?? "",
    summary: template.summary ?? "",
    heroImage: template.heroImage ?? "",
    blocks: structuredClone(template.blocks).map((block) => ({
      ...block,
      id: newBlockId(),
    })),
  };
}

export function materializeEditorialStarter(starter: EditorialStarter): TemplateContent {
  const blocks: Block[] = [{ id: newBlockId(), type: "paragraph", text: "", size: "lead" }];
  for (const section of starter.sections) {
    blocks.push({ id: newBlockId(), type: "title", text: section.heading });
    if (section.body === "list") {
      blocks.push({ id: newBlockId(), type: "list", items: [""], ordered: false });
    } else if (section.body === "callout") {
      blocks.push({ id: newBlockId(), type: "callout", text: "", tone: "info" });
    } else {
      blocks.push({ id: newBlockId(), type: "paragraph", text: "", size: "base" });
    }
  }
  return { title: "", subtitle: "", summary: "", heroImage: "", blocks };
}

/** A starter's headings alone must never accidentally publish as an article. */
export function signalPublishIssue(title: string, blocks: readonly Block[]): string | null {
  if (!title.trim() || /^untitled signal$/i.test(title.trim())) {
    return "Give the Signal a real article title before publishing.";
  }
  const content = blocks.some((block) => {
    switch (block.type) {
      case "title":
      case "subtitle":
      case "divider":
        return false;
      case "paragraph":
      case "quote":
      case "callout":
      case "code":
        return Boolean(block.text?.trim());
      case "list":
        return block.items.some((item) => item.trim());
      case "table":
        return block.rows.some((row) => row.some((cell) => cell.trim()));
      case "image":
        return Boolean(block.src?.trim());
      case "imageGroup":
      case "gallery":
        return block.images.some((image) => image.src?.trim());
      case "video":
      case "embed":
        return Boolean(block.url?.trim());
      case "button":
        return Boolean(block.label?.trim() && block.href?.trim());
      case "stats":
        return block.items.some((item) => item.label.trim() && item.value.trim());
    }
  });
  return content ? null : "Add article content rather than publishing an empty template.";
}
