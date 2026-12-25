import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { Comunita, creaCasa, scegli } from './comunita.mjs';
import { dialoghiDaAmbiente } from './dialoghi.mjs';

const file = 'convivenza.json';
const dialoghi = await dialoghiDaAmbiente();
let mondo;
try {
  mondo = new Comunita(JSON.parse(readFileSync(file, 'utf8')));
} catch (errore) {
  if (errore.code !== 'ENOENT') throw errore;
  mondo = creaCasa();
}

function salva() {
  writeFileSync(file + '.tmp', JSON.stringify(mondo));
  renameSync(file + '.tmp', file);
}
let minuti = 0, ferma = false, inCorso = false, timer;
async function passo() {
  inCorso = true;
  const inizio = performance.now();
  try {
    if (dialoghi) await mondo.avanzaConDialoghi(5, scegli, dialoghi);
    else mondo.avanza(5, scegli);
  } finally { inCorso = false; }
  minuti += 5;
  if (minuti % 30 === 0 || ferma) {
    salva();
    console.log(new Date(mondo.ora).toLocaleString('it-IT'),
      [...mondo.persone.values()].map(p => p.id + ' — ' + p.u.aspetto()).join(' | '));
    if (dialoghi) console.log(dialoghi.statistiche);
  }
  if (!ferma) timer = setTimeout(passo, Math.max(0, 5000 - (performance.now() - inizio)));
}
timer = setTimeout(passo, 5000);
process.on('SIGINT', () => {
  ferma = true;
  clearTimeout(timer);
  if (!inCorso) salva();
});
console.log('Convivenza attiva.', dialoghi ? 'Dialoghi remoti limitati.' : 'Simulazione locale.', 'Ctrl+C salva e ferma.');
