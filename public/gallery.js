// Runs the 3D gallery behind the TV page: the paintings on the wall, the camera, and everything that moves.
// The page still lays out its flat picture frames, but hides them. The camera lines a 3D painting up with that spot,
// so words, stamps and buttons land in the right place, and the flat look can take over at any moment.
import * as T from './three.js';
import { buildRoom, light, spotX, DEEP, END, HANG } from './room.js';
import { Oil } from './paint.js';
import { Puppet } from './puppet.js';

const W = 2.4, H = 1.8, RIM = 0.3, OUT = H + RIM * 2, FOV = 32, tan = Math.tan((FOV * Math.PI) / 360);
const v3 = (x, y, z) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const bounce = (x) => { x = clamp(x); return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; };

// ---- Frames. The price decides which one a painting gets. ----
export const tier = (price) => (!price ? 'none' : price <= 150 ? 'card' : price <= 300 ? 'wood' : price <= 500 ? 'silver' : price < 700 ? 'gold' : 'jewel');
function sweep(profile, w = W, h = H) { // runs a molding around the picture, with neat corners
  const pos = [], nor = [], uv = [], idx = [], n = profile.length; let run = 0;
  const slope = profile.map((_, i) => { const a = profile[Math.max(0, i - 1)], b = profile[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; });
  for (const [ox, oy, len, across] of [[0, 1, w, h], [1, 0, h, w], [0, -1, w, h], [-1, 0, h, w]]) {
    const start = pos.length / 3;
    profile.forEach(([o, z], j) => { for (const s of [-1, 1]) { const along = s * (len / 2 + o), off = across / 2 + o; pos.push(ox * off + oy * along, oy * off - ox * along, z); nor.push(ox * slope[j][0], oy * slope[j][0], slope[j][1]); uv.push((along + run) / 0.6, j / (n - 1)); } });
    for (let j = 0; j < n - 1; j++) { const a = start + j * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } run += len;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
const curve = (pts) => new T.CatmullRomCurve3(pts.map(([a, b]) => v3(a, b, 0)), false, 'catmullrom', 0.35).getPoints(22).map((p) => [p.x, p.y]);
let kit;
function frames() {
  if (kit) return kit;
  const carve = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#777'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round';
    for (const x of [-128, 0, 128, 256]) for (const [w, k] of [[20, '#444'], [12, '#bbb'], [5, '#fff']]) { g.lineWidth = w; g.strokeStyle = k; g.beginPath(); g.moveTo(x, 200); g.bezierCurveTo(x + 40, 60, x + 110, 60, x + 100, 130); g.bezierCurveTo(x + 94, 170, x + 52, 160, x + 62, 122); g.stroke(); g.beginPath(); g.moveTo(x + 60, 196); g.quadraticCurveTo(x + 110, 220, x + 128, 176); g.stroke(); g.beginPath(); g.moveTo(x + 14, 60); g.quadraticCurveTo(x + 40, 30, x + 70, 46); g.stroke(); }
    const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.repeat.set(1, 1); t.anisotropy = 8; return t; })();
  const ripple = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 8; const g = c.getContext('2d'); for (let x = 0; x < 128; x++) { const k = 128 + 90 * Math.sin((x / 128) * Math.PI * 16); g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(x, 0, 1, 8); } const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; return t; })();
  const grain = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#a8713f'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${Math.random() < 0.6 ? '70,36,12' : '225,170,110'},.16)`; g.fillRect(Math.random() * 256, Math.random() * 256, 60 + Math.random() * 190, 1 + Math.random() * 2); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return t; })();
  const std = (o) => new T.MeshStandardMaterial(o), P = new T.MeshPhysicalMaterial({ color: '#fff', roughness: 0.04, metalness: 0.1, clearcoat: 1, envMapIntensity: 2.6 });
  const rich = [[0, 0.1], [0.012, 0.16], [0.05, 0.165], [0.07, 0.12], [0.1, 0.13], [0.17, 0.25], [0.24, 0.24], [0.27, 0.17], [0.3, 0.16], [0.31, 0.02]], plain = [[0, 0.1], [0.02, 0.15], [0.05, 0.13], [0.09, 0.15], [0.22, 0.17], [0.27, 0.13], [0.28, 0.02]];
  const lip = sweep(curve([[-0.005, 0.1], [0.0, 0.145], [0.03, 0.155], [0.045, 0.12]])), M = { gold: std({ color: '#e0a83f', metalness: 1, roughness: 0.3, bumpMap: carve, bumpScale: 5, envMapIntensity: 1.25 }), silver: std({ color: '#cfd6dc', metalness: 1, roughness: 0.24, bumpMap: carve, bumpScale: 2.2, envMapIntensity: 1.2 }), walnut: std({ color: '#4b2816', roughness: 0.34 }), oak: std({ map: grain, roughness: 0.55 }), card: std({ color: '#b98a55', roughness: 0.95, bumpMap: ripple, bumpScale: 2.5, envMapIntensity: 0.4 }), tape: std({ color: '#c9ced3', roughness: 0.35, metalness: 0.45 }), trim: std({ color: '#e0a83f', metalness: 1, roughness: 0.25 }) };
  const G = { rich: sweep(curve(rich)), plain: sweep(curve(plain)), lip, flat: sweep([[-0.01, 0.1], [-0.01, 0.13], [0.25, 0.13], [0.25, 0.02]]) };
  const rosette = T.mergeGeometries([new T.SphereGeometry(0.075, 14, 10).scale(1, 1, 0.6), ...Array.from({ length: 8 }, (_, i) => new T.SphereGeometry(0.06, 10, 8).scale(1.7, 0.8, 0.5).translate(0.13, 0, -0.01).rotateZ((i * Math.PI) / 4))]);
  const gem = new T.OctahedronGeometry(0.062, 1).scale(1, 1, 0.7), corners = [-1, 1].flatMap((x) => [-1, 1].map((y) => [x * (W / 2 + 0.17), y * (H / 2 + 0.17)])), shade = ['#ff2140', '#1fd070', '#2a72ff', '#ff2140', '#b04cff', '#ffb01f'];
  const gems = shade.map((c) => { const m = P.clone(); m.color.set(c); m.emissive.set(c); m.emissiveIntensity = 0.55; return m; });
  const mesh = (g, m) => { const x = new T.Mesh(g, m); x.castShadow = true; return x; };
  const make = {
    start: () => [mesh(G.plain, M.walnut), mesh(lip, M.trim)],
    none: () => [],
    card: () => [mesh(G.flat, M.card), ...corners.map(([x, y], i) => { const t = mesh(new T.PlaneGeometry(0.62, 0.17), M.tape); t.position.set(x * 0.985, y * 0.975, 0.137); t.rotation.z = (x * y > 0 ? -1 : 1) * (0.75 + i * 0.05); return t; })],
    wood: () => [mesh(G.plain, M.oak), mesh(lip, M.walnut)],
    silver: () => [mesh(G.rich, M.silver), mesh(lip, M.walnut)],
    gold: () => [mesh(G.rich, M.gold), mesh(lip, M.trim), ...corners.map(([x, y]) => { const r = mesh(rosette, M.trim); r.position.set(x, y, 0.23); return r; })],
    jewel: () => { const list = make.gold(), at = (x, y, i, k = 1) => { const g = mesh(gem, gems[i % gems.length]); g.position.set(x, y, 0.262); g.scale.setScalar(k); list.push(g); }; corners.forEach(([x, y], i) => at(x, y, i, 1.5)); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) if (s > 0 || Math.abs(i - 3) > 1) at((i / 6 - 0.5) * W * 0.8, s * (H / 2 + 0.18), i + (s > 0 ? 1 : 3), i === 3 ? 1.45 : 0.85); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) at(s * (W / 2 + 0.18), (i / 4 - 0.5) * H * 0.76, i + 2, 0.85);
      const crown = new T.Shape(); [[-0.3, 0], [0.3, 0], [0.36, 0.28], [0.17, 0.13], [0, 0.36], [-0.17, 0.13], [-0.36, 0.28]].forEach(([x, y], i) => crown[i ? 'lineTo' : 'moveTo'](x, y)); const c = mesh(new T.ExtrudeGeometry(crown, { depth: 0.06, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), M.trim); c.position.set(0, H / 2 + 0.29, 0.1); list.push(c); [[-0.36, 0.3], [0, 0.39], [0.36, 0.3]].forEach(([x, y], i) => { const g = mesh(gem, gems[i]); g.position.set(x, H / 2 + 0.29 + y, 0.14); list.push(g); }); return list; },
  };
  return (kit = { make, M });
}

