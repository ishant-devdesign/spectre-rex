/** Selected topic-specific links from actual published articles to verified
 * service descriptions. No links to a missing guide or a claimed service
 * outside the existing Studio page. The article must itself be public. */
const links: Readonly<Record<string, string>> = {
  "prototype-your-game-before-you-build-the-world": "game prototypes and gameplay systems",
  "what-is-a-vertical-slice-in-game-development": "game development and prototyping",
  "game-ui-design-make-the-next-move-obvious": "game UI/UX and interaction design",
  "pixel-art-is-art-direction-not-just-low-resolution": "game art and creative direction",
};

export function signalStudioLink(kind: string, slug: string): { href: "/studio"; label: string } | null {
  const label = kind === "signal" && Object.hasOwn(links, slug) ? links[slug] : undefined;
  return label ? { href: "/studio", label } : null;
}
