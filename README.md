# Umano simulato

Un essere umano simulato, guidato da Claude, che vive in una foresta in tempo reale. Si sveglia senza memoria e non sa di essere in una simulazione. Ha un corpo, emozioni, memoria, obiettivi e una storia che si racconta. Uno scoiattolo parlante è l'unico tramite con chi lo osserva.

## Cosa c'è qui

- `foresta/index.html`: la simulazione completa, in un solo file (grafica SVG, suoni, voce, salvataggio).
- `umano/mente.js`: solo il cervello e le regole del mondo, estratti dalla pagina, pronti da riusare.
- `CHANGELOG.md`: le migliorie aggiunte nel tempo.

## Come è fatto il cervello

- **Stato** (`fresh()` ed `ensure()`): corpo (`n`: fame, sete, energia, calore, salute, compagnia), bagnato, febbre, ferite, inventario, personalità, emozioni, credenze, identità, domande, e `mind` con memoria episodica, fatti appresi, obiettivi e progetti, abilità, rapporto con lo scoiattolo, nomi dei luoghi, creazioni, autobiografia e umore di fondo.
- **Memoria**: `episode()` salva i momenti con importanza ed emozione; `recall()` richiama quelli legati al luogo, alla situazione e al tempo; `reflect()` li consolida di notte.
- **Decisione** (`humanPrompt()` e `decide()`): a ogni scelta Claude riceve sensazioni, corpo, mente e ricordi richiamati, valuta 2 o 3 possibilità e risponde in JSON con azione, durata, parole, emozioni e aggiornamenti della mente.
- **Mondo** (`available()`, `act()`, `step()`, `advance()`): azioni con durata reale, fisiologia minuto per minuto, meteo e luce reali, autopilota (`auto()`) per il tempo in cui nessuno guarda.
- **Scoiattolo** (`squirrelHears()`, `squirrelRelays()`, `askSquirrel()`, `alerts()`): risponde all'uomo, gira le domande che non sa a chi osserva, riferisce senza mai rivelare la fonte e avvisa quando succede qualcosa.

## Riusarlo in un altro progetto

1. Copia `umano/mente.js`.
2. Fornisci un oggetto `sample` con un metodo `json(prompt, opzioni)` che manda il prompt a Claude e restituisce il JSON della risposta (per esempio con l'SDK Anthropic e un modello recente).
3. Definisci `$`, `render()` e `bubble()` (possono anche non fare niente) e chiama periodicamente `tickLive()`.
4. Cambia `LOC`, `available()` e `act()` per mettere l'umano in un mondo diverso: il cervello resta lo stesso.