// ---- One painting on the wall. ----
const canvasGeo = new T.PlaneGeometry(W, H), clock = { value: 0 };
class Work {
  constructor(i, strokes, oil) {
    this.i = i; this.strokes = strokes; this.group = new T.Group(); this.group.position.set(spotX(i), HANG, 0);
    const mat = (this.mat = new T.MeshPhysicalMaterial({ roughness: 1, bumpScale: 5, color: '#dcebff', clearcoat: 0.12, clearcoatRoughness: 0.3, envMapIntensity: 0.36, emissive: '#f2f7ff', emissiveIntensity: 0.3 }));
    this.canvas = new T.Mesh(canvasGeo, mat); this.canvas.position.z = 0.1; this.canvas.castShadow = this.canvas.receiveShadow = true; this.group.add(this.canvas); this.frame = new T.Group(); this.group.add(this.frame);
    this.load(oil);
  }
  load(oil) { // `oil` is a finished or half-finished painting
    this.color?.dispose(); this.relief?.dispose(); this.oil = oil; const t = (c, space) => { const x = new T.CanvasTexture(c); x.colorSpace = space; x.anisotropy = 8; return x; };
    this.color = t(oil.color, T.SRGBColorSpace); this.relief = t(oil.relief, T.NoColorSpace); Object.assign(this.mat, { map: this.color, emissiveMap: this.color, bumpMap: this.relief, roughnessMap: this.relief }); this.mat.needsUpdate = true; this.big = oil.w > 700;
  }
  paint(share) { this.oil.to(share); this.color.needsUpdate = this.relief.needsUpdate = true; }
  sharp() { if (!this.big) { const o = new Oil(this.strokes, 1280); o.to(1); this.load(o); } }
  shrink() { if (this.big) { const o = new Oil(this.strokes, 512); o.to(1); this.load(o); } } // paintings seen from far away use much less memory
  // The most expensive painting slides down through its own frame, and comes out in ribbons.
  shred(k) { // k is how far it has slid, from 0 to 1
    if (!this.strips) { const N = 18; this.strips = new T.Group(); for (let i = 0; i < N; i++) { const g = new T.PlaneGeometry(W / N, H, 1, 16), uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setX(j, (i + uv.getX(j)) / N); const m = new T.Mesh(g, this.mat); m.castShadow = true; m.position.set((i + 0.5) * W / N - W / 2, 0, 0.045); m.base = g.attributes.position.array.slice(); this.strips.add(m); } this.group.add(this.strips); this.canvas.visible = false; }
    this.strips.children.forEach((m, i) => { const p = m.geometry.attributes.position, lag = ((i * 7) % 18) / 18; for (let j = 0; j < p.count; j++) { const y = m.base[j * 3 + 1] - k * (0.56 + 0.07 * lag) * H, out = Math.max(0, -H / 2 - 0.12 - y); p.setXYZ(j, m.base[j * 3] * (1 - Math.min(0.22, out * 0.9)) + 0.05 * out * Math.sin(i * 2.4 + clock.value * 2.2 + out * 3), y, 0.03 * out * Math.sin(i * 1.7 + clock.value * 1.6)); } p.needsUpdate = true; m.geometry.computeVertexNormals(); });
  }
  mend() { if (!this.strips) return; this.group.remove(this.strips); this.strips.children.forEach((m) => m.geometry.dispose()); this.strips = null; this.canvas.visible = true; }
  dress(kind) { this.kind = kind; this.frame.clear(); for (const m of frames().make[kind]()) this.frame.add(m); this.group.rotation.z = kind === 'none' ? -0.055 : kind === 'card' ? 0.022 : 0; }
  label(big, small) {
    if (!this.plaque) { const c = document.createElement('canvas'); c.width = 768; c.height = 160; const m = new T.MeshStandardMaterial({ metalness: 0.55, roughness: 0.38, color: '#ffffff' }); this.plaque = new T.Mesh(new T.BoxGeometry(1.3, 0.271, 0.03), [0, 1, 2, 3].map(() => frames().M.trim).concat([m, frames().M.trim])); this.plaque.position.set(0, -H / 2 - RIM + 0.05, 0.3); this.plaque.rotation.x = -0.1; this.group.add(this.plaque); this.ink = c; m.map = new T.CanvasTexture(c); m.map.colorSpace = T.SRGBColorSpace; m.map.anisotropy = 8; }
    const g = this.ink.getContext('2d'), f = (t, px, w, y) => { let n = px; do { g.font = `${w} ${n}px "Iowan Old Style",Palatino,Georgia,serif`; n -= 2; } while (g.measureText(t).width > 710 && n > 20); g.fillText(t, 384, y); };
    const k = g.createLinearGradient(0, 0, 0, 160); k.addColorStop(0, '#f6d58a'); k.addColorStop(1, '#c08a32'); g.fillStyle = k; g.fillRect(0, 0, 768, 160); g.strokeStyle = '#5e3f10'; g.lineWidth = 4; g.strokeRect(12, 12, 744, 136); g.fillStyle = '#2e1c04'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (small) { f(big, 58, 700, 60); f(small, 38, 600, 114); } else f(big, 76, 700, 84); this.plaque.material[4].map.needsUpdate = true;
  }
}

