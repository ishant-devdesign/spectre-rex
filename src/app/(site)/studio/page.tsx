import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { PROCESS } from "@/data/content";
import { Clip, Parallax, Reveal, Words } from "@/components/motion/bits";
import { PixelTag, SectionHead } from "@/components/ui/chrome";
import { GameCard, type GameCardData } from "@/components/cards/GameCard";
import { PageHero } from "@/components/sections/PageHero";
import { ListRow } from "@/components/sections/ListRow";
import { getPublicTeam } from "@/lib/team";
import { teamHeading } from "@/lib/team-model";
import { TransitionLink } from "@/components/transition/TransitionLink";

export const metadata: Metadata = {
  title: "Game Development Studio in Gurgaon (Gurugram)",
  description:
    "Independent game development studio in Gurugram (Gurgaon), Delhi NCR. Game prototypes, gameplay systems, game art, UI/UX and creative web development.",
  alternates: { canonical: "/studio" },
};

export const revalidate = 300;

export default async function StudioPage() {
  const team = await getPublicTeam();
  const TEAM_CARDS: GameCardData[] = team.map((m) => ({
    index: m.initials,
    title: m.name,
    typeLine: `Type — ${m.role}`,
    description: m.description,
    stats: [
      { label: "DESIGN", value: m.stats.DESIGN },
      { label: "CODE", value: m.stats.CODE },
      { label: "DRAGON", value: m.stats.DRAGON },
    ],
    flavor: m.flavor,
    seed: m.seed,
    initials: m.initials,
    imageUrl: m.imageUrl,
    imageAlt: m.imageAlt,
    teamArtwork: true,
  }));
  return (
    <>
      {/* ============================ HEADER =========================== */}
      <PageHero
        eyebrow="Studio — the den"
        lines={["A small studio building", "colossal worlds."]}
        accent={["colossal"]}
      >
          <div className="mt-12 grid gap-10 md:grid-cols-2">
            <Reveal delay={0.9} scroll={false}>
              <p className="max-w-xl text-base leading-relaxed text-paper/65 md:text-lg">
                We’re Spectre Rex — an independent game development studio in
                Gurugram (Gurgaon), in Delhi NCR, India. We build original games, game art
                and interactive digital experiences, and work with collaborators
                across game development, art direction and web projects.
                Founded in 2026, we’re a small team with a fondness for the strange.
              </p>
            </Reveal>
            <Reveal delay={1.05} scroll={false}>
              <div className="flex flex-wrap gap-x-10 gap-y-4 md:justify-end">
                <span className="font-pixel text-[10px] tracking-[0.3em] text-paper/40 uppercase">
                  Est. 2026
                </span>
                <span className="font-pixel text-[10px] tracking-[0.3em] text-paper/40 uppercase">
                  Gurugram, India
                </span>
                <span className="font-pixel text-[10px] tracking-[0.3em] text-spectre uppercase">
                  Independent
                </span>
              </div>
            </Reveal>
          </div>
      </PageHero>

      {/* ============================= STORY =========================== */}
      <section className="bg-paper text-ink">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-24 md:grid-cols-12 md:px-10 md:py-36">
          <div className="md:col-span-3">
            <Reveal>
              <PixelTag>Our disciplines / 01</PixelTag>
            </Reveal>
          </div>
          <div className="md:col-span-9">
            <Words
              lines={[
                "Small on purpose. Obsessed by default. The details most people never notice are the ones we lose sleep over.",
              ]}
              stagger={0.02}
              className="font-display text-[1.65rem] leading-[1.22] font-semibold tracking-[-0.02em] text-balance md:text-[2.4rem]"
            />
            <div className="mt-12 grid gap-8 md:grid-cols-2">
              <Reveal>
                <div className="text-[16px] leading-relaxed text-ink/60">
                  <h2 className="inline font-semibold text-ink">Game development and art direction.</h2>{" "}
                  <p className="inline">
                  From game prototypes and gameplay systems to visual identity,
                  game art and key art, we work across code and creative direction.
                  Every project starts with a question nobody asked.
                  </p>
                </div>
              </Reveal>
              <Reveal delay={0.12}>
                <div className="text-[16px] leading-relaxed text-ink/60">
                  <h2 className="inline font-semibold text-ink">Game UI/UX and web development.</h2>{" "}
                  <p className="inline">
                  We design game interfaces, HUDs and menus, as well as
                  responsive websites, frontend systems and interactive digital
                  experiences. No filler — just sharp craft and deliberate details.
                  </p>
                </div>
              </Reveal>
            </div>

            <Reveal delay={0.2} className="mt-10 flex flex-wrap gap-x-6 gap-y-4">
              <TransitionLink
                href="/projects"
                className="group inline-flex items-center gap-2 font-pixel text-[11px] tracking-[0.28em] text-spectre uppercase transition-colors hover:text-ink"
              >
                See our game concepts
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </TransitionLink>
              <TransitionLink
                href="/contact"
                className="group inline-flex items-center gap-2 font-pixel text-[11px] tracking-[0.28em] text-spectre uppercase transition-colors hover:text-ink"
              >
                Discuss your project
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </TransitionLink>
            </Reveal>
          </div>
        </div>

        {/* atmospheric image break */}
        <div className="mx-auto max-w-[1440px] px-5 pb-24 md:px-10 md:pb-36">
          <Clip className="relative h-[46vh] md:h-[64vh]">
            <div className="absolute inset-0">
              <Parallax from={-9} to={9} className="absolute inset-[-10%]">
                <Image
                  src="/assets/img/studio.jpg"
                  alt="The studio at night — dark space, blue light"
                  fill
                  sizes="(min-width: 1440px) 1440px, 100vw"
                  className="object-cover"
                />
              </Parallax>
              <div className="absolute inset-0 bg-night/20" />
            </div>
            <span className="absolute bottom-4 left-5 z-10 font-pixel text-[10px] tracking-[0.3em] text-paper/70 uppercase">
              FIG. 01 — The den, after hours
            </span>
          </Clip>
        </div>
      </section>

      {/* ============================ PROCESS ========================== */}
      <section className="border-t border-ink/10 bg-paper text-ink">
        <div className="mx-auto max-w-[1440px] px-5 pt-24 md:px-10 md:pt-36">
          <SectionHead
            eyebrow="Operating principles / 02"
            lines={["How the work", "gets made."]}
            accent={["work"]}
            aside={
              <p className="font-pixel text-[10px] tracking-[0.3em] text-ink/45 uppercase">
                Four rules, no exceptions
              </p>
            }
          />
        </div>

        {/* Rows sit outside the padded container: ListRow supplies its own
            gutter, so nesting it inside one double-pads the content and
            knocks the meta column out of line with the heading. */}
        <div className="mt-16 border-b border-ink/10">
          {PROCESS.map((step, i) => (
            <Reveal key={step.index} delay={i * 0.06} y={30}>
              <ListRow
                meta={
                  <span className="font-pixel text-[11px] tracking-[0.3em] text-spectre">
                    RULE {step.index}
                  </span>
                }
                title={step.title}
                description={step.description}
              />
            </Reveal>
          ))}
        </div>
        <div className="pb-24 md:pb-36" />
      </section>

      {/* ============================= TEAM ============================ */}
      <section className="relative bg-night text-paper">
        <div className="bg-grid-night pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(80%_60%_at_50%_100%,black,transparent)]" />
        <div className="relative mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-36">
          <SectionHead
            tone="paper"
            eyebrow="The party / 03"
            lines={[teamHeading(team.length), "One dragon."]}
            accent={["dragon"]}
            aside={
              <p className="font-pixel text-[10px] tracking-[0.3em] text-paper/45 uppercase">
                ( Founding party — Gurugram )
              </p>
            }
          />
          <div className={`mt-16 grid gap-6 ${team.length === 1 ? "mx-auto max-w-md grid-cols-1" : team.length === 2 ? "mx-auto max-w-4xl sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
            {TEAM_CARDS.map((card, i) => (
              <Reveal key={card.title + ":" + i} delay={i * 0.12} className="h-full">
                <GameCard data={card} theme="dark" className="h-full" />
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.2} className="mt-12 text-center">
            <p className="text-[14px] text-paper/45">
              Stats are playful flavor — the craft is real.
            </p>
          </Reveal>
        </div>
      </section>
    </>
  );
}
