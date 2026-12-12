import Header from './components/Header.jsx';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './components/mountain-scene.css';
import './mountain-mockup.css';

const sceneUrl = './mountain-scene-2560.jpg';

const vertexSource = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const fragmentSource = `
  precision mediump float;
  varying vec2 v_uv;
  uniform sampler2D u_image;
  uniform vec2 u_resolution;
  uniform vec2 u_imageSize;
  uniform float u_strength;
  uniform sampler2D u_title;

  float bayer2(vec2 p) {
    vec2 bit = mod(p, 2.0);
    return 2.0 * abs(bit.x - bit.y) + bit.y;
  }

  vec2 coverUv(vec2 uv) {
    float canvasAspect = u_resolution.x / u_resolution.y;
    float imageAspect = u_imageSize.x / u_imageSize.y;
    if (canvasAspect > imageAspect) {
      uv.y = (uv.y - 0.5) * (imageAspect / canvasAspect) + 0.5;
    } else {
      uv.x = (uv.x - 0.5) * (canvasAspect / imageAspect) + 0.5;
    }
    return uv;
  }

  void main() {
    vec2 pixel = floor(gl_FragCoord.xy / 2.0) * 2.0;
    vec3 source = texture2D(u_image, coverUv(pixel / u_resolution)).rgb;
    float luminance = dot(source, vec3(0.299, 0.587, 0.114));
    float cell = 6.0;
    vec2 local = mod(gl_FragCoord.xy, cell) - cell * 0.5;
    float radius = (1.0 - luminance) * 3.5;
    float dotMark = 1.0 - smoothstep(radius - 0.35, radius + 0.35, length(local));
    vec3 ink = source * (1.0 - dotMark * 0.52);
    vec3 result = mix(source, ink, u_strength);

    vec4 title = texture2D(u_title, v_uv);
    vec2 p = floor(gl_FragCoord.xy / 2.0);
    float threshold = (4.0 * bayer2(p) + bayer2(floor(p / 2.0)) + 0.5) / 16.0;
    result = mix(result, title.rgb, mix(title.a, step(threshold, title.a), 0.32));
    gl_FragColor = vec4(result, 1.0);
  }
`;

function makeShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    throw new Error(gl.getShaderInfoLog(shader) || 'Could not compile the scene effect.');
  }
  return shader;
}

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

