import { setRequestLocale } from "next-intl/server";
import Navbar from "@/components/sections/navbar/Navbar";
import Hero from "@/components/sections/hero/Hero";
import Journey from "@/components/sections/journey/Journey";
import Projects from "@/components/sections/projects/Projects";
import Skills from "@/components/sections/skills-experience/Skills";
import Experience from "@/components/sections/skills-experience/Experience";
import Contact from "@/components/sections/contact-footer/Contact";
import Footer from "@/components/sections/contact-footer/Footer";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      <Navbar />
      {/* Clip here, not on body: body overflow moves to the viewport, which mobile browsers widen anyway. */}
      <main id="main" className="overflow-x-clip">
        <Hero />
        <Journey />
        <Projects />
        <Skills />
        <Experience />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
