import ReadyPage from './components/ReadyPage.jsx';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Header from './components/Header.jsx';
import trips from './trips.js';

import hainan from './assets/mail/HainanStamp.jpg';
import closed from './assets/mail/envelopeClose.jpg';
import opened from './assets/mail/envelopeOpen.jpg';

export const previewImages = [
  closed,
  opened,
  ...trips.map((item) => item.seal),
];

function TripSeal({ item, className, alt = '' }) {
  const [missing, setMissing] = useState(false);
  const src = missing ? item.backupSeal : item.seal;
  return (
    <img
      className={className}
      src={src}
      data-hainan={src === hainan || undefined}
      referrerPolicy="no-referrer"
      onError={() => setMissing(true)}
      alt={alt}
    />
  );
}

function Scan({ src, alt = '', ...props }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    if (!alt) return null;
    return (
      <span className={(props.className || '') + ' missing-scan'}>
        {alt} unavailable
      </span>
    );
  }
  return (
    <img
      {...props}
      alt={alt}
      referrerPolicy="no-referrer"
      src={src}
      onError={() => setFailed(true)}
    />
  );
}

async function animateContents(modal, box, item) {
  const pieces = [...modal.querySelectorAll('.souvenir')];
  let firstDelay = 570;
  const farthestFirst = item.place === 'China';
  if (farthestFirst) {
    // The scans determine the final heights. Measure them together so a
    // slower image cannot change the order or the spacing of the launches.
    const started = performance.now();
    for (const piece of pieces) piece.style.visibility = 'hidden';
    await Promise.allSettled(
      pieces.flatMap((piece) =>
        [...piece.querySelectorAll('img')].map((image) => image.decode()),
      ),
    );
    if (!modal.open || !pieces[0]?.isConnected) return;
    firstDelay = Math.max(0, firstDelay - (performance.now() - started));
    for (const piece of pieces) piece.style.removeProperty('visibility');
  }
  const launches = pieces.map((piece) => {
    const rect = piece.getBoundingClientRect();
    const x = box.left + box.width / 2 - rect.left - rect.width / 2;
    const y = box.top + box.height * 0.28 - rect.top - rect.height / 2;

    return { piece, x, y };
  });
  if (farthestFirst) {
    launches.sort((a, b) => Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y));
  }
  launches.forEach(({ piece, x, y }, index) => {
    const motion = piece.animate(
      [
        {
          translate: x + 'px ' + y + 'px',
          scale: 0.36,
          opacity: 0,
        },
        { translate: '0px 0px', scale: 1, opacity: 1 },
      ],
      {
        duration: 650,
        delay: firstDelay + index * 58,
        fill: 'backwards',
        easing: 'cubic-bezier(.22,.78,.23,1.04)',
      },
    );
    const images = [...piece.querySelectorAll('img')];
    if (images.some((image) => !image.complete)) {
      const started = performance.now();
      motion.pause();
      Promise.allSettled(images.map((image) => image.decode())).then(() => {
        if (!piece.isConnected || !modal.open) return;
        const { delay } = motion.effect.getTiming();
        motion.currentTime = Math.min(delay, performance.now() - started);
        motion.play();
      });
    }
  });
}

const greeting = "you've got mail!";

