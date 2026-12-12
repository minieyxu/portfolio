import Header from './components/Header.jsx';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react';

const titleFont = (size) => `800 ${size}px "Outfit", Arial, sans-serif`;

// Trace the foreground treeline in photo coordinates.
// Only sample the narrow band that crosses the lettering.
function traceRidge(image) {
  const strip = document.createElement('canvas');
  strip.width = 2048;
  strip.height = 160;
  const ctx = strip.getContext('2d');
  ctx.drawImage(image, 0, -440, 2048, 1268);
  const pixels = ctx.getImageData(0, 0, strip.width, strip.height).data;
  const heights = new Float32Array(strip.width);
  for (let x = 0; x < 1008; x++) {
    let y = 0;
    for (; y < strip.height; y++) {
      const i = (y * strip.width + x) * 4;
      if (pixels[i] * .3 + pixels[i + 1] * .6 + pixels[i + 2] * .1 < 130) break;
    }
    heights[x] = 440 + y;
  }
  // Follow the foreground slope across the brighter, distant peaks.
  const slope = [
    [1007, heights[1007]], [1015, 528], [1052, 540], [1082, 567],
    [1125, 591], [1190, 599], [1255, 609], [1290, 604], [1328, 590],
    [1366, 594], [1378, 632], [1510, 652], [2048, 660],
  ];
  for (let i = 1; i < slope.length; i++) {
    const [left, start] = slope[i - 1];
    const [right, end] = slope[i];
    for (let x = left; x < right; x++) {
      heights[x] = start + (end - start) * (x - left) / (right - left);
    }
  }
  // Average across each stroke region so individual pine tips only affect the clip.
  function heightAt(center, radius) {
    let sum = 0;
    let weight = 0;
    for (let i = -8; i <= 8; i++) {
      const x = Math.round(center + radius * i / 8);
      const w = 9 - Math.abs(i);
      sum += heights[Math.max(0, Math.min(x, heights.length - 1))] * w;
      weight += w;
    }
    return sum / weight;
  }
  return { heights, heightAt };
}

const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function RidgeLetter({ glyph, index, reduced }) {
  const ref = useRef(null);
  const y = useMotionValue(reduced ? 0 : glyph.size * 0.82);
  const { letter, center, baseline, width, size, angle, scale } = glyph;

  // Keep each cached glyph on the same pixel grid as the original full scene.
  const x0 = Math.floor((center - width / 2 - size * 0.1) * scale);
  const y0 = Math.floor((baseline - size * 0.82) * scale);
  const pixelWidth = Math.ceil((width + size * 0.2) * scale);
  const pixelHeight = Math.ceil(size * scale);
  const fontPixels = size * scale;
  useLayoutEffect(() => {
    const canvas = ref.current;
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    const ctx = canvas.getContext('2d');
    ctx.translate(center * scale - x0, baseline * scale - y0);
    ctx.rotate(angle);
    ctx.font = titleFont(fontPixels);
    const cream = ctx.createLinearGradient(0, -fontPixels * 0.57, 0, 0);
    cream.addColorStop(0, '#fffdf2');
    cream.addColorStop(0.45, '#fff5d9');
    cream.addColorStop(1, 'rgba(239, 218, 179, 0.62)');
    ctx.fillStyle = cream;
    ctx.fillText(letter, -width * scale / 2, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let row = 0; row < canvas.height; row++) {
      for (let col = 0; col < canvas.width; col++) {
        const i = (row * canvas.width + col) * 4 + 3;
        const alpha = pixels.data[i];
        if (!alpha || alpha === 255) continue;
        const screenRow = glyph.sceneHeight - 1 - y0 - row;
        const threshold = bayer[((screenRow >> 1) & 3) * 4 + (((x0 + col) >> 1) & 3)];
        pixels.data[i] = alpha * 0.68 + (alpha * 16 >= (threshold + 0.5) * 255 ? 255 * 0.32 : 0);
      }
    }
    ctx.putImageData(pixels, 0, 0);
  }, [letter, width, angle, scale, center, baseline, x0, y0, pixelWidth, pixelHeight, fontPixels, glyph.sceneHeight]);

  useEffect(() => {
    if (reduced) {
      y.jump(0);
      return;
    }
    const spring = animate(y, 0, {
      type: 'spring', stiffness: 200, damping: 20, delay: 0.16 + index * 0.032,
    });
    return () => spring.stop();
  }, [index, reduced, y]);

  function bounce() {
    if (reduced || y.get() > 1) return;
    if (y.get() === 0) y.jump(-0.1);
    animate(y, 0, { type: 'spring', stiffness: 240, damping: 15, velocity: -230 });
  }

  const hitHeight = size * (letter === 'i' ? 0.71 : 0.52);
  return (
    <span className="letter-hit" onPointerEnter={bounce}
      style={{ left: center - width / 2, top: baseline - hitHeight, width, height: hitHeight }}>
      <motion.canvas ref={ref} style={{
        y, left: x0 / scale - center + width / 2, top: y0 / scale - baseline + hitHeight,
        width: pixelWidth / scale, height: pixelHeight / scale,
      }} />
    </span>
  );
}

