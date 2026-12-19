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
  image?: ProjectImage;
};

// "Then → Now": oldest first, ending with this site.
export const journey: JourneyItem[] = [
  { id: "omnifood", year: 2023, tags: ["HTML", "CSS", "JavaScript"], repo: `${GITHUB}/Omnifood` },
  { id: "mapty", year: 2023, tags: ["Vanilla JS", "OOP", "Leaflet"], repo: `${GITHUB}/Mapty` },
  {
    id: "usepopcorn",
    year: 2024,
    tags: ["React", "Custom hooks", "REST API"],
    repo: `${GITHUB}/usepopcorn`,
    image: { src: "/images/projects/usepopcorn.jpg", width: 1600, height: 736 },
  },
  {
    id: "worldwise",
    year: 2024,
    tags: ["React Router", "Context API", "Leaflet"],
    repo: `${GITHUB}/world-wise`,
    image: { src: "/images/projects/worldwise.jpg", width: 1600, height: 732 },
  },
  {
    id: "fastReactPizza",
    year: 2024,
    tags: ["Redux Toolkit", "React Router", "Tailwind CSS"],
    repo: `${GITHUB}/Fast-React-Pizza`,
    image: { src: "/images/projects/fast-react-pizza.jpg", width: 1600, height: 749 },
  },
  { id: "fireboy", year: 2024, tags: ["JavaScript", "Team project", "SE Factory"] },
  {
    id: "wildOasis",
    year: 2024,
    tags: ["React Query", "Supabase", "Next.js"],
    repo: `${GITHUB}/wild-oasis`,
    image: { src: "/images/projects/wild-oasis-dashboard.jpg", width: 1600, height: 761 },
  },
  {
    id: "recipeApp",
    year: 2025,
    tags: ["Figma", "PHP + MySQL", "React", "Framer Motion"],
    repo: `${GITHUB}/recipe-app-fullstack`,
    image: { src: "/images/projects/recipe-app-collage.jpg", width: 1600, height: 733 },
  },
  { id: "portfolio", year: 2026, tags: ["Next.js", "TypeScript", "Motion", "AI"], repo: `${GITHUB}/Portfolio` },
];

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
    images: [
      { src: "/images/projects/wild-oasis-dashboard.jpg", width: 1600, height: 761 },
      { src: "/images/projects/wild-oasis-bookings.jpg", width: 1119, height: 797 },
    ],
  },
  {
    id: "recipeApp",
    stack: ["Figma", "PHP", "MySQL", "React", "Tailwind CSS", "TanStack Query", "Framer Motion"],
    repos: [{ label: "Repository", href: `${GITHUB}/recipe-app-fullstack` }],
    images: [{ src: "/images/projects/recipe-app-collage.jpg", width: 1600, height: 733 }],
  },
];

export type Job = { id: string; start: string; end: string };

// Newest first. Dates are ISO months; format them per locale in the UI.
export const jobs: Job[] = [
  { id: "objectia", start: "2025-01", end: "2026-01" },
  { id: "brainkets", start: "2025-01", end: "2025-02" },
  { id: "violet", start: "2024-08", end: "2025-02" },
];

export const skills = {
  then: ["HTML", "CSS", "JavaScript", "Bootstrap", "Git", "Figma"],
  now: [
    "React",
    "Next.js",
    "TypeScript",
    "Tailwind CSS",
    "Motion",
    "TanStack Query",
    "Redux",
    "Supabase",
    "Laravel",
    "PHP",
    "Python",
    "Figma",
    "Claude & AI",
  ],
} as const;

export const stats = [
  { id: "repos", value: 26 },
  { id: "monthsTeaching", value: 18 },
  { id: "projects", value: journey.length },
] as const;
