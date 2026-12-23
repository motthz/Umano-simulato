'use strict';
(function (root) {
// Disegna un'Isola in 3D con three.js. Legge il mondo e non lo modifica.
const T = root.THREE;
const LATO = 2480, MEZZO = LATO / 2, PASSO = 10;
const CITTA = { x: -480, z: -180, lato: 960 }; // riquadro con la tela più nitida
const INTONACI = ['#f0d9b5', '#e8b48f', '#f4e8d2', '#e6c57a', '#d98e72', '#f7f1e6', '#cbd6c4', '#e9aca1'];
const PERSIANE = ['#3f6b5c', '#3d5f7d', '#7a4a35', '#56703f'];
const TEGOLE = ['#b4573a', '#a94f35', '#bd6543', '#9f4a33'];
const PIETRA = '#b8ab95', SCURO = '#4a4038';
const mescola = (a, b, t) => a + (b - a) * t, limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const tinte = new Map();
function tinta(c) {
  if (!tinte.has(c)) tinte.set(c, new T.Color(c).convertSRGBToLinear());
  return tinte.get(c);
}
function dado(seme) {
  return () => (seme = Math.imul(seme ^ seme >>> 15, 2246822519) + 0x6D2B79F5 | 0, ((seme ^ seme >>> 13) >>> 0) / 4294967296);
}

// Raccoglie facce colorate in un'unica geometria, così tutta la città costa
// pochi comandi alla scheda grafica.
class Massa {
  constructor() { this.p = []; this.n = []; this.c = []; this.extra = null; this.dati = []; }
  // e: sistema locale { x, y, z, giro }; centro: punto interno, decide il lato esterno.
  faccia(e, punti, colore, centro) {
    const c = Math.cos(e.giro || 0), s = Math.sin(e.giro || 0);
    const w = ([x, y, z]) => new T.Vector3(e.x + x * c + z * s, e.y + y, e.z - x * s + z * c);
    let v = punti.map(w);
    const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
    if (centro && n.dot(v[0].clone().sub(w(centro))) < 0) { v = v.reverse(); n.negate(); }
    const t = tinta(colore);
    for (let i = 1; i < v.length - 1; i++) for (const q of [v[0], v[i], v[i + 1]]) {
      this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); this.c.push(t.r, t.g, t.b);
      if (this.extra) this.dati.push(...this.extra);
    }
  }
  scatola(e, x0, x1, y0, y1, z0, z1, colore, sopra = colore) {
    const m = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    for (const x of [x0, x1]) this.faccia(e, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], colore, m);
    for (const z of [z0, z1]) this.faccia(e, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], colore, m);
    this.faccia(e, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], sopra, m);
  }
  tronco(e, y0, y1, r0, r1, colore, lati = 12, sopra = colore) {
    const p = (i, r, y) => [r * Math.cos(i / lati * 2 * Math.PI), y, r * Math.sin(i / lati * 2 * Math.PI)], m = [0, (y0 + y1) / 2, 0];
    for (let i = 0; i < lati; i++) this.faccia(e, r1 > .01 ? [p(i, r0, y0), p(i + 1, r0, y0), p(i + 1, r1, y1), p(i, r1, y1)] : [p(i, r0, y0), p(i + 1, r0, y0), [0, y1, 0]], colore, m);
    if (r1 > .01) this.faccia(e, Array.from({ length: lati }, (_, i) => p(i, r1, y1)), sopra, m);
  }
  falde(e, w, d, y, alto, colore, muro, sx = .4, sz = .7) {
    const a = w / 2 + sx, b = d / 2 + sz, m = [0, y - 1, 0], giu = y - alto * sz / (d / 2);
    for (const l of [-1, 1]) {
      this.faccia(e, [[-a, giu, l * b], [a, giu, l * b], [a, y + alto, 0], [-a, y + alto, 0]], colore, m);
      this.faccia(e, [[l * w / 2, y, -d / 2], [l * w / 2, y, d / 2], [l * w / 2, y + alto, 0]], muro, m);
    }
  }
  padiglione(e, w, d, y, alto, colore, sporto = .7) {
    const a = w / 2 + sporto, b = d / 2 + sporto, c = Math.max(0, a - b), f = Math.max(0, b - a), m = [0, y - 1, 0];
    for (const l of [-1, 1]) {
      this.faccia(e, c ? [[-a, y, l * b], [a, y, l * b], [c, y + alto, 0], [-c, y + alto, 0]] : [[-a, y, l * b], [a, y, l * b], [0, y + alto, l * f]], colore, m);
      this.faccia(e, f ? [[l * a, y, -b], [l * a, y, b], [0, y + alto, f], [0, y + alto, -f]] : [[l * a, y, -b], [l * a, y, b], [l * c, y + alto, 0]], colore, m);
    }
  }
  geometria() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    if (this.extra) g.setAttribute('orario', new T.Float32BufferAttribute(this.dati, 3));
    return g;
  }
}

class Vista {
  constructor(tela, isola) {
    this.isola = isola;
    this.r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
    this.r.setPixelRatio(Math.min(root.devicePixelRatio || 1, 2));
    this.r.outputEncoding = T.sRGBEncoding;
    this.r.toneMapping = T.ACESFilmicToneMapping;
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = T.PCFSoftShadowMap;
    this.r.shadowMap.autoUpdate = false;
    this.scena = new T.Scene();
    this.scena.fog = new T.Fog('#ffffff', 1500, 6500);
    this.camera = new T.PerspectiveCamera(42, 1, 4, 14000);
    this.camera.position.set(330, 330, 1290);
    this.c = new T.MapControls(this.camera, tela);
    Object.assign(this.c, { enableDamping: true, dampingFactor: .12, minDistance: 35, maxDistance: 3400, maxPolarAngle: 1.47, screenSpacePanning: false, zoomSpeed: .9 });
    this.c.target.set(0, 5, 470);
    this.caso = dado(isola.seme + 77);
    this.muri = new Massa();
    this.finestre = new Massa(); this.finestre.extra = [0, 24, 1];
    this.luci = [];
    this.intervalli = []; // quale luogo sta dietro ogni tratto di geometria
    this._occupazione();
    this._terreno();
    this._mare();
    this._cielo();
    this._edifici();
    this._porto();
    this._luoghiAperti();
    this._alberi();
    this._chiudi();
  }

