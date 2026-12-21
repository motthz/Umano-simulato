// Esempio minimo: una persona in una stanza vuota, guidata da Claude.
// npm install @anthropic-ai/sdk   ·   export ANTHROPIC_API_KEY=...   ·   node esempio.mjs
import Anthropic from '@anthropic-ai/sdk';
import { Umano } from './umano.js';

const client = new Anthropic();
async function chiedi(prompt) {
  const r = await client.messages.create({ model: 'claude-opus-5-5', max_tokens: 2000, messages: [{ role: 'user', content: prompt }] });
  const testo = r.content.map(b => b.text || '').join('');
  return JSON.parse(testo.slice(testo.indexOf('{'), testo.lastIndexOf('}') + 1));
}

const u = new Umano();
u.impostaPersonalita(await chiedi(Umano.promptPersonalita({ contesto: 'si sveglierà senza memoria in una stanza vuota' })));
const mondo = {
  premessa: 'Si è svegliato in una stanza vuota e silenziosa senza alcun ricordo.',
  luogo: 'stanza', luoghi: { stanza: 'una stanza bianca', corridoio: 'un corridoio buio' },
  azioni: { osserva: 'guardarsi intorno', muoviti: 'andare in un altro luogo', riposa: 'sedersi', crea: 'fare qualcosa di suo' },
  luce: .8,
  stimoli: [
    { senso: 'vista', testo: 'Una porta socchiusa sotto una luce fredda.' },
    { senso: 'udito', testo: 'Un debole ronzio sopra la testa.', intensita: .35 },
    { senso: 'olfatto', testo: 'Un odore di vernice fresca.' },
    { senso: 'tatto', testo: 'La superficie liscia del pavimento sotto i piedi.', contatto: true }
  ]
};
for (let i = 0; i < 3 && u.cosciente; i++) {
  const d = await chiedi(u.promptDecisione(mondo));
  u.applicaDecisione(d, { luogo: mondo.luogo });
  console.log(`\n${d.scena}\n«${d.parole || '…'}»  (${d.emozione})`);
  const spostamento = d.azione === 'muoviti' && Object.hasOwn(mondo.luoghi, d.luogo) && d.luogo !== mondo.luogo;
  u.vivi(+d.durata || 10, { temperatura: 19, luce: mondo.luce, stimoli: mondo.stimoli,
    riparato: true, attivita: spostamento ? 'cammina' : 'ferma' });
  if (spostamento) {
    mondo.luogo = d.luogo;
    mondo.luce = mondo.luogo === 'corridoio' ? .12 : .8;
    mondo.stimoli[0].testo = mondo.luogo === 'corridoio' ? 'Una lama di luce dalla stanza.' : 'Una porta socchiusa sotto una luce fredda.';
  }
}
