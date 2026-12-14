import { createRoot } from 'react-dom/client';
import Header from './components/Header.jsx';

export function mountHotel() {
  const header = createRoot(document.getElementById('case-site-header'));
  header.render(<Header currentPage="projects" as="div" />);
  const controller = new AbortController();
  const { signal } = controller;

  const dialog = document.querySelector('.lightbox');
  const expanded = dialog.querySelector('img');
  let returnFocus;
  document.querySelectorAll('[data-enlarge]').forEach((button) =>
    button.addEventListener('click', () => {
      const source = button.querySelector('img');
      returnFocus = button;
      expanded.src = source.src;
      expanded.alt = source.alt;
      dialog.querySelector('.lightbox-caption').textContent = source.alt;
      dialog.showModal();
    }),
  );
  dialog
    .querySelector('.close-lightbox')
    .addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
        dialog.close();
    }
  });
  dialog.addEventListener('close', () => returnFocus?.focus());
  const saved = new Map();
  const browseTab = document.getElementById('browse-tab'),
    savedTab = document.getElementById('saved-tab');
  const browsePanel = document.getElementById('browse-panel'),
    savedPanel = document.getElementById('saved-panel');
  const live = document.querySelector('.demo-feedback');
  function switchTab(tab) {
    const browse = tab === browseTab;
    browseTab.setAttribute('aria-selected', String(browse));
    savedTab.setAttribute('aria-selected', String(!browse));
    browseTab.tabIndex = browse ? 0 : -1;
    savedTab.tabIndex = browse ? -1 : 0;
    browsePanel.classList.toggle('hide', !browse);
    savedPanel.classList.toggle('hide', browse);
  }
  [browseTab, savedTab].forEach((tab) => {
    tab.addEventListener('click', () => switchTab(tab));
    tab.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        const next = tab === browseTab ? savedTab : browseTab;
        switchTab(next);
        next.focus();
      }
      if (event.key === 'Home') {
        event.preventDefault();
        switchTab(browseTab);
        browseTab.focus();
      }
      if (event.key === 'End') {
        event.preventDefault();
        switchTab(savedTab);
        savedTab.focus();
      }
    });
  });
  function renderSaved() {
    document.querySelector('.saved-count').textContent = String(saved.size);
    const list = document.querySelector('.saved-list');
    list.replaceChildren();
    document
      .querySelector('.empty-state')
      .classList.toggle('hide', saved.size > 0);
    for (const [name, region] of saved) {
      const card = document.createElement('article');
      card.className = 'hotel-card';
      const text = document.createElement('div'),
        title = document.createElement('h4'),
        subtitle = document.createElement('p'),
        button = document.createElement('button');
      title.textContent = name;
      subtitle.textContent = region + ' · Saved destination';
      text.append(title, subtitle);
      button.type = 'button';
      button.className = 'save-button';
      button.textContent = 'Remove';
      button.setAttribute(
        'aria-label',
        'Remove ' + name + ' from saved hotels',
      );
      button.addEventListener('click', () => toggleSave(name, region, true));
      card.append(text, button);
      list.append(card);
    }
    document.querySelectorAll('[data-save]').forEach((button) => {
      const active = saved.has(button.dataset.save);
      button.setAttribute('aria-pressed', String(active));
      button.textContent = active ? 'Saved' : 'Save';
      button.setAttribute(
        'aria-label',
        (active ? 'Unsave ' : 'Save ') + button.dataset.save,
      );
    });
  }
  function toggleSave(name, region, fromSaved = false) {
    const wasSaved = saved.has(name);
    if (wasSaved) saved.delete(name);
    else saved.set(name, region);
    renderSaved();
    live.textContent =
      name +
      (wasSaved
        ? ' removed from saved hotels.'
        : ' added to saved hotels. Open Saved hotels to revisit it.');
    if (fromSaved) {
      const next = document.querySelector('.saved-list button');
      if (next) next.focus();
      else savedTab.focus();
    }
  }
  document
    .querySelectorAll('[data-save]')
    .forEach((button) =>
      button.addEventListener('click', () =>
        toggleSave(button.dataset.save, button.dataset.region),
      ),
    );

  const closeButton = document.querySelector('.close-lightbox');
  closeButton.textContent = 'Close';

  const chapterIds = ['overview', 'approach', 'findings', 'reflection'];
  const chapterLinks = [
    ...document.querySelectorAll('nav[aria-label="Case study sections"] a'),
  ];
  const navigation = document.querySelector('#root > header');
  let chapterFrame = 0;
  function updateChapter() {
    const limit = navigation.getBoundingClientRect().bottom + 20;
    let active = null;
    for (const id of chapterIds) {
      const section = document.getElementById(id);
      if (section.getBoundingClientRect().top <= limit) active = id;
    }
    for (const link of chapterLinks) {
      if (link.hash === '#' + active)
        link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  window.addEventListener(
    'scroll',
    () => {
      if (chapterFrame) return;
      chapterFrame = requestAnimationFrame(() => {
        updateChapter();
        chapterFrame = 0;
      });
    },
    { passive: true, signal },
  );
  window.addEventListener('hashchange', updateChapter, { signal });
  window.addEventListener('resize', updateChapter, { signal });
  updateChapter();
  document.querySelectorAll('a[href^="#reference-"]').forEach((link) =>
    link.addEventListener('click', () => {
      document.querySelectorAll('.hci-details').forEach((details) => {
        if (details.querySelector(link.getAttribute('href')))
          details.open = true;
      });
    }),
  );

  return () => {
    controller.abort();
    cancelAnimationFrame(chapterFrame);
    header.unmount();
  };
}
