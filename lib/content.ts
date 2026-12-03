import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { durationLabel, fmtYM, isPresent, nowYM, parseYM, ymKey } from "./dates";

const ROOT = process.cwd();
const IMG = /\.(png|jpe?g|webp|avif|gif|svg)$/i;

export type ImageItem = { src: string; label: string };
export type Project = {
  slug: string; title: string; description: string; tags: string[]; body: string;
  role?: string; year?: string; status?: string; device?: string;
  live?: string; github?: string; demo?: string; video?: string;
  cover?: string; thumbnail?: string; accent?: string; images: ImageItem[];
};
export type Position = { title: string; label: string; duration: string; startKey: number; endKey: number; current: boolean; body?: string };
export type Experience = {
  slug: string; organization: string; category: string; location?: string; tags: string[]; body: string;
  label: string; duration: string; startKey: number; endKey: number; current: boolean;
  positions: Position[]; images: ImageItem[];
};

function readMarkdown(dir: string) {
  const abs = path.join(ROOT, "content", dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs).filter((f) => f.endsWith(".md")).map((file) => {
    const { data, content } = matter(fs.readFileSync(path.join(abs, file), "utf8"));
    return { slug: file.replace(/\.md$/, ""), data, body: content.trim() };
  });
}
const str = (v: unknown, d = "") => (v == null ? d : String(v));
const list = (v: unknown) => (Array.isArray(v) ? v.map(String) : v ? str(v).split(",").map((s) => s.trim()).filter(Boolean) : []);
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const prettyLabel = (f: string) => f.replace(IMG, "").replace(/^\d+[-_.\s]*/, "").replace(/[-_]+/g, " ").trim();