  /* ---------- suolo ---------- */
  _occupazione() {
    const n = this.nOcc = Math.ceil(LATO / 3), g = this.occ = new Uint8Array(n * n), i = this.isola;
    const segna = (x, z, r) => {
      const a = (x + MEZZO) / 3, b = (z + MEZZO) / 3, k = r / 3;
      for (let v = Math.max(0, Math.floor(b - k)); v <= Math.min(n - 1, b + k); v++)
        for (let u = Math.max(0, Math.floor(a - k)); u <= Math.min(n - 1, a + k); u++) if ((u - a) ** 2 + (v - b) ** 2 <= k * k + 1) g[v * n + u] = 1;
    };
    const area = (e, m) => {
      for (let u = -e.w / 2 - m; u <= e.w / 2 + m; u += 2) for (let v = -e.d / 2 - m; v <= e.d / 2 + m; v += 2)
        segna(e.x + u * Math.cos(e.giro) + v * Math.sin(e.giro), e.z - u * Math.sin(e.giro) + v * Math.cos(e.giro), 2);
    };
    for (const s of i.strade) s.punti.forEach((p, k) => {
      const q = s.punti[k + 1] || p, d = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 3) || 1;
      for (let j = 0; j < d; j++) segna(mescola(p.x, q.x, j / d), mescola(p.z, q.z, j / d), s.larghezza / 2 + 3);
    });
    i.edifici.forEach(e => area(e, 2));
    i.campi.forEach(c => area(c, 5));
    for (const l of i.luoghi.values()) if (l.raggio && l.tipo !== 'bosco') segna(l.x, l.z, l.raggio + (l.tipo === 'campo' ? 16 : 4));
    const { LAGO, polare } = i.constructor.GEOGRAFIA;
    segna(LAGO.x, LAGO.z, LAGO.raggio + 6);
    for (let r = 194; r < 247; r += 4) for (let a = -.19; a < .19; a += .015) { const p = polare(r, a); segna(p.x, p.z, 4); }
  }
  libero(x, z) {
    const u = Math.floor((x + MEZZO) / 3), v = Math.floor((z + MEZZO) / 3);
    return u >= 0 && v >= 0 && u < this.nOcc && v < this.nOcc && !this.occ[v * this.nOcc + u];
  }

  _dipingi(x0, z0, lato, px, grana) {
    const { isola: i } = this, tela = document.createElement('canvas'), base = document.createElement('canvas');
    tela.width = tela.height = px; base.width = base.height = grana;
    const g = tela.getContext('2d'), b = base.getContext('2d'), img = b.createImageData(grana, grana);
    const cols = { sabbia: [226, 205, 158], fondo: [150, 176, 150], prato: [134, 156, 84], secco: [172, 170, 104], bosco: [88, 116, 62], roccia: [150, 140, 124], orto: [150, 170, 98] };
    const misto = (a, c, t) => a.map((v, k) => mescola(v, c[k], limita(t)));
    const { PORTO, ANELLI } = i.constructor.GEOGRAFIA, bordo = ANELLI[ANELLI.length - 1];
    for (let v = 0; v < grana; v++) for (let u = 0; u < grana; u++) {
      const x = x0 + (u + .5) / grana * lato, z = z0 + (v + .5) / grana * lato, m = i.interno(x, z), h = i.quota(x, z);
      let c;
      if (m < 0) c = misto(cols.sabbia, cols.fondo, -m / 70);
      else {
        const n = i.rilievo(x, z, 60), fine = i.rilievo(x, z, 14);
        const ripido = Math.hypot(i.quota(x + 5, z) - h, i.quota(x, z + 5) - h) / 5;
        c = misto(cols.prato, cols.secco, (n - .35) * 2.2);
        c = misto(c, cols.bosco, (i.rilievo(x + 300, z, 130) - .5) * 5 * limita(m / 200));
        const r = Math.hypot(x - PORTO.x, z - PORTO.z);
        if (r < bordo + 12 && z < PORTO.z + 20) c = misto(cols.orto, cols.prato, (n - .3) * 2);
        c = misto(c, cols.roccia, (ripido - .42) * 4 + (h - 150) / 60);
        c = misto(cols.sabbia, c, (m - 26) / 16 + (n - .5));
        c = c.map(k => k * (.88 + fine * .24));
      }
      const k = (v * grana + u) * 4;
      img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
    }
    b.putImageData(img, 0, 0);
    g.imageSmoothingQuality = 'high';
    g.drawImage(base, 0, 0, px, px);
    const f = px / lato;
    g.setTransform(f, 0, 0, f, -x0 * f, -z0 * f);
    g.lineCap = g.lineJoin = 'round';
    const riquadro = (e, disegna) => { g.save(); g.translate(e.x, e.z); g.rotate(-e.giro); disegna(e.w, e.d); g.restore(); };
    const COLTURE = { grano: ['#d6b45c', '#c9a44c'], ortaggi: ['#7d5a3a', '#6f9a45'], patate: ['#80603f', '#577f3c'], legumi: ['#86683f', '#8bb055'], frutteto: ['#93aa58', '#8aa250'], vigneto: ['#a98b5c', '#9d8052'] };
    for (const c of i.campi) riquadro(c, (w, d) => {
      const [a, s] = COLTURE[c.coltura];
      g.fillStyle = a; g.fillRect(-w / 2, -d / 2, w, d);
      g.strokeStyle = s; g.lineWidth = 1.5;
      g.beginPath();
      for (let k = -d / 2 + 1.5; k < d / 2; k += 3) { g.moveTo(-w / 2, k); g.lineTo(w / 2, k); }
      g.stroke();
      g.strokeStyle = '#6f7d45'; g.lineWidth = 1; g.strokeRect(-w / 2, -d / 2, w, d);
    });
    const settore = (l, colore) => {
      const [r0, r1, a0, a1] = l.settore;
      g.beginPath(); g.arc(PORTO.x, PORTO.z, r1, a0 - Math.PI / 2, a1 - Math.PI / 2); g.arc(PORTO.x, PORTO.z, r0, a1 - Math.PI / 2, a0 - Math.PI / 2, true); g.closePath();
      g.fillStyle = colore; g.fill();
    };
    // Lastricato attorno agli edifici pubblici e vialetti fino alla strada.
    for (const e of i.edifici) {
      riquadro(e, (w, d) => {
        if (e.tipo !== 'casa') { g.fillStyle = '#cfc2a8'; g.fillRect(-w / 2 - 2.5, -d / 2 - 2, w + 5, d + 4 + (e.isolato === undefined ? 6 : 4)); }
        else { g.fillStyle = '#d6cab1'; g.fillRect(-.8, d / 2 - 1, 1.6, 6); g.fillStyle = 'rgba(70,60,45,.22)'; g.fillRect(-w / 2 - .5, -d / 2 - .5, w + 1, d + 1); }
      });
    }
    for (const passata of [0, 1]) for (const s of i.strade) {
      if (s.tipo === 'sentiero' && !passata) continue;
      g.beginPath(); s.punti.forEach((p, k) => k ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z));
      g.lineWidth = passata ? s.larghezza : s.larghezza + (s.tipo === 'via' ? 3 : 1.2);
      g.strokeStyle = s.tipo === 'via' ? (passata ? '#b3a894' : '#ded3bd') : s.tipo === 'strada' ? (passata ? '#c9b58d' : '#a99a6c') : '#c4ae82';
      g.stroke();
    }
    for (const l of i.luoghi.values()) {
      if (l.tipo === 'piazza') {
        settore(l, '#dccdb0');
        g.strokeStyle = '#bfa988'; g.lineWidth = 1;
        for (const r of [8, 15, 22]) { g.beginPath(); g.arc(l.x, l.z, r, 0, 7); g.stroke(); }
        for (let k = 0; k < 16; k++) { g.beginPath(); g.moveTo(l.x + 8 * Math.cos(k * Math.PI / 8), l.z + 8 * Math.sin(k * Math.PI / 8)); g.lineTo(l.x + 22 * Math.cos(k * Math.PI / 8), l.z + 22 * Math.sin(k * Math.PI / 8)); g.stroke(); }
      } else if (l.tipo === 'parco') {
        settore(l, '#8fb35a');
        g.strokeStyle = '#d8c79e'; g.lineWidth = 2.2;
        g.beginPath(); g.ellipse(l.x, l.z, 23, 15, .71, 0, 7); g.stroke();
        for (const a of [.71, .71 + Math.PI / 2]) { g.beginPath(); g.moveTo(l.x - 25 * Math.cos(a), l.z - 25 * Math.sin(a)); g.lineTo(l.x + 25 * Math.cos(a), l.z + 25 * Math.sin(a)); g.stroke(); }
        g.fillStyle = '#5aa0a8'; g.beginPath(); g.ellipse(l.x, l.z, 9, 6, .71, 0, 7); g.fill();
      } else if (l.tipo === 'campo') riquadro({ x: l.x, z: l.z, w: 96, d: 60, giro: l.giro }, (w, d) => {
        g.fillStyle = '#c66b48'; g.beginPath(); g.ellipse(0, 0, w / 2 + 7, d / 2 + 9, 0, 0, 7); g.fill();
        g.fillStyle = '#6fa447'; g.fillRect(-w / 2 + 9, -d / 2 + 6, w - 18, d - 12);
        g.strokeStyle = '#fff'; g.lineWidth = .6; g.strokeRect(-w / 2 + 9, -d / 2 + 6, w - 18, d - 12);
        g.beginPath(); g.moveTo(0, -d / 2 + 6); g.lineTo(0, d / 2 - 6); g.moveTo(7, 0); g.arc(0, 0, 7, 0, 7); g.stroke();
      }); else if (l.tipo === 'cimitero') riquadro({ x: l.x, z: l.z, w: 44, d: 34, giro: l.giro }, (w, d) => {
        g.fillStyle = '#9fb873'; g.fillRect(-w / 2, -d / 2, w, d); g.fillStyle = '#dccfb2'; g.fillRect(-1.2, -d / 2, 2.4, d); g.fillRect(-w / 2, -1.2, w, 2.4);
      }); else if (['faro', 'acquedotto', 'depuratore', 'energia', 'belvedere'].includes(l.tipo)) {
        g.fillStyle = '#cdbf9f'; g.beginPath(); g.arc(l.x, l.z, l.tipo === 'energia' ? 6 : l.raggio, 0, 7); g.fill();
      }
    }
    const t = new T.CanvasTexture(tela);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = Math.min(8, this.r.capabilities.getMaxAnisotropy());
    return t;
  }

  _terreno() {
    const n = LATO / PASSO, i = this.isola, quote = new Float32Array((n + 1) ** 2);
    for (let v = 0; v <= n; v++) for (let u = 0; u <= n; u++) quote[v * (n + 1) + u] = i.quota(u * PASSO - MEZZO, v * PASSO - MEZZO);
    const q = (u, v) => quote[limita(v, 0, n) * (n + 1) + limita(u, 0, n)];
    // La vista poggia gli oggetti sulla maglia disegnata, non sulla formula.
    this.y = (x, z) => {
      const a = (x + MEZZO) / PASSO, b = (z + MEZZO) / PASSO, u = Math.floor(a), v = Math.floor(b), s = a - u, t = b - v;
      return s + t <= 1 ? q(u, v) + s * (q(u + 1, v) - q(u, v)) + t * (q(u, v + 1) - q(u, v))
        : q(u + 1, v + 1) + (1 - s) * (q(u, v + 1) - q(u + 1, v + 1)) + (1 - t) * (q(u + 1, v) - q(u + 1, v + 1));
    };
    const pezzo = (x0, z0, lato, buco, px, grana) => {
      const p = [], uv = [], norm = [], idx = [], k = lato / PASSO, u0 = (x0 + MEZZO) / PASSO, v0 = (z0 + MEZZO) / PASSO;
      for (let v = 0; v <= k; v++) for (let u = 0; u <= k; u++) {
        const U = u + u0, V = v + v0, m = new T.Vector3(q(U - 1, V) - q(U + 1, V), 2 * PASSO, q(U, V - 1) - q(U, V + 1)).normalize();
        p.push(x0 + u * PASSO, q(U, V), z0 + v * PASSO); uv.push(u / k, 1 - v / k); norm.push(m.x, m.y, m.z);
        if (u === k || v === k) continue;
        const x = x0 + u * PASSO, z = z0 + v * PASSO;
        if (buco && x >= buco.x && x < buco.x + buco.lato && z >= buco.z && z < buco.z + buco.lato) continue;
        const a = v * (k + 1) + u;
        idx.push(a, a + k + 1, a + 1, a + 1, a + k + 1, a + k + 2);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ map: this._dipingi(x0, z0, lato, px, grana) }));
      mesh.receiveShadow = true;
      this.scena.add(mesh);
      return mesh;
    };
    this.suolo = [pezzo(-MEZZO, -MEZZO, LATO, CITTA, 2048, 400), pezzo(CITTA.x, CITTA.z, CITTA.lato, null, 2048, 240)];
  }

  _mare() {
    const n = 256, dati = new Uint8Array(n * n * 4), i = this.isola;
    for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
      const m = -i.interno((u + .5) / n * LATO - MEZZO, (v + .5) / n * LATO - MEZZO), k = (v * n + u) * 4;
      dati[k] = limita(m / 220) * 255; dati[k + 1] = limita((m + 20) / 60) * 255; dati[k + 3] = 255;
    }
    const riva = new T.DataTexture(dati, n, n);
    riva.minFilter = riva.magFilter = T.LinearFilter; riva.needsUpdate = true;
    this.uMare = { tempo: { value: 0 }, sole: { value: new T.Vector3() }, forza: { value: 1 }, luce: { value: 1 }, onda: { value: 1 },
      orizzonte: { value: new T.Color() }, zenit: { value: new T.Color() }, riva: { value: riva } };
    const mat = new T.ShaderMaterial({ transparent: true, uniforms: this.uMare,
      vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `precision highp float;varying vec3 p;uniform float tempo,forza,luce,onda;uniform vec3 sole,orizzonte,zenit;uniform sampler2D riva;
      vec2 g(vec2 q,vec2 d,float f,float v){return d*cos(dot(q,d)*f+tempo*v);}
      void main(){
        vec3 v=cameraPosition-p;float dist=length(v);v/=dist;
        vec2 q=p.xz+4.*sin(p.zx*.021+tempo*.1),n=vec2(0.);
        n+=g(q,vec2(.8,.6),.11,1.1)*.5+g(q,vec2(-.5,.86),.19,1.5)*.4+g(q,vec2(.95,-.3),.37,2.1)*.3+g(q,vec2(.2,.98),.73,3.)*.2;
        vec3 N=normalize(vec3(-n.x*.13*onda/(1.+dist*.0012),1.,-n.y*.13*onda/(1.+dist*.0012)));
        vec2 uv=p.xz/${LATO.toFixed(1)}+.5;vec4 r=(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)?vec4(1.):texture2D(riva,uv);
        vec3 c=mix(vec3(.10,.50,.50),vec3(.012,.115,.215),smoothstep(0.,.75,r.r))*luce;
        float fr=.03+.75*pow(1.-max(dot(N,v),0.),5.);
        c=mix(c,mix(orizzonte,zenit,.45),fr);
        c+=forza*vec3(1.,.9,.7)*pow(max(dot(reflect(-sole,N),v),0.),180.)*1.6;
        float bordo=(r.g*60.-20.)+1.2*sin(tempo*.8+q.x*.05+q.y*.04);
        float schiuma=smoothstep(6.,1.,bordo)*(.55+.45*sin(bordo*2.2-tempo*1.3+n.x));
        c=mix(c,vec3(.93)*luce,clamp(schiuma,0.,.75));
        c=mix(c,orizzonte,smoothstep(1500.,6500.,dist));
        gl_FragColor=vec4(c,mix(.62,.97,smoothstep(0.,.35,r.r)));
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` });
    const m = new T.Mesh(new T.PlaneGeometry(16000, 16000).rotateX(-Math.PI / 2), mat);
    m.renderOrder = 1;
    this.scena.add(m);
    const { LAGO } = i.constructor.GEOGRAFIA;
    this.acqua = new T.MeshPhongMaterial({ color: '#2f7480', shininess: 120, specular: '#889', transparent: true, opacity: .88 });
    const lago = new T.Mesh(new T.CircleGeometry(LAGO.raggio - 3, 48).rotateX(-Math.PI / 2), this.acqua);
    lago.position.set(LAGO.x, LAGO.quota - .8, LAGO.z);
    this.scena.add(lago);
  }

  _cielo() {
    this.uCielo = { alto: { value: new T.Color() }, basso: { value: new T.Color() }, sole: { value: new T.Vector3() }, disco: { value: 1 }, stelle: { value: 0 } };
    const cielo = new T.Mesh(new T.SphereGeometry(9000, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: this.uCielo,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `precision highp float;varying vec3 d;uniform vec3 alto,basso,sole;uniform float disco,stelle;
      void main(){vec3 n=normalize(d);float s=max(dot(n,sole),0.);
        vec3 c=mix(basso,alto,pow(clamp(n.y,0.,1.),.5));
        c+=disco*vec3(1.,.8,.5)*(pow(s,8.)*.12+smoothstep(.9994,.9997,s)*3.);
        vec3 k=floor(n*190.);float h=fract(sin(dot(k,vec3(12.99,78.23,37.72)))*43758.55);
        c+=stelle*step(.9975,h)*smoothstep(.5,.1,length(fract(n*190.)-.5))*smoothstep(.03,.3,n.y);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` }));
    cielo.renderOrder = -1;
    cielo.frustumCulled = false;
    this.cielo = cielo;
    this.scena.add(cielo);
    this.emisfero = new T.HemisphereLight('#fff', '#998', 1);
    this.sole = new T.DirectionalLight('#fff', 1);
    this.sole.castShadow = true;
    this.sole.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sole.shadow.camera, { left: -470, right: 470, top: 400, bottom: -400, near: 100, far: 2600 });
    this.sole.shadow.bias = -.0006; this.sole.shadow.normalBias = .6;
    this.sole.target.position.set(0, 0, 450);
    this.scena.add(this.emisfero, this.sole, this.sole.target);
  }

  /* ---------- costruzioni ---------- */
  _segna(massa, id, disegna) {
    const da = massa.p.length / 9;
    disegna();
    this.intervalli.push({ da, a: massa.p.length / 9, id });
  }

  _apertura(e, x, y, w, h, lato, persiana) {
    // lato: 0 fronte, 1 retro, 2 e 3 fianchi
    const f = lato < 2 ? e.d / 2 : e.w / 2, s = lato % 2 ? -1 : 1, m = [0, y, 0];
    const p = (u, k, fuori) => lato < 2 ? [u, k, s * (f + fuori)] : [s * (f + fuori), k, u];
    const quadro = (massa, a, b, y0, y1, fuori, colore) => massa.faccia(e, [p(a, y0, fuori), p(b, y0, fuori), p(b, y1, fuori), p(a, y1, fuori)], colore, m);
    quadro(this.muri, x - w / 2 - .14, x + w / 2 + .14, y - .14, y + h + .14, .04, '#f5efe2');
    this.finestre.extra = [this.orari[0], this.orari[1], this.caso() < .6 ? .55 + this.caso() * .45 : .04];
    quadro(this.finestre, x - w / 2, x + w / 2, y, y + h, .08, '#ffffff');
    if (persiana) for (const k of [-1, 1]) quadro(this.muri, x + k * (w / 2 + .1), x + k * (w / 2 + .62), y - .08, y + h + .08, .1, persiana);
  }

  _edifici() {
    const { isola: i, muri: M, caso } = this;
    i.edifici.forEach((e, k) => this._segna(M, e.luoghi[0], () => {
      const casa = e.tipo === 'casa', l = i.luoghi.get(e.luoghi[0]);
      this.orari = casa ? [7, 23] : [l.apre, l.chiude];
      const muro = casa ? INTONACI[e.tinta] : ({ municipio: '#efe0bd', teatro: '#c9705a', scuola: '#eac36f', biblioteca: '#e9dcc3', clinica: '#f6f4ee', vigili: '#c4513d', cantiere: '#8fa3a8',
        magazzino: '#c7a27c', officina: '#a9aca3', falegnameria: '#b98d5e', palestra: '#a9c2bd', bagni: '#d7e4e2', arti: '#e2a06a', silenzio: '#f3eee1', mercato: '#efd9ae', fattoria: '#cf7f5f', mulino: '#f1e8d6', asilo: '#f0c987', locanda: '#e9b9a2' }[e.tipo] || INTONACI[k % 8]);
      const tegola = TEGOLE[Math.floor(caso() * 4)], { w, d, h } = e;
      M.scatola(e, -w / 2 - .15, w / 2 + .15, e.base - e.y - 1.5, .35, -d / 2 - .15, d / 2 + .15, PIETRA);
      if (e.tetto === 'vetro') {
        for (const n of [-1, 0, 1]) {
          const q = { ...e, x: e.x + n * w / 3 * Math.cos(e.giro), z: e.z - n * w / 3 * Math.sin(e.giro) };
          M.scatola(q, -w / 6 + .4, w / 6 - .4, 0, 3, -d / 2, d / 2, '#cfe5dc'); M.falde({ ...q, giro: e.giro + Math.PI / 2 }, d, w / 3 - .8, 3, 2, '#dff0ea', '#cfe5dc', .1, .1);
        }
        return;
      }
      M.scatola(e, -w / 2, w / 2, 0, h, -d / 2, d / 2, muro, e.tetto === 'piano' ? '#cfc6b4' : muro);
      if (e.tetto === 'falde') M.falde(e, w, d, h, d * .24, tegola, muro, e.forma === 'schiera' ? 0 : .4);
      if (e.tetto === 'padiglione') M.padiglione(e, w, d, h, Math.min(w, d) * .27, tegola);
      if (e.tetto === 'piano') {
        for (const z of [-1, 1]) M.scatola(e, -w / 2 - .2, w / 2 + .2, h - .3, h + .8, z * d / 2 - .25, z * d / 2 + .25, '#f2ebdc');
        for (const x of [-1, 1]) M.scatola(e, x * w / 2 - .25, x * w / 2 + .25, h - .3, h + .8, -d / 2, d / 2, '#f2ebdc');
        M.scatola(e, -w / 4, -w / 4 + 3, h, h + 1.6, -1.5, 1.5, '#b9bcb6');
      }
      if (casa) {
        const x = w * (.2 + .15 * caso());
        M.scatola(e, x, x + .8, h, h + d * .24 + .9, -d * .2, -d * .2 + .8, '#c9a88a');
      }
      // Aperture: un ingresso sul fronte e file regolari di finestre.
      const industria = ['cantiere', 'magazzino', 'officina', 'falegnameria', 'vigili', 'mercato'].includes(e.tipo);
      const piani = industria ? 1 : Math.max(1, Math.round(h / 3.2)), alto = h / piani, persiana = casa || ['locanda', 'osteria', 'caffe', 'sartoria', 'panificio'].includes(e.tipo) ? PERSIANE[Math.floor(caso() * 4)] : null;
      const pw = industria ? 3.6 : casa ? 1.1 : 2.2, ph = industria ? Math.min(4, h - 1.5) : 2.2;
      M.scatola(e, -pw / 2 - .2, pw / 2 + .2, 0, ph + .25, d / 2, d / 2 + .09, '#f5efe2');
      M.scatola(e, -pw / 2, pw / 2, 0, ph, d / 2, d / 2 + .16, industria ? '#5d6e6c' : persiana || SCURO);
      for (let lato = 0; lato < (e.forma === 'schiera' ? 2 : 4); lato++) {
        const lungo = lato < 2 ? w : d, passo = casa ? 2.7 : 3.4, n = Math.max(1, Math.floor((lungo - 1.4) / passo));
        for (let p = 0; p < piani; p++) for (let j = 0; j < n; j++) {
          const x = (j - (n - 1) / 2) * lungo / n;
          if (!lato && !p && Math.abs(x) < pw / 2 + 1.1) continue;
          this._apertura(e, x, p * alto + (industria ? h - 2 : alto * .32), casa ? 1 : 1.5, industria ? 1 : alto * .44, lato, persiana);
        }
      }
      if (['caffe', 'panificio', 'emporio', 'osteria', 'pescheria', 'mercato'].includes(e.tipo)) {
        const a = { caffe: '#2f6f63', panificio: '#c98a2e', emporio: '#3e6a94', osteria: '#a63d2f', pescheria: '#33718c', mercato: '#b8472f' }[e.tipo], n = Math.floor(w / 1.2);
        for (let j = 0; j < n; j++) {
          const x0 = -w / 2 + j * w / n, x1 = x0 + w / n, c = j % 2 ? '#f7f1e4' : a;
          M.faccia(e, [[x0, 3.1, d / 2 + .1], [x1, 3.1, d / 2 + .1], [x1, 2.5, d / 2 + 2], [x0, 2.5, d / 2 + 2]], c, [0, 0, 0]);
          M.faccia(e, [[x0, 2.5, d / 2 + 2], [x1, 2.5, d / 2 + 2], [x1, 2.15, d / 2 + 2], [x0, 2.15, d / 2 + 2]], c, [0, 2, 0]);
        }
      }
      if (e.tipo === 'teatro' || e.tipo === 'biblioteca') {
        for (let j = -2; j <= 2; j++) if (j) M.tronco({ ...e, ...this._loc(e, j * 3.2, d / 2 + 1.8) }, 0, 7, .5, .42, '#f4ecdb', 10);
        M.scatola(e, -8, 8, 7, 8, d / 2, d / 2 + 2.6, '#f4ecdb');
        M.scatola(e, -8.4, 8.4, -.6, .3, d / 2, d / 2 + 3, '#d9ccb2');
      }
      if (e.tipo === 'municipio') {
        M.scatola(e, -3, 3, 0, 24, d / 2 - 5.5, d / 2 + .5, '#f3e6c8');
        M.scatola(e, -3.4, 3.4, 23.4, 24.2, d / 2 - 5.9, d / 2 + .9, '#d9c79d');
        M.scatola(e, -1.2, 1.2, 0, 3, d / 2 + .5, d / 2 + .7, SCURO);
        M.padiglione({ ...e, ...this._loc(e, 0, d / 2 - 2.5) }, 6, 6, 24.2, 5, '#4f7d72', .3);
        M.faccia(e, Array.from({ length: 20 }, (_, j) => [1.9 * Math.cos(j * Math.PI / 10), 19.5 + 1.9 * Math.sin(j * Math.PI / 10), d / 2 + .56]), '#fffdf5', [0, 19, 0]);
        M.scatola(e, -.12, .12, 19.4, 21, d / 2 + .56, d / 2 + .62, '#222'); M.scatola(e, 0, 1, 19.4, 19.62, d / 2 + .56, d / 2 + .62, '#222');
      }
      if (e.tipo === 'vigili') M.scatola(e, w / 2 - 4, w / 2 - .5, 0, 15, -d / 2 + .5, -d / 2 + 4, '#b8452f');
      if (e.tipo === 'silenzio') M.tronco({ ...e }, h, h + 5.5, 2.6, 1.8, '#f3eee1', 12, '#4f7d72');
      if (e.tipo === 'clinica') { M.scatola(e, -.4, .4, h - 2.4, h - .2, d / 2, d / 2 + .2, '#c63b3b'); M.scatola(e, -1.1, 1.1, h - 1.7, h - .9, d / 2, d / 2 + .2, '#c63b3b'); }
      if (e.tipo === 'mulino') for (let j = 0; j < 4; j++) {
        const a = j * Math.PI / 2 + .4, u = [Math.cos(a), Math.sin(a)], y = 10, z = d / 2 + 1.2;
        M.faccia(e, [[0, y, z], [u[0] * 9 - u[1] * 1.6, y + u[1] * 9 + u[0] * 1.6, z], [u[0] * 9, y + u[1] * 9, z]], '#efe6d2', [0, y, 0]);
        M.faccia(e, [[0, y, z], [u[0] * 9, y + u[1] * 9, z], [u[0] * 9 - u[1] * 1.6, y + u[1] * 9 + u[0] * 1.6, z]], '#d9ccb0', [0, y, 99]);
      }
    }));
  }
  _loc(e, x, z) { return { x: e.x + x * Math.cos(e.giro) + z * Math.sin(e.giro), z: e.z - x * Math.sin(e.giro) + z * Math.cos(e.giro) }; }

  _lampione(x, z, y = this.y(x, z), alto = 4.4) {
    this.muri.tronco({ x, y, z }, -.5, alto, .11, .07, '#39423f', 5);
    this.muri.tronco({ x, y, z }, alto, alto + .5, .3, .12, '#fff3cf', 6);
    this.luci.push(x, y + alto + .3, z);
  }

  _barca(x, z, giro, grande, colore) {
    const M = this.muri, e = { x, y: 0, z, giro }, l = grande ? 6 : 3.4, w = grande ? 2 : 1.1, m = [0, .4, 0];
    for (const s of [-1, 1]) {
      M.faccia(e, [[s * w * .7, -.6, -l], [s * w, 1.1, -l], [s * w, 1.1, l * .3], [s * w * .7, -.6, l * .3]], colore, m);
      M.faccia(e, [[s * w * .7, -.6, l * .3], [s * w, 1.1, l * .3], [0, 1.6, l]], colore, m);
      M.faccia(e, [[s * w * .7, -.6, l * .3], [0, 1.6, l], [0, -.4, l * .85]], colore, m);
    }
    M.faccia(e, [[-w * .7, -.6, -l], [w * .7, -.6, -l], [w, 1.1, -l], [-w, 1.1, -l]], '#efe7d6', m);
    M.faccia(e, [[-w, .9, -l], [w, .9, -l], [w, .9, l * .3], [0, 1.4, l * .96], [-w, .9, l * .3]], '#d9b98a', [0, -2, 0]);
    if (grande) { M.scatola(e, -1.1, 1.1, .9, 3.2, -l * .6, -l * .05, '#f7f3e8', '#3e6a94'); M.tronco({ ...e, ...this._loc(e, 0, l * .15) }, .9, 8, .1, .06, '#7a5b3c', 5); }
    else M.scatola(e, -w, w, 1, 1.12, -.5, 0, '#a77d4f');
  }

  _porto() {
    this._segna(this.muri, 'porto', () => {
      const M = this.muri, P = this.isola.constructor.GEOGRAFIA.polare, base = { x: 0, y: 0, z: 0 }, n = 56, lim = 1.5, y = 2.55;
      for (let j = 0; j < n; j++) {
        const a = mescola(-lim, lim, j / n), b = mescola(-lim, lim, (j + 1) / n), p = r => [P(r, a), P(r, b)], [i0, i1] = p(103), [o0, o1] = p(125);
        M.faccia(base, [[i0.x, y, i0.z], [i1.x, y, i1.z], [o1.x, y, o1.z], [o0.x, y, o0.z]], j % 2 ? '#d5c8ae' : '#d0c2a6', [0, -50, 600]);
        M.faccia(base, [[i0.x, -5, i0.z], [i1.x, -5, i1.z], [i1.x, y, i1.z], [i0.x, y, i0.z]], '#9d917c', [i0.x * 2, 0, 680 + (i0.z - 680) * 2]);
        M.faccia(base, [[o0.x, 1, o0.z], [o1.x, 1, o1.z], [o1.x, y, o1.z], [o0.x, y, o0.z]], '#b8ab95', [0, 0, 680]);
        if (j % 4 === 2) this._lampione(...Object.values(P(106, a)), y);
      }
      // Il molo in legno, con le barche ai lati, e le due dighe della baia.
      M.scatola(base, -3, 3, 1.2, 1.7, 574, 690, '#a98860'); M.scatola(base, -16, 16, 1.2, 1.7, 684, 692, '#a98860');
      for (let z = 580; z < 690; z += 10) for (const x of [-2.6, 2.6]) M.tronco({ x, y: 0, z }, -6, 2.3, .28, .28, '#7d6244', 6);
      for (const z of [600, 640, 680]) this._lampione(2.4, z, 1.7, 3.6);
      const colori = ['#2f6f8f', '#b8472f', '#f1ead9', '#3f7d64', '#d9a441'];
      for (let j = 0; j < 9; j++) for (const s of [-1, 1]) this._barca(s * (j % 3 ? 7 : 10), 588 + j * 10.5, s * Math.PI / 2 + (this.caso() - .5) * .2, j % 3 === 0, colori[(j * 2 + (s > 0 ? 1 : 0)) % 5]);
      for (let j = 0; j < 16; j++) { const a = -1.15 + j * .155; if (Math.abs(a) > .12) { const p = P(97, a); this._barca(p.x, p.z, -a, j % 4 === 0, colori[j % 5]); } }
      for (const s of [-1, 1]) for (let j = 0; j < 30; j++) {
        const t = j / 29, x = s * mescola(112, 38, t), z = 688 + 74 * Math.sin(t * 1.45), r = 4.5 + this.caso() * 2.5;
        M.tronco({ x: x + this.caso() * 3, y: 0, z: z + this.caso() * 3, giro: this.caso() * 6 }, -9, 1.6 + this.caso() * 1.3, r + 4, r * .55, ['#8d8578', '#9b9384', '#7f786c'][j % 3], 6);
        if (j === 29) { M.tronco({ x, y: 0, z }, 1, 9, 1.3, .9, s > 0 ? '#3b8f5a' : '#c1402f', 10); this.luci.push(x, 9.6, z); }
      }
    });
  }

  _luoghiAperti() {
    const { muri: M, isola: i } = this, P = i.constructor.GEOGRAFIA.polare;
    this.pale = [];
    const panca = (x, z, giro) => { const e = { x, y: this.y(x, z), z, giro }; M.scatola(e, -.9, .9, .4, .5, -.25, .25, '#96683f'); M.scatola(e, -.9, .9, .5, .95, -.3, -.22, '#96683f'); for (const u of [-.7, .7]) M.scatola(e, u - .06, u + .06, -.3, .4, -.2, .2, '#444'); };
    for (const l of i.luoghi.values()) if (l.aperto && l.tipo !== 'porto') this._segna(M, l.id, () => {
      const e = { x: l.x, y: this.y(l.x, l.z), z: l.z, giro: l.giro || 0 }, at = (x, z) => { const p = this._loc(e, x, z); return { ...p, y: this.y(p.x, p.z), giro: e.giro }; };
      if (l.tipo === 'piazza') {
        M.tronco(e, -1, .9, 5.2, 5.2, '#e3d8c0', 24, '#5fa9b3'); M.tronco(e, .5, 2.6, .8, .5, '#efe6d3', 10); M.tronco(e, 2.6, 3, 1.9, 2.2, '#efe6d3', 16, '#5fa9b3'); M.tronco(e, 3, 4.4, .35, .15, '#efe6d3', 8);
        for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4 + .39; panca(l.x + 11 * Math.cos(a), l.z + 11 * Math.sin(a), Math.atan2(-Math.cos(a), -Math.sin(a))); if (j % 2) this._lampione(l.x + 17 * Math.cos(a), l.z + 17 * Math.sin(a)); }
        for (const x of [-16, 16]) for (let j = 0; j < 3; j++) { // tavolini dei caffè
          const t = { x: x + (j - 1) * 5, z: l.z + 17, giro: 0 }; t.y = this.y(t.x, t.z);
          M.tronco(t, 0, 2.6, .05, .05, '#666', 5); M.tronco(t, 2.3, 3, 1.7, .01, j % 2 ? '#f5ecd8' : '#c4543c', 8); M.tronco(t, .7, .8, .6, .6, '#efe9da', 10);
        }
      } else if (l.tipo === 'parco') for (const a of [.3, 1.9, 3.4, 5]) { panca(l.x + 14 * Math.cos(a), l.z + 14 * Math.sin(a), Math.atan2(-Math.cos(a), -Math.sin(a))); this._lampione(l.x + 17 * Math.cos(a + .3), l.z + 17 * Math.sin(a + .3)); }
      else if (l.tipo === 'faro') {
        for (let j = 0; j < 5; j++) M.tronco(e, j * 5 - (j ? 0 : 2), j * 5 + 5, 3.4 - j * .28, 3.12 - j * .28, j % 2 ? '#c1402f' : '#f7f2e7', 18);
        M.tronco(e, 25, 25.5, 3, 3, '#444', 18); M.tronco(e, 25.5, 28, 1.5, 1.5, '#fff0b8', 12); M.tronco(e, 28, 30, 1.9, .01, '#c1402f', 12);
        this.faro = [l.x, e.y + 26.7, l.z];
        const c = at(-9, 3); M.scatola(c, -4, 4, -1, 3.2, -3, 3, '#f7f2e7'); M.falde(c, 8, 6, 3.2, 1.6, TEGOLE[0], '#f7f2e7');
      } else if (l.tipo === 'eolico') [[-70, -10], [0, 0], [70, -10]].forEach(([x], j) => {
        const q = i.riva(-.72 + (j - 1) * .13, 118); q.y = this.y(q.x, q.z);
        M.tronco(q, -2, 62, 2, 1, '#f4f4f0', 14); M.scatola({ ...q, giro: .6 }, -1.3, 1.3, 61, 63.6, -3, 3, '#f4f4f0');
        this.pale.push({ x: q.x + 3.6 * Math.sin(.6), y: q.y + 62.3, z: q.z + 3.6 * Math.cos(.6) });
      }); else if (l.tipo === 'energia') for (let r = -4; r <= 4; r++) for (let c = -3; c <= 3; c++) {
        const q = { ...at(c * 11, r * 8 + 4), giro: 0 };
        if (Math.hypot(q.x - l.x, q.z - l.z) < 7 || i.interno(q.x, q.z) < 40) continue;
        M.faccia(q, [[-4.8, 2.9, -1.6], [4.8, 2.9, -1.6], [4.8, .9, 1.8], [-4.8, .9, 1.8]], '#24406b', [0, -9, 0]);
        M.faccia(q, [[-4.8, 2.8, -1.6], [4.8, 2.8, -1.6], [4.8, .8, 1.8], [-4.8, .8, 1.8]], '#8b8f92', [0, 30, 0]);
        for (const u of [-3.5, 3.5]) M.scatola(q, u - .1, u + .1, -1, 1.8, -.1, .1, '#888');
      } else if (l.tipo === 'acquedotto') {
        for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3; M.tronco(at(5 * Math.cos(a), 5 * Math.sin(a)), -2, 15, .45, .45, '#c9bda6', 8); }
        M.tronco(e, -1, 15, 1.2, 1.2, '#b9ad96', 10); M.tronco(e, 14.5, 16, 3, 7, '#d8ccb4', 20); M.tronco(e, 16, 22, 7, 7, '#e6dbc5', 20); M.tronco(e, 22, 24.5, 7.4, .01, '#4f7d72', 20);
      } else if (l.tipo === 'depuratore') { for (const [x, z] of [[-11, -8], [11, -8], [0, 10]]) M.tronco(at(x, z), -2, 1.8, 7.6, 7.6, '#c3bdb0', 24, '#4d7f78'); const c = at(17, 10); M.scatola(c, -4, 4, -1, 4, -3, 3, '#d8cfbd', '#8e8a80'); }
      else if (l.tipo === 'campo') for (const s of [-1, 1]) { const q = at(s * 38, 0); for (const z of [-3.6, 3.6]) M.scatola(q, -.08, .08, 0, 2.4, z - .08, z + .08, '#fff'); M.scatola(q, -.08, .08, 2.3, 2.45, -3.6, 3.6, '#fff'); const t = at(s * 18, -39); for (let k = 0; k < 4; k++) M.scatola(t, -14, 14, -1, .6 + k * .6, -k * .9 - .9, -k * .9, '#d8cfbd'); }
      else if (l.tipo === 'cimitero') { for (const [x, z, w, d] of [[0, -17, 44, .5], [-12, 17, 20, .5], [12, 17, 20, .5], [-22, 0, .5, 34], [22, 0, .5, 34]]) { const q = at(x, z); M.scatola(q, -w / 2, w / 2, -2, 1.5, -d / 2, d / 2, '#e6dcc6'); } }
      else if (l.tipo === 'belvedere') { M.tronco(e, -3, .4, 7, 7, '#cfc3ab', 16); for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3; M.tronco({ x: l.x + 3.4 * Math.cos(a), y: e.y, z: l.z + 3.4 * Math.sin(a) }, .4, 3.6, .16, .16, '#f4ecdb', 6); } M.tronco(e, 3.6, 5.6, 4.4, .01, TEGOLE[1], 6); }
      else if (l.tipo === 'spiaggia') for (let j = 0; j < 26; j++) {
        const a = Math.atan2(l.z, l.x) + (j - 13) * .0125, q = i.riva(a, 12 + (j * 7 % 3) * 5), y = this.y(q.x, q.z), c = ['#d7543e', '#f2c14b', '#2f7f93', '#f4ecdb'][j % 4];
        M.tronco({ ...q, y }, -.5, 2.4, .05, .05, '#eee', 5); M.tronco({ ...q, y }, 2, 2.8, 1.7, .01, c, 8); M.scatola({ x: q.x + 1.6, y, z: q.z, giro: a }, -.35, .35, .1, .35, -.95, .95, '#f4ecdb');
      }
    });
    // I filari della vigna sono spalliere basse.
    for (const c of i.campi) if (c.coltura === 'vigneto') for (let k = -c.d / 2 + 4; k < c.d / 2; k += 5) for (let u = -c.w / 2 + 6; u < c.w / 2; u += 12) {
      const p = this._loc(c, u, k); M.scatola({ ...p, y: this.y(p.x, p.z), giro: c.giro }, -5, 5, .3, 1.6, -.35, .35, '#5f8238', '#7a9c48');
    }
    for (const s of i.strade) if (s.tipo === 'via') {
      let resto = 14;
      for (let k = 1; k < s.punti.length; k++) {
        const a = s.punti[k - 1], b = s.punti[k], d = Math.hypot(b.x - a.x, b.z - a.z);
        for (; resto < d; resto += 30) {
          const t = resto / d, o = s.larghezza / 2 + .9;
          this._lampione(mescola(a.x, b.x, t) - (b.z - a.z) / d * o, mescola(a.z, b.z, t) + (b.x - a.x) / d * o);
        }
        resto -= d;
      }
    }
    for (let a = -.95; a < 1; a += .19) if (Math.abs(a) > .05) { const p = P(121, a + .06); panca(p.x, p.z, -a); }
  }

  /* ---------- alberi ---------- */
  _alberi() {
    const i = this.isola, caso = this.caso, gruppi = { tondo: [], pino: [], cipresso: [], palma: [] };
    const metti = (tipo, x, z, s = 1, y = this.y(x, z)) => gruppi[tipo].push([x, y - .2, z, s * (.8 + caso() * .45), caso() * 6.28]);
    const { polare, PORTO, ANELLI } = i.constructor.GEOGRAFIA, bordo = ANELLI[ANELLI.length - 1];
    for (let z = -MEZZO; z < MEZZO; z += 14) for (let x = -MEZZO; x < MEZZO; x += 14) {
      const u = x + caso() * 13, v = z + caso() * 13, m = i.interno(u, v);
      if (m < 40 || !this.libero(u, v)) continue;
      const r = Math.hypot(u - PORTO.x, v - PORTO.z), citta = r < bordo + 6, h = this.y(u, v);
      const bosco = Math.hypot(u + 470, v + 190) < 150 ? 1 : 0;
      const fitto = citta ? 1 : limita((i.rilievo(u + 300, v, 130) - .45) * 4 + bosco) + .05;
      if (caso() > fitto || h > 150 + caso() * 30) continue;
      if (citta) { const a = u + 7, b = v + caso() * 8 - 4; if (this.libero(a, b)) metti('tondo', a, b, .5); }
      metti(h > 45 || caso() < (citta ? .1 : .3) ? (citta ? 'cipresso' : 'pino') : 'tondo', u, v, citta ? .72 : 1.1);
    }
    for (let a = -1.2; a <= 1.2; a += .1) { const p = polare(122, a); metti('palma', p.x, p.z, 1, 2.5); }
    for (let j = 0; j < 9; j++) for (const r of [198, 243]) { const p = polare(r, -.165 + j * .041); if (Math.abs(j - 4) > (r === 198 ? 3 : 1)) metti('tondo', p.x, p.z, .62); }
    const parco = i.luoghi.get('parco');
    for (let j = 0; j < 34; j++) { const p = polare(198 + caso() * 44, .575 + caso() * .27); if (Math.hypot(p.x - parco.x, p.z - parco.z) > 11) metti(caso() < .2 ? 'cipresso' : 'tondo', p.x, p.z, .8); }
    const cim = i.luoghi.get('cimitero'), ce = { ...cim, giro: cim.giro };
    for (let j = -3; j <= 3; j++) for (const s of [-19, -4, 4, 19]) if (j) { const p = this._loc(ce, s, j * 4.6); metti('cipresso', p.x, p.z, .8); }
    for (const c of i.campi) if (c.coltura === 'frutteto') for (let u = -c.w / 2 + 5; u < c.w / 2; u += 8) for (let v = -c.d / 2 + 5; v < c.d / 2; v += 8) { const p = this._loc(c, u, v); metti('tondo', p.x, p.z, .45); }

    const forme = {
      tondo: g => { g.tronco({ x: 0, y: 0, z: 0 }, -1, 3, .35, .25, '#6d5138', 5); g.tronco({ x: 0, y: 0, z: 0 }, 2.2, 4.4, 1.7, 2.9, '#5f8a3b', 7); g.tronco({ x: 0, y: 0, z: 0 }, 4.4, 6.4, 2.9, 2.1, '#6c9a43', 7); g.tronco({ x: 0, y: 0, z: 0 }, 6.4, 7.5, 2.1, .01, '#7aa84d', 7); },
      pino: g => { g.tronco({ x: 0, y: 0, z: 0 }, -1, 3, .35, .3, '#5f4632', 5); g.tronco({ x: 0, y: 0, z: 0 }, 2, 6, 2.7, .9, '#3f6b3c', 7); g.tronco({ x: 0, y: 0, z: 0 }, 5, 10.5, 2, .01, '#4b7a45', 7); },
      cipresso: g => { g.tronco({ x: 0, y: 0, z: 0 }, -1, 1, .25, .25, '#5f4632', 5); g.tronco({ x: 0, y: 0, z: 0 }, .8, 4, .7, 1.15, '#3b6238', 7); g.tronco({ x: 0, y: 0, z: 0 }, 4, 11, 1.15, .01, '#446f3f', 7); },
      palma: g => { g.tronco({ x: 0, y: 0, z: 0 }, -1, 7, .32, .22, '#8b6b48', 6);
        for (let j = 0; j < 9; j++) { const e = { x: 0, y: 0, z: 0, giro: j * .7 }; for (const s of [-9, 30]) g.faccia(e, [[0, 7.1, 0], [-.55, 7.6, 1.6], [0, 6.2, 3.7], [.55, 7.6, 1.6]], j % 2 ? '#5c8f45' : '#6da04e', [0, s, 0]); } }
    };
    for (const [nome, lista] of Object.entries(gruppi)) {
      const g = new Massa(); forme[nome](g);
      const mesh = new T.InstancedMesh(g.geometria(), new T.MeshLambertMaterial({ vertexColors: true }), lista.length);
      const o = new T.Object3D(), c = new T.Color();
      lista.forEach(([x, y, z, s, a], k) => {
        o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = a; o.updateMatrix(); mesh.setMatrixAt(k, o.matrix);
        const t = .8 + caso() * .35; mesh.setColorAt(k, c.setRGB(t * (.95 + caso() * .15), t, t * .9));
      });
      mesh.castShadow = true; mesh.receiveShadow = false; mesh.frustumCulled = false;
      this.scena.add(mesh);
    }
  }

  _chiudi() {
    this.citta = new T.Mesh(this.muri.geometria(), new T.MeshLambertMaterial({ vertexColors: true }));
    this.citta.castShadow = this.citta.receiveShadow = true;
    this.uFinestre = { ora: { value: 12 }, buio: { value: 0 }, giorno: { value: new T.Color() } };
    const vetri = new T.Mesh(this.finestre.geometria(), new T.ShaderMaterial({ uniforms: this.uFinestre,
      vertexShader: 'attribute vec3 orario;varying float a;uniform float ora,buio;void main(){a=buio*orario.z*step(orario.x,ora)*step(ora,orario.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying float a;uniform vec3 giorno;void main(){gl_FragColor=vec4(mix(giorno,vec3(1.25,.58,.16),a),1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` }));
    this.scena.add(this.citta, vetri);
    // Alone morbido dei lampioni.
    const t = document.createElement('canvas'); t.width = t.height = 64;
    const g = t.getContext('2d'), s = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    s.addColorStop(0, 'rgba(255,225,160,1)'); s.addColorStop(.15, 'rgba(255,200,110,.6)'); s.addColorStop(1, 'rgba(255,170,70,0)');
    g.fillStyle = s; g.fillRect(0, 0, 64, 64);
    const alone = (punti, size) => {
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(punti, 3));
      const p = new T.Points(q, new T.PointsMaterial({ color: '#ffb060', map: new T.CanvasTexture(t), size, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
      p.renderOrder = 2; p.frustumCulled = false; this.scena.add(p); return p;
    };
    this.aloni = [alone(this.luci, 24), alone(this.faro, 90)];
    const pala = new Massa(); for (let j = 0; j < 3; j++) { const a = j * 2.0944, c = Math.cos(a), q = Math.sin(a), f = (u, v, z) => [u * c - v * q, u * q + v * c, z];
      for (const z of [-.15, .15]) pala.faccia({ x: 0, y: 0, z: 0 }, [f(0, -.8, z), f(6, -1.4, z), f(32, -.2, z), f(32, .2, z), f(0, .8, z)], '#fafaf6', [0, 0, 0]); }
    pala.tronco({ x: 0, y: 0, z: 0 }, -1, 1, 1.2, 1.2, '#e8e8e2', 10);
    const gp = pala.geometria(), mp = new T.MeshLambertMaterial({ vertexColors: true });
    this.pale = this.pale.map(p => { const m = new T.Mesh(gp, mp), b = new T.Group(); b.position.set(p.x, p.y, p.z); b.rotation.y = .6; b.add(m); this.scena.add(b); return m; });
    const indicatore = new Massa(); indicatore.tronco({ x: 0, y: 0, z: 0 }, 0, 9, .01, 3.2, '#d8432b', 4); indicatore.tronco({ x: 0, y: 0, z: 0 }, 9, 11, 3.2, .01, '#ef6a4d', 4);
    this.segno = new T.Mesh(indicatore.geometria(), new T.MeshBasicMaterial({ vertexColors: true }));
    this.segno.visible = false;
    this.scena.add(this.segno);
    this.via = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: '#d8432b', transparent: true, opacity: .85, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
    this.via.renderOrder = 3; this.via.frustumCulled = false;
    this.scena.add(this.via);
    this.muri = this.finestre = this.occ = null;
  }

  /* ---------- luce e tempo ---------- */
  imposta(ora) {
    const s = this.isola.sole(ora), m = this.isola.meteo(ora), d = new Date(ora), h = d.getHours() + d.getMinutes() / 60;
    const grigio = { sereno: 0, nuvoloso: .55, pioggia: .8, temporale: 1 }[m.cielo], giorno = limita((s.altezza + .12) / .35), basso = limita(1 - Math.abs(s.altezza - .05) / .3) * (1 - grigio);
    const C = (a, b, t) => a.clone().lerp(b, t), t = tinta;
    let alto = C(t('#0a1430'), t('#2f73bd'), giorno), oriz = C(t('#1b2a4a'), t('#bcd9ea'), giorno);
    oriz = C(oriz, t('#f0a36b'), basso * .8); alto = C(alto, t('#5f6fa5'), basso * .5);
    alto = C(alto, C(t('#10151f'), t('#8b98a3'), giorno), grigio); oriz = C(oriz, C(t('#1a212c'), t('#b3bcc1'), giorno), grigio);
    this.uCielo.alto.value.copy(alto); this.uCielo.basso.value.copy(oriz); this.uMare.zenit.value.copy(alto); this.uMare.orizzonte.value.copy(oriz);
    this.scena.fog.color.copy(oriz); this.scena.fog.near = mescola(1500, 700, grigio); this.scena.fog.far = mescola(6500, 4200, grigio);
    const arco = (h - s.alba) / (s.tramonto - s.alba) * Math.PI, notte = s.altezza < 0;
    const dir = notte ? new T.Vector3(-.5, .75, .45) : new T.Vector3(Math.cos(arco), Math.max(.06, s.altezza * .95), .55);
    dir.normalize();
    this.uCielo.sole.value.copy(dir); this.uMare.sole.value.copy(dir);
    this.uCielo.disco.value = notte ? 0 : 1 - grigio; this.uCielo.stelle.value = limita(-s.altezza * 3) * (1 - grigio);
    this.sole.position.copy(dir).multiplyScalar(1200).add(this.sole.target.position);
    this.sole.color.copy(notte ? t('#8fa8dd') : C(t('#fff3dd'), t('#ff9d55'), basso));
    this.sole.intensity = notte ? .42 * (1 - grigio * .7) : (.25 + 1.35 * giorno) * (1 - grigio * .75);
    this.emisfero.color.copy(C(t('#5b6f9f'), t('#dcebf7'), giorno)); this.emisfero.groundColor.copy(C(t('#1b2030'), t('#a39878'), giorno));
    this.emisfero.intensity = mescola(.5, .68, giorno) + grigio * giorno * .15;
    this.uMare.forza.value = notte ? .15 * (1 - grigio) : 1 - grigio; this.uMare.luce.value = mescola(.1, 1, giorno) * (1 - grigio * .35); this.uMare.onda.value = .7 + m.vento / 25;
    this.uFinestre.ora.value = h; this.uFinestre.buio.value = limita(1 - giorno * 1.3); this.uFinestre.giorno.value.copy(C(t('#141b2b'), t('#5d7a8c'), giorno));
    this.aloni.forEach((a, k) => { a.material.opacity = limita(1 - giorno * 1.4) * (k ? 1 : .9); a.visible = a.material.opacity > .02; });
    this.vento = m.vento;
    this.r.shadowMap.needsUpdate = true;
  }

  /* ---------- camera e selezione ---------- */
  vola(x, z, distanza, altezza = .62, giro) {
    const m = new T.Vector3(x, this.y(limita(x, -1200, 1200), limita(z, -1200, 1200)) + 3, z), d = this.camera.position.clone().sub(this.c.target);
    const a = giro ?? Math.atan2(d.x, d.z), p = m.clone().add(new T.Vector3(Math.sin(a) * distanza * Math.cos(altezza), distanza * Math.sin(altezza), Math.cos(a) * distanza * Math.cos(altezza)));
    this.volo = { t: 0, da: [this.camera.position.clone(), this.c.target.clone()], a: [p, m] };
  }

  seleziona(id, percorso) {
    const l = id && this.isola.luoghi.get(id);
    this.segno.visible = !!l;
    this.via.visible = !!percorso;
    if (!l) return;
    const e = this.isola.edifici[l.edificio], x = e ? e.x : l.x, z = e ? e.z : l.z;
    const alto = e ? e.h + 5 + (e.tipo === 'municipio' ? 15 : 0) : { faro: 32, acquedotto: 26, belvedere: 7 }[l.tipo] || 6;
    this.segno.position.set(x, (e ? e.y : this.y(x, z)) + alto, z); this.segno.userData.y = this.segno.position.y;
    if (percorso) {
      const p = percorso.punti, v = [], idx = [], fitti = [p[0]];
      for (let k = 1; k < p.length; k++) { const n = Math.ceil(Math.hypot(p[k].x - p[k - 1].x, p[k].z - p[k - 1].z) / 5) || 1; for (let j = 1; j <= n; j++) fitti.push({ x: mescola(p[k - 1].x, p[k].x, j / n), z: mescola(p[k - 1].z, p[k].z, j / n) }); }
      fitti.forEach((q, k) => {
        const a = fitti[Math.max(0, k - 1)], b = fitti[Math.min(fitti.length - 1, k + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / d * 1.1, nz = (b.x - a.x) / d * 1.1;
        for (const s of [-1, 1]) v.push(q.x + s * nx, this.y(q.x + s * nx, q.z + s * nz) + .45, q.z + s * nz);
        if (k) idx.push(2 * k - 2, 2 * k - 1, 2 * k, 2 * k, 2 * k - 1, 2 * k + 1);
      });
      this.via.geometry.dispose(); this.via.geometry = new T.BufferGeometry();
      this.via.geometry.setAttribute('position', new T.Float32BufferAttribute(v, 3)); this.via.geometry.setIndex(idx);
    }
  }

  // Quale luogo c'è sotto il dito.
  tocca(x, y) {
    const b = this.r.domElement.getBoundingClientRect(), raggio = new T.Raycaster();
    raggio.setFromCamera(new T.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), this.camera);
    const f = raggio.intersectObject(this.citta)[0], s = raggio.intersectObjects(this.suolo)[0];
    if (f && (!s || f.distance < s.distance + 1)) {
      const t = this.intervalli.find(k => f.faceIndex >= k.da && f.faceIndex < k.a);
      if (t) return t.id;
    }
    if (!s) return null;
    let scelto = null, d = Infinity;
    for (const l of this.isola.luoghi.values()) if (l.aperto) { const e = Math.hypot(l.x - s.point.x, l.z - s.point.z); if (e < (l.raggio || 28) && e < d) { d = e; scelto = l.id; } }
    return scelto;
  }

  proietta(x, y, z) {
    const v = new T.Vector3(x, y, z), distanza = v.distanceTo(this.camera.position); v.project(this.camera);
    return { x: (v.x + 1) / 2 * this.larghezza, y: (1 - v.y) / 2 * this.altezza, davanti: v.z < 1, distanza };
  }

  // sotto: pixel coperti dai pannelli in basso; il centro della scena si alza.
  misura(w, h, sotto = 0) {
    this.larghezza = w; this.altezza = h;
    this.r.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.fov = w < h ? 55 : 42;
    this.camera.setViewOffset(w, h, 0, sotto / 2, w, h);
  }

  disegna(dt = 0) {
    this.uMare.tempo.value += dt;
    this.pale.forEach((p, k) => { p.rotation.z -= dt * (.35 + this.vento / 30) * (1 + k * .05); });
    if (this.segno.visible) { this.segno.rotation.y += dt; this.segno.scale.setScalar(limita(this.camera.position.distanceTo(this.segno.position) / 320, .5, 5)); }
    if (this.volo) {
      const v = this.volo; v.t = Math.min(1, v.t + (dt ? dt / 1.3 : 1));
      const t = v.t * v.t * (3 - 2 * v.t);
      this.camera.position.lerpVectors(v.da[0], v.a[0], t); this.c.target.lerpVectors(v.da[1], v.a[1], t);
      if (v.t === 1) this.volo = null;
    }
    const t = this.c.target, x = limita(t.x, -950, 950), z = limita(t.z, -800, 850);
    this.camera.position.x += x - t.x; this.camera.position.z += z - t.z; t.x = x; t.z = z;
    this.c.update();
    const p = this.camera.position, suolo = Math.max(0, Math.abs(p.x) < MEZZO && Math.abs(p.z) < MEZZO ? this.y(p.x, p.z) : 0) + 6;
    if (p.y < suolo) { p.y = suolo; this.camera.lookAt(t); }
    this.cielo.position.set(p.x, 0, p.z);
    this.camera.updateMatrixWorld();
    this.r.render(this.scena, this.camera);
  }
}

(root.Homunculus ||= {}).Vista = Vista;
})(globalThis);
