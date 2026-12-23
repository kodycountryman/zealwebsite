// The Zeal+ heartbeat mark as a cut-metal blade, drawn along its own centre line.
// Bundled into assets/js/mark3d.js (see README).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BufferGeometry, Float32BufferAttribute,
  MeshPhysicalMaterial, MeshBasicMaterial, SphereGeometry, PlaneGeometry, BoxGeometry, ShaderMaterial, AdditiveBlending,
  PMREMGenerator, DirectionalLight, PointLight, Color, BackSide, DoubleSide, ACESFilmicToneMapping, Vector3,
} from 'three';

// Outline of the logo, as matching upper and lower points from left tip to right tip (brand kit coordinates).
const UP = [[16.7, 476.5], [180.1, 454.4], [234.3, 351.3], [291.9, 488.5], [436.2, 214.6], [450, 401.8], [398.5, 553.7], [512.6, 415.6], [540.1, 445.9], [595.7, 382.2], [629.9, 454.4], [958.2, 475.8]];
const LO = [[16.7, 476.5], [191.2, 476.5], [228.6, 410.1], [289.3, 544.7], [404.5, 334.2], [412.6, 400.8], [313.7, 694.3], [518.3, 458.9], [540.7, 481.5], [590.1, 428.1], [617.3, 476.6], [958.2, 475.8]];
const CX = 487, CY = 454, K = 1 / 100;
const pt = ([x, y]) => [(x - CX) * K, (CY - y) * K];
const up = UP.map(pt), lo = LO.map(pt);
const mid = up.map((p, i) => [(p[0] + lo[i][0]) / 2, (p[1] + lo[i][1]) / 2]);
const len = [0];
for (let i = 1; i < mid.length; i++) len[i] = len[i - 1] + Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1]);
const TOTAL = len[len.length - 1];
const STEPS = 10;

/** Point on the centre line, t from 0 to 1. */
function along(t) {
  const d = Math.max(0, Math.min(1, t)) * TOTAL;
  let i = 1;
  while (i < len.length - 1 && len[i] < d) i++;
  const k = (d - len[i - 1]) / (len[i] - len[i - 1]);
  return [mid[i - 1][0] + (mid[i][0] - mid[i - 1][0]) * k, mid[i - 1][1] + (mid[i][1] - mid[i - 1][1]) * k];
}

function blade() {
  const pos = [], ts = [], col = [], nor = [];
  const deep = new Color('#4d86cf'), blue = new Color('#89BFFF'), light = new Color('#d3e7ff');
  const mix = (a, b, k) => a + (b - a) * k;
  const ring = (i, k) => {
    const L = (a, n) => mix(a[i][n], a[i + 1][n], k);
    const w = (j) => Math.hypot(up[j][0] - lo[j][0], up[j][1] - lo[j][1]);
    const width = mix(Math.min(w(i), 0.62), Math.min(w(i + 1), 0.62), k);
    const ridge = 0.05 + width * 0.5, edge = 0.03 + width * 0.16;
    const u = [L(up, 0), L(up, 1)], l = [L(lo, 0), L(lo, 1)], c = [(u[0] + l[0]) / 2, (u[1] + l[1]) / 2];
    return { t: mix(len[i], len[i + 1], k) / TOTAL, p: [[...u, edge], [...c, ridge], [...l, edge], [...l, -edge], [...c, -ridge], [...u, -edge]] };
  };
  const put = (v, t) => {
    pos.push(...v); ts.push(t);
    const g = Math.max(0, Math.min(1, (v[1] + 2.4) / 4.8 * 0.6 + (v[0] + 4.7) / 9.4 * 0.4));
    const c = g < 0.5 ? deep.clone().lerp(blue, g * 2) : blue.clone().lerp(light, g * 2 - 1);
    col.push(c.r, c.g, c.b);
  };
  for (let i = 0; i < up.length - 1; i++) for (let s = 0; s < STEPS; s++) {
    const a = ring(i, s / STEPS), b = ring(i, (s + 1) / STEPS);
    for (let j = 0; j < 6; j++) {
      const n = (j + 1) % 6;
      // One normal per quad, so the twisted faces stay smooth instead of striping.
      const [A, B, C, D] = [a.p[j], b.p[n], a.p[n], b.p[j]].map((v) => new Vector3(...v));
      const q = B.sub(A).cross(D.sub(C)).normalize();
      for (let v = 0; v < 6; v++) nor.push(q.x, q.y, q.z);
      put(a.p[j], a.t); put(a.p[n], a.t); put(b.p[j], b.t);
      put(b.p[j], b.t); put(a.p[n], a.t); put(b.p[n], b.t);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aT', new Float32BufferAttribute(ts, 1));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  return g;
}

/** A dark studio with a few soft lights, so the facets have something to reflect. */
function studio(renderer) {
  const s = new Scene();
  s.add(new Mesh(new SphereGeometry(20, 24, 16), new MeshBasicMaterial({ color: '#070a10', side: BackSide })));
  const box = (color, power, w, h, x, y, z) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box('#ffffff', 9, 10, 2.2, 0, 11, 5);
  box('#a8d0ff', 6, 3, 12, -12, 1, 5);
  box('#6aa3e8', 5, 3, 12, 12, -2, 3);
  box('#ffffff', 5, 1, 9, 6, 3, 12);
  box('#3a6fb8', 4, 14, 3, 0, -11, 2);
  const gen = new PMREMGenerator(renderer);
  const env = gen.fromScene(s, 0.03).texture;
  gen.dispose();
  return env;
}

const glowShader = (color) => new ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending,
  uniforms: { uA: { value: 0 }, uC: { value: new Color(color) } },
  vertexShader: 'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec2 vU;uniform float uA;uniform vec3 uC;void main(){float d=max(0.,1.-length(vU));gl_FragColor=vec4(uC,pow(d,2.6)*uA);}',
});

