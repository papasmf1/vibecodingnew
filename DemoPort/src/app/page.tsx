import { Hero } from "@/components/hero";
import { About } from "@/components/about";
import { SkillsSection } from "@/components/skills-section";
import { CoursesSection } from "@/components/courses-section";
import { ContactSection } from "@/components/contact-section";

export default function Home() {
  return (
    <>
      <Hero />
      <About />
      <SkillsSection />
      <CoursesSection />
      <ContactSection />
    </>
  );
}
