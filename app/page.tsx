import { getAbout, getAchievements, getExperiences, getImages, getProjects, getTechStack } from "@/lib/content";
import Nav from "@/components/Nav";
import FX from "@/components/FX";
import Rays from "@/components/Rays";
import Hero from "@/components/Hero";
import AboutSection from "@/components/AboutSection";
import ExperiencesSection from "@/components/ExperiencesSection";
import ProjectsSection from "@/components/ProjectsSection";
import TechStackSection from "@/components/TechStackSection";
import AchievementsSection from "@/components/AchievementsSection";
import GallerySection from "@/components/GallerySection";
import ContactSection from "@/components/ContactSection";
import CommandPalette from "@/components/CommandPalette";

export default function Home() {
  const about = getAbout(), experiences = getExperiences(), projects = getProjects(), achievements = getAchievements();
  const photos = getImages("gallery");
  const tags = Array.from(new Set(projects.flatMap((p) => p.tags)));
  let groups = getTechStack();

  if (groups.length === 0 && tags.length > 0) {
    groups = [{ slug: "technologies", title: "Technologies", icon: "layers", items: tags, order: 0 }];
  }

  const stats = [
    { label: "experiences", value: experiences.length },
    { label: "projects", value: projects.length },
    { label: "technologies", value: groups.reduce((n, g) => n + g.items.length, 0) },
  ];

  if (achievements.length) stats.push({ label: "honors", value: achievements.length });

  return (
    <main id="top">
      <Rays />
      <FX />
      <Nav />
      <CommandPalette data={{
        projects: projects.map((p) => ({ slug: p.slug, title: p.title, description: p.description, tags: p.tags })),
        experiences: experiences.map((e) => ({ title: e.organization, sub: e.positions.map((p) => p.title).join(" · ") })),
        tech: groups.flatMap((g) => g.items.map((name) => ({ name, group: g.title }))),
        achievements: achievements.map((a) => ({ title: a.title, sub: [a.issuer, a.year].filter(Boolean).join(" · ") })),
      }} />
      <Hero name="Kirby Torres" tagline="Student, builder and lifelong learner. Here are my experiences, projects, achievements and moments." stats={stats} />
      {about && <AboutSection about={about} />}
      <ExperiencesSection experiences={experiences} />
      <ProjectsSection projects={projects} />
      <TechStackSection groups={groups} />
      <AchievementsSection items={achievements} />
      <GallerySection photos={photos} />
      <ContactSection />
    </main>
  );
}