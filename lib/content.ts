// Language-neutral portfolio data. Translated text lives in messages/<locale>/<section>.json,
// keyed by the `id` of each item below.

const GITHUB = "https://github.com/hamzi-haidar";

export const links = {
  github: GITHUB,
  linkedin: "https://www.linkedin.com/in/hamzi-haidar-ab99b827b/",
  email: "hamzihaider@gmail.com",
} as const;

export type ProjectImage = {
  src: string;
  width: number;
  height: number;
};

export type JourneyItem = {
  id: string;
  year: number;
  tags: string[];
  repo?: string;
  live?: string;
  /** Screens shown in the card deck, best first. */
  images: ProjectImage[];
};

const shot = (file: string, width: number, height: number): ProjectImage => ({
  src: `/images/projects/${file}`,
  width,
  height,
});

const recipeAppScreens = [
  shot("recipe-app-feed.jpg", 1440, 900),
  shot("recipe-app-details.jpg", 1440, 900),
  shot("recipe-app-home.jpg", 1440, 900),
  shot("recipe-app-login.jpg", 1440, 900),
];

const wildOasisScreens = [
  shot("wild-oasis-dashboard.jpg", 1600, 761),
  shot("wild-oasis-bookings.jpg", 1119, 797),
  shot("wild-oasis-cabins.jpg", 1440, 954),
];

// Oldest first, ending with this site. Only projects with a screenshot that holds up;
// everything else is one click away through `allReposUrl`.
export const journey: JourneyItem[] = [
  {
    id: "omnifood",
    year: 2023,
    tags: ["HTML", "CSS", "Responsive"],
    repo: `${GITHUB}/Omnifood`,
    images: [shot("omnifood.jpg", 1440, 800), shot("omnifood-2.jpg", 1440, 900), shot("omnifood-3.jpg", 1440, 900)],
  },
  {
    id: "mapty",
    year: 2023,
    tags: ["OOP", "Geolocation", "Leaflet"],
    repo: `${GITHUB}/Mapty`,
    images: [shot("mapty.jpg", 1440, 881)],
  },
  {
    id: "worldwise",
    year: 2024,
    tags: ["React Router", "Context API", "Leaflet"],
    repo: `${GITHUB}/world-wise`,
    images: [shot("worldwise-app.jpg", 1440, 881), shot("worldwise-city.jpg", 1440, 881), shot("worldwise.jpg", 1440, 659)],
  },
  {
    id: "recipeApp",
    year: 2024,
    tags: ["Figma", "PHP + MySQL", "React", "Framer Motion"],
    repo: `${GITHUB}/recipe-app-fullstack`,
    images: recipeAppScreens,
  },
  {
    id: "wildOasis",
    year: 2024,
    tags: ["React Query", "Supabase", "Next.js"],
    repo: `${GITHUB}/wild-oasis`,
    images: wildOasisScreens,
  },
  {
    id: "portfolio",
    year: 2026,
    tags: ["Next.js", "TypeScript", "Motion", "AI"],
    repo: `${GITHUB}/Portfolio`,
    images: [shot("portfolio.jpg", 1440, 900)],
  },
];

/** Where the journey ends: every repo, including the ones not shown above. */
export const allReposUrl = `${GITHUB}?tab=repositories`;

export type FeaturedProject = {
  id: string;
  stack: string[];
  repos: { label: string; href: string }[];
  images: ProjectImage[];
};

export const featured: FeaturedProject[] = [
  {
    id: "wildOasis",
    stack: ["React", "React Query", "Supabase", "Next.js", "Recharts", "styled-components"],
    repos: [
      { label: "Dashboard", href: `${GITHUB}/wild-oasis` },
      { label: "Website", href: `${GITHUB}/the-wild-oasis-website` },
      { label: "Backend", href: `${GITHUB}/the-wild-oasis-backend` },
    ],
    images: wildOasisScreens,
  },
  {
    id: "recipeApp",
    stack: ["Figma", "PHP", "MySQL", "React", "Tailwind CSS", "TanStack Query", "Framer Motion"],
    repos: [{ label: "Repository", href: `${GITHUB}/recipe-app-fullstack` }],
    images: recipeAppScreens,
  },
];

export type Job = { id: string; start: string; end: string };

// Newest first. Dates are ISO months; format them per locale in the UI.
export const jobs: Job[] = [
  { id: "objectia", start: "2025-01", end: "2026-01" },
  { id: "brainkets", start: "2025-01", end: "2025-02" },
  { id: "violet", start: "2024-08", end: "2025-02" },
];

/** The year I wrote my first line of code. */
export const codingSince = 2023;

// Grouped skills; group titles are translated in messages/<locale>/skills.json under `groups`.
export const skillGroups = [
  {
    id: "frontend",
    items: [
      "JavaScript",
      "TypeScript",
      "React",
      "Next.js",
      "Redux",
      "TanStack Query",
      "React Router",
      "React Hook Form",
      "HTML",
      "CSS",
    ],
  },
  {
    id: "ui",
    items: [
      "Tailwind CSS",
      "Sass",
      "Motion",
      "Bootstrap",
      "styled-components",
      "Ant Design",
      "PrimeReact",
      "Headless UI",
      "Recharts",
      "Leaflet",
      "dnd kit",
    ],
  },
  {
    id: "backend",
    items: ["Node.js", "Express", "PHP", "Laravel", "MySQL", "MongoDB", "Supabase", "REST APIs", "Python"],
  },
  {
    id: "tools",
    items: [
      "Git & GitHub",
      "VS Code",
      "Chrome DevTools",
      "npm",
      "Vite",
      "Docker",
      "Vercel",
      "Postman",
      "Figma",
      "Claude Code",
      "AI agents & MCP",
    ],
  },
] as const;

export const stats = [
  { id: "repos", value: 26 },
  { id: "monthsTeaching", value: 18 },
  // Counted from the skills list, so it stays true as skills are added.
  { id: "technologies", value: skillGroups.reduce((sum, group) => sum + group.items.length, 0) },
] as const;