export function createMark(canvas, { still = false, mode = 'hero' } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new Scene();
  scene.environment = studio(renderer);
  const camera = new PerspectiveCamera(30, 1, 0.1, 200);
  const rig = new Group();
  scene.add(rig);

  const uni = { uReveal: { value: 0 }, uPulse: { value: -1 }, uEdge: { value: 1 }, uKick: { value: 0 } };
  const mat = new MeshPhysicalMaterial({ vertexColors: true, metalness: 0.62, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12, side: DoubleSide, envMapIntensity: 1.15 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aT;varying float vT;uniform float uPulse;uniform float uKick;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT;float b=exp(-pow((aT-uPulse)/.035,2.));transformed.z*=1.+b*(.22+uKick*.5);transformed.y+=b*.03;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vT;uniform float uReveal;uniform float uPulse;uniform float uEdge;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vT>uReveal)discard;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat pu=exp(-pow((vT-uPulse)/.03,2.));float tail=vT<uPulse?exp((vT-uPulse)/.09)*.35:0.;float ed=exp((vT-uReveal)/.03)*uEdge;totalEmissiveRadiance+=vec3(.42,.68,1.)*(pu*.9+tail+ed*2.6);');
  };
  const mark = new Mesh(blade(), mat);
  rig.add(mark);

  // The flat line running off both sides of the screen.
  const lineMat = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uHead: { value: -60 }, uPulseX: { value: -99 } },
    vertexShader: 'varying float vX;void main(){vX=(modelMatrix*vec4(position,1.)).x;vec4 w=modelMatrix*vec4(position,1.);vX=position.x+modelMatrix[3].x-0.;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: 'varying float vX;uniform float uHead;uniform float uPulseX;void main(){if(vX>uHead)discard;float h=exp(-abs(vX-uHead)*1.4);float p=exp(-pow((vX-uPulseX)/.9,2.));gl_FragColor=vec4(mix(vec3(.42,.64,.91),vec3(.86,.94,1.),max(h,p)),.55+.45*max(h,p));}',
  });
  const L = 40;
  const mkLine = (from, dir, y) => {
    const g = new BoxGeometry(L, 0.018, 0.018); g.translate(from + dir * L / 2, y, 0);
    const m = new Mesh(g, lineMat); rig.add(m); return m;
  };
  const left = up[0][0], right = up[up.length - 1][0], baseY = up[0][1];
  mkLine(left + 0.12, -1, baseY); mkLine(right - 0.12, 1, up[up.length - 1][1]);

  const spark = new Mesh(new PlaneGeometry(2.6, 2.6), glowShader('#b9dbff'));
  const halo = new Mesh(new PlaneGeometry(17, 11), glowShader('#3f7fd6'));
  halo.position.z = -2.2; halo.renderOrder = -1;
  rig.add(spark); scene.add(halo);

  const key = new DirectionalLight('#ffffff', 2.4); key.position.set(-3, 6, 7); scene.add(key);
  const rim = new DirectionalLight('#6aa3e8', 3); rim.position.set(6, -3, -4); scene.add(rim);
  const lamp = new PointLight('#bfe0ff', 0, 14, 1.6); rig.add(lamp);

  let w = 0, h = 0, dist = 20, scroll = 0, running = false, raf = 0, last = 0;
  let clock = 0, beatT = -1, nextBeat = 0, kick = 0, drawn = still;
  const aim = { x: 0, y: 0 }, now = { x: 0, y: 0 };
  let onDrawn = null;

  function resize() {
    w = canvas.clientWidth; h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 700 ? 2 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Wide screens fit the whole mark; tall ones let the tips run off the edges.
    const span = camera.aspect > 1 ? 12.4 : 6.4;
    dist = span / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    const tall = (mode === 'hero' ? 8.2 : 6.9) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    dist = Math.max(dist, tall);
    camera.updateProjectionMatrix();
    if (!running) frame(0);
  }

  const ease = (x) => 1 - Math.pow(1 - x, 3);
  const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  function frame(dt) {
    clock += dt;
    // Draw-in: the flat line runs in, then the mark is traced point by point.
    const T0 = 0.75, T1 = 1.5;
    if (!drawn) {
      const a = Math.min(1, clock / T0), b = Math.max(0, Math.min(1, (clock - T0) / T1));
      const vis = Math.tan((camera.fov * Math.PI) / 360) * dist * camera.aspect + 1;
      lineMat.uniforms.uHead.value = b >= 1 ? right + (clock - T0 - T1) * 26 : left - vis * 0.9 * (1 - ease(a)) + (b > 0 ? 0.2 : 0);
      uni.uReveal.value = b > 0 ? io(b) : -0.1;
      const p = b > 0 ? along(io(b)) : [lineMat.uniforms.uHead.value, baseY];
      spark.position.set(p[0], p[1], 0.5); lamp.position.set(p[0], p[1], 1.4);
      spark.material.uniforms.uA.value = 0.95; lamp.intensity = 26;
      halo.material.uniforms.uA.value = 0.32 * b;
      if (b >= 1) { drawn = true; kick = 1; nextBeat = clock + 1.6; onDrawn?.(); }
    } else {
      uni.uReveal.value = 2;
      uni.uEdge.value = 0;
      lineMat.uniforms.uHead.value = Math.min(99, Math.max(lineMat.uniforms.uHead.value, right) + dt * 34);
      if (still) lineMat.uniforms.uHead.value = 99;
      if (!still && beatT < 0 && clock > nextBeat) beatT = 0;
      if (beatT >= 0) {
        beatT += dt / 1.25;
        const t = -0.25 + beatT * 1.5;
        uni.uPulse.value = t;
        const p = t < 0 ? [left + t * 14, baseY] : t > 1 ? [right + (t - 1) * 14, baseY] : along(t);
        lineMat.uniforms.uPulseX.value = t < 0 || t > 1 ? p[0] : -99;
        spark.position.set(p[0], p[1], 0.5); lamp.position.set(p[0], p[1], 1.4);
        const on = Math.sin(Math.min(1, beatT) * Math.PI);
        spark.material.uniforms.uA.value = 0.5 * on; lamp.intensity = 15 * on;
        if (beatT >= 1) { beatT = -1; nextBeat = clock + 1.5; uni.uPulse.value = -1; }
      } else { spark.material.uniforms.uA.value *= 0.9; lamp.intensity *= 0.9; }
      halo.material.uniforms.uA.value = 0.34 + kick * 0.5 + (beatT >= 0 ? Math.sin(beatT * Math.PI) * 0.1 : 0);
    }
    kick *= Math.pow(0.03, dt);
    uni.uKick.value = kick;
    now.x += (aim.x - now.x) * Math.min(1, dt * 4); now.y += (aim.y - now.y) * Math.min(1, dt * 4);

    const s = mode === 'hero' ? scroll : 0;
    const e = s * s * (3 - 2 * s);
    rig.rotation.set(-0.06 + now.y * 0.16 + e * 0.25, -0.34 + now.x * 0.42 + Math.sin(clock * 0.45) * 0.05 - e * 1.05, 0);
    rig.scale.setScalar(1 + kick * 0.07);
    // Scroll flies the camera through the gap under the tall peak.
    const wide = camera.aspect > 1;
    const view = 2 * Math.tan((camera.fov * Math.PI) / 360) * dist;
    const drop = mode === 'hero' ? view * (wide ? 0.11 : 0.18) : 0;
    const c = { x: wide ? 0 : -0.45, y: -0.6 - drop };
    camera.position.set(c.x + (-0.5 - c.x) * e, c.y + (0.1 - c.y) * e, dist * (1 - e) + 0.6 * e);
    camera.lookAt(new Vector3(camera.position.x, camera.position.y, camera.position.z - 10));
    renderer.render(scene, camera);
  }

  function loop(ts) {
    if (!running) return;
    const dt = Math.min(drawn ? 0.05 : 0.2, (ts - last) / 1000 || 0); last = ts;
    frame(dt);
    raf = requestAnimationFrame(loop);
  }

  new ResizeObserver(resize).observe(canvas);
  resize();
  return {
    play() { if (running || still) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); },
    pause() { running = false; cancelAnimationFrame(raf); },
    setScroll(p) { scroll = p; if (still) frame(0); },
    point(x, y) { aim.x = x; aim.y = y; },
    beat() { if (drawn && !still) { beatT = 0; kick = 0.8; } },
    onDrawn(fn) { if (drawn) fn(); else onDrawn = fn; },
  };
}
