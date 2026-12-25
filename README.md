# Homunculus · Umano simulato

## Più persone sullo stesso PC

Apri **[convivenza.html](convivenza.html)** in un browser moderno per osservare la comunità in locale, anche senza Node o una chiave API. Tieni nella stessa cartella `umano.js`, `attivita.js` e `comunita.js`. Scegli una persona per vedere le sue sensazioni, i parametri corporei, le relazioni e il ricordo più recente. I millisecondi indicano il tempo di calcolo dell’ultimo avanzamento, escluso il disegno della pagina. Il numero massimo selezionabile è un limite dell’interfaccia, non una misura delle prestazioni. Esporta il JSON prima di chiudere. Quando la scheda è in secondo piano il browser può rallentare la simulazione.

Il motore e la funzione locale `scegli` sono in `comunita.js`. In modalità economica `limitePresenti` limita il numero di vicini esaminati per decisione a 12 per impostazione predefinita. Il contatore `personeNellaStanza` include anche chi sta decidendo.

Con Node moderno avvia `node convivenza.mjs` dalla cartella del progetto. Quattro adulti abitano nella stessa casa. Un secondo reale vale un minuto simulato. Ogni 30 secondi e con Ctrl+C viene salvato `convivenza.json`. Al riavvio il programma riprende da quel file. Usa una sola istanza per cartella.

Lo scenario usa regole locali semplici, frasi predefinite e risorse illimitate. Per cambiare comportamento modifica `scegli`. Per costruire altri mondi importa `Comunita` da `comunita.mjs`, usa `aggiungi(nome, luogo)` e `avanza(minuti, scegli)`. La funzione sincrona riceve bisogni, sensazioni, presenti e messaggi. Restituisce una decisione con azione, durata ed eventualmente attivita, destinatario a e parole. Con `new Comunita({ economico: false })` mantieni sempre i passi di un minuto. Il raggruppamento dei minuti tranquilli è un’approssimazione.

Per osservare il corpo senza un modello linguistico esegui `node corpo.mjs`.
Il [registro numerato](MODIFICHE.md) elenca gli interventi recenti.

## Percorsi a piedi

Gli abitanti possono proporre appuntamenti a voce. L’accordo viene registrato se la risposta è compresa. Per simulare un accordo già preso usa `mondo.appuntamento('Ada', 'Elia', 'piazza', mondo.ora + 3600000)`. La funzione restituisce `false` se la destinazione o le persone non esistono, l’orario è passato o qualcuno ha già un appuntamento. Ogni abitante conserva un impegno alla volta. Il sonno e i bisogni urgenti possono farlo arrivare tardi. Dopo quindici minuti di tolleranza l’incontro è considerato mancato.

Nella pagina locale scegli **Casa, piazza e parco** e crea una comunità, oppure usa `creaQuartiere(numero, ora)` da Node. La fontana in piazza offre acqua, il parco è privo di servizi e a casa si trovano anche cibo, bagno e letti. Ciascuno conserva fino a 32 luoghi osservati. Quando un bisogno richiede uno spostamento, la scelta locale confronta le strade note tenendo conto di distanza, pendenza e resistenza. Per definire le risorse di un ambiente usa `servizi: ['bevi','mangia','bagno','dormi']` o un sottoinsieme. Se omesso, il campo mantiene disponibili tutti i servizi.

Per aggiungere una destinazione a una casa usa `mondo.ambienti.set('parco', { luce: .8 })` e poi `mondo.collega('casa', 'parco', 300, .05)`. La distanza è in metri e la pendenza cambia segno al ritorno. Gli abitanti possono scegliere una delle uscite visibili. Una decisione personalizzata può restituire `{ azione: 'cammina', destinazione: 'parco' }`. Il tragitto viene salvato e il tempo di arrivo è approssimato al passo della simulazione. La casa iniziale resta una stanza singola.

## Attività domestiche

Nella casa nuova ogni abitante può disegnare una casa o una barca, leggere brevi brani, fare il totale di tre spese o cucinare una zuppa. La scheda mostra la fase in corso e l’ultimo risultato di ogni attività. Abbassa la luce durante il disegno per osservare l’interruzione e rialzala per consentire la ripresa. Esportando il mondo si conservano anche i lavori in sospeso. Nei mondi precedenti puoi aggiungere `attivitaDisponibili: ['leggi','disegna','calcola','cucina']` alla stanza per abilitare tutte e quattro le attività.

Per assegnare uno scontrino a un abitante libero in una casa con una sola persona, usa `mondo.avanza(1, () => ({ azione: 'calcola', spese: [199, 250, 84], durata: 1 }))`. Gli importi sono centesimi interi da 0 a 999999, per un massimo di 32 voci. Continua con `calcola` fino al primo risultato. L’abitante somma in colonna e poi separa euro e centesimi in ordine inverso. Se i totali divergono ripete il calcolo. Tre somme diverse lasciano una stima incerta. Solo l’osservatore confronta la risposta con il totale esatto.

