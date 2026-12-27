// A painting that talks, in 3D. The frame does the talking, so the drawing itself stays clear and unchanged:
// two eyes sit on the top rail, and the bottom rail drops open like a jaw.
import * as T from './three.js';
import { LOOKS } from './alive.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), R = 0.2, DROP = 0.36;
const bounce = (x) => { x = clamp(x); return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; };
const SKIN = { start: ['#5a3019', 0, 0.4], none: ['#d8c7a4', 0, 0.8], card: ['#a87a48', 0, 0.9], wood: ['#a06a38', 0, 0.5], silver: ['#cfd6dc', 1, 0.28], gold: ['#e0a83f', 1, 0.3], jewel: ['#e0a83f', 1, 0.3] }; // eyelids match the frame

export class Puppet {
  constructor(W, H) {
    Object.assign(this, { W, H, w: null, open: 0, blinkAt: 0, gaze: [0, 0], aim: [0, 0] });
    const std = (o) => new T.MeshPhysicalMaterial(o), white = std({ color: '#fffdf6', roughness: 0.25, clearcoat: 0.6, emissive: '#fff6e8', emissiveIntensity: 0.16 }), ink = std({ color: '#17120d', roughness: 0.3 }), shine = new T.MeshBasicMaterial({ color: '#ffffff' });
    this.skin = std({ color: '#5a3019', roughness: 0.4 }); this.brown = std({ color: '#7a4a24', roughness: 0.6 });
    const mesh = (g, m, shadow = true) => { const x = new T.Mesh(g, m); x.castShadow = shadow; return x; };
    this.head = new T.Group(); this.head.position.set(0, H / 2 + 0.2, 0.24);
    this.eyes = [-1, 1].map((d) => {
      const eye = new T.Group(); eye.position.x = d * R * 1.12; const roll = new T.Group();
      const pupil = mesh(new T.SphereGeometry(R * 0.5, 24, 16), ink, false); pupil.scale.z = 0.25; pupil.position.z = R * 0.92; const dot = mesh(new T.SphereGeometry(R * 0.13, 12, 8), shine, false); dot.position.set(-R * 0.17, R * 0.2, R * 1.04); roll.add(pupil, dot);
      const lid = mesh(new T.SphereGeometry(R * 1.09, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), this.skin); this.skin.side = T.DoubleSide;
      const brow = mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-0.17, -0.03], [-0.06, 0.025], [0.06, 0.025], [0.17, -0.03]].map(([x, y]) => new T.Vector3(x, y, 0))), 16, 0.032, 10), this.brown);
      eye.add(mesh(new T.SphereGeometry(R, 32, 22), white), roll, lid, brow); this.head.add(eye); return Object.assign(eye, { d, roll, lid, brow });
    });
    this.mouth = new T.Group(); this.mouth.position.y = -H / 2;
    this.hole = mesh(new T.PlaneGeometry(W + 0.02, 1).translate(0, -0.5, 0), new T.MeshStandardMaterial({ color: '#4a0a14', roughness: 1, emissive: '#3a0610', emissiveIntensity: 0.5 }), false); this.hole.position.z = 0.055;
    this.teeth = [-1, 1].map((d) => { const s = new T.Shape(), a = 0.1, b = 0.17, c = 0.045; s.moveTo(-a, 0.03); s.lineTo(a, 0.03); s.lineTo(a, -b + c); s.quadraticCurveTo(a, -b, a - c, -b); s.lineTo(-a + c, -b); s.quadraticCurveTo(-a, -b, -a, -b + c); const x = mesh(new T.ExtrudeGeometry(s, { depth: 0.025, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), white); x.position.set(d * 0.112, 0, 0.066); return x; });
    this.tongue = mesh(new T.SphereGeometry(1, 28, 16), std({ color: '#f0747f', roughness: 0.4 }), false);
    this.lip = mesh(new T.BoxGeometry(W, 0.11, 0.05), std({ color: '#d8c7a4', roughness: 0.9 })); // only for a painting without a frame
    this.mouth.add(this.hole, ...this.teeth, this.tongue, this.lip);
  }
  start(w, who, t) { this.stop(); Object.assign(this, { w, t0: t, off: null, open: 0, blinkAt: t + 1.2, look: LOOKS[who] ?? LOOKS.B, home: w.group.position.clone(), turn: w.group.rotation.z }); w.group.add(this.head, this.mouth); this.grab(); }
  // Take hold of the frame's parts, so the jaw can move without changing the frames of other paintings.
  grab() {
    this.free(); const { w } = this, [c, metal, rough] = SKIN[w.kind]; this.kind = w.kind; this.skin.color.set(c); this.skin.metalness = metal; this.skin.roughness = rough; this.lip.visible = w.kind === 'none'; this.turn = w.group.rotation.z;
    this.parts = [...w.frame.children, w.plaque].filter(Boolean).map((m) => { if (m === w.plaque || m.position.lengthSq()) return { m, y: m.position.y }; const own = m.geometry; m.geometry = own.clone(); return { m, own, base: own.attributes.position.array }; });
  }
  free() { for (const { m, y, own } of this.parts ?? []) { if (own) { m.geometry.dispose(); m.geometry = own; } else m.position.y = y; } this.parts = null; }
  jaw(drop) { // the bottom rail goes all the way down, the side rails stretch, and the top stays put
    const { H } = this, fall = (y) => drop * clamp((H / 2 - y) / H);
    for (const { m, y, base } of this.parts) { if (!base) { m.position.y = y - fall(y); continue; } const a = m.geometry.attributes.position; for (let i = 1; i < base.length; i += 3) a.array[i] = base[i] - fall(base[i]); a.needsUpdate = true; }
    const o = clamp(drop / 0.17); this.hole.scale.y = drop + 0.03; this.teeth.forEach((x) => { x.scale.y = Math.max(0.01, o); }); this.tongue.scale.set(0.62, 0.02 + 0.11 * o, 0.035); this.tongue.position.set(0, -drop + 0.02, 0.09); this.lip.position.set(0, -drop - 0.05, 0.1);
  }
  end(t) { if (this.w) this.off ??= t; }
  update(t, dt, loud) {
    const { w, look } = this; if (!w) return; if (w.kind !== this.kind) this.grab();
    const up = bounce((t - this.t0) / 0.45), g = this.off === null ? up : 1 - clamp((t - this.off) / 0.25); if (this.off !== null && g <= 0) { this.stop(); return; }
    this.open += ((this.off === null ? loud : 0) - this.open) * (1 - Math.exp(-dt * 22)); const o = this.open, shy = look.dart > 2 ? 0.008 * Math.sin(t * 47) : 0;
    this.jaw((0.02 + DROP * o) * clamp(g)); this.head.scale.setScalar(Math.max(0.001, g)); this.head.position.y = this.H / 2 + 0.2 + 0.05 * o;
    // It hops off the wall, and shrinks a little to leave room for its eyes and its jaw.
    const p = w.group; p.position.set(this.home.x + shy, this.home.y + (0.16 + 0.05 * o) * g, this.home.z + 0.22 * g); p.scale.setScalar(1 - 0.15 * g); p.rotation.z = this.turn + g * (0.022 * Math.sin(t * 2.3) + 0.02 * o * Math.sin(t * 5.1)); p.rotation.x = -0.05 * o * g;
    if (Math.random() < dt * look.dart) { const a = Math.random() * 6.283, k = Math.random(); this.aim = [0.3 * k * Math.sin(a), 0.42 * k * Math.cos(a)]; }
    if (t > this.blinkAt + 0.12) this.blinkAt = t + 1.3 + Math.random() * 2.6; const shut = t > this.blinkAt;
    this.gaze = this.gaze.map((x, i) => x + (this.aim[i] - x) * (1 - Math.exp(-dt * 20)));
    for (const e of this.eyes) { e.roll.rotation.set(this.gaze[0], this.gaze[1] - e.d * 0.1 - 0.12, 0); const to = shut ? 1.5 : -0.75 + look.lid * 0.85 - 0.12 * o; e.lid.rotation.x += (to - e.lid.rotation.x) * (1 - Math.exp(-dt * 40)); e.brow.position.set(0, R * 1.2 + 0.05 * look.lift + 0.05 * o, 0.1); e.brow.rotation.z = e.d * look.tilt; }
  }
  stop() { const { w } = this; if (!w) return; this.free(); w.group.remove(this.head, this.mouth); w.group.position.copy(this.home); w.group.scale.setScalar(1); w.group.rotation.set(0, 0, this.turn); this.w = null; }
}
