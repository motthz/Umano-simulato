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
  sensazioni: 'Una luce fredda viene dall’alto. C’è una porta socchiusa.'
};
for (let i = 0; i < 3; i++) {
  const d = await chiedi(u.promptDecisione({ ...mondo, ora: Date.now() }));
  u.applicaDecisione(d, { luogo: mondo.luogo });
  console.log(`\n${d.scena}\n«${d.parole || '…'}»  (${d.emozione})`);
  u.vivi(+d.durata || 10, { temperatura: 19, riparato: true, attivita: 'ferma' });
}