/** Images inside public/<rel> (e.g. "images/projects/my-app"), sorted 1-, 2-, 3-... */
function folderImages(rel: string): { file: string; src: string; label: string }[] {
  const abs = path.join(ROOT, "public", rel);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs).filter((f) => IMG.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((f) => ({ file: f, src: `/${rel}/${encodeURIComponent(f)}`, label: prettyLabel(f) || f }));
}
const resolveAsset = (v: string | undefined, rel: string) => (!v ? undefined : /^(https?:)?\/\//.test(v) || v.startsWith("/") ? v : `/${rel}/${encodeURIComponent(v)}`);

/* ───────────── Projects ───────────── */
export function getProjects(): Project[] {
  return readMarkdown("projects").map(({ slug, data, body }) => {
    const dir = `images/projects/${slug}`;
    const all = folderImages(dir);
    const coverFile = all.find((i) => /^cover\./i.test(i.file));
    const shots = all.filter((i) => i !== coverFile).map(({ src, label }) => ({ src, label }));
    const cover = resolveAsset(data.cover ? str(data.cover) : undefined, dir) ?? coverFile?.src ?? (data.thumbnail ? str(data.thumbnail) : undefined) ?? shots[0]?.src;
    return {
      slug, body, title: str(data.title, slug), description: str(data.description), tags: list(data.tags),
      role: data.role ? str(data.role) : undefined, year: data.year ? str(data.year) : undefined, status: data.status ? str(data.status) : undefined,
      device: data.device ? str(data.device) : undefined, live: data.live ? str(data.live) : undefined, github: data.github ? str(data.github) : undefined,
      demo: resolveAsset(data.demo ? str(data.demo) : undefined, `demos/${slug}`),
      video: resolveAsset(data.video ? str(data.video) : undefined, `videos/${slug}`),
      cover, thumbnail: cover, accent: data.accent ? str(data.accent) : undefined, images: shots,
      _order: Number(data.order ?? 99),
    } as Project & { _order: number };
  }).sort((a, b) => (a as any)._order - (b as any)._order || (b.year ?? "").localeCompare(a.year ?? "") || a.title.localeCompare(b.title))
    .map(({ ...p }) => { delete (p as any)._order; return p; });
}

/* ───────────── Experiences ───────────── */
function makePosition(title: string, startRaw: unknown, endRaw: unknown, opts: { current?: boolean; label?: string; body?: string } = {}): Position {
  const s = parseYM(startRaw), now = nowYM();
  const present = !!opts.current || (endRaw != null && isPresent(endRaw)) || ((endRaw == null || endRaw === "") && !!s);
  const e = present ? now : parseYM(endRaw) ?? s ?? now;
  const startKey = s ? ymKey(s) : ymKey(e), endKey = Math.max(startKey, ymKey(e));
  const label = opts.label ?? (!s ? "" : present ? `${fmtYM(s)} - Present` : ymKey(s) === ymKey(e) ? fmtYM(s) : `${fmtYM(s)} - ${fmtYM(e)}`);
  return { title, label, startKey, endKey, current: present, duration: s ? durationLabel(startKey, endKey) : "", body: opts.body || undefined };
}

/** "Oct 2026 - Present", "Aug 2026 - Oct 2026", "2024 - 2026", "Mar 2026" */
function fromDatesString(title: string, dates: string, yearFallback: string, body: string): Position {
  const parts = dates.split(/\s+(?:-|–|—|to)\s+/i).map((x) => x.trim()).filter(Boolean);
  const start = parts[0] || yearFallback;
  const hasDash = /\s(?:-|–|—|to)(?:\s|$)/i.test(dates);
  const end = parts[1] ?? (/present/i.test(dates) ? "present" : hasDash ? "present" : undefined);
  const p = makePosition(title, start, end ?? start, { body });
  // A lone "Mar 2026" means that single month, not "still going".
  if (!end) { const s = parseYM(start); if (s) { p.current = false; p.endKey = p.startKey = ymKey(s); p.label = fmtYM(s); p.duration = durationLabel(p.startKey, p.endKey); } }
  if (!p.label || parts.some((x) => /^\d{4}$/.test(x))) p.label = dates.trim();   // year-only ranges keep the original text ("2024 - 2026")
  return p;
}

function finish(slug: string, organization: string, category: string, location: string | undefined, tags: string[], body: string, positions: Position[]): Experience {
  positions.sort((a, b) => b.startKey - a.startKey);              // newest position first (stable for ties)
  const startKey = Math.min(...positions.map((p) => p.startKey)), endKey = Math.max(...positions.map((p) => p.endKey));
  const current = positions.some((p) => p.current);
  const first = positions.reduce((m, p) => (p.startKey < m.startKey ? p : m), positions[0]);
  const last = positions.reduce((m, p) => (p.endKey > m.endKey ? p : m), positions[0]);
  const startTxt = first.label.split(" - ")[0], endTxt = current ? "Present" : last.label.split(" - ").pop()!;
  const label = startTxt === endTxt ? startTxt : `${startTxt} - ${endTxt}`;
  const imgs = [...folderImages(`images/experiences/${slug}`), ...folderImages(`images/experiences/${slugify(organization)}`)];
  const seen = new Set<string>();
  const images = imgs.filter((i) => !seen.has(i.src) && seen.add(i.src)).map(({ src, label }) => ({ src, label }));
  return { slug, organization, category, location, tags, body, label, duration: durationLabel(startKey, endKey), startKey, endKey, current, positions, images };
}

export function getExperiences(): Experience[] {
  const out: Experience[] = [];
  const legacy = new Map<string, { slug: string; category: string; positions: Position[] }>();

  for (const { slug, data, body } of readMarkdown("experiences")) {
    const organization = str(data.organization, "Independent");
    if (Array.isArray(data.positions) && data.positions.length) {
      // NEW format: one file = one organization with several positions
      const positions = data.positions.map((p: Record<string, unknown>) =>
        makePosition(str(p.title, "Member"), p.start ?? data.start, p.end ?? (p.current ? "present" : undefined), { current: p.current === true, body: p.description ? str(p.description) : undefined }));
      out.push(finish(slug, organization, str(data.category, "Experience"), data.location ? str(data.location) : undefined, list(data.tags), body, positions));
    } else {
      // OLD format: one file = one position; files with the same organization are grouped automatically
      const pos = fromDatesString(str(data.title, slug), str(data.dates), str(data.year), body);
      const g = legacy.get(organization) ?? { slug, category: str(data.category, "Experience"), positions: [] };
      g.positions.push(pos); legacy.set(organization, g);
    }
  }
  legacy.forEach((g, organization) => out.push(finish(g.slug, organization, g.category, undefined, [], "", g.positions)));

  const latest = (e: Experience) => Math.max(...e.positions.map((p) => p.startKey));
  return out.sort((a, b) => latest(b) - latest(a) || Number(b.current) - Number(a.current) || b.endKey - a.endKey);
}

/* ───────────── Images (certificates / gallery) ───────────── */
export function getImages(sub: "certs" | "gallery"): ImageItem[] {
  const abs = path.join(ROOT, "public", "images", sub);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs).filter((f) => IMG.test(f)).sort().map((f) => ({
    src: `/images/${sub}/${encodeURIComponent(f)}`,
    label: f.replace(IMG, "").replace(/[-_]+/g, " "),
  }));
}

