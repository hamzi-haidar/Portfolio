# Hamzi Haidar · Portfolio

My personal portfolio: a one-page site in English and Arabic, with light and dark themes and a lot of motion.

**Live site:** https://portfolio-hamzi.vercel.app

## What's on the page

- **Hero:** intro, core skills and a few numbers, with a name you can break apart.
- **Journey:** how I went from teaching myself to code to teaching JavaScript and React. On desktop it's a pinned, scroll-driven timeline; on phones it's a swipe row.
- **Selected work:** case studies of The Wild Oasis (hotel dashboard and guest site) and the Recipe App (designed in Figma, PHP + MySQL API, React front end).
- **Skills and experience.**
- **Contact:** a short form that opens your email app, plus direct links.
- **Footer:** a small game hidden in the big letters.

The site also has:

- English and Arabic, with full right-to-left layout in Arabic.
- Light and dark themes.
- Smooth scrolling, parallax and text that animates in. When the system's "reduce motion" setting is on, these become simple fades or stop.
- Keyboard support and visible focus throughout.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Turbopack) and React 19
- TypeScript
- Tailwind CSS 4
- [Motion](https://motion.dev) for animation and [Lenis](https://lenis.darkroom.engineering) for smooth scrolling
- [next-intl](https://next-intl.dev) for English and Arabic routing and text
- [next-themes](https://github.com/pacocoursey/next-themes) for light and dark mode
- ESLint
- Hosted on [Vercel](https://vercel.com)

## Run it locally

You need Node.js 20.9 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. It picks your browser's language; English is at `/en` and Arabic at `/ar`.

| Command            | What it does                  |
| ------------------ | ----------------------------- |
| `npm run dev`      | Starts the development server |
| `npm run lint`     | Runs ESLint                   |
| `npx tsc --noEmit` | Type-checks the project       |
| `npm run build`    | Builds for production         |
| `npm run start`    | Serves the production build   |

No environment variables are needed.

## Project structure

```text
app/[locale]/        Page and layout for each language
components/
  sections/          One folder per page section (hero, journey, projects, ...)
  providers/         Theme, smooth scroll, cursor and other site-wide behaviour
  ui/                Shared building blocks (reveal, split text, lightbox, ...)
lib/                 Content data, hooks and helpers
messages/en, ar/     All text, one file per section and language
i18n/                Language routing and setup
public/              Project screenshots
```

## How changes ship

- `main` is the live site.
- Each change is made on its own branch (`feat/...`, `fix/...`, `docs/...`), and each branch gets a Vercel preview link.
- A change reaches `main` only through a pull request, after the preview has been checked. `main` is protected on GitHub.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org).
