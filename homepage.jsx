import ReadyPage from './components/ReadyPage.jsx';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Header from './components/Header.jsx';
import seal from './assets/seal.png';
import { createGarden } from './garden-scene.js';

const destinations = [
  {
    id: 'projects',
    number: '01',
    name: 'the pavilion',
    label: 'Selected projects',
    href: 'work.html',
  },
  {
    id: 'about',
    number: '02',
    name: 'the flowering tree',
    label: 'A little about me',
    href: 'about.html',
  },
  {
    id: 'gallery',
    number: '03',
    name: 'the moon gate',
    label: 'Through my lens',
    href: 'photo.html',
  },
];

const nameTiles = [
  { letter: 'M', tilt: -9, lift: 2 },
  { letter: 'I', tilt: 5, lift: -3 },
  { letter: 'N', tilt: -4, lift: 1 },
  { letter: 'I', tilt: 7, lift: -2 },
  { letter: 'E', tilt: -5, lift: 3 },
  { letter: 'X', tilt: 6, lift: 0, newWord: true },
  { letter: 'U', tilt: -7, lift: 2 },
];

function Home() {
  const gardenRef = useRef(null);
  const canvasRef = useRef(null);
  const journeyRef = useRef(null);
  const sceneRef = useRef(null);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    const scene = createGarden(
      canvasRef.current,
      gardenRef.current,
      journeyRef.current,
    );
    sceneRef.current = scene;
    return () => {
      scene?.dispose();
      sceneRef.current = null;
    };
  }, []);
  useEffect(() => {
    sceneRef.current?.setPaused(paused || reducedMotion);
  }, [paused, reducedMotion]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header currentPage="home" />
      <main id="main" className="garden-journey" ref={journeyRef} tabIndex="-1">
        <section className="garden-window" aria-labelledby="welcome-title">
          <div className="garden-intro">
            <p className="garden-eyebrow">a little space to explore</p>
            <h1 id="welcome-title">
              hello, world.
              <span className="name-line">
                <span className="name-prefix">i’m</span>
                <span className="name-tiles" role="img" aria-label="Minie Xu">
                  {nameTiles.map((tile, index) => (
                    <span
                      key={`${tile.letter}-${index}`}
                      className={`name-tile${tile.newWord ? ' name-tile-new-word' : ''}`}
                      aria-hidden="true"
                      style={{
                        '--tile-tilt': `${tile.tilt}deg`,
                        '--tile-lift': `${tile.lift}px`,
                      }}
                    >
                      {tile.letter}
                    </span>
                  ))}
                </span>
                <img
                  src={seal}
                  width="54"
                  height="54"
                  alt="Minie’s Chinese name seal"
                />
              </span>
            </h1>
            <p className="garden-greeting">
              Curious about people. Thoughtful about design.
              <br />
              Welcome to my little corner of the world.
            </p>
          </div>
          <div className="garden-stage" ref={gardenRef}>
            <div className="garden-ground-shadow" aria-hidden="true" />
            <canvas
              ref={canvasRef}
              className="garden-canvas"
              aria-hidden="true"
            />
            <div className="garden-object-links" aria-hidden="true">
              {destinations.map((place) => (
                <a
                  key={place.id}
                  href={place.href}
                  data-object={place.id}
                  title={place.label}
                  tabIndex="-1"
                />
              ))}
            </div>
            <nav className="garden-places" aria-label="Explore the garden">
              {destinations.map((place) => (
                <a
                  key={place.id}
                  className={`garden-place garden-place-${place.id}`}
                  href={place.href}
                  data-place={place.id}
                >
                  <span className="garden-place-marker" aria-hidden="true">
                    {place.number}
                  </span>
                  <span className="garden-place-name">{place.name}</span>
                  <span className="garden-place-label">
                    {place.label} <span aria-hidden="true">↗</span>
                  </span>
                </a>
              ))}
            </nav>
            <p className="garden-fallback">
              Three little doorways into my world.
            </p>
          </div>
          <footer className="garden-footer">
            <span className="garden-caption">
              <span lang="zh">小园</span> <span>Minie’s little garden</span>
            </span>
            <a className="garden-scroll" href="#garden-end">
              <span aria-hidden="true">↓</span> Scroll to wander · click to
              explore
            </a>
            <button
              className="garden-motion"
              type="button"
              onClick={() => setPaused(!paused)}
              aria-pressed={paused || reducedMotion}
              disabled={reducedMotion}
            >
              <span aria-hidden="true">
                {paused || reducedMotion ? '▷' : 'Ⅱ'}
              </span>{' '}
              {reducedMotion
                ? 'Still garden'
                : paused
                  ? 'Resume motion'
                  : 'Pause motion'}
            </button>
          </footer>
          <div className="garden-progress" aria-hidden="true">
            <span />
          </div>
        </section>
        <div id="garden-end" className="garden-end" aria-hidden="true" />
      </main>
    </>
  );
}
createRoot(document.getElementById('root')).render(
  <ReadyPage>
    <Home />
  </ReadyPage>,
);
