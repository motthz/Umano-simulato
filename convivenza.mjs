import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { Comunita, creaCasa, scegli } from './comunita.mjs';

const file = 'convivenza.json';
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
let minuti = 0;
const timer = setInterval(() => {
  mondo.avanza(5, scegli);
  minuti += 5;
  if (minuti % 30 === 0) {
    salva();
    console.log(new Date(mondo.ora).toLocaleString('it-IT'),
      [...mondo.persone.values()].map(p => p.id + ' — ' + p.u.aspetto()).join(' | '));
  }
}, 5000);
process.on('SIGINT', () => { clearInterval(timer); salva(); });
console.log('Convivenza attiva. Un minuto al secondo. Ctrl+C salva e ferma.');
