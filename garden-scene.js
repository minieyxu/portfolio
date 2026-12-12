// Original geometry and a small WebGL renderer: no models or external runtime.
const TAU = Math.PI * 2;
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a) => {
  const length = Math.hypot(...a) || 1;
  return a.map((v) => v / length);
};
const rgb = (hex) => [16, 8, 0].map((shift) => ((hex >> shift) & 255) / 255);
const palette = {
  stone: 0xd7d0bd,
  edge: 0xb8b29f,
  jade: 0x7e9888,
  roof: 0x526d61,
  wood: 0x8d705a,
  blossom: 0xd9b4a9,
  pale: 0xebd5c9,
  water: 0xa5c1b5,
  red: 0xa65040,
  rock: 0xa4aa9a,
};

function gardenGeometry() {
  const vertices = [];
  const triangle = (a, b, c, color, normals) => {
    const normal = unit(cross(sub(b, a), sub(c, a)));
    [a, b, c].forEach((p, i) =>
      vertices.push(...p, ...(normals?.[i] || normal), ...rgb(color)),
    );
  };
  const quad = (a, b, c, d, color) => {
    triangle(a, b, c, color);
    triangle(a, c, d, color);
  };
  const ellipsoid = (center, scale, color, segments = 16, rings = 10) => {
    const point = (u, v) => [
      Math.sin(v) * Math.cos(u),
      Math.cos(v),
      Math.sin(v) * Math.sin(u),
    ];
    const position = (p) => p.map((v, i) => center[i] + v * scale[i]);
    const normal = (p) => unit(p.map((v, i) => v / scale[i]));
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < segments; i++) {
        const p = [
          point((i / segments) * TAU, (j / rings) * Math.PI),
          point(((i + 1) / segments) * TAU, (j / rings) * Math.PI),
          point(((i + 1) / segments) * TAU, ((j + 1) / rings) * Math.PI),
          point((i / segments) * TAU, ((j + 1) / rings) * Math.PI),
        ];
        triangle(position(p[0]), position(p[1]), position(p[2]), color, [
          normal(p[0]),
          normal(p[1]),
          normal(p[2]),
        ]);
        triangle(position(p[0]), position(p[2]), position(p[3]), color, [
          normal(p[0]),
          normal(p[2]),
          normal(p[3]),
        ]);
      }
  };
  const rod = (a, b, radius, color, endRadius = radius, segments = 10) => {
    const axis = unit(sub(b, a)),
      right = unit(
        cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]),
      ),
      up = cross(axis, right);
    const rim = (p, angle, r) =>
      p.map(
        (v, i) =>
          v + r * (right[i] * Math.cos(angle) + up[i] * Math.sin(angle)),
      );
    for (let i = 0; i < segments; i++) {
      const t = (i / segments) * TAU,
        s = ((i + 1) / segments) * TAU;
      quad(
        rim(a, t, radius),
        rim(a, s, radius),
        rim(b, s, endRadius),
        rim(b, t, endRadius),
        color,
      );
      triangle(b, rim(b, t, endRadius), rim(b, s, endRadius), color);
      triangle(a, rim(a, s, radius), rim(a, t, radius), color);
    }
  };
  const box = (x, y, z, w, h, d, color) => {
    const p = [
      [x - w / 2, y, z - d / 2],
      [x + w / 2, y, z - d / 2],
      [x + w / 2, y + h, z - d / 2],
      [x - w / 2, y + h, z - d / 2],
      [x - w / 2, y, z + d / 2],
      [x + w / 2, y, z + d / 2],
      [x + w / 2, y + h, z + d / 2],
      [x - w / 2, y + h, z + d / 2],
    ];
    [
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 4, 7, 3],
      [1, 2, 6, 5],
      [3, 7, 6, 2],
      [0, 1, 5, 4],
    ].forEach((f) => quad(...f.map((i) => p[i]), color));
  };
  // Oval stone tray and an inset jade pool.
  ellipsoid([0, -0.22, 0], [5.8, 0.34, 2.65], palette.stone, 80, 16);
  ellipsoid([0.45, 0.03, 0.62], [2.1, 0.07, 1.16], palette.water, 64, 8);
  const ring = (x, y, z, radius, color, thickness = 0.015, scaleZ = 1) => {
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * TAU,
        b = ((i + 1) / 64) * TAU;
      quad(
        [x + Math.cos(a) * radius, y, z + Math.sin(a) * radius * scaleZ],
        [x + Math.cos(b) * radius, y, z + Math.sin(b) * radius * scaleZ],
        [
          x + Math.cos(b) * (radius + thickness),
          y,
          z + Math.sin(b) * (radius + thickness) * scaleZ,
        ],
        [
          x + Math.cos(a) * (radius + thickness),
          y,
          z + Math.sin(a) * (radius + thickness) * scaleZ,
        ],
        color,
      );
    }
  };
  [0.28, 0.48, 0.7].forEach((r) =>
    ring(0.6, 0.107, 0.65, r, 0xc4d7ca, 0.012, 0.65),
  );
  // Pavilion: stone steps, slender columns, two curved hip roofs.
  const px = -3.25,
    pz = -0.2;
  box(px, 0.05, pz, 2.05, 0.13, 1.95, palette.edge);
  box(px, 0.18, pz, 1.85, 0.12, 1.75, palette.stone);
  box(px, 0.04, pz + 1.12, 1.1, 0.1, 0.4, palette.stone);
  box(px, 0.02, pz + 1.39, 0.9, 0.08, 0.28, palette.stone);
  [-0.67, 0.67].forEach((x) =>
    [-0.61, 0.61].forEach((z) => {
      rod([px + x, 0.3, pz + z], [px + x, 2.04, pz + z], 0.065, palette.wood);
      box(px + x, 0.3, pz + z, 0.2, 0.08, 0.2, palette.edge);
    }),
  );
  box(px, 1.81, pz, 1.56, 0.12, 1.4, palette.wood);
  box(px, 0.65, pz - 0.6, 1.3, 0.075, 0.15, palette.wood);
  [-0.67, 0.67].forEach((x) =>
    box(px + x, 0.66, pz, 0.12, 0.07, 1.2, palette.wood),
  );
  function roof(y, width, height) {
    const levels = [
      [width, y + 0.12],
      [width * 0.75, y],
      [width * 0.36, y + height * 0.56],
      [0.1, y + height],
    ];
    for (let j = 0; j < levels.length - 1; j++) {
      const [a, ay] = levels[j],
        [b, by] = levels[j + 1];
      const corners = (s, h) => [
        [px - s, h, pz - s * 0.83],
        [px + s, h, pz - s * 0.83],
        [px + s, h, pz + s * 0.83],
        [px - s, h, pz + s * 0.83],
      ];
      const lower = corners(a, ay),
        upper = corners(b, by);
      for (let k = 0; k < 4; k++)
        quad(
          lower[(k + 1) % 4],
          lower[k],
          upper[k],
          upper[(k + 1) % 4],
          j === 0 ? palette.jade : palette.roof,
        );
    }
    rod(
      [px, y + height, pz],
      [px, y + height + 0.2, pz],
      0.06,
      palette.roof,
      0.025,
    );
    for (let side = 0; side < 4; side++)
      for (let i = -4; i <= 4; i++) {
        const a = i / 4;
        const point = (r, h) =>
          side % 2 === 0
            ? [px + a * r, h, pz + (side === 0 ? -1 : 1) * r * 0.83]
            : [px + (side === 1 ? -1 : 1) * r, h, pz + a * r * 0.83];
        rod(
          point(width * 0.75, y + 0.012),
          point(width * 0.36, y + height * 0.56 + 0.012),
          0.013,
          palette.jade,
          0.009,
          5,
        );
      }
  }
  roof(1.98, 1.22, 0.7);
  roof(2.65, 0.73, 0.52);
  // Moon gate with a real circular opening and visible stone thickness.
  const gx = 3.35,
    gz = -0.5,
    gy = 1.35,
    outer = 1.35,
    inner = 0.91;
  for (let i = 0; i < 80; i++) {
    const a = (i / 80) * TAU,
      b = ((i + 1) / 80) * TAU;
    const point = (r, t, z) => [gx + Math.cos(t) * r, gy + Math.sin(t) * r, z];
    quad(
      point(outer, a, gz + 0.17),
      point(outer, b, gz + 0.17),
      point(inner, b, gz + 0.17),
      point(inner, a, gz + 0.17),
      palette.stone,
    );
    quad(
      point(outer, b, gz - 0.17),
      point(outer, a, gz - 0.17),
      point(inner, a, gz - 0.17),
      point(inner, b, gz - 0.17),
      palette.stone,
    );
    quad(
      point(inner, a, gz - 0.17),
      point(inner, a, gz + 0.17),
      point(inner, b, gz + 0.17),
      point(inner, b, gz - 0.17),
      palette.edge,
    );
    quad(
      point(outer, a, gz + 0.17),
      point(outer, a, gz - 0.17),
      point(outer, b, gz - 0.17),
      point(outer, b, gz + 0.17),
      palette.stone,
    );
  }
  box(gx, 0, gz, 2.9, 0.16, 0.7, palette.edge);
  // Flowering plum, with twisting branches and individual porcelain petals.
  const branches = [
    [[0.2, 0.07, -1], [0.05, 0.85, -1], 0.16, 0.12],
    [[0.05, 0.85, -1], [0.38, 1.55, -1.06], 0.12, 0.08],
    [[0.38, 1.55, -1.06], [0.13, 2.35, -1.04], 0.08, 0.035],
    [[0.05, 0.85, -1], [-0.62, 1.48, -1.1], 0.1, 0.055],
    [[-0.62, 1.48, -1.1], [-1.05, 2.1, -1.12], 0.055, 0.02],
    [[0.38, 1.55, -1.06], [1.03, 2, -1.15], 0.065, 0.025],
    [[1.03, 2, -1.15], [1.35, 2.65, -1.1], 0.025, 0.01],
    [[0.13, 2.35, -1.04], [0.53, 2.97, -1.05], 0.035, 0.012],
    [[0.38, 1.55, -1.06], [0.53, 2, -0.43], 0.055, 0.02],
    [[-0.62, 1.48, -1.1], [-0.9, 1.85, -0.5], 0.04, 0.012],
  ];
  branches.forEach(([a, b, r, end]) => rod(a, b, r, palette.wood, end));
  let seed = 47;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  [
    [-0.95, 2.15, -1.1],
    [0.14, 2.43, -1.04],
    [0.52, 2.95, -1.05],
    [1.3, 2.62, -1.1],
    [1.03, 2.08, -1.15],
    [0.53, 2.05, -0.43],
    [-0.91, 1.9, -0.5],
  ].forEach((center) => {
    for (let i = 0; i < 16; i++) {
      const x = center[0] + (random() - 0.5) * 0.75,
        y = center[1] + (random() - 0.5) * 0.55,
        z = center[2] + (random() - 0.5) * 0.6;
      for (let petal = 0; petal < 5; petal++) {
        const t = (petal / 5) * TAU;
        ellipsoid(
          [x + Math.cos(t) * 0.055, y + Math.sin(t) * 0.055, z],
          [0.065, 0.065, 0.035],
          i % 3 === 0 ? palette.pale : palette.blossom,
          6,
          4,
        );
      }
      ellipsoid([x, y, z + 0.035], [0.025, 0.025, 0.025], 0xb69663, 5, 3);
    }
  });
  // Stepping stones curve around the pond.
  for (let i = 0; i < 10; i++)
    ellipsoid(
      [-2.9 + i * 0.67, 0.13, 0.98 + Math.sin(i * 0.5) * 0.8],
      [0.24, 0.065, 0.19],
      i % 2 ? palette.edge : palette.stone,
      9,
      5,
    );
  [
    [-1.9, 0, -1.2, 0.4],
    [2.1, 0, -1.25, 0.4],
    [4.65, 0, 0.2, 0.35],
    [-4.7, 0, 0.6, 0.3],
  ].forEach(([x, y, z, s]) => {
    ellipsoid([x, y + s * 0.55, z], [s * 0.68, s, s * 0.6], palette.rock, 8, 6);
    ellipsoid(
      [x + 0.14, 0.12, z + 0.2],
      [s, 0.13, s * 0.6],
      palette.jade,
      12,
      6,
    );
  });
  for (let i = 0; i < 5; i++) {
    const x = 4.25 + i * 0.16,
      z = -1.35 + (i % 2) * 0.2,
      h = 1.25 + (i % 3) * 0.28;
    rod([x, 0.05, z], [x - 0.1, h, z], 0.026, palette.roof, 0.02, 6);
    for (let j = 1; j < 4; j++) {
      const y = (j * h) / 4;
      rod(
        [x - (0.1 * y) / h, y, z],
        [x - (0.1 * y) / h, y + 0.035, z],
        0.04,
        palette.jade,
        0.04,
        6,
      );
      [-1, 1].forEach((side) =>
        ellipsoid(
          [x + side * 0.17, y + 0.18, z],
          [0.23, 0.038, 0.075],
          palette.jade,
          8,
          4,
        ),
      );
    }
  }
  rod([-1.7, 0.1, 0.3], [-1.7, 0.65, 0.3], 0.09, palette.edge);
  box(-1.7, 0.65, 0.3, 0.35, 0.32, 0.35, palette.stone);
  box(-1.7, 0.72, 0.49, 0.14, 0.16, 0.02, palette.red);
  ellipsoid([-1.7, 1.02, 0.3], [0.31, 0.1, 0.31], palette.roof, 8, 4);
  ellipsoid([-1.7, 1.15, 0.3], [0.06, 0.1, 0.06], palette.edge, 8, 4);
  return new Float32Array(vertices);
}