/* ───────────── Achievements ───────────── */
export type Achievement = { slug: string; title: string; issuer: string; year: string; honor: string; body: string };

export function getAchievements(): Achievement[] {
  let rows = readMarkdown("achievements");
  if (rows.length === 0) rows = readMarkdown(".").filter((r) => r.data.honor);   // tolerate files left in /content
  return rows.map(({ slug, data, body }) => ({
    slug, body, title: str(data.title, slug), issuer: str(data.issuer), year: str(data.year), honor: str(data.honor),
  })).sort((a, b) => b.year.localeCompare(a.year));
}

/* ───────────── Tech stack ───────────── */
export type TechGroup = { slug: string; title: string; icon: string; items: string[]; order: number; logos?: Record<string, string> };

/** "Node.js" -> /images/tech/nodejs.svg  (drop your own svg/png/webp named like that into public/images/tech to add more) */
const LOGO_ALIAS: Record<string, string> = { html: "html5", css: "css3", "c++": "cplusplus", "c#": "csharp", "intellij idea": "intellij", "visual studio code": "vscode", "amazon web services": "aws", postgres: "postgresql", vue: "vuejs", "vue.js": "vuejs", "express.js": "express", "adobe photoshop": "photoshop", "adobe illustrator": "illustrator", "adobe premiere pro": "premierepro", word: "microsoftword", excel: "microsoftexcel", powerpoint: "microsoftpowerpoint", "ms office": "microsoftoffice", ".net": "dotnet" };
function logoFor(name: string): string | undefined {
  const n = name.trim().toLowerCase(), key = LOGO_ALIAS[n] ?? n.replace(/[^a-z0-9]/g, "");
  for (const ext of ["svg", "png", "webp", "jpg"]) if (key && fs.existsSync(path.join(ROOT, "public", "images", "tech", `${key}.${ext}`))) return `/images/tech/${key}.${ext}`;
  return undefined;
}

export function getTechStack(): TechGroup[] {
  let rows = readMarkdown("techstack");
  if (rows.length === 0) rows = readMarkdown(".").filter((r) => r.data.items);   // tolerate files left in /content
  return rows.map(({ slug, data }) => ({
    slug, title: str(data.title, slug), icon: str(data.icon, "layers"), order: Number(data.order ?? 99),
    items: list(data.items), logos: Object.fromEntries(list(data.items).flatMap((t) => { const l = logoFor(t); return l ? [[t, l]] : []; })),
  })).sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

/* ───────────── About ───────────── */
export type About = { name: string; headline: string; location: string; timezone: string; photo?: string; languages: string[]; details: { label: string; value: string }[]; body: string };

export function getAbout(): About | null {
  const file = path.join(ROOT, "content", "about.md");
  if (!fs.existsSync(file)) return null;
  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  return {
    name: str(data.name), headline: str(data.headline), location: str(data.location), timezone: str(data.timezone),
    photo: data.photo ? str(data.photo) : undefined, languages: list(data.languages), body: content.trim(),
    details: Array.isArray(data.details) ? data.details.map((d: { label?: unknown; value?: unknown }) => ({ label: str(d?.label), value: str(d?.value) })) : [],
  };
}