Una pentola contiene due porzioni. Chi mangia per primo consuma la quantità effettiva, gli altri trovano il resto o il pane della dispensa. I piatti sono rimossi dopo quattro ore simulate. Le materie prime restano illimitate. Le attività seguono modelli semplificati con durate, soglie e capacità convenzionali. In modalità economica la funzione locale arrotonda le durate ordinarie a multipli di cinque minuti, rispettando le reazioni di allarme. Puoi usare `mondo.economico = false` per disattivare il raggruppamento.

Il terzo argomento di `mangia` può contenere `composizione: { acqua: .38, fibre: .12, proteine: .12, grassi: .08, sale: .55 }`. I primi quattro valori rappresentano frazioni del volume simulato, ridimensionate se superano in totale 1. Il residuo segue la via di assorbimento più rapida. Il sale è un indice separato tra 0 e 1. Le riserve, gli ormoni e i tempi di assorbimento sono approssimazioni per la simulazione, prive di validazione clinica.

## Dialoghi facoltativi da Node

La pagina e il comando standard funzionano in locale. Per riformulare alcune battute con un modello, installa `npm install @anthropic-ai/sdk`, configura `ANTHROPIC_API_KEY` nell’ambiente del processo, imposta `HOMUNCULUS_MODEL` sul modello disponibile per il tuo account ed esegui `node convivenza.mjs`. Con questa opzione il servizio riceve i nomi dei due personaggi, la battuta, emozione, socialità, fiducia e l’ultima frase compresa del destinatario, se presente. La chiave resta nel processo Node. Per tornare in locale rimuovi `HOMUNCULUS_MODEL`.

La comunità condivide un client. Sono ammesse due richieste contemporanee, sei al minuto reale e 60 per avvio. Puoi cambiare il totale per avvio con `HOMUNCULUS_MAX_RICHIESTE`. Il budget di 6000 token al minuto è una stima preventiva basata sui byte e sui token riportati dal servizio. Le quote si applicano a una singola istanza di `Dialoghi`. Se gestisci più mondi nello stesso processo passa la stessa istanza a `mondo.avanzaConDialoghi(minuti, scegli, dialoghi)`. Altri processi con la stessa chiave hanno contatori indipendenti. Le chiamate possono comportare costi e rallentare l’orologio simulato. Dopo 3,5 secondi di attesa, in caso di errore o a quota esaurita, resta la battuta locale.

Esegui `node --test comunita.test.mjs` per le prove senza rete e `node --expose-gc profilo.mjs 50 200 500` per misurare la simulazione locale sul tuo PC.

## I cinque sensi

Nella pagina locale seleziona un abitante e modifica luce o rumore. Il riquadro mostra l’ultima impressione registrata per ogni senso con il tempo trascorso. Al buio non vede le espressioni altrui. Nel rumore può distinguere una voce senza capire le parole. Il gusto compare quando mangia o beve.

Il mondo fornisce stimoli strutturati. Le intensità vanno da 0 a 1, le distanze sono in metri. La soglia dipende anche da attenzione, fatica e sensibilità individuale. Queste regole sono approssimazioni per una simulazione leggera.

```js
const u = new Umano({ sensibilita: { udito: .8 } });
const cucina = {
  luce: .6, rumore: .2,
  stimoli: [
    { senso: 'vista', testo: 'Un cestino sul tavolo', distanza: 2 },
    { senso: 'udito', testo: 'Il tintinnio di un cucchiaio', intensita: .5 },
    { senso: 'olfatto', testo: 'Profumo di mela', intensita: .7 },
    { senso: 'tatto', testo: 'La buccia liscia', zona: 'mano', contatto: true }
  ]
};
u.vivi(5, cucina);
u.mangia(12, 'mela', {
  sapori: { dolce: .8, acido: .5 },
  aroma: 'Profumo di mela', consistenza: 'Polpa croccante'
});
console.log(u.stato.percezioni);
```

- `rileva(stimoli, ambiente)` restituisce le impressioni sopra soglia. `percepisci` restituisce i soli testi. Entrambe consentono di consultare la scena senza modificare lo stato.
- `senti(stimoli, ambiente)` registra un evento. `vivi` espone l’individuo agli stimoli ambientali e regola l’adattamento. Nella comunità usa `mondo.ambienti.set('cucina', cucina)` per condividere una scena tra gli abitanti dello stesso luogo.
- Per il tatto serve `contatto: true`, per il gusto `inBocca: true`. `assaggia` simula un assaggio senza aumentare la sazietà. Gli aromi dipendono dall’olfatto e si attenuano con l’esposizione. Il parametro `congestione` riduce la sensibilità agli odori.
- In `promptDecisione` passa `stimoli` per far filtrare la scena. Il campo storico `sensazioni` è testo già percepito e arriva direttamente al modello. Evita di inserirvi informazioni nascoste.

## Corpo e tempo