const vertexSource = `
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec3 aColor;
uniform vec3 uRight; uniform vec3 uUp; uniform vec3 uBack; uniform vec2 uSize;
varying vec3 vNormal; varying vec3 vColor;
void main() {
 vec3 p = aPosition - vec3(0.0, 1.15, 0.0);
 gl_Position = vec4(dot(p,uRight)/uSize.x, dot(p,uUp)/uSize.y, -dot(p,uBack)/25.0, 1.0);
 vNormal = aNormal; vColor = aColor;
}`;
const fragmentSource = `
precision mediump float;
varying vec3 vNormal; varying vec3 vColor; uniform float uDark; uniform float uHighlight;
void main() {
 vec3 n = normalize(vNormal);
 float diffuse = max(dot(n, normalize(vec3(-3.0,7.0,5.0))),0.0);
 vec3 color = vColor * (.64 + .36 * diffuse);
 color = mix(color, color * .70 + vec3(.04,.045,.04), uDark);
 gl_FragColor = vec4(color + vec3(uHighlight),1.0);
}`;

export function createGarden(canvas, host, journey) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  if (!gl) return null;
  let frame = 0,
    disposed = false,
    paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = true,
    dirty = true,
    hovered = false,
    progress = 0,
    angle = 0.19,
    pointer = 0;
  let width = 1,
    height = 1,
    halfWidth = 6.8,
    halfHeight = 4;
  const shaders = [],
    buffers = [],
    program = gl.createProgram();
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    shaders.push(shader);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error('Garden shader unavailable');
    gl.attachShader(program, shader);
  };
  try {
    compile(gl.VERTEX_SHADER, vertexSource);
    compile(gl.FRAGMENT_SHADER, fragmentSource);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error('Garden renderer unavailable');
  } catch {
    shaders.forEach((s) => gl.deleteShader(s));
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const data = gardenGeometry(),
    buffer = gl.createBuffer();
  buffers.push(buffer);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  ['aPosition', 'aNormal', 'aColor'].forEach((name, i) => {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 36, i * 12);
  });
  const uniform = Object.fromEntries(
    ['uRight', 'uUp', 'uBack', 'uSize', 'uDark', 'uHighlight'].map((name) => [
      name,
      gl.getUniformLocation(program, name),
    ]),
  );
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);
  const places = [
    ['projects', [-3.25, 0.05, 1.5]],
    ['about', [0.2, 0.05, -0.45]],
    ['gallery', [3.35, 0.05, 0.65]],
  ].map(([id, point]) => ({
    element: host.querySelector(`[data-place="${id}"]`),
    point,
  }));
  const objectBounds = [
    ['projects', [-4.6, 0, -1.4], [-1.9, 3.4, 1.3]],
    ['about', [-1.5, 0.1, -1.7], [1.8, 3.4, -0.1]],
    ['gallery', [2, 0, -0.7], [4.8, 2.75, -0.2]],
  ].map(([id, min, max]) => ({
    element: host.querySelector(`[data-object="${id}"]`),
    corners: Array.from({ length: 8 }, (_, i) => [
      i & 1 ? min[0] : max[0],
      i & 2 ? min[1] : max[1],
      i & 4 ? min[2] : max[2],
    ]),
  }));
  const measure = () => {
    width = host.clientWidth;
    height = host.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    halfHeight = Math.max(2.8, (6.6 * height) / Math.max(width, 1));
    halfWidth = (halfHeight * width) / Math.max(height, 1);
    dirty = true;
  };
  const updateScroll = () => {
    const rect = journey.getBoundingClientRect(),
      travel = Math.max(1, journey.offsetHeight - (window.innerHeight - 64));
    progress = Math.max(0, Math.min(1, (64 - rect.top) / travel));
    journey.style.setProperty('--journey', progress.toFixed(4));
    dirty = true;
  };
  const move = (event) => {
    pointer = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 0.06;
    dirty = true;
  };
  const leave = () => {
    pointer = 0;
    hovered = false;
    dirty = true;
  };
  const hover = (event) => {
    hovered = Boolean(event.target.closest('[data-place]'));
    dirty = true;
  };
  const theme = () => {
    dirty = true;
  };
  const contextLost = (event) => {
    event.preventDefault();
    host.dataset.rendered = 'false';
    cancelAnimationFrame(frame);
  };
  canvas.addEventListener('webglcontextlost', contextLost);
  const render = () => {
    if (disposed || gl.isContextLost()) return;
    if (visible && !document.hidden) {
      const target = paused ? angle : 0.19 - progress * 0.42 + pointer,
        moving = Math.abs(target - angle) > 0.0001;
      angle += (target - angle) * 0.055;
      if (dirty || moving) {
        const back = unit([Math.sin(angle) * 12, 8.5, Math.cos(angle) * 12]),
          right = unit(cross([0, 1, 0], back)),
          up = cross(back, right);
        gl.uniform3fv(uniform.uRight, right);
        gl.uniform3fv(uniform.uUp, up);
        gl.uniform3fv(uniform.uBack, back);
        gl.uniform2f(uniform.uSize, halfWidth, halfHeight);
        gl.uniform1f(
          uniform.uDark,
          document.documentElement.dataset.theme === 'dark' ? 1 : 0,
        );
        gl.uniform1f(uniform.uHighlight, hovered ? 0.018 : 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, data.length / 9);
        places.forEach(({ element, point }) => {
          const p = sub(point, [0, 1.15, 0]);
          element.style.left = `${((dot(p, right) / halfWidth) * 0.5 + 0.5) * 100}%`;
          element.style.top = `${((-dot(p, up) / halfHeight) * 0.5 + 0.5) * 100}%`;
        });
        // Native links follow the projected objects, including on touch screens.
        objectBounds.forEach(({ element, corners }) => {
          const projected = corners.map((point) => {
            const p = sub(point, [0, 1.15, 0]);
            return [
              ((dot(p, right) / halfWidth) * 0.5 + 0.5) * 100,
              ((-dot(p, up) / halfHeight) * 0.5 + 0.5) * 100,
            ];
          });
          const xs = projected.map((p) => p[0]);
          const ys = projected.map((p) => p[1]);
          element.style.left = `${Math.min(...xs)}%`;
          element.style.top = `${Math.min(...ys)}%`;
          element.style.width = `${Math.max(...xs) - Math.min(...xs)}%`;
          element.style.height = `${Math.max(...ys) - Math.min(...ys)}%`;
        });
        host.dataset.rendered = 'true';
        dirty = false;
      }
    }
    frame = requestAnimationFrame(render);
  };
  const resize = new ResizeObserver(measure);
  resize.observe(host);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    dirty = true;
  });
  intersection.observe(host);
  const mutation = new MutationObserver(theme);
  mutation.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  window.addEventListener('scroll', updateScroll, { passive: true });
  host.addEventListener('pointermove', move, { passive: true });
  host.addEventListener('pointerleave', leave);
  host.addEventListener('pointerover', hover);
  host.addEventListener('focusin', hover);
  host.addEventListener('focusout', leave);
  document.addEventListener('visibilitychange', theme);
  measure();
  updateScroll();
  render();
  return {
    setPaused(value) {
      paused = value;
      dirty = true;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      mutation.disconnect();
      window.removeEventListener('scroll', updateScroll);
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerleave', leave);
      host.removeEventListener('pointerover', hover);
      host.removeEventListener('focusin', hover);
      host.removeEventListener('focusout', leave);
      document.removeEventListener('visibilitychange', theme);
      canvas.removeEventListener('webglcontextlost', contextLost);
      buffers.forEach((b) => gl.deleteBuffer(b));
      shaders.forEach((s) => gl.deleteShader(s));
      gl.deleteProgram(program);
    },
  };
}