// ---- Sparks, fireworks, gold rain and smoke. ----
const POOL = 5200;
class Sparks {
  constructor(scene) {
    const g = (this.g = new T.BufferGeometry()), a = (n) => { const b = new T.BufferAttribute(new Float32Array(POOL * n), n); b.setUsage(35048); return b; };
    this.at = { position: a(3), aV: a(3), aC: a(3), aB: a(4) }; for (const [k, x] of Object.entries(this.at)) g.setAttribute(k, x); this.at.aB.array.fill(-1e4); this.next = 0; this.px = { value: 800 };
    this.mesh = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: clock, px: this.px }, // aB is birth, life, size and pull of the earth
      vertexShader: 'attribute vec3 aV,aC;attribute vec4 aB;uniform float t,px;varying vec3 c;void main(){float k=t-aB.x,l=k/aB.y;if(k<0.||l>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}vec3 p=position+aV*(1.-exp(-1.7*k))/1.7;p.y-=aB.w*k*k;float f=1.-l;c=aC*f*f*(1.+.5*sin(t*31.+position.x*40.+aV.x*90.)*step(.45,l))*(1.+3.*exp(-k*9.));vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(px*aB.z/-m.z,1.2,60.);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*(smoothstep(.55,.1,d)*2.2+pow(max(.0001,1.-d),2.)*.6),1.);}' })); this.mesh.frustumCulled = false; scene.add(this.mesh);
  }
  burst(at, { n = 150, power = 1, life = 1, size = 0.03, pull = 0.5, colors = ['#ffcf5a'], shell = 0, spread = [0, 0, 0], delay = 0 } = {}) {
    const cs = colors.map((c) => new T.Color(c)), { position: p, aV, aC, aB } = this.at;
    for (let k = 0; k < n; k++) { const i = this.next++ % POOL, z = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - z * z), s = power * (shell ? shell + (1 - shell) * Math.random() : Math.random()), c = cs[k % cs.length], j = () => (Math.random() - 0.5) * 2; p.setXYZ(i, at.x + j() * spread[0], at.y + j() * spread[1], at.z + j() * spread[2]); aV.setXYZ(i, r * Math.cos(a) * s, z * s, r * Math.sin(a) * s); aC.setXYZ(i, c.r, c.g, c.b); aB.setXYZW(i, clock.value + delay + 0.001, life * (0.6 + 0.4 * Math.random()), size * (0.7 + 0.6 * Math.random()), pull); }
    for (const x of Object.values(this.at)) x.needsUpdate = true;
  }
}
function goldRain(scene) {
  const n = 420, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(0.075, 0.05); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = n; g.setAttribute('aS', new T.InstancedBufferAttribute(new Float32Array(n * 4).map(() => Math.random()), 4));
  const u = { t: clock, t0: { value: -100 }, o: { value: v3(0, 0, 0) } }, m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: u, vertexShader: 'attribute vec4 aS;uniform float t,t0;uniform vec3 o;varying float s;void main(){float k=t-t0-aS.w*1.7;float a=t*(4.+aS.x*6.)+aS.y*60.,b=t*(3.+aS.z*5.)+aS.x*60.;vec3 p=position;p.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.yz;p.xy=mat2(cos(b),-sin(b),sin(b),cos(b))*p.xy;s=abs(sin(a+b*.5));p+=o+vec3((aS.x-.5)*7.6+.25*sin(t*2.+aS.y*30.),3.1-k*(1.0+aS.z*.7),.3+aS.y*3.6);if(k<0.||p.y<.02)p=vec3(0.,-50.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying float s;void main(){gl_FragColor=vec4(mix(vec3(.34,.17,.03),vec3(1.9,1.25,.42),pow(max(s,.0001),3.)),1.);}' }));
  m.frustumCulled = false; scene.add(m); return (x) => { u.t0.value = clock.value; u.o.value.set(x, HANG, 0); };
}
function smoke(scene) {
  const n = 26, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: n * 3 }, Math.random), 3)); const u = { t: clock, t0: { value: -100 }, o: { value: v3(0, 0, 0) }, px: { value: 800 } };
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: 'uniform float t,t0,px;uniform vec3 o;varying float a;void main(){float k=t-t0-position.x*1.6,l=k/3.;vec3 p=o+vec3(.10*sin(k*2.+position.y*6.)*k*.5+(position.y>.5?.216:-.216),.1+k*.42,.35);a=(k<0.||l>1.)?0.:(1.-l)*.34*smoothstep(0.,.15,l);vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=px*(.10+.34*l)/-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.62,.64,.66),a*pow(max(.0001,1.-d),1.5));}' }));
  m.frustumCulled = false; scene.add(m); return { puff(x, y) { u.t0.value = clock.value; u.o.value.set(x, y, 0); }, px: u.px };
}
// The champion's name, written in the sky by fireworks.
function skywriting(scene) {
  const n = 6500, g = new T.BufferGeometry(), u = { t: clock, t0: { value: -100 }, off: { value: 1e9 }, px: { value: 800 }, big: { value: 1 } }; for (const k of ['position', 'aFrom', 'aV', 'aS']) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: u, vertexShader: 'attribute vec3 aFrom,aV,aS;uniform float t,t0,px,big,off;varying vec3 c;void main(){float k=t-t0-aS.x*.25;if(k<0.||t0<0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}vec3 e=aFrom+aV*(1.-exp(-2.6*k));vec3 p=mix(e,position,smoothstep(.45,1.75,k+aS.y*.25));p+=.06*big*vec3(sin(t*1.7+aS.y*40.),cos(t*1.3+aS.z*40.),0.);float g=max(0.,t-off);p.y-=g*g*(1.+aS.y*3.);float f=.62+.38*sin(t*(3.+aS.y*5.)+aS.z*50.);c=mix(vec3(1.7,.78,.16),vec3(1.7,1.35,.8),aS.z)*f*(1.+2.5*exp(-k*4.))*max(0.,1.-g*.55);vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(px*.30*big/-v.z,2.,40.);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*(smoothstep(.7,.1,d)*1.3+pow(max(.0001,1.-d),2.)*.35),1.);}' }));
  m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
  return { px: u.px, clear() { u.off.value = clock.value; }, write(text, center, right, up, w, h) {
    const c = document.createElement('canvas'), q = c.getContext('2d', { willReadFrequently: true }), font = '700 150px "Iowan Old Style",Palatino,Georgia,serif'; q.font = font; c.width = Math.ceil(q.measureText(text).width) + 30; c.height = 210; q.font = font; q.textBaseline = 'middle'; q.textAlign = 'center'; q.fillText(text, c.width / 2, 108);
    const d = q.getImageData(0, 0, c.width, c.height).data, dots = []; for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 128) dots.push([x + Math.random() * 2 - c.width / 2, c.height / 2 - y - Math.random() * 2]);
    for (let i = dots.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [dots[i], dots[j]] = [dots[j], dots[i]]; }
    const s = Math.min(w / c.width, h / 150), A = g.attributes, parts = Math.max(2, Math.min(5, Math.round(c.width / 230)));
    const used = Math.min(n, Math.round(dots.length * 0.42)); // short names need fewer sparks, or they melt together
    for (let i = 0; i < n; i++) { const [x, y] = dots[i % dots.length], p = center.clone().addScaledVector(right, x * s).addScaledVector(up, y * s), k = ((clamp(Math.floor((x / c.width + 0.5) * parts), 0, parts - 1) + 0.5) / parts - 0.5) * c.width * s, f = center.clone().addScaledVector(right, k), a = Math.random() * 6.283, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z) * h * (0.5 + 0.7 * Math.random()); A.position.setXYZ(i, p.x, p.y, p.z); A.aFrom.setXYZ(i, f.x, f.y, f.z); A.aV.setXYZ(i, z * h * 0.7, Math.sin(a) * r, Math.cos(a) * r); A.aS.setXYZ(i, i < used ? Math.random() : 1e7, Math.random(), Math.random()); }
    for (const x of Object.values(A)) x.needsUpdate = true; u.big.value = s * 16; u.t0.value = clock.value; u.off.value = 1e9;
  } };
}

