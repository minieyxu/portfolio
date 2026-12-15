import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import MountainScene from './components/MountainScene.jsx';
import './site.css';
import './projects.css';
import './photo.css';
import './about.css';

const home = () => import('./mountain-mockup.jsx');
const routes = {
  'index.html': home,
  'mountain-mockup.html': home,
  'work.html': () => import('./projects.jsx'),
  'about.html': () => import('./about.jsx'),
  'photo.html': () => import('./photo.jsx'),
  'feeling_in_between.html': () => import('./case-study.jsx'),
  'finding-a-hotel.html': () => import('./hotel-header.jsx'),
};
const root = document.getElementById('root');
const scene = createRoot(document.getElementById('mountain-background'));
const directory = new URL('.', location.href);
function pageName(url) {
  const path = url.pathname.split('/').pop() || 'index.html';
  return Object.hasOwn(routes, path + '.html') ? path + '.html' : path;
}
let active;
let dispose;
let request = 0;
let projectExit;

// The HTML entries remain directly addressable. Reuse their metadata and
// the static hotel exhibits without replacing the document or WebGL canvas.
const entries = new Map();
function remember(name, doc) {
  const entry = {
    title: doc.title,
    description: doc.querySelector('meta[name="description"]').content,
    bodyClass: doc.body.className,
    bodyId: doc.body.id,
    rootClass: doc.getElementById('root').className,
  };
  if (name === 'finding-a-hotel.html') {
    entry.styles = doc.getElementById('hotel-styles').cloneNode(true);
    entry.content = doc.getElementById('root').cloneNode(true);
  }
  entries.set(name, entry);
  return entry;
}

const pending = new Map();
function entryFor(name) {
  if (entries.has(name)) return entries.get(name);
  if (!pending.has(name)) {
    pending.set(
      name,
      fetchEntry(name).finally(() => pending.delete(name)),
    );
  }
  return pending.get(name);
}

async function fetchEntry(name) {
  const response = await fetch(new URL(name, directory));
  if (!response.ok) throw new Error('Could not load ' + name);
  return remember(
    name,
    new DOMParser().parseFromString(await response.text(), 'text/html'),
  );
}

const projectPages = ['feeling_in_between.html', 'finding-a-hotel.html'];
const warmed = new Set();
let scheduled = false;
function warmNavigation() {
  if (scheduled || navigator.connection?.saveData) return;
  scheduled = true;
  const warm = () => {
    scheduled = false;
    const onHome = routes[active] === home;
    if (!onHome && active !== 'work.html') return;
    const pages = onHome
      ? ['photo.html', 'about.html', 'work.html', ...projectPages]
      : projectPages;
    for (const name of pages) {
      if (warmed.has(name)) continue;
      warmed.add(name);
      // Clicks can reuse both the pending HTML request and the module import.
      void Promise.all([entryFor(name), routes[name]()])
        .then(([, module]) =>
          Promise.allSettled(
            (module.previewImages ?? []).map((src) => {
              const image = new Image();
              image.fetchPriority = 'low';
              image.src = src;
              return image.decode();
            }),
          ),
        )
        .catch(() => warmed.delete(name));
    }
    if (!onHome) return;
    void document.fonts.load('400 20px "Long Cang"', '中国徐妍翎').catch(() => {});
    void document.fonts.load('400 20px "Nothing You Could Do"').catch(() => {});
  };
  const schedule = () => {
    if (window.requestIdleCallback)
      window.requestIdleCallback(warm, { timeout: 1200 });
    else setTimeout(warm, 100);
  };
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
}

async function navigate(url, push = false) {
  const token = ++request;
  projectExit?.cancel();
  projectExit = undefined;
  const name = pageName(url);
  if (name === active && !push) return;
  const [entry, module] = await Promise.all([entryFor(name), routes[name]()]);
  if (token !== request) return;
  const enteringProject =
    active === 'work.html' &&
    projectPages.includes(name) &&
    !url.hash &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (enteringProject) {
    // Keep the current page visible until the destination is available.
    const grid = root.querySelector('.projects-page');
    projectExit = grid.animate(
      { opacity: [getComputedStyle(grid).opacity, 0] },
      { duration: 130, easing: 'ease-in', fill: 'forwards' },
    );
    await projectExit.finished.catch(() => {});
    if (token !== request) return;
    projectExit = undefined;
  }
  if (push && url.href !== location.href) history.pushState(null, '', url);
  if (active !== name) {
    const initial = !active;
    dispose?.();
    active = name;
    if (routes[name] === home || name === 'work.html') warmNavigation();
    document.title = entry.title;
    document.querySelector('meta[name="description"]').content =
      entry.description;
    document.body.className = entry.bodyClass;
    document.body.id = entry.bodyId;
    root.className = entry.rootClass;
    root.toggleAttribute('data-project-entry', enteringProject);
    scene.render(
      <MountainScene
        title={module.RidgeTitle}
        fallbackTitle={module.RidgeTitle ? 'minie xu' : undefined}
      />,
    );
    if (module.mountHotel) {
      if (!initial) {
        document.head.append(entry.styles);
        root.replaceChildren(...entry.content.cloneNode(true).childNodes);
      }
      let cleanup;
      flushSync(() => {
        cleanup = module.mountHotel();
      });
      dispose = () => {
        cleanup();
        document.getElementById('hotel-styles').remove();
        root.replaceChildren();
      };
    } else {
      const page = createRoot(root);
      const Page = module.default;
      flushSync(() => page.render(<Page />));
      dispose = () => page.unmount();
    }
  }
  if (push) window.scrollTo(0, 0);
  if (url.hash) document.getElementById(url.hash.slice(1))?.scrollIntoView();
}

remember(pageName(location), document);
navigate(new URL(location.href));

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (
    !link ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    link.target ||
    link.hasAttribute('download')
  )
    return;
  const url = new URL(link.href);
  if (
    url.origin !== location.origin ||
    new URL('.', url).href !== directory.href ||
    !Object.hasOwn(routes, pageName(url))
  )
    return;
  if (url.pathname === location.pathname && url.hash) return;
  event.preventDefault();
  navigate(url, true).catch(() => location.assign(url.href));
});
window.addEventListener('popstate', () => {
  navigate(new URL(location.href)).catch(() => location.reload());
});
