# Minie’s little world

A React portfolio built with Vite. Home, Projects, Photo, and About share a Header component. The Feeling In Between case study uses Tailwind CSS, Astryx interview prompts, and Motion for its introductory transition.

## Setup

Use Node.js 24 and pnpm 11.25.0. Node.js includes npm. To check your tools, run each command individually.

```sh
node --version
npm --version
pnpm --version
```

From the project folder, install the dependencies listed in `package.json` using the versions recorded in `pnpm-lock.yaml`.

```sh
pnpm install --frozen-lockfile
```

## Local development

Start Vite and open the local URL it prints in Terminal.

```sh
pnpm dev
```

Keep the server running while editing. Vite processes JSX and updates the browser as files change. View the site through its local HTTP address. Opening an HTML file directly with a `file://` URL cannot render these React pages.

## Production build

Build the site into `dist/`.

```sh
pnpm build
```

Preview that build locally, then open the address printed in Terminal.

```sh
pnpm preview
```

Static hosting publishes the contents of `dist/`. The site has five HTML entry points, configured in `vite.config.js`.

## Files

| Page               | HTML entry point          | React entry point |
| ------------------ | ------------------------- | ----------------- |
| Home               | `index.html`              | `homepage.jsx`    |
| Projects           | `work.html`               | `projects.jsx`    |
| Photo              | `photo.html`              | `photo.jsx`       |
| About              | `about.html`              | `about.jsx`       |
| Feeling In Between | `feeling_in_between.html` | `case-study.jsx`  |

Each HTML entry point provides metadata and an element where React renders the page.

- `components/Header.jsx` provides shared navigation for Home, Projects, Photo, and About. Its `currentPage` prop identifies the active link. The case study has a dedicated sticky header with chapter navigation.
- `site.css` and `theme.css` provide shared styles for the four main pages. Each page also has its own CSS file. The case study imports `case-study.css` and uses Tailwind.
- `public/theme.js` restores the saved theme, handles theme buttons, and announces changes through the `minie-theme-change` browser event.
- `assets/` contains images imported by React. The original homepage landscape artwork remains available in `assets/landscape/`.
- `garden-scene.js` creates the homepage’s original 3D garden directly with WebGL. Scrolling gently turns the view; the pavilion, flowering tree, and moon gate link to Projects, About, and Gallery. Native text links also provide keyboard navigation and remain available if WebGL is unavailable. The motion control pauses the view, and the scene respects reduced-motion preferences.
- `woodland-reference.png` and `homepage-reference.png` are design references.

## Code checks

Prettier keeps indentation, spacing, and quotation marks consistent. ESLint catches JavaScript mistakes, React Hook misuse, and missing or duplicate keys in lists.

| Command             | Purpose                                                         |
| ------------------- | --------------------------------------------------------------- |
| `pnpm format`       | Format supported source and documentation files.                |
| `pnpm format:check` | Check formatting without editing files.                         |
| `pnpm lint`         | Check JavaScript and JSX for coding errors.                     |
| `pnpm check`        | Run lint, formatting checks, and the production build in order. |

Before committing, run `pnpm format`, review the changes, and then run `pnpm check`. Fix any reported errors before saving the checkpoint.

## Homepage design references

The homepage keeps the existing ivory, ink, seal red, serif typography, and Chinese garden theme, reinterpreted as small stone and ceramic objects. Original geometry is generated locally; no reference site's models or artwork are reused.

| Reference                                                   | Idea informing the homepage                                                      |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [Bruno Simon](https://bruno-simon.com/)                     | Treat the scene itself as navigation, with objects leading to portfolio content. |
| [Digital Garden by Alicia](https://digitalgarden.si/about/) | Use a quiet botanical setting, muted plant colors, and day/night variations.     |
| [Immersive Garden](https://immersive-g.com/)                | Bring a sculptural, tactile quality to an editorial layout.                      |

The implementation uses native scrolling, projected HTML links, a capped rendering resolution, and redraws only when the view or theme changes. No 3D library or remote model download is required.

The formatting and lint configurations exclude generated output and local package caches. Prettier also skips the pnpm lockfile, which pnpm maintains. TypeScript is installed as a dependency of the React lint tooling; the site source uses JavaScript and JSX.

## Version control

Review changes, stage the files for a focused checkpoint, and commit with a description of the change.

```sh
 git status
 git diff
 git add path/to/changed-file
 git diff --staged
 git commit -m "Describe the change"
 git push
```

Replace `path/to/changed-file` with the files you want to include. Press `q` to exit Git’s diff viewer. `git --no-pager diff` prints the diff directly in Terminal.

The `.gitignore` excludes installed packages, local pnpm caches, generated builds, temporary output, and macOS metadata. Commit source files, required assets, and the pnpm lockfile so another checkout can reproduce the project.