`u.vivi(30, { attivita: 'cammina', temperatura: 19 })` fa passare trenta minuti a passi di un minuto. L'orologio `u.ora` è in millisecondi. Puoi scegliere la partenza con `new Umano({ ora: Date.now() })`. Se specifichi `amb.ora` in vivi, indica la fine dell'intervallo. Salva l'intero `u.stato` per conservare anche la digestione in corso.

- `u.stato.organi` contiene le variabili che cambiano nel tempo. Frequenze al minuto, volumi in ml e portate in L/min sono stime. Riserve, ossigenazione, ormoni e lucidità sono indici di simulazione.
- `Umano.anatomia` descrive le parti. `u.cicloCardiaco(0.2)` mostra una fase stimata due decimi di secondo più avanti a frequenza costante, senza far trascorrere tempo. Le parti elencate non sono tessuti simulati singolarmente. Le equazioni sono euristiche, prive di validazione clinica.
- Il mondo conferma gli effetti delle azioni con `u.mangia(25, 'pane')`, `u.bevi(20)`, `u.elimina('vescica')` o `u.elimina('intestino')`. Le quantità sono punti, non grammi o litri. `u.capacitaFisiche()` restituisce mobilità, manualità e resistenza fra 0 e 1.
- In `vivi` puoi specificare `intensita`, `ariaRespirabile` e `rumore` da 0 a 1, `febbre` da 0 a 100 e `soccorso: true` per il recupero assistito. Le attività includono ferma, cammina, corre, lavora e dorme.
- Con salute a 3 o meno perde i sensi. Può riprendersi a 8. La crisi accumula minuti a salute zero e diminuisce durante il recupero. A 60 minuti di crisi la morte è permanente nello stato corrente. Sono soglie di progetto. Se `!u.cosciente` salta le decisioni e continua a far passare il tempo finché `u.vivo`.

## Rapporti e memoria

Usa un nome stabile in `compagno` e indica `compagnoPresente` nella scena. Passa `compagnia: 'Ada'` in `vivi` quando trascorrono tempo insieme. Il primo nome eredita il legame anonimo dei salvataggi precedenti.

`u.interagisci('Ada', { tipo: 'sostegno', testo: 'Mi ha ascoltato' })` registra un evento esterno. Altri tipi sono torto, scuse, riparazione, limite, promessa, mantenuta e infranta. Per gli impegni usa lo stesso testo all'infinito. Registra ogni evento una sola volta.

La decisione può riportare un `fatto` con `fonte` (osservazione, deduzione o nome), un `fatto_smentito`, un dettaglio di `attenzione` o un filo che `riprende`. Il richiamo nel prompt rafforza i ricordi solo quando si applica la decisione.

Una persona simulata, mossa da un modello linguistico, che parte senza sapere nulla: non sa chi è, come si chiama, né dove si trova, e non sa di essere una simulazione. Ha un corpo, emozioni, memoria, obiettivi e una storia che si racconta, e impara tutto vivendo.

Ogni persona nasce vuota: i ricordi, il nome e il carattere non stanno nel codice ma nel suo stato (`u.stato`), che salvi dove vuoi. Se riusi `umano.js` in un altro progetto nasce una persona nuova, che non sa nulla di quelle già vissute altrove.

Tutto il codice sta in `umano.js` e non dipende da nessun mondo: il mondo gli passa ciò che sente e le azioni possibili, lui risponde con ciò che pensa, prova, dice e fa. Viene messo alla prova nella simulazione "La foresta".

## Cosa simula

- **Corpo**: fame, sete, energia, calore, salute, compagnia, bagnato, febbre e ferite, che cambiano minuto per minuto (`vivi`). Lui li sente da dentro (`sensazioniCorpo`) e chi lo guarda li vede da fuori (`aspetto`).
- **Emozioni e umore**: più emozioni insieme, da 0 a 10, e un umore di fondo (valenza e attivazione) che cambia lentamente.
- **Memoria**: momenti con importanza ed emozione (`ricorda`), richiamati dal luogo, dalla situazione e dal tempo (`richiama`) e consolidati di notte.
- **Mente**: convinzioni, domande, identità, obiettivo immediato, progetti, fatti imparati, abilità che migliorano con la pratica, rapporto con un compagno, nomi dati ai luoghi, cose create e autobiografia.
- **Decisione** (`promptDecisione` e `applicaDecisione`): bisogni, obiettivi e sollievo appreso orientano ciò che fa e dice.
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
### Pasti interrotti

La scelta autonoma usa `ritmoPasto: true`. La porzione viene servita subito e ingerita a gruppi di bocconi secondo il tempo simulato. La scheda distingue il lavoro previsto dai bocconi ingeriti. Un allarme può interrompere il pasto. L’abitante può riprenderlo nello stesso luogo entro quattro ore dalla preparazione. Se ordina altrove, abbandona il piatto precedente. Le chiamate dirette a `u.mangia` e le azioni personalizzate senza `ritmoPasto` restano immediate. Le durate e i coefficienti sono convenzioni della simulazione.