// ---- The gallery, as the TV page sees it. ----
export function openGallery(host, { mouth = () => 0, sound = {}, tooSlow = () => {}, force = false } = {}) {
  const cv = document.createElement('canvas'); cv.id = 'g3'; cv.setAttribute('aria-hidden', 'true'); host.prepend(cv);
  const r = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.setClearColor('#0e0620');
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 16 / 9, 0.1, 900); scene.fog = new T.FogExp2('#150b28', 0.0205); light(r, scene); const room = buildRoom(scene, { small: matchMedia('(max-width:900px)').matches });
  const spark = new Sparks(scene), rain = goldRain(scene), puffs = smoke(scene), name = skywriting(scene), works = new Map();
  // The lamp on the painting that is being sold.
  const spot = new T.SpotLight('#fff6ea', 13, 12, 0.36, 0.65, 1.7), glint = new T.PointLight('#fffaf0', 3.2, 5, 1.6); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.02; spot.shadow.radius = 5; spot.shadow.camera.near = 1; scene.add(spot, spot.target, glint);
  const beam = new T.Mesh(new T.ConeGeometry(1.75, 4.2, 40, 1, true).translate(0, -2.1, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 1 }, t: clock }, vertexShader: 'varying vec3 n,e;varying float y;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;y=-position.y/4.2;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float k;varying vec3 n,e;varying float y;void main(){float f=pow(max(.0001,abs(dot(normalize(n),normalize(e)))),2.4);gl_FragColor=vec4(vec3(1.,.80,.5)*f*k*.115*pow(max(.0001,1.-y),1.3)*smoothstep(0.,.08,y),1.);}' })); beam.frustumCulled = false; scene.add(beam);
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 480 }, () => Math.random()), 3)); const dust = new T.Points(dg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: clock, px: { value: 800 }, x: { value: 0 } }, vertexShader: 'uniform float t,px,x;varying float a;void main(){vec3 p=vec3(x+(position.x-.5)*6.,.6+4.*fract(position.y+t*.006*(position.z+.3)),.4+position.z*3.6);p.x+=.2*sin(t*.3+position.y*30.);a=.12+.22*sin(t*.8+position.x*50.)*sin(t*.5+position.z*70.);vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(px*.012/-v.z,1.,5.);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(vec3(1.,.82,.55)*max(a,0.)*smoothstep(.5,.1,length(gl_PointCoord-.5)),1.);}' })); dust.frustumCulled = false; scene.add(dust);
  // The velvet cloth that hides each painting until its turn.
  const cg = new T.PlaneGeometry(3.25, 2.75, 72, 44), flat = cg.attributes.position.array.slice(), cloth = new T.Mesh(cg, new T.MeshPhysicalMaterial({ color: '#6d0a1a', roughness: 0.8, sheen: 1, sheenColor: new T.Color('#c2323f'), sheenRoughness: 0.45, side: T.DoubleSide, envMapIntensity: 0.6 })); cloth.castShadow = true; cloth.visible = false; scene.add(cloth);
  const drape = (k) => { const p = cg.attributes.position.array, fall = Math.max(0, k) ** 2 * 5.4, q = clamp(k * 1.6); for (let i = 0; i < p.length; i += 3) { const x = flat[i], y = flat[i + 1], d = (1.375 - y) / 2.75, w = 0.05 + 0.07 * d + 0.16 * q; p[i] = x * (1 - 0.10 * q * (1 - d)) + 0.03 * Math.sin(y * 3 + k * 9) * q; p[i + 1] = y - fall * (1 + 0.16 * Math.sin(x * 4.3 + 1)) * (1 - 0.35 * d * q); p[i + 2] = 0.52 + w * (Math.sin(x * 8.2 + 0.5 * Math.sin(y * 2.2 + k * 6)) * 0.7 + 0.3 * Math.sin(x * 17 + y * 3)) + 0.45 * q * Math.sin(d * 3.14 + k * 5) - 0.10 * (1 - d) * (Math.abs(x) > 1.3 ? 1 : 0); if (HANG + p[i + 1] < 0.03) p[i + 1] = 0.03 - HANG; } cg.attributes.position.needsUpdate = true; cg.computeVertexNormals(); };
  const puppet = new Puppet(W, H); // eyes and a jaw, lent to whichever painting is talking

  // Picture quality steps down by itself if this Mac cannot keep up.
  let level = 0, composer, bloom, size = [0, 0, 1]; const target = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
  function fit() { const w = innerWidth, h = innerHeight, most = [5.2e6, 2.6e6, 1.35e6][level], pr = Math.min(devicePixelRatio || 1, Math.sqrt(most / (w * h))); size = [w, h, pr]; r.setPixelRatio(pr); r.setSize(w, h, false); cam.aspect = w / h; composer?.setPixelRatio(pr); composer?.setSize(w, h); for (const u of [puffs.px, name.px, spark.px, dust.material.uniforms.px]) u.value = (h * pr) / (2 * tan); }
  composer = new T.EffectComposer(r, target); composer.addPass(new T.RenderPass(scene, cam)); bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), 0.42, 0.55, 1.0); composer.addPass(bloom); composer.addPass(new T.OutputPass()); fit(); addEventListener('resize', fit);
  const lower = () => { level++; if (level === 2) room.setSmall(true); if (level > 2) { if (!force) tooSlow(); level = 2; return; } fit(); };

  // The camera glides to wherever it is wanted, and never jumps.
  const at = { p: v3(-10, 2.5, 6.4), q: v3(6, 2.5, 3.6), x: 0, y: 0 }, speed = { p: v3(0, 0, 0), q: v3(0, 0, 0), x: 0, y: 0 }; let want = null, lag = 0.9, mode = 'lobby', on = 0, heat = 0, glow = 0, dim = 1, path = null, rect = null, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const damp = (cur, to, vel, s, dt) => { const w = 2 / s, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), c = cur - to, t = (vel + w * c) * dt; return [to + (c + t) * e, (vel - w * t) * e]; };
  function aim(i, box, now) { // stand where painting i exactly fills the given part of the screen
    const w = innerWidth, h = innerHeight, near = 1 - 0.07 * glow, d = ((h * OUT) / box.h / (2 * tan)) * near, a = -0.235 + (still ? 0 : 0.035 * Math.sin(now * 0.23)), up = still ? 0 : 0.05 * Math.sin(now * 0.31);
    return { p: v3(spotX(i) + Math.sin(a) * d, HANG + 0.12 + up, Math.cos(a) * d), q: v3(spotX(i), HANG, 0.1), x: w / 2 - box.x, y: h / 2 - box.y };
  }
  const poses = {
    lobby: (t) => ({ p: v3(-8.6 + 0.8 * Math.sin(t * 0.07), 2.35 + 0.15 * Math.sin(t * 0.11), 5.9 + 0.5 * Math.cos(t * 0.06)), q: v3(END, 2.55, 4.3 + 0.35 * Math.sin(t * 0.05)), x: 0, y: 0 }),
    roam: (t) => { const n = Math.max(2, on + 1), k = (Math.sin(t * 0.045 - 1.2) + 1) / 2, x = spotX(k * n) - 1.5; return { p: v3(x, 2.4, 5.6), q: v3(x + 5.2, 2.35, 0.4), x: 0, y: 0 }; },
    wall: (t) => { const x = spotX(Math.min(on, 7) * 0.5 + (on > 7 ? on - 7 : 0)); return { p: v3(x - 6.8 + 0.4 * Math.sin(t * 0.1), 3.1, 7.6), q: v3(x + 0.8, 2.35, 0), x: 0, y: 0 }; },
    door: () => ({ p: v3(-0.5, 2.5, DEEP / 2 + 0.1), q: v3(END + 4, 2.75, DEEP / 2), x: 0, y: 0 }),
    night: (t) => ({ p: v3(END + 6.5, 3.4 + 0.15 * Math.sin(t * 0.2), DEEP / 2 + 0.3 * Math.sin(t * 0.13)), q: v3(END + 46, 16.4, DEEP / 2 + 2), x: 0, y: 0 }),
  };
  const jump = () => { at.p.copy(want.p); at.q.copy(want.q); at.x = want.x; at.y = want.y; for (const k of ['p', 'q']) speed[k].set(0, 0, 0); speed.x = speed.y = 0; };
  const blink = (f) => { cv.style.opacity = 0; setTimeout(() => { f(); cv.style.opacity = 1; }, 380); };

  let cur = null, clothAt = null, paintAt = null, swap = null, torn = null, last = 0, live = true, spots = 1, frameNo = 0, slow = { n: 0, sum: 0, since: 0 }, boom = null;
  const anchor = () => { const e = document.querySelector('#scene .hang.real'); if (!e?.offsetHeight) return; const b = e.getBoundingClientRect(), next = { x: b.left + b.width / 2, y: b.top + e.offsetHeight / 2, h: e.offsetHeight }; rect = next; };
  function tick(ms) {
    if (!live) return; requestAnimationFrame(tick); const raw = (ms - last) / 1000; last = ms; if (raw <= 0) return; const dt = Math.min(raw, 0.05); clock.value += dt; const t = clock.value;
    if (raw < 2.5 && !document.hidden) { slow.since += raw; if (slow.since > 3) { slow.n++; slow.sum += raw; if (slow.sum > 2.5) { const avg = slow.sum / slow.n; slow.n = slow.sum = 0; if (avg > (level > 1 ? 0.075 : 0.04)) { slow.since = 1.5; lower(); if (!live) return; } } } }
    if (path) { const k = (t - path.t0) / path.secs; want = path.f(clamp(k)); lag = 0.3; if (k >= 1) { const d = path.done; path = null; d(); } }
    else if (mode === 'lot') { anchor(); if (rect) want = aim(on, rect, t); }
    else want = poses[mode](t);
    if (want) { for (const k of ['p', 'q']) for (const a of ['x', 'y', 'z']) [at[k][a], speed[k][a]] = damp(at[k][a], want[k][a], speed[k][a], lag, dt); for (const a of ['x', 'y']) [at[a], speed[a]] = damp(at[a], want[a], speed[a], lag, dt); }
    cam.position.copy(at.p); cam.setViewOffset(innerWidth, innerHeight, at.x, at.y, innerWidth, innerHeight); cam.lookAt(at.q); cam.updateMatrixWorld();
    glow += (heat - glow) * (1 - Math.exp(-dt * 1.6)); const lot = mode === 'lot' ? 1 : 0; spots += (lot - spots) * (1 - Math.exp(-dt * 2)); dim += ((lot ? 0.8 - 0.62 * glow : 1) - dim) * (1 - Math.exp(-dt * 1.6));
    scene.environmentIntensity = 0.3 + 0.6 * dim; room.update(t, dt, cam.position, dim, (innerHeight * size[2]) / (2 * tan));
    const sx = cur ? cur.group.position.x : 0; spot.position.x += (sx - 0.9 - spot.position.x) * (1 - Math.exp(-dt * 3)); spot.position.y = 5.2; spot.position.z = 3.1; spot.target.position.set(spot.position.x + 0.9, HANG - 0.05, 0); spot.angle = 0.42 - 0.10 * glow; spot.intensity = spots * (cur?.dark ? 4 : 13 + 5 * glow); beam.position.copy(spot.position); beam.lookAt(spot.target.position); beam.rotateX(-Math.PI / 2); beam.scale.set(1.22 - 0.3 * glow, 1.2, 1.22 - 0.3 * glow); beam.material.uniforms.k.value = spots * (0.55 + 1.1 * glow) * (cur?.dark ? 0.2 : 1); dust.material.uniforms.x.value = at.q.x;
    glint.position.set(sx + 1.9 * Math.sin(t * 0.55), HANG + 0.5 + 0.5 * Math.cos(t * 0.4), 1.5); glint.intensity = 0.4 * spots;
    if (clothAt !== null) { const k = t - clothAt; if (k > 0) drape(k); if (k > 1.5) { clothAt = null; cloth.visible = false; } }
    if (paintAt) { const k = (t - paintAt.t0) / paintAt.secs; if (k > 0 && frameNo++ % 2 === 0) paintAt.w.paint(Math.min(1, k)); if (k >= 1) { paintAt.w.paint(1); paintAt.done(); paintAt = null; } }
    if (swap) { const k = t - swap.t0; if (k < 0.22) swap.w.frame.scale.setScalar(1 + k * 1.5); else { if (!swap.done) { swap.done = true; swap.w.dress(swap.kind); const c = swap.w.group.position.clone().add(v3(0, 0, 0.3)); spark.burst(c, { n: swap.kind === 'none' ? 40 : 260, power: 3.2, life: 1.5, size: 0.026, pull: 0.9, colors: swap.kind === 'card' || swap.kind === 'none' ? ['#8a6a48', '#c9a77c'] : ['#ffcf5a', '#ffe7a8', '#ff9d3c'], spread: [1.4, 1.1, 0.05] }); } const e = bounce((k - 0.22) / 0.55); swap.w.frame.scale.set(0.8 + 0.2 * e, 0.8 + 0.2 * e, 1); if (k > 0.9) { swap.w.frame.scale.setScalar(1); swap = null; } } }
    puppet.update(t, dt, clamp(mouth()));
    if (torn) torn.w.shred(ease((t - torn.t0) / 2.6));
    if (boom && t > boom.next) { boom.next = t + (boom.busy > t ? 0.32 + Math.random() * 0.4 : 1.1 + Math.random() * 1.6); const set = [['#ffc94a', '#fff0c0'], ['#ff3b4e', '#ffd0a0'], ['#37e07f', '#d8ffe0'], ['#4a8dff', '#cfe2ff'], ['#d05cff', '#ffd4f4'], ['#ff8a2a', '#fff0c0']][Math.floor(Math.random() * 6)]; spark.burst(v3(END + 46 + Math.random() * 14, 9 + Math.random() * 17, DEEP / 2 + (Math.random() - 0.5) * 48), { n: 300, power: 10 + Math.random() * 8, life: 3.1, size: 0.34, pull: 0.75, colors: set, shell: Math.random() < 0.7 ? 0.9 : 0.2 }); sound.boom?.(); }
    composer.render(dt);
  }

  const hung = (i) => works.get(i);
  function hang(i, strokes, { finished = true, price } = {}) { let w = works.get(i); if (w) return w; const o = new Oil(strokes, finished ? 512 : 1280); if (finished) o.to(1); w = new Work(i, strokes, o); works.set(i, w); scene.add(w.group); w.dress(finished ? tier(price) : 'start'); return w; }
  let era = 0; // goes up when the walls are cleared, so late arrivals from the last show are ignored
  const G = {
    get mode() { return mode; }, get level() { return level; }, works, renderer: r,
    go(m, i) { if (i !== undefined) on = i; if (mode === m) return; const far = m === 'night' || mode === 'night' || Math.abs(at.p.x - (m === 'lot' ? spotX(on) : poses[m](clock.value).p.x)) > 30; mode = m; lag = m === 'lot' ? 0.75 : 1.5; heat = 0; if (m !== 'night') { boom = null; } if (far && !path) blink(() => { want = m === 'lot' ? (anchor(), rect && aim(on, rect, clock.value)) : poses[m](clock.value); if (want) jump(); }); if (m === 'lobby') room.openWindow(false); },
    // Paintings that were sold before now, such as after this page is reloaded.
    past(list, fetchArt) { const e = era; for (const l of list) if (!works.has(l.i)) { works.set(l.i, null); fetchArt(l.id).then((k) => { if (e !== era) return; if (!works.get(l.i)) works.delete(l.i); hang(l.i, k, { price: l.price }).label(l.title, `${l.artist}, ${l.price ? '$' + l.price.toLocaleString('en-US') : 'not sold'}`); if (!l.price) { hung(l.i).dark = true; room.candle(l.i, 0); } }).catch(() => { if (e === era) works.delete(l.i); }); } },
    // The next lot: glide over, pull the cloth away, and paint it stroke by stroke.
    show(i, strokes, n, secs = 5) { G.shred(false); for (const w of works.values()) if (w && w.i !== i) w.shrink(); const w = hang(i, strokes, { finished: false }); w.label(`Lot ${n}`); cur = w; mode = 'lot'; on = i; lag = 0.75; heat = 0; path = null; cloth.position.set(spotX(i), HANG, 0); cloth.visible = true; drape(0); clothAt = clock.value + 1.35; return new Promise((d) => { paintAt = { w, t0: clock.value + 1.85, secs: strokes.length ? secs : 0.1, done: d }; }); },
    at(i, strokes, n, price) { if (cur?.i === i && mode === 'lot') return; for (const w of works.values()) if (w && w.i !== i) w.shrink(); let w = hung(i); if (!w) { w = hang(i, strokes, { finished: false }); w.paint(1); w.label(`Lot ${n}`); } if (price !== undefined && w.kind === 'start') { w.dress(tier(price)); if (!price) { w.dark = true; room.candle(i, 0); } } w.sharp(); cur = w; const far = Math.abs(at.p.x - spotX(i)) > 24 || mode === 'night'; mode = 'lot'; on = i; lag = 0.75; path = null; if (far) blink(() => { anchor(); if (rect) { want = aim(i, rect, clock.value); jump(); } }); },
    heat(price) { heat = clamp(price / 750); },
    sold(i, price) { const w = hung(i); heat = 0; if (!w) return; if (paintAt?.w === w) { w.paint(1); paintAt.done(); paintAt = null; } cloth.visible = false; clothAt = null; swap = { w, kind: tier(price), t0: clock.value + 0.45 }; if (price >= 450) rain(w.group.position.x); if (!price) { w.dark = true; room.candle(i, 0); puffs.puff(room.postAt(i), 2.9); } },
    shred(yes) { if (!yes) { torn?.w.mend(); torn = null; } else if (cur) torn = { w: cur, t0: clock.value }; },
    label(i, title, artist, price) { hung(i)?.label(title, `${artist}, ${price ? '$' + price.toLocaleString('en-US') : 'not sold'}`); },
    cheer(i) { const w = hung(i); if (w) spark.burst(w.group.position.clone().add(v3(0, 0.2, 0.6)), { n: 420, power: 4.6, life: 1.9, size: 0.03, pull: 0.8, colors: ['#ffcf5a', '#5fe39a', '#ff6a5e', '#7ab8ff'], spread: [1.2, 0.8, 0.1] }); },
    talk(yes, who) { if (!yes) { puppet.end(clock.value); return; } if (!cur) return; if (paintAt) { paintAt.w.paint(1); paintAt.done(); paintAt = null; } puppet.start(cur, who, clock.value); },
    // The ending: past every painting, out through the great window, and the winner's name in the sky.
    sweep(i = on) { G.shred(false); on = i; const from = spotX(on), n = on + 1, secs = clamp(n * 0.52 + 2.5, 4.5, 14); cur = null; mode = 'door'; for (const w of works.values()) w?.shrink(); return new Promise((d) => { path = { t0: clock.value, secs, done: d, f: (k) => { const e = ease(k), x = from - 2.6 + (1.4 - from) * e, turn = ease((k - 0.82) / 0.18); return { p: v3(x, 2.45 + 0.1 * Math.sin(k * 9), 4.7), q: v3(x + 3.4 + turn * 7, 2.45 + turn * 0.25, 0.2 + turn * (DEEP / 2 - 0.2)), x: 0, y: 0 }; } }; }); },
    leave() { if (path) { const d = path.done; path = null; d(); } mode = 'door'; room.openWindow(true); const e0 = era; return new Promise((d) => setTimeout(() => { if (e0 !== era) { d(); return; } path = { t0: clock.value, secs: 2.7, done: d, f: (k) => { const e = ease(k), a = poses.door(0), b = poses.night(clock.value); return { p: a.p.lerp(b.p, e), q: a.q.lerp(b.q, ease((k - 0.25) / 0.75)), x: 0, y: 0 }; } }; mode = 'night'; boom = { next: clock.value + 1.6, busy: clock.value + 16 }; }, 900)); },
    // Fireworks gather into the name, right where the page has left room for it.
    write(text, el) { const b = el.getBoundingClientRect(), c = cam.clone(); c.clearViewOffset(); const p = poses.night(clock.value); c.position.copy(p.p); c.lookAt(p.q); c.updateMatrixWorld(); const d = 42, u = (2 * tan * d) / innerHeight, right = v3(1, 0, 0).applyQuaternion(c.quaternion), up = v3(0, 1, 0).applyQuaternion(c.quaternion), f = v3(0, 0, -1).applyQuaternion(c.quaternion); name.write(text, c.position.clone().addScaledVector(f, d).addScaledVector(right, (b.left + b.width / 2 - innerWidth / 2) * u).addScaledVector(up, (innerHeight / 2 - b.top - b.height / 2) * u), right, up, innerWidth * 0.86 * u, Math.max(b.height, innerHeight * 0.16) * u); if (boom) boom.busy = clock.value + 9; },
    unwrite() { name.clear(); },
    // Bare walls and fresh candles, for a new auction.
    clear() {
      if (!works.size && !path) return; era++; G.shred(false); puppet.stop(); name.clear(); boom = swap = cur = clothAt = null; cloth.visible = false; heat = 0;
      if (paintAt) { const d = paintAt.done; paintAt = null; d(); } if (path) { const d = path.done; path = null; d(); }
      for (const [i, w] of works) { room.candle(i, 1); if (!w) continue; scene.remove(w.group); w.color.dispose(); w.relief.dispose(); w.mat.dispose(); w.plaque?.material[4].map.dispose(); w.plaque?.material[4].dispose(); w.plaque?.geometry.dispose(); }
      works.clear(); on = 0; room.openWindow(false);
    },
    close() { live = false; removeEventListener('resize', fit); r.dispose(); cv.remove(); }, sleep(yes) { if (yes) { live = false; cv.style.display = 'none'; } else if (!live) { live = true; cv.style.display = ''; slow = { n: 0, sum: 0, since: 0 }; last = performance.now(); requestAnimationFrame(tick); } },
  };
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); tooSlow(); });
  // Draw one of everything once, so nothing stutters the first time it appears.
  { const w = new Work(0, [], new Oil([], 512)), all = []; for (const k of ['start', 'card', 'wood', 'silver', 'jewel']) { w.dress(k); all.push(...w.frame.children); } w.label('Lot 1'); const g = new T.Group(); g.add(w.group, ...all, puppet.head, puppet.mouth); scene.add(g); cloth.visible = true; r.compile(scene, cam); scene.remove(g); g.remove(puppet.head, puppet.mouth); cloth.visible = false; }
  want = poses.lobby(0); jump(); last = performance.now(); requestAnimationFrame(tick); return G;
}