export function RidgeTitle({ image }) {
  const layer = useRef(null);
  const reduced = useReducedMotion();
  const [layout, setLayout] = useState(null);

  useEffect(() => {
    const host = layer.current;
    const { heights, heightAt } = traceRidge(image);
    const ctx = document.createElement('canvas').getContext('2d');
    let disposed = false;
    function positionLetters() {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      const size = Math.max(48, Math.min(width * 0.115, 156));
      const photoWidth = Math.max(width, height * image.naturalWidth / image.naturalHeight);
      const photoHeight = photoWidth * image.naturalHeight / image.naturalWidth;
      const photoTop = (height - photoHeight) / 2;
      const photoScale = photoWidth / 2048;
      const photoX = x => (x - width / 2) / photoScale + 1024;
      const screenY = y => photoTop + photoHeight * y / 1268;
      const ridgeY = x => screenY(heightAt(photoX(x), size * 0.42 / photoScale));
      ctx.font = titleFont(size * scale);
      const spacing = -size * 0.045;
      const letters = [...'minie xu'];
      const widths = letters.map(letter => letter === ' ' ? size * 0.26 : ctx.measureText(letter).width / scale);
      const total = widths.reduce((sum, w) => sum + w, 0) + spacing * (letters.length - 1);
      const shift = Math.max(0, Math.min(width * 0.045, total / 2 - photoWidth * 0.158));
      let cursor = (width - total) / 2 - shift;
      const glyphs = [];
      const points = ['0 0'];
      const start = Math.max(0, Math.floor(photoX(cursor - size * 0.2)));
      const end = Math.min(2047, Math.ceil(photoX(cursor + total + size * 0.2)));
      for (let x = start; x <= end; x++) {
        const left = width / 2 + (x + 0.5 - 1024) * photoScale;
        points.push(left.toFixed(2) + 'px ' + screenY(heights[x]).toFixed(2) + 'px');
      }
      points.push('100% 0');
      letters.forEach((letter, i) => {
        const w = widths[i];
        if (letter !== ' ') {
          const center = cursor + w / 2;
          const leftY = ridgeY(center - w * 0.32);
          const rightY = ridgeY(center + w * 0.32);
          const angle = Math.max(-0.095, Math.min(0.095, (rightY - leftY) / w));
          const baseline = 0.5 * ridgeY(center) + 0.5 * Math.min(leftY, rightY) + size * 0.064;
          glyphs.push({ letter, center, baseline, angle, width: w, size, scale, sceneHeight: Math.round(height * scale) });
        }
        cursor += w + spacing;
      });
      setLayout({ glyphs, clipPath: 'polygon(' + points.join(',') + ')' });
    }
    const observer = new ResizeObserver(positionLetters);
    // Measure and paint with the same font, even on a cold page load.
    const start = () => {
      if (!disposed) observer.observe(host);
    };
    if (document.fonts) {
      document.fonts.load(titleFont(100), 'minie xu').then(start, start);
    } else {
      start();
    }
    return () => {
      disposed = true;
      observer.disconnect();
    };
  }, [image]);

  return (
    <div ref={layer} className="ridge-title" aria-hidden="true" style={{ clipPath: layout?.clipPath }}>
      {layout?.glyphs.map((glyph, index) => (
        <RidgeLetter key={index} glyph={glyph} index={index} reduced={reduced} />
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <main className="landing">
      <section className="hero" aria-label="Mountain scene landing page">
        <Header currentPage="home" />

        <div className="hero-copy">
          <h1 className="visually-hidden">Minie Xu</h1>
        </div>
      </section>
    </main>
  );
}
