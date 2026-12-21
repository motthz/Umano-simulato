// Osservazione del corpo senza servizi esterni. Avvio: node corpo.mjs
import { Umano } from './umano.js';

const u = new Umano({ ora: new Date(2026, 11, 21, 9).getTime() });
const diario = [];
function osserva(fase) {
  const { cuore, polmoni, muscoli, tenue, fegato } = u.s.organi;
  diario.push({
    fase, minuti: u.s.vita.minuti,
    'battiti/min': Math.round(u.s.fisiologia.battito),
    'portata L/min': cuore.portataLMin.toFixed(1),
    'ventilazione L/min': polmoni.ventilazioneLMin.toFixed(1),
    fatica: muscoli.fatica.toFixed(2),
    'assorbimento/min': tenue.assorbimento.toFixed(2),
    glicogeno: fegato.glicogeno.toFixed(1)
  });
}
osserva('riposo');
u.mangia(28, 'pane');
u.bevi(25);
for (const [minuti, attivita] of [[45, 'ferma'], [10, 'cammina'], [8, 'corre'], [20, 'ferma']]) {
  u.vivi(minuti, { attivita, temperatura: 19 });
  osserva(attivita);
}
console.table(diario);
console.log(u.sensazioniCorpo());
console.log('Ciclo cardiaco', u.cicloCardiaco());
