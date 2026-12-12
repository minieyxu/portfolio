import { useEffect, useRef, useState } from 'react';
import './mountain-scene.css';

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
    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(rect.width * scale));
      const height = Math.max(1, Math.round(rect.height * scale));
      if (canvas.dataset.ready && canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      canvas.dataset.ready = 'true';
    };

    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    draw();
    return () => {
      observer.disconnect();
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [image, onFallback]);

  return <canvas ref={canvasRef} className="scene-canvas" role="img" aria-label="An alpine trail winding through a green mountain valley, with a small wooden footbridge in the foreground." />;
}

export default function MountainScene({ title: Title, fallbackTitle }) {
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
    <>
        {fallback ? (
          <div className="scene-fallback" style={{ backgroundImage: `url("${image ? sceneUrl : './mountain-scene.jpg'}")` }}>
            {fallbackTitle && <span aria-hidden="true">{fallbackTitle}</span>}
          </div>
        ) : image && <SceneCanvas image={image} onFallback={setFallback} />}
        {Title && image && !fallback && <Title image={image} />}
        <div className="hero-wash" aria-hidden="true" />
    </>
  );
}
