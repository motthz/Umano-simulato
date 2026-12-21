// node --expose-gc profilo.mjs [abitanti...] — misura solo la simulazione locale.
import { creaCasa, scegli } from './comunita.mjs';
import { performance } from 'node:perf_hooks';

const gruppi = process.argv.slice(2).map(Number);
if (!gruppi.length) gruppi.push(4, 50, 200);
if (gruppi.some(n => !Number.isSafeInteger(n) || n < 1)) throw new Error('Numero di abitanti non valido');
const inizio = new Date(2026, 11, 21, 8).getTime();
const casuale = Math.random;
function misura(numero, minuti) {
  let seme = 713;
  Math.random = () => ((seme = (Math.imul(seme, 1664525) + 1013904223) >>> 0) / 4294967296);
  global.gc?.();
  const base = process.memoryUsage().heapUsed;
  const mondo = creaCasa(numero, inizio);
  const tempi = [];
  let decisioni = 0;
  const decidi = stato => { decisioni++; return scegli(stato); };
  for (let t = 0; t < minuti; t += 5) {
    const prima = performance.now();
    mondo.avanza(5, decidi);
    tempi.push(performance.now() - prima);
  }
  global.gc?.();
  const memoria = process.memoryUsage().heapUsed - base;
  tempi.sort((a,b) => a-b);
  const vivi = [...mondo.persone.values()].filter(p => p.u.vivo).length;
  return { numero, vivi, minuti, decisioni, ms: Math.round(tempi.reduce((a,b) => a+b, 0)),
    p95_ms: +tempi[Math.ceil(tempi.length * .95)-1].toFixed(2),
    heap_MiB: global.gc ? +(memoria / 1048576).toFixed(2) : null,
    json_KiB: Math.round(Buffer.byteLength(JSON.stringify(mondo)) / 1024) };
}
try {
  misura(8, 120);
  for (const n of gruppi) console.log(JSON.stringify(misura(n, 1440)));
} finally {
  Math.random = casuale;
}
