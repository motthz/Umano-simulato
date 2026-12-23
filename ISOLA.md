# L'isola

Un'isola con una città per circa mille abitanti, per ora vuota. Apri **[isola.html](isola.html)** in un browser: non servono Node, internet o chiavi API. Tieni accanto alla pagina `isola.js`, `isola-vista.js` e la cartella `lib`.

Trascina per spostarti. Con due dita, o con rotella e tasto destro, ti avvicini e giri. Tocca un edificio per vedere orari, capienza, azioni possibili e strada dalla piazza. Il cursore in basso cambia l'ora, le frecce cambiano giorno e meteo.

## Cosa c'è

- **Case**: 1042 posti letto in 306 alloggi, fra palazzine, case a schiera e casette. Ogni alloggio è un luogo separato, quindi chi abita in un interno non vede chi sta in quello accanto.
- **Città**: piazza, municipio, scuola, asilo, clinica, biblioteca, teatro, mercato, botteghe, forni, osterie, bagni pubblici, officine, porto e parco.
- **Campagna**: due fattorie, frutteto, vigneto, serre, mulino, bosco, lago, spiagge, faro, monte con belvedere, campo sportivo e cimitero.
- **Servizi**: acquedotto, depuratore, campo solare e parco eolico. I luoghi comuni offrono 538 posti di lavoro.

Tutto nasce da un seme. `new Isola({ seme: 7, popolazione: 800 })` crea un'altra isola. Se la popolazione non ci sta, il messaggio di errore indica il massimo, che con il seme 1 è 1279 posti letto.

## Come farci vivere gli umani

`isola.js` non conosce `umano.js`. Gli id dei luoghi e gli ambienti hanno la forma che `Comunita` e `Umano.vivi` già usano.

```js
import { Isola } from './isola.mjs';
import { Comunita, scegli } from './comunita.mjs';

const isola = new Isola();
const mondo = new Comunita();
mondo.aggiungi('Ada', isola.alloggi[0].id);

isola.aggiornaAmbienti(mondo); // luce, meteo, rumori e odori dei luoghi occupati
mondo.avanza(5, scegli);
```

- `isola.luoghi` contiene ogni luogo con nome, azioni, posti, posti di lavoro, orari e coordinate in metri.
- `isola.cerca({ azione: 'mangia', da: 'piazza', ora })` elenca i luoghi aperti adatti, dal più vicino.
- `isola.percorso('casa-2-1-1', 'scuola')` dà metri, minuti e punti del tragitto a piedi.
- `isola.ambiente(id, ora)` e `isola.meteo(ora)` dipendono solo da seme e ora: non c'è nulla da salvare oltre a `JSON.stringify(isola)`.

## Cosa manca

- `scegli` e `Comunita` non spostano ancora le persone da un luogo all'altro.
- Capienza, orari e posti di lavoro sono dati: nessuno li fa ancora rispettare.
- Cibo, acqua ed energia sono illimitati. Campi e impianti non producono scorte.

Controlli: `node --test isola.test.mjs`. La grafica usa three.js 0.147 (licenza MIT, in `lib`).