export default function Gallery() {
  const [trip, setTrip] = useState(trips[0]);
  const [unsealed, setUnsealed] = useState(false);
  const [zoom, setZoom] = useState(null);
  const album = useRef(null);
  const viewer = useRef(null);
  function openTrip(event, item) {
    const pocket = event.currentTarget;
    const box = pocket.getBoundingClientRect();
    const fold = pocket.querySelector('.mail-hinge').getBoundingClientRect();
    // In portrait the open flap sits directly below the greeting.
    const clearance = window.matchMedia('(max-aspect-ratio: 1/1)').matches
      ? document.documentElement.clientHeight * 0.13
      : 8;
    const room = box.top + (box.height - pocket.offsetHeight) / 2 - clearance;
    pocket.style.setProperty(
      '--flap-rise',
      Math.min(1, Math.max(0.35, room / (fold.height * 0.76))),
    );
    const modal = album.current;
    flushSync(() => {
      setTrip(item);
      setUnsealed(true);
    });
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    modal.showModal();
    if (reduced) return;
    void animateContents(modal, box, item);
  }
  const prints = [...trip.photos];
  if (trip.fan) prints.push([trip.fan, 'Painted folding fan']);
  const stampIndex = prints.length;
  const stampAlt = trip.place + ' postage stamp';
  const count = prints.length + 1;
  function enlarge(index) {
    flushSync(() => setZoom(index));
    viewer.current.showModal();
  }
  function step(delta) {
    setZoom((i) => (i + delta + count) % count);
  }
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header currentPage="gallery" />
      <ReadyPage>
        <main id="main" className="mail">
          <h1>Photos</h1>
          <link rel="preload" as="image" href={opened} />
          <div className="mail-desk">
            {trips.map((item) => (
              <button
                className="packet"
                data-place={item.place}
                data-open={unsealed && item === trip}
                key={item.place}
                aria-label={'Open ' + item.place}
                aria-haspopup="dialog"
                onClick={(event) => openTrip(event, item)}
              >
                <span className="mail-pocket">
                  <img src={opened} alt="" />
                </span>
                <span className="mail-hinge">
                  <span className="mail-flap">
                    <span className="cover-scan">
                      <img src={closed} alt="" />
                    </span>
                    <span className="flap-lining">
                      <img src={opened} alt="" />
                    </span>
                  </span>
                </span>
                {/* Retain the full, unlayered scan while the flap is at rest. */}
                <span className="cover-scan resting-cover">
                  <img src={closed} alt="" />
                </span>
                <span className="flap-seal">
                  <TripSeal item={item} />
                </span>
              </button>
            ))}
            <p className="mail-hint">{greeting}</p>
            <p className="mail-hint mail-hint-open" aria-hidden="true">
              {greeting}
            </p>
          </div>
        </main>
      </ReadyPage>
      <dialog
        ref={album}
        onClose={() => setUnsealed(false)}
        data-place={trip.place}
        className="mail-modal"
        aria-label={trip.place}
        onClick={(e) => {
          if (!e.target.closest('button')) album.current.close();
        }}
      >
        <div
          className="spread-travel"
          data-botanical={!!trip.decoration}
          key={trip.place}
        >
          {unsealed &&
            prints.map(([src, alt], i) => (
              <button
                className={src === trip.fan ? 'souvenir fan' : 'souvenir'}
                key={src}
                onClick={() => enlarge(i)}
                aria-label={'Enlarge ' + alt}
              >
                <Scan src={src} alt={alt} />
              </button>
            ))}
          {unsealed && trip.decoration && (
            <span className="souvenir bouquet" aria-hidden="true">
              {trip.leaf && (
                <>
                  <img
                    className="lotus-side"
                    src={trip.decoration}
                    alt=""
                    draggable={false}
                  />
                  <img
                    className="lotus-leaf"
                    src={trip.leaf}
                    alt=""
                    draggable={false}
                  />
                </>
              )}
              <img src={trip.decoration} alt="" draggable={false} />
            </span>
          )}
          <aside>
            <strong>{trip.place}</strong>
            <span lang={trip.noteLang}>{trip.note}</span>
            <button
              className="note-stamp"
              aria-label={'Enlarge ' + stampAlt}
              onClick={() => enlarge(stampIndex)}
            >
              <TripSeal item={trip} />
            </button>
          </aside>
        </div>
      </dialog>
      <dialog
        ref={viewer}
        onClose={() => setZoom(null)}
        className="mail-modal mail-viewer"
        aria-label={zoom === stampIndex ? stampAlt : 'Enlarged print'}
        onClick={(e) => {
          if (!e.target.closest('button')) viewer.current.close();
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(1);
          if (e.key === 'ArrowLeft') step(-1);
        }}
      >
        {zoom === stampIndex ? (
          <TripSeal
            key={trip.place}
            item={trip}
            className="stamp-detail"
            alt={stampAlt}
          />
        ) : trip.fan && prints[zoom]?.[0] === trip.fan ? (
          <Scan
            className="folding-fan"
            src={trip.fan}
            alt="Painted folding fan"
          />
        ) : (
          zoom !== null && (
            <Scan
              key={prints[zoom][0]}
              src={prints[zoom][0]}
              alt={prints[zoom][1]}
            />
          )
        )}
        <div>
          <button aria-label="Previous" onClick={() => step(-1)}>
            ←
          </button>
          {zoom + 1} / {count}
          <button aria-label="Next" onClick={() => step(1)}>
            →
          </button>
        </div>
      </dialog>
    </>
  );
}
