<div align="center">

# Kirby Torres | Portfolio

**Student, builder and lifelong learner.**
A dark, animated personal portfolio showcasing my experiences, projects, tech stack, achievements and moments.

[![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Framer Motion](https://img.shields.io/badge/Framer_Motion-11-0055FF?logo=framer&logoColor=white)](https://www.framer.com/motion/)

**[Live site](https://your-site.vercel.app)** · **[GitHub](https://github.com/hxxmns)** · **[LinkedIn](https://www.linkedin.com/in/kirby-torres-323584393)**

</div>

---

## About

This is the source code of my personal portfolio. I am a BS Information Technology student interested in web development, desktop development, database management and quality assurance. The site is open to internships and part-time work.

All content (about, experiences, projects, tech stack, achievements) lives in plain Markdown files, so updating the site never means touching the components.

## Features

- **Startup intro** that reveals the page, with a decoding name animation and count-up stats
- **Projects** with cover art, screenshot galleries and an in-page **"Sample use"** demo that runs in a sandboxed iframe (with a phone-size view)
- **Experiences** grouped by organization, each with several positions and an auto-computed duration
- **Tech stack** groups with logos, resolved automatically from file names
- **Achievements** and an interactive **gallery** with lightbox
- **Chat-style contact form** that sends messages straight to my email through Web3Forms, with typo detection for common email domains and a honeypot against spam bots
- **Command palette** for jumping to sections, projects, tech and achievements
- **Sound effects** with a mute toggle (remembered between visits)
- Respects **reduced motion** settings and includes a skip-to-content link

## Projects featured

| Project | Stack | Type |
| --- | --- | --- |
| **BigBrew POS** | VB, .NET, SQLite | Coffee shop point of sale |
| **BYOD Registration and Monitoring System** | JavaFX, PostgreSQL, Supabase, JDBC, Maven | Desktop app for campus device tracking |
| **Library Tech** | C#, .NET, MySQL | Library management desktop app |
| **Sarinventory** | C#, .NET, SQLite | Sari-sari store inventory and sales |
| **Student Registration & Attendance Tracking** | HTML, CSS, JavaScript, Node.js, MySQL | School registration and ID-scan attendance |

Several of these are desktop apps, so the portfolio includes browser recreations of their main screens using fake data. They are samples, not the full experience.

## Tech stack

| Area | Tools |
| --- | --- |
| Framework | [Next.js 14](https://nextjs.org) (App Router), React 18, TypeScript |
| Styling | Tailwind CSS 3, custom CSS |
| Animation | Framer Motion |
| Content | Markdown + front matter via `gray-matter`, read at build time |
| Fonts | JetBrains Mono, Space Grotesk, Martian Mono (via `next/font`) |
| Contact | [Web3Forms](https://web3forms.com) |

## Getting started

**Requirements:** Node.js 18.18 or newer (the current LTS is best) and npm.

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file
#    (see "Environment variables" below)

# 3. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Creates the production build |
| `npm start` | Runs the production build |

### Environment variables

Create a file named `.env.local` in the project root:

```env
NEXT_PUBLIC_WEB3FORMS_KEY=your_web3forms_access_key
```

Get a free access key at [web3forms.com](https://web3forms.com). Without it, the contact form shows "The message service isn't set up yet."

> `.env.local` is git-ignored. When deploying, add the same variable in your host's Environment Variables settings **before the first build**, since `NEXT_PUBLIC_*` values are baked in at build time.

## Project structure

```
MyPortfolio/
├── app/                    # layout, page, global styles
├── components/             # sections, intro, nav, command palette, etc.
├── content/                # all site content, written in Markdown
│   ├── about.md
│   ├── experiences/
│   ├── projects/
│   ├── techstack/
│   └── achievements/
├── lib/                    # content loader, dates, sound
└── public/
    ├── demos/<project>/    # "Sample use" demo for each project (index.html)
    └── images/
        ├── me.jpg          # profile photo
        ├── projects/<project>/   # cover + screenshots
        ├── tech/           # tech logos
        ├── gallery/        # gallery photos
        └── certs/          # certificate images
```

## Editing the content

Everything is driven by files, so the usual workflow is: add or edit a Markdown file, then save.

### Add a project

1. Create `content/projects/my-project.md`:

   ```md
   ---
   title: My Project
   description: One-line summary shown on the card.
   tags: [React, Node.js, MySQL]
   role: Full-stack developer
   year: "2026"
   status: Completed
   accent: "#22E6FF"        # card and project colour
   order: 7                 # lower number shows first
   cover: cover.svg
   demo: index.html         # optional: sample use
   github: https://github.com/your-username/my-project
   # live: https://my-project.example   # only if it really exists
   ---
   Describe the project here. Plain paragraphs and bullet lists work.
   ```

2. Put images in `public/images/projects/my-project/`. A file named `cover.*` becomes the card cover. Other images become screenshots, sorted by their number prefix (`1-...`, `2-...`).
   Covers display best at **1200×900** (4:3).
3. Optional demo: add `public/demos/my-project/index.html`.

### Other content

| What | Where |
| --- | --- |
| Bio, location, languages, details | `content/about.md` |
| Experience (organization with one or more positions) | `content/experiences/*.md` |
| Skill groups | `content/techstack/*.md` (the `items` list is matched to logos in `public/images/tech/`, e.g. `Node.js` to `nodejs.svg`) |
| Honors and awards | `content/achievements/*.md` |
| Gallery photos | drop images in `public/images/gallery/` |
| Social links | the `CHANNELS` list in `components/ContactSection.tsx` |
| Contact email | `EMAIL` in `components/ContactSection.tsx` |

## Deployment

The easiest free option is **[Vercel](https://vercel.com)**:

1. Push this repo to GitHub.
2. Import it on Vercel (the Next.js preset is detected automatically).
3. Add `NEXT_PUBLIC_WEB3FORMS_KEY` under **Settings → Environment Variables**.
4. Deploy. You get a free `your-name.vercel.app` address.

Cloudflare Pages and Netlify also work with some extra Next.js setup.

## Notes

- The project samples are simplified recreations with fake data, built only for demonstration.
- Demo accounts shown in the samples are fake and exist only inside the demos.

## Contact

- Email: [torreskirby5@gmail.com](mailto:torreskirby5@gmail.com)
- LinkedIn: [kirby-torres](https://www.linkedin.com/in/kirby-torres-323584393)
- GitHub: [@hxxmns](https://github.com/hxxmns)
- Instagram: [@asap_kirbits](https://www.instagram.com/asap_kirbits/)
- Facebook: [kirbits](https://www.facebook.com/kirbits)

---

<div align="center">

Built by **Kirby Torres** · Laguna, Philippines

</div>