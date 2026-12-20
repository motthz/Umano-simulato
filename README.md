# Umano simulato

Una persona simulata, mossa da un modello linguistico, che parte senza sapere nulla: non sa chi è, come si chiama, né dove si trova, e non sa di essere una simulazione. Ha un corpo, emozioni, memoria, obiettivi e una storia che si racconta, e impara tutto vivendo.

Ogni persona nasce vuota: i ricordi, il nome e il carattere non stanno nel codice ma nel suo stato (`u.stato`), che salvi dove vuoi. Se riusi `umano.js` in un altro progetto nasce una persona nuova, che non sa nulla di quelle già vissute altrove.

Tutto il codice sta in `umano.js` e non dipende da nessun mondo: il mondo gli passa ciò che sente e le azioni possibili, lui risponde con ciò che pensa, prova, dice e fa. Viene messo alla prova nella simulazione "La foresta".

## Cosa simula

- **Corpo**: fame, sete, energia, calore, salute, compagnia, bagnato, febbre e ferite, che cambiano minuto per minuto (`vivi`). Lui li sente da dentro (`sensazioniCorpo`) e chi lo guarda li vede da fuori (`aspetto`).
- **Emozioni e umore**: più emozioni insieme, da 0 a 10, e un umore di fondo (valenza e attivazione) che cambia lentamente.
- **Memoria**: momenti con importanza ed emozione (`ricorda`), richiamati dal luogo, dalla situazione e dal tempo (`richiama`) e consolidati di notte.
- **Mente**: convinzioni, domande, identità, obiettivo immediato, progetti, fatti imparati, abilità che migliorano con la pratica, rapporto con un compagno, nomi dati ai luoghi, cose create e autobiografia.
- **Decisione** (`promptDecisione` e `applicaDecisione`): valuta 2 o 3 possibilità, anche in modo emotivo, poi sceglie cosa fare, cosa dire e per quanto tempo.
- **Sonno** (`promptRiflessione` e `applicaRiflessione`): rielabora la giornata, riordina i ricordi, aggiorna chi crede di essere e sogna.

- **Cervello e ormoni**: dopamina, serotonina, cortisolo, ossitocina, endorfine, adrenalina e melatonina salgono e scendono con ciò che vive (`ormoni`, `scossa`) e cambiano umore, sonno, dolore e pazienza; con lo stress cronico ne risente la salute.
- **Una mente umana**: abitudini, memoria imperfetta, bias, preoccupazioni, noia, umorismo, valori e senso di colpa, lutto, autocontrollo, paure ed evitamento, rimpianti, frustrazione, procrastinazione, gelosia, empatia, resilienza, bugie e segreti, insonnia, abilità che si arrugginiscono e molto altro. Ogni aspetto entra nei suoi pensieri solo quando conta (`coscienza_`), senza numeri né statistiche. L'elenco completo è in `CHANGELOG.md`.

## Come si usa

0. Nel browser includi `<script src="umano.js"></script>` (trovi `Umano` in `window`); in Node usa `import { Umano } from './umano.js'`.
1. Scrivi una funzione `chiedi(prompt)` che manda il prompt al modello e restituisce il JSON della risposta.
2. Crea la persona con `new Umano()` (oppure passagli uno stato salvato) e dalle un carattere con `Umano.promptPersonalita()` e `impostaPersonalita()`.
3. A ogni passo descrivi il mondo in `promptDecisione({ luogo, luoghi, azioni, sensazioni, ora, compagno, premessa })`, applica la risposta e fai passare il tempo con `vivi(minuti, ambiente)`.
4. Quando dorme, usa `promptRiflessione()` e `applicaRiflessione()`.
5. Salva `JSON.stringify(u.stato)` per ritrovarla com'era.

`esempio.mjs` mostra tutto questo con l'SDK Anthropic.
