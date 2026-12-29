import type { Metadata } from "next";
import { listPublished } from "@/lib/entries";
import { getSiteSettings } from "@/lib/site-settings";
import { Reveal } from "@/components/motion/bits";
import { SignalArchive } from "@/components/sections/SignalArchive";
import { PageHero } from "@/components/sections/PageHero";
import { TransitionLink } from "@/components/transition/TransitionLink";

export const metadata: Metadata = {
  title: "Indie Game Devlog & Studio News",
  description:
    "Read published studio updates and indie game development notes from Spectre Rex Studios in Gurugram, India.",
  alternates: { canonical: "/signals" },
};

export const dynamic = "force-dynamic";

export default async function SignalsPage() {
  const [entries, settings] = await Promise.all([listPublished("signal"), getSiteSettings()]);

  return (
    <>
      <PageHero eyebrow="Transmissions" lines={["Signals from", "the studio."]}>
        <Reveal delay={0.9} scroll={false} className="mt-10">
          <p className="max-w-xl text-base leading-relaxed text-paper/65 md:text-lg">
            Signals is our indie game development devlog and studio news archive.
            Read what we’ve shared from inside Spectre Rex, or explore our{" "}
            <TransitionLink href="/projects" className="text-paper underline decoration-spectre/60 underline-offset-4 hover:text-spectre">
              game concepts and projects.
            </TransitionLink>
          </p>
        </Reveal>
      </PageHero>

      <SignalArchive entries={entries} showSignalDates={settings.showSignalDates} />
    </>
  );
}
