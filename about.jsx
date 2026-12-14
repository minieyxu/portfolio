import { useLayoutEffect, useRef, useState } from 'react';
import ReadyPage from './components/ReadyPage.jsx';
import Header from './components/Header.jsx';
import photo from './assets/DSCF6255.JPG';
import front from './assets/postcard-front.webp';
import back from './assets/postcard-back.webp';
import stamp from './assets/postcard-stamp.png';

export const previewImages = [front, photo, stamp, back];

function Postcard() {
  const [flipped, setFlipped] = useState(false);
  const [shuffled, setShuffled] = useState(false);
  const card = useRef(null);

  // Keep the handwriting inside the unprinted area even with fallback fonts.
  useLayoutEffect(() => {
    const notes = [...card.current.querySelectorAll('.postcard-note')];
    function fit() {
      let size = 5.5;
      do {
        for (const note of notes) note.style.fontSize = size + 'cqw';
        if (notes.every((note) => note.scrollHeight <= note.clientHeight + 1))
          break;
        size -= 0.1;
      } while (size > 2.4);
    }
    const observer = new ResizeObserver(fit);
    notes.forEach((note) => observer.observe(note));
    document.fonts.addEventListener('loadingdone', fit);
    fit();
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', fit);
    };
  }, []);

  return (
    <div
      ref={card}
      className="postcard"
      data-flipped={flipped}
      data-shuffled={shuffled}
    >
      <div className="postcard-paper">
        <div className="postcard-face postcard-front" aria-hidden={flipped}>
          <img className="postcard-border" src={front} alt="" />
          <div className="postcard-print">
            <img
              className="postcard-photo"
              src={photo}
              alt="Minie on a mountain trail in a blue shirt and backpack, framed by a vintage Rainier National Park postcard"
            />
          </div>
        </div>
        <div
          className="postcard-face postcard-back"
          aria-hidden={!flipped}
          style={{ '--scan': 'url("' + back + '")' }}
        >
          <section className="postcard-half">
            <div className="postcard-note">
              <p>
                <span className="greeting">Hello, I’m Minie!</span> At 18, I
                left home in Texas for the University of Michigan. I’m now a
                junior studying Cognitive Science, focusing on decision-making
                and human cognition. Research has been a big part of my time
                here, and I’m exploring how I can bring what I’ve learned into
                product management and user experience.
              </p>
              <p>
                Texas still has my heart, though there’s a lot of the world I
                want to see.{' '}
              </p>
            </div>
          </section>
          <section className="postcard-half">
            <div className="postcard-stamp">
              <img
                src={stamp}
                alt="Green one-cent George Washington postage stamp"
                width="136"
                height="160"
              />
            </div>
            <div className="postcard-note">
              <p>
                Switzerland, Italy, and France are at the top of my list, and
                food will absolutely be part of the itinerary. I’m a huge
                foodie—if there’s something good to eat, count me in.
              </p>
              <p>
                As I think about where I want to go next, my Chinese name,{' '}
                <span className="about-inline-name" lang="zh-Hant">
                  妍翎
                </span>
                , has taken on a new meaning for me. My parents gave it to me
                with the meaning “beautiful feather.” I’ve come to see it as a
                reminder to explore the world and take flight in my own
                direction.
              </p>
              <p className="signature">
                Minie <span lang="zh-Hant">徐妍翎</span>
              </p>
            </div>
          </section>
        </div>
      </div>
      <button
        className="postcard-flip"
        type="button"
        onClick={() => {
          setShuffled(true);
          setFlipped(!flipped);
        }}
        aria-expanded={flipped}
      >
        <span key={String(flipped)}>
          <svg
            width="30"
            height="22"
            viewBox="0 0 30 22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M2 17C2 7 16 3 16 11S4 14 10 7C14 2 23 4 27 10M21 9l6 2 1-6" />
          </svg>
          <span className="flip-label">
            {flipped ? 'back to the front' : 'flip to read about me'}
          </span>
          <span className="stack-label">
            {flipped ? 'back to the photo' : 'read about me'}
          </span>
        </span>
      </button>
    </div>
  );
}

function About() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header currentPage="about" />
      <main id="main" className="about-page" tabIndex="-1">
        <h1 id="about">a little about me</h1>
        <Postcard />
      </main>
      <footer id="contact" aria-label="Contact">
        <div>
          <p className="section-note">Feel free to reach out for any reason.</p>
        </div>
        <div className="socials" aria-label="Social profiles">
          <a
            target="_blank"
            rel="noopener noreferrer"
            href="https://www.linkedin.com/in/minieyxu"
          >
            LinkedIn
          </a>
          <span aria-hidden="true">|</span>
          <a
            target="_blank"
            rel="noopener noreferrer"
            href="https://open.spotify.com/user/zwdvz08up261gn5ujsw1id4kl?si=9b5cb8985e9442ea"
          >
            Spotify
          </a>
          <span aria-hidden="true">|</span>
          <a
            target="_blank"
            rel="noopener noreferrer"
            href="https://pin.it/6bNNw9O9w"
          >
            Pinterest
          </a>
        </div>
      </footer>
    </>
  );
}

export default function Page() {
  return (
    <ReadyPage>
      <About />
    </ReadyPage>
  );
}
