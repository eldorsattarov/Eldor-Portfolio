import { Hero } from "@/components/Hero";
import { TechMarquee } from "@/components/TechMarquee";
import { About } from "@/components/About";
import { Skills } from "@/components/Skills";
import { Work } from "@/components/Work";
import { Journey } from "@/components/Journey";
import { Contact } from "@/components/Contact";
import { Dock } from "@/components/Dock";
import { ScrollProgress } from "@/components/ScrollProgress";
import { IntroProvider } from "@/components/IntroProvider";
import { Intro } from "@/components/Intro";

export default function Home() {
  return (
    <IntroProvider>
    <main>
      <Intro />
      <ScrollProgress />
      <Hero />
      <TechMarquee />
      <div className="theme-cream rounded-[36px] bg-ink sm:rounded-[48px]">
        <About />
        <Skills />
      </div>
      <Work />
      <div className="theme-cream mb-[14px] rounded-[36px] bg-ink pt-12 sm:rounded-[48px]">
        <Journey />
      </div>
      <Contact />
      <Dock />
    </main>
    </IntroProvider>
  );
}