function SceneCanvas({ image, onFallback }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl', { alpha: false, antialias: true });
    if (!gl || image.naturalWidth > gl.getParameter(gl.MAX_TEXTURE_SIZE)) {
      onFallback(true);
      return;
    }

    let program;
    try {
      program = gl.createProgram();
      gl.attachShader(program, makeShader(gl, gl.VERTEX_SHADER, vertexSource));
      gl.attachShader(program, makeShader(gl, gl.FRAGMENT_SHADER, fragmentSource));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || 'Could not link the scene effect.');
      }
    } catch {
      onFallback(true);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.useProgram(program);
    const position = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    } catch {
      onFallback(true);
      return;
    }

    gl.uniform1i(gl.getUniformLocation(program, 'u_image'), 0);
    gl.uniform2f(gl.getUniformLocation(program, 'u_imageSize'), image.naturalWidth, image.naturalHeight);
    gl.uniform1f(gl.getUniformLocation(program, 'u_strength'), 0.52);
    const resolution = gl.getUniformLocation(program, 'u_resolution');
    const title = document.createElement('canvas');
    const ctx = title.getContext('2d');
    const titleTexture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, titleTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(program, 'u_title'), 1);

    const { heights, heightAt } = traceRidge(image);
    const ridge = new Path2D();
    ridge.moveTo(0, 0);
    heights.forEach((y, x) => ridge.lineTo(x + 0.5, y));
    ridge.lineTo(2048, 0);
    ridge.closePath();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const offsets = Array(7).fill(0);
    const velocities = Array(7).fill(0);
    let entering = !reduced.matches;
    let elapsed = 0, start, previous, frame, hovered = -1, regions = [];
    let disposed = false;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(rect.width * scale));
      const height = Math.max(1, Math.round(rect.height * scale));
      if (canvas.width !== width || canvas.height !== height || !canvas.dataset.ready) {
        canvas.width = title.width = width;
        canvas.height = title.height = height;
      }
      ctx.clearRect(0, 0, width, height);
      const size = Math.max(48, Math.min(rect.width * 0.115, 156)) * scale;
      const photoWidth = Math.max(width, height * image.naturalWidth / image.naturalHeight);
      const photoHeight = photoWidth * image.naturalHeight / image.naturalWidth;
      const photoTop = (height - photoHeight) / 2;
      const photoScale = photoWidth / 2048;
      const photoX = x => (x - width / 2) / photoScale + 1024;
      const screenY = y => photoTop + photoHeight * y / 1268;
      const ridgeY = x => screenY(heightAt(photoX(x), size * 0.42 / photoScale));
      ctx.font = titleFont(size);
      const spacing = -size * 0.045;
      const letters = [...'minie xu'];
      const widths = letters.map(letter => letter === ' ' ? size * 0.26 : ctx.measureText(letter).width);
      const total = widths.reduce((sum, w) => sum + w, 0) + spacing * (letters.length - 1);
      const shift = Math.max(0, Math.min(width * 0.045, total / 2 - photoWidth * 0.158));
      let cursor = (width - total) / 2 - shift;
      const glyphs = [];
      letters.forEach((letter, i) => {
        const w = widths[i];
        if (letter !== ' ') {
          const center = cursor + w / 2;
          const leftY = ridgeY(center - w * 0.32);
          const rightY = ridgeY(center + w * 0.32);
          const angle = Math.max(-0.095, Math.min(0.095, (rightY - leftY) / w));
          const baseline = 0.5 * ridgeY(center) + 0.5 * Math.min(leftY, rightY) + size * 0.064;
          glyphs.push({ letter, center, baseline, angle, width: w });
        }
        cursor += w + spacing;
      });
      ctx.save();
      ctx.setTransform(photoScale, 0, 0, photoHeight / 1268, (width - photoWidth) / 2, photoTop);
      ctx.clip(ridge);
      ctx.resetTransform();
      const cream = ctx.createLinearGradient(0, -size * 0.57, 0, 0);
      cream.addColorStop(0, '#fffdf2');
      cream.addColorStop(0.45, '#fff5d9');
      cream.addColorStop(1, 'rgba(239, 218, 179, 0.62)');
      ctx.fillStyle = cream;
      regions = [];
      glyphs.forEach(({ letter, center, baseline, angle, width: w }, index) => {
        regions.push({
          left: (center - w / 2 + spacing / 2) / scale,
          right: (center + w / 2 + spacing / 2) / scale,
          top: (baseline - size * (letter === 'i' ? 0.71 : 0.52)) / scale,
          bottom: baseline / scale,
        });
        const age = elapsed - index * 32;
        if (entering && age <= 0) return;
        const t = age / 100;
        const rise = entering && age < 700
          ? size * 0.82 * Math.exp(-t) * (Math.cos(t) + Math.sin(t)) : 0;
        ctx.save();
        ctx.translate(center, baseline + rise + offsets[index] * scale);
        ctx.rotate(angle);
        ctx.fillText(letter, -w / 2, 0);
        ctx.restore();
      });
      ctx.restore();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, title);
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      canvas.dataset.ready = 'true';
    };

    function animate(time) {
      const delta = Math.min((time - (previous ?? time)) / 1000, 0.032);
      previous = time;
      start ??= time;
      elapsed = time - start;
      entering = entering && !reduced.matches && elapsed < 892;
      let moving = entering;
      offsets.forEach((offset, i) => {
        velocities[i] += (-240 * offset - 15 * velocities[i]) * delta;
        offsets[i] += velocities[i] * delta;
        if (Math.abs(offsets[i]) < 0.08 && Math.abs(velocities[i]) < 1) {
          offsets[i] = velocities[i] = 0;
        } else moving = true;
      });
      draw();
      frame = moving ? requestAnimationFrame(animate) : undefined;
      if (!moving) previous = undefined;
    }

    function move(event) {
      const { offsetX: x, offsetY: y } = event;
      const index = regions.findIndex(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
      if (index === hovered) return;
      hovered = index;
      if (index < 0 || reduced.matches || (entering && elapsed <= index * 32 + 350)) return;
      velocities[index] = -230;
      if (!frame) frame = requestAnimationFrame(animate);
    }
    const leave = () => { hovered = -1; };
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerleave', leave);
    draw();
    const timer = entering ? setTimeout(() => { frame = requestAnimationFrame(animate); }, 160) : undefined;
    document.fonts?.load(titleFont(100)).then(() => {
      if (!disposed) draw();
    }).catch(() => {});
    return () => {
      disposed = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerleave', leave);
      observer.disconnect();
      gl.deleteTexture(titleTexture);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [image, onFallback]);

  return <canvas ref={canvasRef} className="scene-canvas" role="img" aria-label="An alpine trail winding through a green mountain valley, with a small wooden footbridge in the foreground." />;
}

function App() {
  const [image, setImage] = useState(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    let live = true;
    const source = new Image();
    source.fetchPriority = 'high';
    source.src = sceneUrl;
    source.decode().then(() => {
      if (live) setImage(source);
    }).catch(() => {
      if (live) setFallback(true);
    });
    return () => { live = false; };
  }, []);

  return (
    <main className="landing">
      <section className="hero" aria-label="Mountain scene landing page">
        {fallback ? (
          <div className="scene-fallback" style={{ backgroundImage: `url("${image ? sceneUrl : './mountain-scene.jpg'}")` }}>
            <span aria-hidden="true">minie xu</span>
          </div>
        ) : image && <SceneCanvas image={image} onFallback={setFallback} />}
        <div className="hero-wash" aria-hidden="true" />
        <Header currentPage="home" />

        <div className="hero-copy">
          <h1 className="visually-hidden">Minie Xu</h1>
        </div>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
