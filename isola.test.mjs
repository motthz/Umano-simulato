// Controlli dell'isola. Avvio: node --test isola.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Isola } from './isola.mjs';

const isola = new Isola();
const angoli = (e, m = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
  const a = i * (e.w / 2 + m), b = j * (e.d / 2 + m);
  return { x: e.x + a * Math.cos(e.giro) + b * Math.sin(e.giro), z: e.z - a * Math.sin(e.giro) + b * Math.cos(e.giro) };
});
function siToccano(p, q) {
  for (const f of [p, q]) for (let i = 0; i < 2; i++) {
    const nx = f[i + 1].x - f[i].x, nz = f[i + 1].z - f[i].z;
    const su = g => g.map(c => c.x * nx + c.z * nz), a = su(p), b = su(q);
    if (Math.max(...a) <= Math.min(...b) || Math.max(...b) <= Math.min(...a)) return false;
  }
  return true;
}

test('ci sono letti per mille persone e nessun abitante', () => {
  const r = isola.riepilogo();
  assert.ok(r.postiLetto >= 1000 && r.postiLetto <= 1100, String(r.postiLetto));
  assert.equal(isola.persone, undefined);
});

test('ogni luogo si raggiunge a piedi dalla piazza', () => {
  for (const id of isola.luoghi.keys()) {
    const p = isola.percorso('piazza', id);
    assert.ok(p && p.minuti < 60, id + ' ' + p?.minuti);
    assert.equal(p.metri, isola.percorso(id, 'piazza').metri);
  }
});

for (const seme of [1, 2, 3, 7, 42, 99, 1234]) test('edifici e strade non si sovrappongono e stanno all’asciutto, seme ' + seme, () => {
  const i = new Isola({ seme }), forme = i.edifici.map(e => angoli(e, -.05));
  const nome = k => i.edifici[k].luoghi[0];
  for (let a = 0; a < forme.length; a++) {
    for (const p of forme[a]) assert.ok(i.interno(p.x, p.z) > 5, nome(a) + ' in mare');
    for (let b = a + 1; b < forme.length; b++)
      if (Math.hypot(i.edifici[a].x - i.edifici[b].x, i.edifici[a].z - i.edifici[b].z) < 60)
        assert.ok(!siToccano(forme[a], forme[b]), nome(a) + ' tocca ' + nome(b));
  }
  const { LAGO } = Isola.GEOGRAFIA;
  for (const s of i.strade) for (const p of s.punti) {
    assert.ok(i.interno(p.x, p.z) > 5, s.nome + ' in mare');
    assert.ok(Math.hypot(p.x - LAGO.x, p.z - LAGO.z) > LAGO.raggio, s.nome + ' nel lago');
    if (s.tipo === 'sentiero') continue;
    i.edifici.forEach((e, k) => {
      const dx = p.x - e.x, dz = p.z - e.z;
      const lx = Math.abs(dx * Math.cos(e.giro) - dz * Math.sin(e.giro)), lz = Math.abs(dx * Math.sin(e.giro) + dz * Math.cos(e.giro));
      assert.ok(lx > e.w / 2 + s.larghezza / 2 || lz > e.d / 2 + s.larghezza / 2, s.nome + ' attraversa ' + nome(k));
    });
  }
});

test('lo stesso seme ricrea la stessa isola', () => {
  const copia = new Isola(JSON.parse(JSON.stringify(isola)));
  assert.deepEqual([...copia.luoghi], [...isola.luoghi]);
  assert.deepEqual(copia.meteo(1e12), isola.meteo(1e12));
});

test('orari, ricerca e ambiente seguono l’ora', () => {
  const giorno = new Date(2026, 6, 10, 10).getTime(), notte = new Date(2026, 6, 10, 3).getTime();
  assert.ok(isola.aperto('mercato', giorno) && !isola.aperto('mercato', notte));
  assert.ok(isola.cerca({ azione: 'mangia', da: 'piazza', ora: giorno })[0].minuti <= 2);
  assert.ok(!isola.cerca({ azione: 'mangia', ora: notte }).some(x => x.id === 'mercato'));
  assert.ok(isola.ambiente('spiaggia', giorno).luce > .2 && isola.ambiente('spiaggia', notte).luce < .1);
  for (const l of isola.luoghi.keys()) for (const t of [giorno, notte]) {
    const a = isola.ambiente(l, t);
    for (const k of ['luce', 'rumore']) assert.ok(a[k] >= 0 && a[k] <= 1, l + ' ' + k);
    assert.ok(Number.isFinite(a.temperatura) && a.stimoli.length);
  }
});

test('una popolazione impossibile viene rifiutata con il massimo', () => {
  assert.throws(() => new Isola({ popolazione: 50000 }), /al massimo \d+/);
  assert.throws(() => new Isola({ popolazione: 0 }), RangeError);
});
