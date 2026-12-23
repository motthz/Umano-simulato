'use strict';
(function (root) {
// Il mondo in cui vivranno gli abitanti: un'isola con una città. Qui non c'è
// nessuna persona. Tutto nasce dal seme, quindi lo stesso seme dà sempre la
// stessa isola, e ambiente e meteo dipendono solo dall'ora richiesta.
// Unità in metri: x verso est, z verso sud, quota 0 = livello del mare.

const limita = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const sfuma = v => { v = limita(v); return v * v * (3 - 2 * v); };
const mescola = (a, b, t) => a + (b - a) * t;
const A = 900, B = 680;               // semiassi dell'isola
const PORTO = { x: 0, z: B, raggio: 105 }; // la città si apre a ventaglio attorno alla baia
const ANELLI = [130, 190, 250, 310, 370, 430], CONFINE = ANELLI[ANELLI.length - 1];
const RAGGI = [-1.2, -.88, -.54, -.2, .2, .54, .88, 1.2];
const MEZZI = [[-1.04, 250], [-.71, 250], [-.37, 250], [0, 310], [.37, 250], [.71, 250], [1.04, 250]];
const MONTE = { x: -170, z: -260 }, LAGO = { x: 230, z: -100, raggio: 58, quota: 15 };
const PASSO = 78;                     // metri al minuto, camminata tranquilla
const VIE_ANELLO = ['Lungomare', 'Via della Piazza', 'Via del Municipio', 'Via dei Limoni', 'Via del Monte', 'Via degli Orti'];
const VIE_RAGGIO = ['Salita di Ponente', 'Via delle Reti', 'Via dei Fornai', 'Via del Molo', 'Via della Vela', 'Via dei Libri', 'Via dell’Orto', 'Salita di Levante'];

// tipo: [categoria, azioni, posti, posti di lavoro, apre, chiude, rumore, stimoli]
const TUTTO = [0, 24];
const v = (testo, intensita = .8) => ({ senso: 'vista', testo, intensita });
const s = (testo, intensita = .5) => ({ senso: 'udito', testo, intensita });
const o = (testo, intensita = .6) => ({ senso: 'olfatto', testo, intensita });
const TIPI = {
  casa: ['casa', ['dormi', 'mangia', 'bevi', 'bagno', 'riposa', 'leggi', 'disegna', 'parla'], 0, 0, TUTTO, .08, [v('Un tavolo, le sedie e un letto rifatto')]],
  piazza: ['ritrovo', ['parla', 'cammina', 'riposa', 'bevi'], 800, 0, TUTTO, .3, [v('Una grande piazza con una fontana'), s('L’acqua della fontana')]],
  parco: ['natura', ['cammina', 'riposa', 'leggi', 'disegna', 'parla'], 200, 4, TUTTO, .1, [v('Alberi, prato e panchine'), o('Erba e foglie')]],
  mercato: ['cibo', ['mangia', 'compra', 'parla', 'lavora'], 180, 30, [7, 14], .5, [v('Banchi di frutta, verdura e pane'), o('Frutta matura')]],
  caffe: ['cibo', ['mangia', 'bevi', 'parla', 'leggi', 'bagno', 'lavora'], 40, 5, [6, 22], .35, [v('Tavolini e tazze'), o('Caffè appena fatto', .75)]],
  panificio: ['cibo', ['mangia', 'compra', 'lavora'], 15, 6, [6, 19], .2, [v('Pagnotte allineate sugli scaffali'), o('Pane appena sfornato', .85)]],
  osteria: ['cibo', ['mangia', 'bevi', 'parla', 'bagno', 'lavora'], 60, 9, [12, 23], .45, [v('Tavoli di legno apparecchiati'), o('Zuppa di pesce', .7)]],
  emporio: ['cibo', ['compra', 'bevi', 'lavora'], 30, 6, [8, 20], .2, [v('Scaffali pieni di provviste')]],
  pescheria: ['cibo', ['compra', 'lavora'], 20, 6, [6, 13], .3, [v('Pesci sul ghiaccio'), o('Pesce fresco e mare', .8)]],
  posta: ['servizi', ['comunica', 'lavora'], 20, 6, [8, 18], .15, [v('Uno sportello e cassette per le lettere')]],
  municipio: ['servizi', ['riunisciti', 'parla', 'bagno', 'lavora'], 150, 24, [8, 18], .15, [v('Una sala con molte sedie e un orologio')]],
  scuola: ['cultura', ['impara', 'leggi', 'disegna', 'mangia', 'bagno', 'lavora'], 180, 24, [8, 17], .35, [v('Banchi, lavagne e finestre alte')]],
  asilo: ['cultura', ['gioca', 'riposa', 'mangia', 'bagno', 'lavora'], 50, 10, [7, 18], .4, [v('Giochi e tappeti colorati')]],
  biblioteca: ['cultura', ['leggi', 'impara', 'disegna', 'riposa', 'bagno', 'lavora'], 90, 7, [9, 21], .04, [v('Scaffali di libri fino al soffitto'), o('Carta e legno', .4)]],
  teatro: ['cultura', ['ascolta', 'canta', 'parla', 'bagno', 'lavora'], 260, 14, [16, 24], .2, [v('Un palco e file di poltrone')]],
  arti: ['cultura', ['disegna', 'crea', 'canta', 'impara', 'lavora'], 45, 6, [9, 21], .2, [v('Cavalletti, colori e strumenti musicali'), o('Vernice e argilla', .5)]],
  silenzio: ['cultura', ['rifletti', 'riposa'], 90, 2, [6, 22], .01, [v('Una sala vuota attraversata dalla luce')]],
  clinica: ['salute', ['curati', 'dormi', 'riposa', 'bevi', 'bagno', 'lavora'], 60, 30, TUTTO, .12, [v('Letti bianchi e un ambulatorio'), o('Disinfettante', .5)]],
  bagni: ['salute', ['lavati', 'bagno', 'riposa', 'bevi', 'lavora'], 60, 8, [7, 22], .2, [v('Vasche fumanti'), o('Sapone', .6)]],
  palestra: ['salute', ['allenati', 'lavati', 'bagno', 'bevi', 'lavora'], 70, 5, [7, 22], .35, [v('Attrezzi e tappeti')]],
  campo: ['salute', ['gioca', 'allenati', 'corri', 'cammina', 'parla'], 250, 2, [7, 22], .2, [v('Un prato segnato di bianco con due porte')]],
  locanda: ['ritrovo', ['dormi', 'mangia', 'bevi', 'parla', 'bagno', 'lavora'], 30, 8, TUTTO, .2, [v('Una sala con il camino e le scale per le stanze')]],
  vigili: ['servizi', ['chiedi aiuto', 'lavora'], 20, 14, TUTTO, .15, [v('Un camion rosso dietro il portone')]],
  falegnameria: ['lavoro', ['crea', 'impara', 'lavora'], 20, 12, [8, 18], .55, [v('Assi, seghe e mobili a metà'), o('Legno tagliato', .8)]],
  officina: ['lavoro', ['crea', 'ripara', 'impara', 'lavora'], 20, 12, [8, 18], .6, [v('Attrezzi appesi e pezzi di metallo'), o('Olio e ferro', .7)]],
  sartoria: ['lavoro', ['crea', 'compra', 'impara', 'lavora'], 15, 8, [8, 19], .2, [v('Stoffe e una macchina da cucire')]],
  cantiere: ['lavoro', ['crea', 'ripara', 'lavora'], 35, 22, [7, 18], .5, [v('Lo scafo di una barca su un’intelaiatura'), o('Legno e catrame', .7)]],
  magazzino: ['lavoro', ['lavora'], 30, 18, [6, 20], .3, [v('Casse e sacchi impilati')]],
  porto: ['lavoro', ['pesca', 'cammina', 'parla', 'lavora'], 120, 45, TUTTO, .3, [v('Barche ormeggiate lungo il molo'), s('L’acqua contro gli scafi'), o('Sale e reti bagnate', .7)]],
  fattoria: ['lavoro', ['coltiva', 'raccogli', 'mangia', 'bevi', 'bagno', 'lavora'], 50, 32, TUTTO, .15, [v('Campi coltivati a perdita d’occhio'), o('Terra smossa', .7)]],
  frutteto: ['lavoro', ['raccogli', 'cammina', 'riposa', 'lavora'], 60, 16, TUTTO, .05, [v('File ordinate di alberi da frutto'), o('Frutta e foglie', .6)]],
  vigneto: ['lavoro', ['raccogli', 'cammina', 'lavora'], 60, 16, TUTTO, .05, [v('Filari di vite')]],
  serre: ['lavoro', ['coltiva', 'raccogli', 'lavora'], 40, 18, [6, 20], .08, [v('Piante di pomodoro sotto il vetro'), o('Foglie di pomodoro', .7)]],
  mulino: ['lavoro', ['lavora', 'impara'], 15, 6, [7, 18], .45, [v('Sacchi di farina e una grande macina'), o('Grano macinato', .6)]],
  energia: ['servizi', ['ripara', 'lavora'], 15, 8, TUTTO, .3, [v('File di pannelli inclinati verso il sole')]],
  eolico: ['servizi', ['ripara', 'cammina', 'lavora'], 15, 4, TUTTO, .4, [v('Tre pale enormi che girano'), s('Il soffio delle pale', .7)]],
  acquedotto: ['servizi', ['bevi', 'ripara', 'lavora'], 15, 6, TUTTO, .2, [v('Una torre d’acqua e grossi tubi')]],
  depuratore: ['servizi', ['ripara', 'lavora'], 15, 8, TUTTO, .35, [v('Vasche rotonde d’acqua in movimento'), o('Acqua stagnante', .6)]],
  faro: ['natura', ['cammina', 'guarda il mare', 'riposa', 'lavora'], 15, 2, TUTTO, .2, [v('Una torre bianca e rossa sopra gli scogli'), s('Le onde sugli scogli', .7)]],
  spiaggia: ['natura', ['nuota', 'cammina', 'gioca', 'riposa', 'parla'], 400, 4, TUTTO, .25, [v('Sabbia chiara e mare aperto'), s('Le onde', .6), o('Aria salata', .6)]],
  bosco: ['natura', ['cammina', 'raccogli', 'riposa', 'disegna'], 150, 3, TUTTO, .05, [v('Tronchi alti e luce tra i rami'), s('Il vento tra le foglie', .4), o('Resina', .7)]],
  lago: ['natura', ['nuota', 'pesca', 'cammina', 'riposa'], 120, 2, TUTTO, .04, [v('Acqua dolce, ferma e scura')]],
  belvedere: ['natura', ['cammina', 'guarda il mare', 'riposa', 'disegna'], 40, 0, TUTTO, .12, [v('Tutta l’isola e il mare intorno', 1), s('Il vento', .6)]],
  cimitero: ['cultura', ['ricorda', 'rifletti', 'cammina'], 80, 2, [7, 20], .02, [v('Un prato recintato con dei cipressi')]]
};
const CONDIZIONI = { sereno: [1, 0], nuvoloso: [.65, 0], pioggia: [.4, .5], temporale: [.25, 1] };

// Edifici pubblici in città: tipo, nome, isolato, lato (i verso il mare, o verso
// il monte), angolo sul ventaglio, larghezza, profondità, altezza, tetto.
const PUBBLICI = [
  ['mercato', 'Mercato coperto', 0, 'i', 0, 34, 18, 7, 'falde'],
  ['caffe', 'Caffè della Piazza', 0, 'o', -.1, 14, 11, 6.5, 'padiglione'],
  ['panificio', 'Forno di Piazza', 0, 'o', 0, 14, 11, 6.5, 'padiglione'],
  ['posta', 'Ufficio postale', 0, 'o', .1, 14, 11, 6.5, 'padiglione'],
  ['osteria', 'Osteria del Porto', 0, 'i', -.37, 18, 12, 6.5, 'falde'],
  ['pescheria', 'Pescheria', 0, 'i', .37, 16, 12, 5, 'falde'],
  ['bagni', 'Bagni pubblici', 0, 'i', -.71, 22, 14, 5.5, 'piano'],
  ['locanda', 'Locanda del Mare', 0, 'i', .71, 24, 14, 10, 'padiglione'],
  ['magazzino', 'Magazzino del porto', 0, 'i', -1.04, 28, 16, 7, 'falde'],
  ['cantiere', 'Cantiere navale', 0, 'i', 1.04, 28, 18, 9, 'falde'],
  ['biblioteca', 'Biblioteca', 1, 'i', -.37, 26, 16, 10, 'padiglione'],
  ['arti', 'Casa delle arti', 1, 'o', -.37, 22, 13, 7, 'piano'],
  ['teatro', 'Teatro', 1, 'i', .37, 28, 18, 12, 'padiglione'],
  ['emporio', 'Emporio', 1, 'o', .37, 20, 13, 6.5, 'padiglione'],
  ['clinica', 'Clinica', 1, 'i', -.71, 34, 16, 10, 'piano'],
  ['officina', 'Officina', 1, 'i', 1.04, 18, 13, 6, 'falde'],
  ['falegnameria', 'Falegnameria', 1, 'o', 1.04, 18, 13, 6, 'falde'],
  ['vigili', 'Vigili del fuoco', 1, 'o', -1.04, 20, 13, 7, 'piano'],
  ['municipio', 'Municipio', 2, 'i', 0, 32, 16, 12, 'padiglione'],
  ['silenzio', 'Casa del silenzio', 2, 'o', 0, 16, 16, 9, 'padiglione'],
  ['scuola', 'Scuola', 2, 'i', -.285, 32, 16, 8, 'padiglione'],
  ['asilo', 'Asilo', 2, 'o', -.285, 24, 12, 4.5, 'padiglione'],
  ['palestra', 'Palestra', 2, 'i', .285, 26, 16, 8, 'piano'],
  ['osteria', 'Trattoria del Monte', 2, 'o', .285, 18, 12, 6.5, 'falde'],
  ['sartoria', 'Sartoria', 2, 'i', .96, 14, 11, 6.5, 'falde'],
  ['panificio', 'Forno di Ponente', 2, 'i', -.96, 14, 11, 6.5, 'falde'],
  ['emporio', 'Bottega di Levante', 2, 'o', .625, 14, 11, 6.5, 'falde'],
  ['emporio', 'Bottega di Ponente', 2, 'o', -.625, 14, 11, 6.5, 'falde'],
  ['caffe', 'Caffè dei Limoni', 3, 'i', .1, 14, 11, 6.5, 'padiglione']
];

function casuale(seme) {
  return () => {
    seme = (seme + 0x6D2B79F5) | 0;
    let t = Math.imul(seme ^ seme >>> 15, 1 | seme);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const polare = (r, a) => ({ x: PORTO.x + r * Math.sin(a), z: PORTO.z - r * Math.cos(a) });

class Isola {
  constructor({ seme = 1, popolazione = 1000 } = {}) {
    if (!Number.isSafeInteger(seme)) throw new TypeError('Il seme deve essere un intero');
    if (!Number.isSafeInteger(popolazione) || popolazione < 1) throw new RangeError('Popolazione non valida');
    this.seme = seme;
    this.popolazione = popolazione;
    const caso = this._caso = casuale(seme);
    this._fasi = Array.from({ length: 4 }, () => caso() * Math.PI * 2);
    this.luoghi = new Map(); // tutto ciò che può essere il «luogo» di una persona
    this.edifici = [];       // volumi costruiti; una palazzina contiene più alloggi
    this.strade = [];        // { nome, tipo, larghezza, punti }
    this.campi = [];         // appezzamenti coltivati
    this._nodi = [];
    this._costruisciStrade();
    this._costruisciPubblici();
    this._costruisciCampagna();
    this._costruisciCase();
    this._percorsi = new Map();
    delete this._caso;
  }

  toJSON() { return { seme: this.seme, popolazione: this.popolazione }; }

  /* ---------- terreno ---------- */
  _disturbo(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z), fx = sfuma(x - xi), fz = sfuma(z - zi);
    const h = (a, b) => {
      let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(this.seme, 1274126177) | 0;
      n = Math.imul(n ^ n >>> 13, 1274126177);
      return ((n ^ n >>> 16) >>> 0) / 4294967296;
    };
    return mescola(mescola(h(xi, zi), h(xi + 1, zi), fx), mescola(h(xi, zi + 1), h(xi + 1, zi + 1), fx), fz);
  }

  rilievo(x, z, scala = 90) {
    x /= scala; z /= scala;
    return (this._disturbo(x, z) + .5 * this._disturbo(x * 2.1 + 9, z * 2.1) + .25 * this._disturbo(x * 4.3, z * 4.3 + 5)) / 1.75;
  }

  // Metri dalla riva: positivi sulla terra, negativi in mare.
  interno(x, z) {
    const q = Math.hypot(x / A, z / B), t = Math.atan2(z, x), [a, b, c, d] = this._fasi;
    const sud = 1 - Math.exp(-(((t - Math.PI / 2) / .7) ** 2));
    const f = 1 + sud * (.06 * Math.sin(2 * t + a) + .05 * Math.sin(3 * t + b) + .03 * Math.sin(5 * t + c) + .015 * Math.sin(9 * t + d));
    const m = q < 1e-6 ? B : (f - q) * Math.hypot(x, z) / q;
    return Math.min(m, Math.hypot(x - PORTO.x, z - PORTO.z) - PORTO.raggio);
  }

  quota(x, z) {
    const m = this.interno(x, z), dx = x - PORTO.x, dz = PORTO.z - z, r = Math.hypot(dx, dz);
    if (m < 0) return r < PORTO.raggio ? -6 * sfuma((PORTO.raggio - r) / 14) : Math.max(-28, m * .12);
    const n = this.rilievo(x, z);
    const monte = Math.exp(-((x - MONTE.x) ** 2 + (z - MONTE.z) ** 2) / (2 * 165 ** 2));
    const colle = Math.exp(-((x - 480) ** 2 + (z + 210) ** 2) / (2 * 115 ** 2));
    let h = 2 * sfuma(m / 45) + 9 * sfuma((m - 20) / 300) + (n - .4) * 9 * sfuma((m - 25) / 160)
      + (175 * monte * (.78 + .44 * n) + 48 * colle) * sfuma(m / 230);
    const l = Math.hypot(x - LAGO.x, z - LAGO.z);
    h = mescola(h, LAGO.quota, 1 - sfuma((l - LAGO.raggio - 12) / 70));
    if (l < LAGO.raggio) h -= 5 * sfuma((LAGO.raggio - l) / 25);
    // Sotto la città il suolo sale dolcemente, a gradoni verso il monte.
    const fuori = Math.max(r - CONFINE - 15, (Math.abs(Math.atan2(dx, dz)) - 1.24) * r, 0);
    return mescola(2.3 + Math.max(0, r - ANELLI[0]) * .045, h, sfuma(fuori / 110));
  }

  // Punto alla distanza richiesta dalla riva, nella direzione data dal centro.
  riva(angolo, metri = 0) {
    let a = 0, b = A * 1.4;
    for (let i = 0; i < 40; i++) {
      const r = (a + b) / 2;
      if (this.interno(r * Math.cos(angolo), r * Math.sin(angolo)) > metri) a = r; else b = r;
    }
    return { x: a * Math.cos(angolo), z: a * Math.sin(angolo) };
  }

  /* ---------- strade ---------- */
  _nodo(p, unisci = 1) {
    let k = this._nodi.findIndex(n => Math.hypot(n.x - p.x, n.z - p.z) < unisci);
    if (k < 0) k = this._nodi.push({ x: p.x, z: p.z, y: this.quota(p.x, p.z), vicini: [] }) - 1;
    return k;
  }

  _strada(nome, tipo, larghezza, punti) {
    const fitti = [punti[0]];
    for (let i = 1; i < punti.length; i++) {
      const a = punti[i - 1], b = punti[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 12));
      for (let j = 1; j <= n; j++) fitti.push({ x: mescola(a.x, b.x, j / n), z: mescola(a.z, b.z, j / n) });
    }
    const nodi = fitti.map(p => this._nodo(p));
    for (let i = 1; i < nodi.length; i++) {
      const [a, b] = [nodi[i - 1], nodi[i]];
      if (a === b || this._nodi[a].vicini.some(x => x.k === b)) continue;
      const p = this._nodi[a], q = this._nodi[b], piano = Math.hypot(p.x - q.x, p.z - q.z);
      const metri = Math.hypot(piano, p.y - q.y), minuti = metri / PASSO * (1 + 4 * Math.abs(p.y - q.y) / piano);
      p.vicini.push({ k: b, metri, minuti });
      q.vicini.push({ k: a, metri, minuti });
    }
    this.strade.push({ nome, tipo, larghezza, punti: nodi.map(k => ({ x: this._nodi[k].x, z: this._nodi[k].z })) });
  }

  // Curva morbida che passa per tutti i punti dati.
  _curva(p) {
    const esito = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
      for (let j = 1; j <= 8; j++) {
        const t = j / 8, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
        esito.push({ x: f('x'), z: f('z') });
      }
    }
    return esito;
  }

  _costruisciStrade() {
    const angoli = [...RAGGI, ...MEZZI.map(x => x[0])].sort((a, b) => a - b);
    ANELLI.forEach((r, i) => {
      const punti = [];
      for (let j = 0; j < angoli.length; j++) {
        punti.push(polare(r, angoli[j]));
        if (j === angoli.length - 1) break;
        const n = Math.ceil((angoli[j + 1] - angoli[j]) * r / 10);
        for (let k = 1; k < n; k++) punti.push(polare(r, mescola(angoli[j], angoli[j + 1], k / n)));
      }
      this._strada(VIE_ANELLO[i], 'via', i ? 7 : 10, punti);
    });
    RAGGI.forEach((a, i) => this._strada(VIE_RAGGIO[i], 'via', 7, ANELLI.map(r => polare(r, a))));
    MEZZI.forEach(([a, da], i) => this._strada('Vicolo ' + (i + 1), 'via', 5, ANELLI.filter(r => r >= da).map(r => polare(r, a))));

    const costa = [polare(CONFINE, 1.2)];
    for (let i = 0; i <= 26; i++) costa.push(this.riva(mescola(.72, .72 - (Math.PI + 1.44 - .02), i / 26), 78));
    costa.push(polare(CONFINE, -1.2));
    this._strada('Strada costiera', 'strada', 6, this._curva(costa));
    for (const [nome, lato] of [['Strada dei campi di Levante', 1], ['Strada dei campi di Ponente', -1]])
      this._strada(nome, 'strada', 5, this._curva([polare(CONFINE, .88 * lato), { x: 400 * lato, z: 345 }, { x: 500 * lato, z: 225 },
        this._vicino(this.riva(lato > 0 ? .22 : Math.PI - .22, 78), 'Strada costiera')]));
    this._strada('Strada del lago', 'strada', 5, this._curva([polare(CONFINE, 0), { x: 20, z: 190 }, { x: 80, z: 50 }, { x: 148, z: -55 },
      { x: 165, z: -150 }, { x: 230, z: -195 }, { x: 290, z: -290 }, this._vicino(this.riva(-.95, 78), 'Strada costiera')]));
    const salita = [{ x: 80, z: 50 }];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28, r = mescola(270, 12, t), a = .75 + t * Math.PI * 2.6;
      salita.push({ x: MONTE.x + r * Math.cos(a), z: MONTE.z + r * Math.sin(a) });
    }
    this._strada('Sentiero del monte', 'sentiero', 2.5, this._curva(salita));
  }

  _vicino(p, nome) {
    let scelto, d = Infinity;
    for (const x of this.strade) if (!nome || x.nome === nome) for (const q of x.punti) {
      const e = Math.hypot(p.x - q.x, p.z - q.z);
      if (e < d) { d = e; scelto = q; }
    }
    return scelto;
  }

  /* ---------- edifici e luoghi ---------- */
  _luogo(id, tipo, nome, dati) {
    const [categoria, azioni, posti, lavoro, orario, rumore, stimoli] = TIPI[tipo];
    let nodo = 0, d = Infinity;
    this._nodi.forEach((n, k) => {
      const e = Math.hypot(n.x - dati.x, n.z - dati.z);
      if (e < d) { d = e; nodo = k; }
    });
    // I luoghi di campagna lontani da una strada ricevono il proprio sentiero.
    if (d > 45) {
      const inizio = this._nodi[nodo];
      this._strada('Sentiero · ' + nome, 'sentiero', 2.5, [inizio, { x: dati.x, z: dati.z }]);
      nodo = this._nodo(dati);
      d = 0;
    }
    const luogo = { id, tipo, nome, categoria, azioni, posti, lavoro, apre: orario[0], chiude: orario[1], rumore, stimoli,
      aperto: false, y: this.quota(dati.x, dati.z), ...dati, nodo, accesso: d };
    this.luoghi.set(id, luogo);
    return luogo;
  }

  _edificio(tipo, x, z, giro, w, d, h, tetto) {
    let base = Infinity, y = -Infinity;
    for (const i of [-.5, 0, .5]) for (const j of [-.5, 0, .5]) {
      const q = this.quota(x + i * w * Math.cos(giro) + j * d * Math.sin(giro), z - i * w * Math.sin(giro) + j * d * Math.cos(giro));
      base = Math.min(base, q); y = Math.max(y, q);
    }
    const e = { tipo, x, z, giro, w, d, h, tetto, y: y + .15, base: base - .5, luoghi: [] };
    e.porta = { x: x + Math.sin(giro) * d / 2, z: z + Math.cos(giro) * d / 2 };
    this.edifici.push(e);
    return e;
  }

  _suAnello(isolato, lato, angolo, d) {
    const r = lato === 'i' ? ANELLI[isolato] + (isolato ? 6 : 8) + d / 2 : ANELLI[isolato + 1] - 6 - d / 2;
    return { ...polare(r, angolo), r, giro: lato === 'i' ? -angolo : Math.PI - angolo };
  }

  _costruisciPubblici() {
    const conta = {};
    const id = tipo => tipo + ((conta[tipo] = (conta[tipo] || 0) + 1) > 1 ? '-' + conta[tipo] : '');
    this._id = id;
    for (const [tipo, nome, isolato, lato, angolo, w, d, h, tetto] of PUBBLICI) {
      const p = this._suAnello(isolato, lato, angolo, d);
      const e = this._edificio(tipo, p.x, p.z, p.giro, w, d, h, tetto);
      Object.assign(e, { isolato, lato, angolo });
      e.luoghi.push(this._luogo(id(tipo), tipo, nome, { x: e.porta.x, z: e.porta.z, edificio: this.edifici.length - 1 }).id);
    }
    const aperto = (tipo, nome, p, altro = {}) => this._luogo(id(tipo), tipo, nome, { x: p.x, z: p.z, aperto: true, ...altro });
    aperto('piazza', 'Piazza Grande', polare(220, 0), { settore: [194, 246, -.18, .18] });
    aperto('parco', 'Parco della città', polare(220, .71), { settore: [195, 245, .56, .86] });
    aperto('porto', 'Porto', polare(118, 0));
  }

  _costruisciCampagna() {
    const id = this._id;
    const costruito = (tipo, nome, p, giro, w, d, h, tetto) => {
      const e = this._edificio(tipo, p.x, p.z, giro, w, d, h, tetto);
      e.luoghi.push(this._luogo(id(tipo), tipo, nome, { x: e.porta.x, z: e.porta.z, edificio: this.edifici.length - 1 }).id);
    };
    const aperto = (tipo, nome, p, raggio, altro = {}) => this._luogo(id(tipo), tipo, nome, { x: p.x, z: p.z, aperto: true, raggio, ...altro });
    costruito('fattoria', 'Fattoria di Levante', { x: 448, z: 222 }, 2.2, 24, 12, 7, 'falde');
    costruito('fattoria', 'Fattoria di Ponente', { x: -448, z: 222 }, -2.2, 24, 12, 7, 'falde');
    costruito('mulino', 'Mulino', { x: 398, z: 306 }, .8, 11, 11, 13, 'padiglione');
    costruito('serre', 'Serre', { x: -400, z: 298 }, -.8, 44, 22, 5, 'vetro');
    aperto('frutteto', 'Frutteto', { x: 400, z: 95 }, 50);
    aperto('vigneto', 'Vigneto', { x: -400, z: 90 }, 50);
    aperto('campo', 'Campo sportivo', polare(520, .42), 50, { giro: -.42 });
    aperto('cimitero', 'Cimitero', polare(545, -.42), 28, { giro: .42 });
    aperto('acquedotto', 'Acquedotto', { x: 112, z: -88 }, 14);
    aperto('lago', 'Lago', { x: LAGO.x - LAGO.raggio - 10, z: LAGO.z + 8 }, 20);
    aperto('faro', 'Faro', this.riva(-.06, 34), 14);
    aperto('spiaggia', 'Spiaggia di Ponente', this.riva(Math.PI + .12, 22), 60);
    aperto('spiaggia', 'Cala di Levante', this.riva(.42, 20), 45);
    aperto('eolico', 'Parco eolico', this.riva(-.72, 118), 60);
    aperto('energia', 'Campo solare', this.riva(-.32, 135), 45);
    aperto('depuratore', 'Depuratore', this.riva(.56, 112), 24);
    aperto('bosco', 'Bosco', { x: -470, z: -190 }, 60);
    aperto('belvedere', 'Belvedere del monte', MONTE, 12);

    const campo = (coltura, x, z, w, d, giro) => this.campi.push({ coltura, x, z, w, d, giro });
    for (const l of [1, -1]) {
      const g = .88 * l;
      [['grano', 545, 300, 95, 80], ['ortaggi', 600, 212, 82, 60], ['patate', 415, 185, 82, 62], ['grano', 490, 385, 92, 54],
        ['ortaggi', 545, 130, 100, 58]].forEach(([c, x, z, w, d]) => campo(l > 0 ? c : { grano: 'ortaggi', ortaggi: 'grano', patate: 'legumi' }[c], x * l, z, w, d, g));
    }
    campo('frutteto', 400, 95, 100, 80, .2);
    campo('vigneto', -400, 90, 100, 80, -.2);
    // Un campo resta solo se è tutto all'asciutto.
    this.campi = this.campi.filter(c => [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([i, j]) => {
      const a = i * c.w / 2, b = j * c.d / 2;
      return this.interno(c.x + a * Math.cos(c.giro) + b * Math.sin(c.giro), c.z - a * Math.sin(c.giro) + b * Math.cos(c.giro)) > 30;
    }));
  }

  _costruisciCase() {
    const caso = this._caso, numeri = ANELLI.map(() => 0);
    let posti = 0, blocco = 0;
    const alloggio = (e, id, nome, capienza) => {
      e.luoghi.push(this._luogo(id, 'casa', nome, { x: e.porta.x, z: e.porta.z, posti: capienza, edificio: this.edifici.length - 1 }).id);
      posti += capienza;
    };
    const FORME = { palazzina: [15, 12, 10, 4], schiera: [8, 11, 6.4, 0], casetta: [10, 9, 5.8, 8] };
    // Un piccolo margine permette di cambiare casa anche con la città piena.
    const obiettivo = Math.ceil(this.popolazione * 1.04);
    for (let isolato = 0; isolato < ANELLI.length - 1; isolato++) {
      const confini = [...RAGGI, ...MEZZI.filter(x => x[1] <= ANELLI[isolato]).map(x => x[0])].sort((a, b) => a - b);
      const settori = confini.slice(1).map((b, i) => [confini[i], b]).sort((p, q) => Math.abs(p[0] + p[1]) - Math.abs(q[0] + q[1]));
      for (const lato of ['i', 'o']) for (const [a1, a2] of settori) {
        const centro = (a1 + a2) / 2;
        if (isolato === 1 && (Math.abs(centro) < .1 || Math.abs(centro - .71) < .1)) continue; // piazza e parco
        blocco++;
        const presi = this.edifici.filter(e => e.isolato === isolato && e.lato === lato && e.angolo > a1 && e.angolo < a2)
          .map(e => { const r = this._suAnello(isolato, lato, 0, e.d).r, m = (e.w / 2 + 3) / (r - e.d / 2); return [e.angolo - m, e.angolo + m]; });
        const dado = caso();
        const forma = isolato < 2 ? (blocco % 3 ? 'schiera' : 'palazzina') : isolato === 2 ? (blocco % 6 ? 'schiera' : 'palazzina')
          : isolato === 3 && dado < .5 ? 'schiera' : 'casetta';
        const [w, d, h, spazio] = FORME[forma];
        // Il lato più vicino al porto è il più corto: è lui a decidere il passo.
        const p0 = this._suAnello(isolato, lato, 0, d), corto = p0.r - d / 2, passo = (w + spazio) / corto;
        const bordo = 6.5 / corto;
        const liberi = [];
        let da = a1 + bordo;
        for (const [i, f] of [...presi.sort((p, q) => p[0] - q[0]), [a2 - bordo, 0]]) { liberi.push([da, i]); da = f; }
        for (const [i, f] of liberi) {
          const n = Math.floor((f - i + spazio / corto) / passo);
          for (let k = 0; k < n && posti < obiettivo; k++) {
            const angolo = (i + f) / 2 + (k - (n - 1) / 2) * passo;
            const p = this._suAnello(isolato, lato, angolo, d), via = lato === 'i' ? isolato : isolato + 1;
            const civico = lato === 'i' ? 2 * ++numeri[via] : 2 * ++numeri[via] - 1;
            const e = this._edificio('casa', p.x, p.z, p.giro, w, d, h + (forma === 'palazzina' ? 0 : (caso() - .5) * .8), forma === 'schiera' ? 'falde' : 'padiglione');
            Object.assign(e, { forma, isolato, lato, angolo, tinta: Math.floor(caso() * 8) });
            const nome = VIE_ANELLO[via] + ' ' + civico, base = 'casa-' + (via + 1) + '-' + civico;
            if (forma === 'palazzina') for (let u = 1; u <= 6; u++) alloggio(e, base + '-' + u, nome + ', interno ' + u, 1 + Math.floor(caso() * 4));
            else alloggio(e, base, nome, (forma === 'schiera' ? 3 : 2) + Math.floor(caso() * 3));
          }
        }
      }
    }
    if (posti < this.popolazione) throw new RangeError('La città può ospitare al massimo ' + posti + ' abitanti');
  }

  get alloggi() { return [...this.luoghi.values()].filter(l => l.tipo === 'casa'); }

  riepilogo() {
    const case_ = this.alloggi, altri = [...this.luoghi.values()].filter(l => l.tipo !== 'casa');
    return { postiLetto: case_.reduce((n, l) => n + l.posti, 0), alloggi: case_.length, edifici: this.edifici.length,
      luoghiComuni: altri.length, postiDiLavoro: altri.reduce((n, l) => n + l.lavoro, 0),
      stradeKm: this._nodi.reduce((n, x) => n + x.vicini.reduce((m, y) => m + y.metri, 0), 0) / 2000 };
  }

  /* ---------- spostamenti ---------- */
  // La tabella dei cammini verso una meta si calcola una volta e poi si riusa.
  _verso(meta) {
    let t = this._percorsi.get(meta);
    if (t) return t;
    const N = this._nodi.length, minuti = new Float64Array(N).fill(Infinity), metri = new Float32Array(N), poi = new Int32Array(N).fill(-1);
    const coda = [[0, meta]];
    minuti[meta] = 0;
    while (coda.length) {
      const [d, k] = coda[0], ultimo = coda.pop();
      if (coda.length) {
        let i = 0;
        for (;;) {
          let f = 2 * i + 1;
          if (f >= coda.length) break;
          if (f + 1 < coda.length && coda[f + 1][0] < coda[f][0]) f++;
          if (coda[f][0] >= ultimo[0]) break;
          coda[i] = coda[f]; i = f;
        }
        coda[i] = ultimo;
      }
      if (d > minuti[k]) continue;
      for (const x of this._nodi[k].vicini) {
        const e = d + x.minuti;
        if (e >= minuti[x.k]) continue;
        minuti[x.k] = e; metri[x.k] = metri[k] + x.metri; poi[x.k] = k;
        let i = coda.push(null) - 1;
        while (i && coda[(i - 1) >> 1][0] > e) { coda[i] = coda[(i - 1) >> 1]; i = (i - 1) >> 1; }
        coda[i] = [e, x.k];
      }
    }
    t = { minuti, metri, poi };
    this._percorsi.set(meta, t);
    return t;
  }

  _trovaLuogo(id) {
    const l = this.luoghi.get(id);
    if (!l) throw new Error('Luogo sconosciuto: ' + id);
    return l;
  }

  // Tragitto a piedi fra due luoghi: metri, minuti interi e punti da attraversare.
  percorso(da, a) {
    const p = this._trovaLuogo(da), q = this._trovaLuogo(a);
    if (p === q) return { metri: 0, minuti: 0, punti: [{ x: p.x, z: p.z }] };
    const t = this._verso(q.nodo), punti = [{ x: p.x, z: p.z }];
    if (t.minuti[p.nodo] === Infinity) return null;
    for (let k = p.nodo; k >= 0; k = t.poi[k]) punti.push({ x: this._nodi[k].x, z: this._nodi[k].z });
    punti.push({ x: q.x, z: q.z });
    const accessi = p.accesso + q.accesso;
    return { metri: Math.round(t.metri[p.nodo] + accessi), minuti: Math.max(1, Math.round(t.minuti[p.nodo] + accessi / PASSO)), punti };
  }

  // Luoghi che permettono un'azione, dal più vicino. Le case sono private: si
  // includono solo chiedendo il tipo «casa».
  cerca({ azione, tipo, da, ora } = {}) {
    const esito = [];
    for (const l of this.luoghi.values()) {
      if (tipo ? l.tipo !== tipo : l.tipo === 'casa') continue;
      if (azione && !l.azioni.includes(azione)) continue;
      if (ora !== undefined && !this.aperto(l.id, ora)) continue;
      esito.push(da ? { id: l.id, nome: l.nome, minuti: this.percorso(da, l.id)?.minuti ?? Infinity } : { id: l.id, nome: l.nome });
    }
    return da ? esito.sort((a, b) => a.minuti - b.minuti) : esito;
  }

  /* ---------- tempo, meteo e ambiente ---------- */
  aperto(id, ora) {
    const l = this._trovaLuogo(id), h = new Date(ora).getHours();
    return h >= l.apre && h < l.chiude;
  }

  sole(ora) {
    const d = new Date(ora), h = d.getHours() + d.getMinutes() / 60;
    const giorno = (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5;
    const durata = 12 + 2.9 * Math.sin((giorno - 81) / 365 * 2 * Math.PI), alba = 12.5 - durata / 2, tramonto = 12.5 + durata / 2;
    const altezza = Math.sin((h - alba) / durata * Math.PI);
    return { alba, tramonto, altezza: h > alba && h < tramonto ? altezza : -Math.min(1, Math.min(Math.abs(h - alba), Math.abs(h - tramonto), Math.abs(h - 24 - alba), Math.abs(h + 24 - tramonto)) / 3),
      luce: limita(.03 + .97 * sfuma((Math.min(h - alba, tramonto - h) + .5) / 1.5)) };
  }

  // Clima mite di mare. Il tempo cambia ogni sei ore e si ripete uguale per
  // lo stesso seme e la stessa data: non serve salvarlo.
  meteo(ora) {
    const d = new Date(ora), h = d.getHours() + d.getMinutes() / 60, mese = d.getMonth();
    const giorno = Math.floor(Date.UTC(d.getFullYear(), mese, d.getDate()) / 864e5);
    const caso = casuale(Math.imul(this.seme, 7919) ^ Math.imul(giorno * 4 + Math.floor(h / 6), 2654435761 | 0));
    const umido = [.38, .36, .32, .28, .18, .1, .05, .08, .2, .33, .42, .42][mese], x = caso();
    const cielo = x < umido * .2 ? 'temporale' : x < umido ? 'pioggia' : x < umido + .25 ? 'nuvoloso' : 'sereno';
    const media = [11, 11, 13, 15.5, 19.5, 23.5, 26, 26, 23, 19, 15, 12][mese];
    const sbalzo = casuale(Math.imul(this.seme, 104729) ^ giorno)() * 4 - 2;
    const [chiaro, acqua] = CONDIZIONI[cielo], sole = this.sole(ora);
    return { cielo, pioggia: acqua, vento: Math.round((cielo === 'temporale' ? 35 : 5) + caso() * 20),
      temperatura: Math.round((media + sbalzo + 3.5 * Math.cos((h - 14.5) / 12 * Math.PI) - (acqua ? 2 : 0)) * 10) / 10,
      luce: Math.round(Math.max(.03, sole.luce * chiaro) * 100) / 100, sole: cielo === 'sereno' && sole.altezza > .1 };
  }

  // Ciò che il luogo fa arrivare a un corpo: si passa a Umano.vivi o a Comunita.ambienti.
  ambiente(id, ora) {
    const l = this._trovaLuogo(id), m = this.meteo(ora), h = new Date(ora).getHours(), aperto = this.aperto(id, ora);
    const stimoli = l.stimoli.map(x => ({ ...x }));
    if (m.pioggia) stimoli.push({ senso: 'udito', testo: l.aperto ? 'La pioggia che cade intorno' : 'La pioggia sui vetri', intensita: l.aperto ? .7 : .4 });
    if (l.aperto) {
      const notte = this.sole(ora).altezza < 0;
      const lampioni = notte && ['piazza', 'parco', 'porto'].includes(l.tipo) ? .35 : 0;
      return { temperatura: Math.round((m.temperatura - Math.max(0, l.y) * .0065) * 10) / 10, luce: Math.max(m.luce, lampioni), riparato: false,
        pioggia: m.pioggia > 0, sole: m.sole, rumore: Math.min(1, (notte ? .4 : 1) * l.rumore + m.pioggia * .3 + m.vento / 250), stimoli };
    }
    const accese = l.tipo === 'casa' ? h >= 7 && h < 23 : aperto;
    return { temperatura: 19, luce: Math.max(accese ? .6 : .05, m.luce * .7), riparato: true, pioggia: false, sole: false,
      rumore: Math.min(1, (aperto ? l.rumore : .03) + m.pioggia * .1), stimoli };
  }

  // Aggiorna gli ambienti di una Comunita prima di farla avanzare. Vanno bene
  // solo i luoghi occupati, così il costo segue gli abitanti e non la città.
  aggiornaAmbienti(comunita) {
    for (const id of new Set([...comunita.persone.values()].map(p => p.luogo)))
      if (this.luoghi.has(id)) comunita.ambienti.set(id, this.ambiente(id, comunita.ora));
  }
}

Isola.TIPI = Object.keys(TIPI);
Isola.GEOGRAFIA = { PORTO, ANELLI, MONTE, LAGO, A, B, polare };
if (typeof module !== 'undefined' && module.exports) module.exports = { Isola };
else (root.Homunculus ||= {}).Isola = Isola;
})(globalThis);
