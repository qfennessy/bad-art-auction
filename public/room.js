// The 3D gallery itself: a long hall on Christmas night. Paintings hang on one wall. The other has tall windows and a fireplace.
// Everything is made in code, so there are no pictures to download. Sizes are roughly half meters.
import * as T from './three.js';

export const STEP = 4.6, DEEP = 9.4, TALL = 5.7, END = 9.2, BAYS = 52, HANG = 2.5; // room between paintings, depth, height, the end wall, how many places, painting height
export const spotX = (i) => -i * STEP;
let s0 = 11; const rnd = (a = 1, b) => { s0 = (s0 * 48271) % 2147483647; const r = s0 / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const FAR = -(BAYS + 1) * STEP, LONG = END - FAR, MID = (END + FAR) / 2;

function canvasTexture(w, h, draw, { rx = 1, ry = 1, data = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; t.colorSpace = data ? T.NoColorSpace : T.SRGBColorSpace; return t;
}
function inst(geo, mat, list, colors) {
  const m = new T.InstancedMesh(geo, mat, list.length), o = new T.Object3D();
  list.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.rotation.set(p[3] ?? 0, p[4] ?? 0, p[5] ?? 0); o.scale.setScalar(p[6] ?? 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (colors) m.setColorAt(i, colors(i)); });
  m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); return m;
}
const each = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// One night sky, seen through every window and from outside: stars, a moon, northern lights, snowy hills and falling snow.
const NOISE = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*noise(p)+.25*noise(p*2.1+3.)+.125*noise(p*4.3+7.);}`;
const SKY = `${NOISE}
vec3 sky(vec3 d,float t,float flakes){
  float az=atan(d.z,d.x),up=d.y;
  vec3 c=mix(vec3(.016,.040,.095),vec3(.002,.005,.020),smoothstep(0.,.6,up));
  vec2 g=vec2(az*60.,up*70.),id=floor(g);float h=hash(id);
  if(h>.93){vec2 q=fract(g)-.5-(vec2(hash(id+3.),hash(id+9.))-.5)*.6;c+=vec3(.8,.9,1.)*smoothstep(.12,.0,length(q))*(.4+.6*sin(t*1.5+h*90.))*(h-.93)*16.*smoothstep(.05,.25,up);}
  float w=az*2.2+.5*sin(az*3.+t*.10)+t*.02,band=up-.30-.09*sin(w*1.7)-.05*sin(w*4.1+t*.15);
  float ray=.55+.45*noise(vec2(az*26.+sin(t*.2)*2.,t*.35));
  float a=smoothstep(-.02,.03,band)*exp(-max(band,0.)*6.5)*ray*(.35+.65*noise(vec2(az*2.+t*.05,2.)));
  c+=a*mix(vec3(.06,.75,.38),vec3(.42,.14,.72),smoothstep(.02,.30,band))*.62;
  vec3 M=normalize(vec3(1.,.70,-.72));float m=dot(d,M);c+=vec3(1.15,1.1,.95)*smoothstep(.99915,.99935,m)*(.72+.28*noise(d.zy*60.))+vec3(.16,.20,.28)*pow(max(m,.001),160.)*.5;
  float hill=.035+.055*noise(vec2(az*2.3,1.))+.02*noise(vec2(az*8.,5.)),pine=.016*abs(fract(az*34.)-.5)*hash(vec2(floor(az*34.),2.))*2.;
  if(up<hill+pine)c=mix(vec3(.030,.055,.085),vec3(.012,.028,.034),step(hill,up));
  float low=.012+.02*noise(vec2(az*1.4,9.));if(up<low)c=vec3(.055,.085,.14)*(.75+.35*noise(vec2(az*9.,up*60.)));
  if(flakes>0.)for(int i=0;i<3;i++){float k=14.+float(i)*13.;vec2 q=vec2(az*k+sin(t*.4+float(i))*.4,up*k+t*(1.5-.2*float(i))+float(i)*7.),n=floor(q);float r=hash(n);if(r>.55)c+=vec3(.26,.30,.38)*smoothstep(.075,.02,length(fract(q)-.5-(vec2(hash(n+1.),hash(n+2.))-.5)*.7))*flakes;}
  return c;
}`;
const time = { value: 0 }, dimmer = { value: 1 };
export const clock = time;

const flameShader = () => new T.ShaderMaterial({
  uniforms: { t: time }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  vertexShader: `attribute vec2 aLit;varying vec2 q;varying float lit,s;void main(){q=uv*2.-1.;lit=aLit.x;s=aLit.y;vec4 c=modelViewMatrix*instanceMatrix*vec4(0,0,0,1);vec2 k=vec2(length(instanceMatrix[0].xyz));c.xy+=position.xy*k;gl_Position=projectionMatrix*c;}`,
  fragmentShader: `uniform float t;varying vec2 q;varying float lit,s;void main(){float f=.5+.5*sin(t*(7.+s*3.)+s*40.)*sin(t*3.1+s*17.);vec2 p=q;p.x+=.10*sin(t*4.+s*30.+q.y*3.)*(q.y+.6);
    float b=smoothstep(1.,.0,length(vec2(p.x*(3.6+max(p.y,0.)*5.),(p.y+.1)*1.35)));float halo=pow(max(.0001,1.-length(q)),2.6)*.30;
    vec3 c=mix(vec3(2.8,.95,.16),vec3(4.,2.9,1.5),smoothstep(.25,.8,b))*b*(.85+.3*f)+vec3(1.,.5,.16)*halo*(.8+.3*f);gl_FragColor=vec4(c*lit,1.);}`,
});
const sparkle = () => new T.ShaderMaterial({ // fairy lights
  uniforms: { t: time, px: { value: 800 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  vertexShader: `attribute vec4 aC;uniform float t,px;varying vec3 c;void main(){vec4 p=modelViewMatrix*vec4(position,1.);c=aC.rgb*(.55+.45*sin(t*(1.1+aC.w)+aC.w*70.));gl_PointSize=clamp(px*.10/-p.z,1.5,40.);gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*(smoothstep(.38,.12,d)*3.+pow(max(.0001,1.-d),2.5)*.5),1.);}`,
});
const LAMPS = ['#ffb43c', '#ff3a2c', '#39d06b', '#3f8cff', '#ffcf6a', '#ff7ac0'].map((c) => new T.Color(c));

export function light(renderer, scene) { // soft reflections for the gold: a dark room with warm lamps in it
  const s = new T.Scene(), add = (w, h, x, y, z, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new T.Mesh(new T.SphereGeometry(20, 16, 12), new T.MeshBasicMaterial({ color: '#12201a', side: T.BackSide })));
  add(5, 2, 0, 7, 4, '#ffdfa8', 9); add(2, 5, -8, 2, 3, '#ffb866', 6); add(2, 5, 8, 2, 4, '#ff9a4a', 6); add(3, 6, 2, 2, 9, '#7fa4e0', 2.2); add(1.2, 1.2, -4, 5, 7, '#fff2d8', 16); add(1.2, 1.2, 5, 4, 7, '#fff2d8', 14); add(12, 12, 0, -7, 0, '#3a2010', 0.8);
  const p = new T.PMREMGenerator(renderer), e = p.fromScene(s, 0.03).texture; p.dispose(); scene.environment = e; return e;
}

export function buildRoom(scene, { small = false } = {}) {
  const add = (m) => (scene.add(m), m), std = (o) => new T.MeshStandardMaterial(o);
  const gold = std({ color: '#d9a441', metalness: 1, roughness: 0.32 }), dark = std({ color: '#3b2115', roughness: 0.5, metalness: 0 }), marble = std({ color: '#d9d2c4', roughness: 0.35 });
  const brass = std({ color: '#a87a2c', metalness: 1, roughness: 0.42 });
  // Walls: damask paper above, carved panels below.
  const damask = (g, w, h, paper, ink, ink2) => {
    g.fillStyle = paper; g.fillRect(0, 0, w, h);
    const leaf = (x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); for (const m of [1, -1]) { g.save(); g.scale(m, 1); g.fillStyle = ink; g.beginPath(); g.moveTo(0, -112); g.bezierCurveTo(46, -70, 52, -28, 0, 26); g.bezierCurveTo(14, -20, 18, -60, 0, -112); g.fill(); g.beginPath(); g.moveTo(4, 30); g.bezierCurveTo(60, 14, 84, -18, 78, -60); g.bezierCurveTo(100, -10, 78, 52, 6, 58); g.fill(); g.beginPath(); g.moveTo(4, 64); g.bezierCurveTo(44, 60, 60, 84, 40, 108); g.bezierCurveTo(34, 88, 20, 82, 2, 92); g.fill(); g.strokeStyle = ink2; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -84); g.bezierCurveTo(22, -52, 24, -22, 2, 10); g.moveTo(14, 44); g.bezierCurveTo(56, 34, 78, 4, 80, -30); g.stroke(); g.restore(); } g.fillStyle = ink2; g.beginPath(); g.arc(0, -128, 7, 0, 7); g.fill(); g.restore(); };
    leaf(w / 2, h / 2, 1); for (const x of [0, w]) for (const y of [0, h]) leaf(x, y, 1);
  };
  const paper = canvasTexture(256, 352, (g, w, h) => damask(g, w, h, '#43296f', '#50347f', '#6b4c9c'), { rx: LONG / 0.8, ry: TALL / 1.1 });
  const emboss = canvasTexture(256, 352, (g, w, h) => damask(g, w, h, '#555', '#aaa', '#ddd'), { rx: LONG / 0.8, ry: TALL / 1.1, data: true });
  const wallMat = std({ map: paper, bumpMap: emboss, bumpScale: 1.2, roughness: 0.72, envMapIntensity: 0.5 });
  const wallA = add(new T.Mesh(new T.PlaneGeometry(LONG, TALL), wallMat)); wallA.position.set(MID, TALL / 2, 0); wallA.receiveShadow = true;
  const wallB = add(new T.Mesh(new T.PlaneGeometry(LONG, TALL), wallMat)); wallB.position.set(MID, TALL / 2, DEEP); wallB.rotation.y = Math.PI;
  const panel = (data) => (g, w, h) => { g.fillStyle = data ? '#808080' : '#4a2a19'; g.fillRect(0, 0, w, h); if (!data) for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '20,8,2' : '130,80,44'},.10)`; g.fillRect(0, rnd(h), w, 1 + rnd(2)); } const box = (m, a, b) => { g.strokeStyle = a; g.lineWidth = 7; g.strokeRect(m, m, w - 2 * m, h - 2 * m); g.strokeStyle = b; g.lineWidth = 3; g.strokeRect(m + 6, m + 6, w - 2 * m - 12, h - 2 * m - 12); }; box(26, data ? '#fff' : '#6b4026', data ? '#333' : '#231007'); box(44, data ? '#222' : '#2b150a', data ? '#eee' : '#74482b'); };
  const wood = std({ map: canvasTexture(256, 256, panel(false), { rx: LONG / 1.15 }), bumpMap: canvasTexture(256, 256, panel(true), { rx: LONG / 1.15, data: true }), bumpScale: 2.4, roughness: 0.42 });
  const bar = (y, z, h, d, m) => { for (const zz of [z, DEEP - z]) { const b = add(new T.Mesh(new T.BoxGeometry(LONG, h, d), m)); b.position.set(MID, y, zz); } };
  for (const z of [0.05, DEEP - 0.05]) { const p = add(new T.Mesh(new T.PlaneGeometry(LONG, 1.0), wood)); p.position.set(MID, 0.52, z); if (z > 1) p.rotation.y = Math.PI; p.receiveShadow = true; }
  bar(1.04, 0.07, 0.07, 0.14, dark); bar(1.09, 0.06, 0.025, 0.12, brass); bar(0.09, 0.06, 0.18, 0.12, dark); bar(TALL - 0.1, 0.14, 0.2, 0.28, dark); bar(TALL - 0.24, 0.1, 0.06, 0.2, brass); bar(TALL - 0.42, 0.05, 0.03, 0.1, brass);
  // Ceiling with beams.
  const ceil = add(new T.Mesh(new T.PlaneGeometry(LONG, DEEP), std({ color: '#221440', roughness: 0.9 }))); ceil.rotation.x = Math.PI / 2; ceil.position.set(MID, TALL, DEEP / 2);
  add(inst(new T.BoxGeometry(0.26, 0.24, DEEP), dark, each(BAYS + 2, (i) => [spotX(i - 1) - STEP / 2, TALL - 0.12, DEEP / 2])));
  for (const x of [-0.16, 0.16]) add(inst(new T.BoxGeometry(0.03, 0.05, DEEP), gold, each(BAYS + 2, (i) => [spotX(i - 1) - STEP / 2 + x, TALL - 0.22, DEEP / 2])));
  // Pillars between the paintings, on both walls.
  const posts = each(BAYS + 2, (i) => spotX(i - 1) + STEP / 2 - STEP), both = (y, off) => posts.flatMap((x) => [[x, y, off], [x, y, DEEP - off]]);
  add(inst(new T.BoxGeometry(0.42, TALL, 0.12), std({ color: '#2d1b52', roughness: 0.5 }), both(TALL / 2, 0.06)));
  for (const x of [-0.17, 0.17]) add(inst(new T.BoxGeometry(0.025, TALL - 1.9, 0.02), gold, both(TALL / 2 + 0.4, 0.13).map((p) => [p[0] + x, p[1], p[2]])));
  add(inst(new T.BoxGeometry(0.54, 0.16, 0.2), gold, both(TALL - 0.5, 0.08))); add(inst(new T.BoxGeometry(0.54, 0.3, 0.2), dark, both(0.15, 0.1)));
  // A sconce with two candles on every pillar of the picture wall. Its flames can go out.
  const arm = T.mergeGeometries([new T.SphereGeometry(0.075, 12, 8).translate(0, 0, 0.02), ...[-1, 1].flatMap((d) => [new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0, 0.03], [d * 0.07, -0.09, 0.12], [d * 0.15, -0.06, 0.16], [d * 0.16, 0.03, 0.16]].map((p) => new T.Vector3(...p))), 12, 0.013, 6), new T.CylinderGeometry(0.045, 0.02, 0.03, 12).translate(d * 0.16, 0.04, 0.16)])].map((g) => g.toNonIndexed()));
  add(inst(arm, gold, posts.map((x) => [x, 2.62, 0.13, 0, 0, 0, 1.35])));
  add(inst(new T.CylinderGeometry(0.026, 0.026, 0.2, 10), std({ color: '#fff3da', roughness: 0.6, emissive: '#ffb868', emissiveIntensity: 0.35 }), posts.flatMap((x) => [-0.216, 0.216].map((d) => [x + d, 2.78, 0.346]))));
  const flames = [], pools = [];
  posts.forEach((x) => { for (const d of [-0.216, 0.216]) flames.push([x + d, 2.98, 0.346, 0, 0, 0, 0.3]); pools.push(x); });
  // Chandeliers.
  const lamps = each(Math.ceil(BAYS / 3), (i) => spotX(i * 3 - 1)), ring = T.mergeGeometries([new T.TorusGeometry(0.75, 0.03, 8, 40).rotateX(Math.PI / 2), new T.TorusGeometry(0.42, 0.024, 8, 30).rotateX(Math.PI / 2).translate(0, 0.42, 0), new T.CylinderGeometry(0.018, 0.018, 1.7, 6).translate(0, 0.62, 0), new T.SphereGeometry(0.1, 14, 10).translate(0, -0.18, 0), new T.SphereGeometry(0.075, 14, 10).translate(0, 0.42, 0), ...each(5, (i) => new T.CylinderGeometry(0.011, 0.011, 0.87, 5).rotateZ(0.76).translate(0.4, 0.14, 0).rotateY((i * Math.PI * 2) / 5))].map((g) => g.toNonIndexed()));
  const LY = 4.15; add(inst(ring, gold, lamps.map((x) => [x, LY, DEEP / 2])));
  add(inst(new T.CylinderGeometry(0.024, 0.024, 0.15, 8), std({ color: '#fff3da', emissive: '#ffb868', emissiveIntensity: 0.5 }), lamps.flatMap((x) => each(10, (i) => [x + Math.cos(i * 0.6283) * 0.75, LY + 0.1, DEEP / 2 + Math.sin(i * 0.6283) * 0.75]))));
  lamps.forEach((x) => each(10, (i) => flames.push([x + Math.cos(i * 0.6283) * 0.75, LY + 0.27, DEEP / 2 + Math.sin(i * 0.6283) * 0.75, 0, 0, 0, 0.26])));
  add(inst(new T.OctahedronGeometry(0.036), new T.MeshPhysicalMaterial({ color: '#fff', metalness: 0.2, roughness: 0.03, envMapIntensity: 3 }), lamps.flatMap((x) => each(30, (i) => { const a = i * 0.2094, r = i % 2 ? 0.75 : 0.42, y = i % 2 ? -0.08 - (i % 3) * 0.07 : 0.34 - (i % 3) * 0.08; return [x + Math.cos(a) * r, LY + y, DEEP / 2 + Math.sin(a) * r, 0, a, 0, 1]; }))));
  // Garlands along both walls, and one very large tree by the end wall.
  const tuft = T.mergeGeometries(each(6, (i) => new T.ConeGeometry(0.017, 0.2, 3).translate(0, 0.08, 0).rotateX(0.35 + rnd(0.9)).rotateY(i * 1.05 + rnd(0.5))));
  const needles = [], lights = [], baubles = [];
  const lamp = (x, y, z, c) => lights.push([x, y, z, c ?? LAMPS[Math.floor(rnd(6))], rnd()]);
  for (let b = -1; b < BAYS; b++) for (const z of [0.2, DEEP - 0.2]) {
    if (small && z > 1) continue;
    const x0 = spotX(b) - STEP / 2; for (let i = 0; i < 74; i++) { const t = i / 73, y = TALL - 0.62 - 0.52 * Math.sin(Math.PI * t) + 0.04 * Math.sin(t * 40); needles.push([x0 + t * STEP, y + rnd(-0.04, 0.04), z + rnd(-0.05, 0.05), rnd(6.28), rnd(6.28), rnd(6.28), rnd(0.8, 1.15)]); if (i % 6 === 3) lamp(x0 + t * STEP, y - 0.07, z + (z > 1 ? -0.11 : 0.11)); }
  }
  const TX = 6.35, TZ = 1.75, TH = 4.55;
  for (let i = 0; i < 3400; i++) { const h = 1 - Math.sqrt(rnd()), a = rnd(6.283), tier = 1 - 0.24 * ((h * 9) % 1), r = (1 - h) * 1.42 * tier * (0.72 + 0.28 * Math.sqrt(rnd())) + 0.02, out = new T.Vector3(Math.cos(a), 0.05, Math.sin(a)); const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), out.normalize())); needles.push([TX + Math.cos(a) * r, 0.42 + h * TH, TZ + Math.sin(a) * r, e.x, e.y, e.z, rnd(1.1, 1.75)]); }
  for (let i = 0; i < 300; i++) { const h = i / 300, a = i * 0.41, r = (1 - h) * 1.4 + 0.05; lamp(TX + Math.cos(a) * r, 0.5 + h * TH, TZ + Math.sin(a) * r); }
  for (let i = 0; i < 130; i++) { const h = Math.pow(i / 130, 1.2), a = i * 2.4, r = (1 - h) * 1.36 + 0.05; baubles.push([TX + Math.cos(a) * r, 0.5 + h * TH * 0.95, TZ + Math.sin(a) * r, 0, 0, 0, rnd(0.06, 0.105)]); }
  const greens = ['#1f5a35', '#2b6e3f', '#174a2c', '#3a7a48'].map((c) => new T.Color(c));
  add(inst(tuft, std({ color: '#fff', roughness: 0.85, envMapIntensity: 0.6, side: T.DoubleSide }), needles, (i) => greens[i % 4]));
  const shiny = ['#c4202f', '#e0a52e', '#f0ead8', '#1c56a8', '#b3202c', '#e8bd57'].map((c) => new T.Color(c)); add(inst(new T.SphereGeometry(1, 18, 14), std({ color: '#fff', metalness: 0.75, roughness: 0.16, envMapIntensity: 1.5 }), baubles, (i) => shiny[i % 6]));
  const trunk = add(new T.Mesh(new T.CylinderGeometry(0.12, 0.16, 0.8, 10), dark)); trunk.position.set(TX, 0.35, TZ);
  const star = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 + Math.PI / 2, r = i % 2 ? 0.12 : 0.29; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const top = add(new T.Mesh(new T.ExtrudeGeometry(star, { depth: 0.05, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 1 }), std({ color: '#ffcf57', emissive: '#ffb52e', emissiveIntensity: 2.2, metalness: 0.6, roughness: 0.3 }))); top.position.set(TX, 0.42 + TH + 0.22, TZ); top.rotation.y = -1.1;
  // Presents under the tree.
  const gifts = [['#a81f30', '#f0c65c'], ['#1f4f8f', '#f4efe0'], ['#e9e0c9', '#a81f30'], ['#1e6b45', '#f0c65c'], ['#6b3a86', '#f4efe0'], ['#c98a2b', '#7a1522'], ['#a81f30', '#f4efe0']];
  gifts.forEach(([c, r], i) => { const a = 1.0 + i * 0.62, w = rnd(0.4, 0.72), h = rnd(0.28, 0.6), d = rnd(0.4, 0.62), g = new T.Group(); g.position.set(TX - Math.sin(a) * rnd(1.25, 1.7), h / 2 + 0.01, TZ + Math.cos(a) * 1.35 + 0.35); g.rotation.y = rnd(3); const rib = std({ color: r, roughness: 0.3 }); g.add(new T.Mesh(new T.BoxGeometry(w, h, d), std({ color: c, roughness: 0.35 })), new T.Mesh(new T.BoxGeometry(w * 0.16, h * 1.02, d * 1.02), rib), new T.Mesh(new T.BoxGeometry(w * 1.02, h * 1.02, d * 0.16), rib)); for (const s of [-1, 1]) { const b = new T.Mesh(new T.TorusGeometry(0.08, 0.026, 6, 16), rib); b.position.set(s * 0.075, h / 2 + 0.06, 0); b.rotation.set(0.5, 0, s * 0.6); g.add(b); } add(g); });
  // Fairy lights.
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lights.flatMap((l) => l.slice(0, 3)), 3)); lg.setAttribute('aC', new T.Float32BufferAttribute(lights.flatMap((l) => [l[3].r, l[3].g, l[3].b, l[4]]), 4)); const fairy = add(new T.Points(lg, sparkle()));
  // Windows on the far wall.
  const arch = (w, h) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI); s.lineTo(-w / 2, 0); return s; };
  const pane = new T.ShaderMaterial({ uniforms: { t: time }, vertexShader: `varying vec3 w;varying vec2 q;void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;q=position.xy;gl_Position=projectionMatrix*viewMatrix*p;}`, fragmentShader: `uniform float t;varying vec3 w;varying vec2 q;${SKY} void main(){vec3 d=normalize(w-cameraPosition);vec3 c=sky(d,t,1.)*1.4;float frost=smoothstep(.55,1.05,length(vec2(q.x/1.0,(q.y-1.5)/2.1)))*(.5+.5*fbm(q*9.));gl_FragColor=vec4(c+vec3(.16,.21,.28)*frost*.7,1.);}` });
  const winBays = each(BAYS, (i) => spotX(i)).filter((x) => x < 1), rim = (w, h, k) => { const s = arch(w + k * 2, h + k), hole = new T.Path(arch(w, h).getPoints(24)); s.holes.push(hole); return new T.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 24 }); };
  add(inst(new T.ShapeGeometry(arch(1.9, 3.4), 24), pane, winBays.map((x) => [x, 1.25, DEEP - 0.03, 0, Math.PI, 0])));
  const mull = T.mergeGeometries([rim(1.9, 3.4, 0.13).toNonIndexed(), new T.BoxGeometry(0.05, 3.35, 0.06).translate(0, 1.68, 0.05).toNonIndexed(), ...[0.7, 1.45, 2.2].map((y) => new T.BoxGeometry(1.9, 0.045, 0.06).translate(0, y, 0.05).toNonIndexed())]);
  add(inst(mull, std({ color: '#e9e2d2', roughness: 0.45 }), winBays.map((x) => [x, 1.25, DEEP - 0.02, 0, Math.PI, 0])));
  const drape = new T.PlaneGeometry(0.62, 4.1, 26, 1); { const p = drape.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.sin(p.getX(i) * 62)); drape.computeVertexNormals(); }
  add(inst(drape, std({ color: '#8c1626', roughness: 0.65, side: T.DoubleSide }), winBays.flatMap((x) => [-1.28, 1.28].map((d) => [x + d, 2.6, DEEP - 0.16, 0, Math.PI, 0]))));
  // The end wall has a great window that opens onto the night.
  const GW = 3.3, GH = 4.6, ew = new T.Shape(); ew.moveTo(-DEEP / 2, 0); ew.lineTo(DEEP / 2, 0); ew.lineTo(DEEP / 2, TALL); ew.lineTo(-DEEP / 2, TALL); ew.holes.push(new T.Path(arch(GW, GH).getPoints(30)));
  const endGeo = new T.ShapeGeometry(ew, 30); { const uv = endGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 0.8, uv.getY(i) / 1.1); }
  const endPaper = paper.clone(); endPaper.repeat.set(1, 1); const endBump = emboss.clone(); endBump.repeat.set(1, 1);
  const end = add(new T.Mesh(endGeo, std({ map: endPaper, bumpMap: endBump, bumpScale: 1.2, roughness: 0.72, envMapIntensity: 0.5 }))); end.rotation.y = -Math.PI / 2; end.position.set(END, 0, DEEP / 2);
  const rimE = add(new T.Mesh(rim(GW, GH, 0.2), gold)); rimE.rotation.y = -Math.PI / 2; rimE.position.set(END + 0.02, 0, DEEP / 2);
  const leaf = (d) => { const s = new T.Shape(), pts = arch(GW, GH).getPoints(30).filter((p) => p.x * d >= -0.001); s.moveTo(0, 0); (d > 0 ? pts : [...pts].reverse()).forEach((p) => s.lineTo(p.x, p.y)); s.lineTo(0, GH); s.lineTo(0, 0);
    const g = new T.Group(), hinge = new T.Group(); hinge.position.set(d * GW / 2, 0, 0); g.position.set(-d * GW / 2, 0, 0); const white = std({ color: '#efe8d8', roughness: 0.4 });
    const piece = (w, h, x, y) => { const m = new T.Mesh(new T.BoxGeometry(w, h, 0.07), white); m.position.set(x, y, 0); g.add(m); }; piece(0.08, GH, d * 0.04, GH / 2); piece(0.08, GH - GW / 2, d * (GW / 2 - 0.04), (GH - GW / 2) / 2); piece(0.05, GH - 0.25, d * GW / 4, GH / 2 - 0.15); for (const y of [0.05, 0.9, 1.75, 2.6, 3.4]) piece(GW / 2, y < 0.1 ? 0.14 : 0.05, d * GW / 4, y);
    const pane = new T.Mesh(new T.ShapeGeometry(s, 24), new T.MeshPhysicalMaterial({ color: '#a8c4e8', transparent: true, opacity: 0.1, roughness: 0.05, side: T.DoubleSide, depthWrite: false })); g.add(pane); hinge.add(g); return hinge; };
  const doors = new T.Group(); doors.rotation.y = -Math.PI / 2; doors.position.set(END + 0.06, 0, DEEP / 2); const L = leaf(-1), R = leaf(1); doors.add(L, R); add(doors);
  // Outside.
  const dome = add(new T.Mesh(new T.SphereGeometry(420, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { t: time }, vertexShader: `varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`, fragmentShader: `uniform float t;varying vec3 w;${SKY} void main(){gl_FragColor=vec4(sky(normalize(w-cameraPosition),t,0.)*1.25,1.);}` }))); dome.frustumCulled = false;
  const snowy = add(new T.Mesh(new T.PlaneGeometry(260, 420), new T.ShaderMaterial({ vertexShader: `varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`, fragmentShader: `varying vec3 w;${NOISE} void main(){float n=fbm(w.xz*.22);float r=length(w.xz-vec2(${END.toFixed(1)},${(DEEP / 2).toFixed(1)}));vec3 c=vec3(.050,.080,.14)*(.6+.8*n)+vec3(1.,.55,.2)*.55*exp(-r*.28)*(.7+.6*n);gl_FragColor=vec4(mix(c,vec3(.050,.078,.13),smoothstep(40.,160.,r)),1.);}` }))); snowy.rotation.x = -Math.PI / 2; snowy.position.set(END + 130, -0.06, DEEP / 2);
  const fir = T.mergeGeometries([0, 1, 2, 3].map((i) => new T.ConeGeometry(1.25 - i * 0.27, 1.5, 9).translate(0, 1.1 + i * 0.85, 0))), firs = each(60, () => { const a = rnd(-1.15, 1.15), r = rnd(16, 70); return [END + Math.cos(a) * r, -0.2, DEEP / 2 + Math.sin(a) * r + (Math.abs(a) < 0.25 ? (a < 0 ? -9 : 9) : 0), 0, rnd(6), 0, rnd(0.8, 1.9)]; });
  add(inst(fir, new T.ShaderMaterial({ vertexShader: `varying vec3 n;varying float y;void main(){n=normalize(mat3(instanceMatrix)*normal);y=position.y;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 n;varying float y;void main(){vec3 c=mix(vec3(.012,.04,.035),vec3(.13,.18,.27),smoothstep(.25,.75,fract((y-.35)/.85))*.0+smoothstep(.15,.6,n.y+.25*sin(y*7.)));gl_FragColor=vec4(c*(.55+.45*max(0.,dot(n,normalize(vec3(-.6,.5,.2))))),1.);}` }), firs));
  const fl = each(1500, () => [rnd(END + 0.6, END + 26), rnd(0, 14), rnd(-14, 24)]).flat(), sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(fl, 3));
  const flakes = add(new T.Points(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time, px: { value: 800 } }, vertexShader: `uniform float t,px;varying float a;void main(){vec3 p=position;float s=fract(p.x*7.31+p.z*3.17);p.y=mod(p.y-t*(.55+.5*s),14.);p.x+=.4*sin(t*.6+s*40.);p.z+=.4*cos(t*.5+s*70.);p.x=max(p.x,${(END + 0.5).toFixed(1)});vec4 v=modelViewMatrix*vec4(p,1.);a=.35+.5*s;gl_PointSize=clamp(px*.045/-v.z,1.,16.);gl_Position=projectionMatrix*v;}`, fragmentShader: `varying float a;void main(){gl_FragColor=vec4(.8,.87,1.,a*smoothstep(.5,.15,length(gl_PointCoord-.5)));}` })));
  // The fireplace, near the end of the window wall.
  const FX = 4.6, hearth = new T.Group(); hearth.position.set(FX, 0, DEEP); hearth.rotation.y = Math.PI; const block = (w, h, d, x, y, z, m = marble) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); hearth.add(b); };
  block(0.5, 1.75, 0.5, -1.15, 0.87, 0.25); block(0.5, 1.75, 0.5, 1.15, 0.87, 0.25); block(2.9, 0.42, 0.52, 0, 1.75, 0.26); block(3.2, 0.12, 0.7, 0, 2.02, 0.32); block(3.0, 0.08, 1.0, 0, 0.04, 0.5); block(2.2, 3.4, 0.2, 0, 3.7, 0.08, std({ color: '#2d1b52', roughness: 0.6 })); block(1.8, 1.55, 0.04, 0, 0.8, 0.06, std({ color: '#0a0503', roughness: 1 }));
  for (const [i, c] of ['#a81f30', '#1e6b45', '#e9e0c9', '#a81f30'].entries()) { const x = -0.78 + i * 0.52, m = std({ color: c, roughness: 0.9 }), a = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.4, 12), m), b = new T.Mesh(new T.SphereGeometry(0.1, 12, 10), m), k = new T.Mesh(new T.CylinderGeometry(0.105, 0.105, 0.1, 12), std({ color: '#f7f2e6', roughness: 1 })); a.position.set(x, 1.62, 0.6); b.scale.set(1.5, 0.9, 0.9); b.position.set(x + 0.06, 1.41, 0.62); k.position.set(x, 1.83, 0.6); hearth.add(a, b, k); }
  const fire = new T.Mesh(new T.PlaneGeometry(1.7, 1.45), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: time }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;varying vec2 q;${NOISE} void main(){float x=(q.x-.5)*2.;float n=fbm(vec2(x*2.6,q.y*2.4-t*1.7))+.45*fbm(vec2(x*6.,q.y*5.-t*3.1));float f=smoothstep(.15,.95,n*1.55+(1.-q.y*1.25)*.75-abs(x)*.62-.42);f*=smoothstep(0.,.05,q.y);gl_FragColor=vec4(mix(vec3(1.6,.22,.02),vec3(3.4,1.9,.5),f)*f*.8,1.);}` })); fire.position.set(0, 0.8, 0.3); hearth.add(fire);
  for (const [x, r] of [[-0.25, 0.2], [0.2, -0.3], [0, 0.05]]) { const g = new T.Mesh(new T.CylinderGeometry(0.09, 0.1, 1.1, 8), std({ color: '#2a130a', roughness: 1, emissive: '#ff4a10', emissiveIntensity: 0.35 })); g.rotation.set(0, r, Math.PI / 2); g.position.set(x, 0.16 + Math.abs(r) * 0.4, 0.28); hearth.add(g); } add(hearth);
  // Rope posts in front of the paintings, and a red carpet.
  add(inst(T.mergeGeometries([new T.CylinderGeometry(0.022, 0.022, 0.86, 10).translate(0, 0.45, 0), new T.CylinderGeometry(0.13, 0.15, 0.04, 20).translate(0, 0.02, 0), new T.SphereGeometry(0.05, 12, 10).translate(0, 0.91, 0)].map((g) => g.toNonIndexed())), gold, posts.map((x) => [x, 0, 1.35])));
  add(inst(new T.TubeGeometry(new T.CatmullRomCurve3(each(9, (i) => { const t = i / 8; return new T.Vector3((t - 0.5) * STEP, 0.84 - 0.42 * Math.sin(Math.PI * t), 0); })), 30, 0.03, 8), std({ color: '#9c1a2b', roughness: 0.55 }), each(BAYS, (i) => [spotX(i), 0, 1.35])));
  const rug = canvasTexture(256, 256, (g) => { g.fillStyle = '#7d1424'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#d3a243'; g.fillRect(0, 12, 256, 8); g.fillRect(0, 236, 256, 8); g.fillRect(0, 26, 256, 3); g.fillRect(0, 227, 256, 3); g.strokeStyle = '#a5303a'; g.lineWidth = 6; for (const x of [0, 128, 256]) { g.beginPath(); g.moveTo(x, 60); g.lineTo(x + 64, 128); g.lineTo(x, 196); g.lineTo(x - 64, 128); g.closePath(); g.stroke(); } for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,190,150'},.06)`; g.fillRect(rnd(256), rnd(256), 2, 2); } }, { rx: LONG / 2.2 });
  const carpet = add(new T.Mesh(new T.PlaneGeometry(LONG, 2.2), std({ map: rug, roughness: 0.95, envMapIntensity: 0.3 }))); carpet.rotation.x = -Math.PI / 2; carpet.position.set(MID, 0.012, DEEP / 2 + 0.2);
  // The polished floor reflects the whole room.
  const planks = canvasTexture(512, 512, (g) => { const w = 64, l = 256; g.fillStyle = '#3a1e10'; g.fillRect(0, 0, 512, 512); for (let y = -1; y < 9; y++) for (let x = -5; x < 6; x++) for (const f of [0, 1]) { g.save(); g.translate(x * 128 + y * 64 + (f ? 0 : 0), y * 64); g.fillStyle = `hsl(${20 + rnd(8)} ${48 + rnd(10)}% ${17 + rnd(9)}%)`; if (f) g.fillRect(1, 1, 126, w - 2); else g.fillRect(65, 65, 62, l / 2 - 2); g.restore(); } for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,190,120'},.05)`; g.fillRect(rnd(512), rnd(512), 30 + rnd(50), 1); } });
  const shader = { name: 'Floor', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tFloor: { value: null }, dim: { value: 1 } },
    vertexShader: `uniform mat4 textureMatrix;varying vec4 r;varying vec3 w;void main(){r=textureMatrix*vec4(position,1.);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `uniform sampler2D tDiffuse,tFloor;uniform float dim;varying vec4 r;varying vec3 w;void main(){vec3 wood=texture2D(tFloor,w.xz*.42).rgb;vec2 uv=r.xy/r.w;float d=distance(cameraPosition,w),rough=.0016+.0012*wood.r;vec3 m=vec3(0.);float n=0.;
      for(int i=-2;i<=2;i++)for(int j=-3;j<=3;j++){float k=exp(-float(i*i)*.4-float(j*j)*.22);m+=min(texture2D(tDiffuse,uv+vec2(float(i)*.8,float(j)*2.2)*rough).rgb,vec3(2.2))*k;n+=k;}m/=n;
      vec3 v=normalize(cameraPosition-w);float f=.10+.62*pow(1.-max(v.y,0.),3.2);vec3 c=wood*vec3(.42,.36,.30)*dim*(.55+.45*smoothstep(${DEEP.toFixed(1)},0.,w.z))+m*f*(.55+wood.r*1.3);
      gl_FragColor=vec4(mix(c,vec3(.010,.026,.021),1.-exp(-d*d*.00042)),1.);}` };
  const size = small ? 512 : 1024, mirror = new T.Reflector(new T.PlaneGeometry(LONG, DEEP), { textureWidth: size * 1.78, textureHeight: size, clipBias: 0.002, shader, multisample: 0 }); mirror.rotation.x = -Math.PI / 2; mirror.position.set(MID, 0, DEEP / 2); mirror.material.uniforms.tFloor.value = planks; mirror.material.uniforms.dim = dimmer; add(mirror);
  const flat = planks.clone(); flat.repeat.set(LONG * 0.42, DEEP * 0.42); const plain = add(new T.Mesh(new T.PlaneGeometry(LONG, DEEP), std({ map: flat, roughness: 0.35 }))); plain.rotation.x = -Math.PI / 2; plain.position.set(MID, 0, DEEP / 2); plain.visible = false;
  // Flames, and the warm patch each sconce throws on the wall.
  const lit = new Float32Array(flames.length * 2); flames.forEach((_, i) => { lit[i * 2] = 1; lit[i * 2 + 1] = rnd(); });
  const fg = new T.PlaneGeometry(1, 1), fa = new T.InstancedBufferAttribute(lit, 2); fg.setAttribute('aLit', fa); add(inst(fg, flameShader(), flames));
  const gl2 = new Float32Array(pools.length * 2); pools.forEach((_, i) => { gl2[i * 2] = 1; gl2[i * 2 + 1] = rnd(); });
  const pg = new T.PlaneGeometry(1, 1), pa = new T.InstancedBufferAttribute(gl2, 2); pg.setAttribute('aLit', pa);
  add(inst(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: time, dim: dimmer }, vertexShader: 'attribute vec2 aLit;varying vec2 q,l;void main(){q=uv*2.-1.;l=aLit;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t,dim;varying vec2 q,l;void main(){float d=length(q*vec2(1.,1.04)+vec2(0.,.03));float f=.92+.08*sin(t*9.+l.y*50.)*sin(t*5.3+l.y*20.);gl_FragColor=vec4(vec3(.62,.32,.11)*pow(max(.0001,1.-d),2.)*f*l.x*(.35+.65*dim),1.);}' }), pools.map((x) => [x, 2.95, 0.135, 0, 0, 0, 3.4])));
  // Real lights. Only a few, and they follow the visitor.
  const sky = new T.HemisphereLight('#ffe3b8', '#1d2b24', 0.75), moon = new T.DirectionalLight('#7f9fd8', 0.35), hot = new T.PointLight('#ff8a3a', 6, 12, 1.6), near = [0, 1].map(() => new T.PointLight('#ffb366', 5, 7, 1.7)); moon.position.set(-6, 6, 14); moon.target.position.set(0, 1, 0); hot.position.set(FX, 1.0, DEEP - 1.7); add(sky); add(moon); add(moon.target); add(hot); near.forEach(add);
  const treeGlow = add(new T.PointLight('#ffc98a', 3.2, 7, 1.7)); treeGlow.position.set(TX - 1.7, 2.6, TZ + 1.8);
  let open = 0, wantOpen = 0;
  return {
    fairy, flakes, mirror, plain, gold, dark, dimmer,
    postAt: (k) => posts[k], // pillar k stands just to the right of painting k
    candle(k, on) { lit[k * 4] = lit[k * 4 + 2] = on; gl2[k * 2] = on; fa.needsUpdate = pa.needsUpdate = true; },
    openWindow(on) { wantOpen = on ? 1 : 0; if (on === null) open = 0; },
    update(t, dt, cam, dim, px) {
      time.value = t; dimmer.value = dim; fairy.material.uniforms.px.value = flakes.material.uniforms.px.value = px;
      open += (wantOpen - open) * (1 - Math.exp(-dt * 1.9)); L.rotation.y = -open * 1.75; R.rotation.y = open * 1.75;
      sky.intensity = 0.28 + 0.5 * dim; hot.intensity = 6 + 1.6 * Math.sin(t * 9.1) * Math.sin(t * 5.7) + 0.8 * Math.sin(t * 17);
      const c = Math.floor((spotX(0) + STEP / 2 - cam.x) / STEP); near.forEach((l, i) => { const k = Math.max(0, Math.min(posts.length - 1, c + i)), x = posts[k]; l.position.set(x, 3.0, 0.75); l.intensity = (2.4 + 0.4 * Math.sin(t * 8 + i * 4) * Math.sin(t * 4.3 + i)) * lit[k * 4] * (0.35 + 0.65 * dim); });
    },
    setSmall(on) { mirror.visible = !on; plain.visible = on; },
  };
}
