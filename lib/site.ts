/** Single source of truth for SEO. Set NEXT_PUBLIC_SITE_URL to your final domain (no trailing slash). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://kirbytorres.vercel.app").replace(/\/+$/, "");

export const SITE = {
  name: "Kirby Torres",
  title: "Kirby Torres | BSIT Student & Full-Stack Developer, PUPSRC",
  description: "BSIT student at PUP Santa Rosa Campus (PUPSRC) and full-stack developer building web and desktop apps. Open to internships and part-time work.",jobTitle: "Student & Builder",
  email: "torreskirby5@gmail.com",
  image: "/images/me.jpg",
  ogImage: "/og.png",          // 1200x630
  school: { name: "Polytechnic University of the Philippines – Santa Rosa Campus", program: "Bachelor of Science in Information Technology" },
  links: [
    "https://www.linkedin.com/in/kirby-torres-323584393",
    "https://github.com/hxxmns",
    "https://www.instagram.com/asap_kirbits/",
    "https://www.facebook.com/kirbits",
  ],
};
