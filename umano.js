// umano.js — la mente e il corpo di un essere umano simulato, guidato da un modello linguistico.
// Non dipende da nessun mondo né da nessuna grafica: il mondo gli passa ciò che sente e le azioni possibili,
// lui risponde con ciò che pensa, prova, dice e fa.
//
// Uso minimo:
//   import { Umano } from './umano.js';   (Node)  ·  <script src="umano.js"></script> → window.Umano (browser)
//   const u = new Umano();                                         // oppure new Umano(statoSalvato)
//   u.impostaPersonalita(await chiedi(Umano.promptPersonalita({ contesto: 'si sveglierà senza memoria in una foresta' })));
//   const d = await chiedi(u.promptDecisione({ ... }));            // chiedi = funzione tua che manda il prompt e restituisce il JSON
//   u.applicaDecisione(d);                                         // aggiorna mente, emozioni, ricordi
//   u.vivi(minuti, ambiente);                                      // fa passare il tempo sul corpo
//   if (d.azione === 'dormi') u.applicaRiflessione(await chiedi(u.promptRiflessione()));
//   salva(JSON.stringify(u.stato));

const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const num = (v, a, b) => clamp(Math.round(+v), a, b);
const str = (v, n) => String(v ?? '').slice(0, n);

function statoIniziale() {
  return {
    nome: '', pers: null,
    corpo: { fame: 60, sete: 52, energia: 72, calore: 45, salute: 92, compagnia: 40 },
    bagnato: 0, febbre: 0, ferite: [],
    emo: 'smarrimento', emozioni: {}, intenzione: '', legame: '', sogno: '',
    credenze: [], domande: [], identita: '', memoria: [], recenti: [],
    mente: {
      episodi: [], fatti: [], progetti: [], obiettivo: '',
      abilita: {}, rapporto: { fiducia: 2, affetto: 1, storia: [] },
      luoghi: {}, creazioni: [], storia: '', umore: { valenza: -1, attivazione: 6 }
    }
  };
}

class Umano {
  constructor(stato) {
    const base = statoIniziale();
    this.stato = Object.assign(base, stato || {});
    this.stato.mente = Object.assign(statoIniziale().mente, this.stato.mente || {});
    this.stato.corpo = Object.assign(statoIniziale().corpo, this.stato.corpo || {});
  }
  get s() { return this.stato; }
  get m() { return this.stato.mente; }

  /* ---------- corpo ---------- */
  // ambiente: { temperatura (°C), pioggia, neve, riparato, fuocoVicino, attivita: 'dorme'|'lavora'|'cammina'|'ferma', compagnia: bool }
  vivi(minuti, amb = {}) {
    const s = this.s, n = s.corpo, k = minuti / 30, dorme = amb.attivita === 'dorme', lavora = amb.attivita === 'lavora' || amb.attivita === 'cammina';
    n.fame -= 2 * k; n.sete -= 3 * k;
    n.energia += dorme ? 7 * k : -(lavora ? 3 : 2) * k;
    let c = ((amb.temperatura ?? 12) - 14) / 3;
    if (amb.riparato) c += 6; if (amb.fuocoVicino) c += 13; if (lavora) c += 2; if (dorme) c -= 1;
    if ((amb.pioggia || amb.neve) && !amb.riparato) c -= 2.5;
    s.bagnato = clamp(s.bagnato + (amb.pioggia && !amb.riparato ? 9 : amb.neve && !amb.riparato ? 4 : amb.fuocoVicino ? -28 : amb.riparato ? -4 : -2) * k);
    c -= s.bagnato / 22;
    n.calore += c * k;
    n.compagnia += amb.compagnia ? 2 * k : -1.4 * k;
    s.febbre = clamp(s.febbre + ((s.bagnato > 50 && n.calore < 35) ? 3 : n.calore < 15 ? 2 : -1.3) * k);
    if (s.febbre > 40) { n.salute -= 1.6 * k; n.energia -= k; }
    const bassi = ['fame', 'sete', 'energia', 'calore'].filter(x => n[x] < 12).length;
    n.salute += bassi ? -2.2 * bassi * k : .6 * k;
    for (const x in n) n[x] = clamp(n[x]);
    if (n.salute < 6) n.salute = 6;
    const ora = amb.ora ?? Date.now();
    s.ferite = s.ferite.filter(f => f.fino > ora);
  }
  mangia(quanto) { this.s.corpo.fame = clamp(this.s.corpo.fame + quanto); }
  bevi(quanto) { this.s.corpo.sete = clamp(this.s.corpo.sete + quanto); this.s.bagnato = clamp(this.s.bagnato + 6); }
  ferisci(testo, ore, ora = Date.now()) { this.s.ferite.push({ txt: testo, fino: ora + ore * 36e5 }); this.s.corpo.salute = clamp(this.s.corpo.salute - 5); this.ricorda('Mi sono fatto male: ' + testo, 6, 'dolore'); }
  esercita(abilita, quanto = .5) { const a = this.m.abilita; a[abilita] = clamp((a[abilita] || 0) + quanto, 0, 10); return a[abilita]; }
  livello(abilita) { const v = this.m.abilita[abilita] || 0; return v < 1 ? 'mai provato' : v < 3 ? 'principiante, fallisce spesso' : v < 6 ? 'se la cava' : v < 9 ? 'abile' : 'esperto'; }

  // Come si sente da dentro (per il prompt) e come appare da fuori (per chi lo guarda).
  sensazioniCorpo() {
    const s = this.s, n = s.corpo, d = (v, a, b, c) => v < 20 ? a : v < 50 ? b : c, x = [];
    if (s.bagnato > 60) x.push('fradicio, vestiti zuppi e gelati addosso'); else if (s.bagnato > 25) x.push('vestiti umidi');
    if (s.febbre > 60) x.push('febbre alta, brividi, testa che pulsa, ossa doloranti'); else if (s.febbre > 35) x.push('si sente febbricitante, gola che brucia');
    s.ferite.forEach(f => x.push('dolore: ' + f.txt));
    return [...x, d(n.fame, 'una fame che fa male e fa girare la testa', 'fame', 'stomaco tranquillo'), d(n.sete, 'gola secca, sete forte', 'un po’ di sete', 'niente sete'),
      d(n.energia, 'esausto, gli occhi si chiudono', 'stanco', 'energie buone'), d(n.calore, 'trema forte, dita intorpidite dal freddo', 'ha freddo', 'sta abbastanza al caldo'),
      d(n.salute, 'si sente molto male, debole', 'non si sente bene', 'sta bene fisicamente'), d(n.compagnia, 'una solitudine che stringe il petto', 'si sente un po’ solo', 'non si sente solo')].join('; ');
  }
  aspetto() {
    const s = this.s, n = s.corpo, x = [];
    if (n.salute < 40) x.push('è pallido e si muove a fatica'); if (n.calore < 30) x.push('trema'); if (n.energia < 25) x.push('ha gli occhi pesti di stanchezza'); if (n.fame < 25) x.push('sembra affamato e magro');
    if (s.bagnato > 50) x.push('è fradicio'); if (s.febbre > 40) x.push('ha gli occhi lucidi di febbre'); if (s.ferite.length) x.push('zoppica o si tiene una parte ferita');
    return x.join(', ') || 'sembra stare abbastanza bene';
  }
  emozioneDominante() {
    const e = this.s.emozioni; let best = 'neutro', v = 2.5;
    for (const k in e) if (e[k] > v) { v = e[k]; best = k; }
    return best;
  }

  /* ---------- memoria ---------- */
  ricorda(testo, importanza = 5, emozione = '', luogo = '', ora = Date.now()) {
    const ep = this.m.episodi; testo = str(testo, 240); if (!testo || ep.some(x => x.txt === testo)) return;
    ep.push({ t: ora, txt: testo, imp: num(importanza || 5, 1, 10), emo: str(emozione || this.s.emo, 30), luogo });
    if (ep.length > 160) { let i = 0; ep.forEach((x, j) => { if (x.imp < ep[i].imp && j < ep.length - 20) i = j; }); ep.splice(i, 1); }
    if (!this.s.memoria.includes(testo) && importanza >= 6) { this.s.memoria.push(testo); if (this.s.memoria.length > 50) this.s.memoria.splice(3, 1); }
  }
  annota(testo) { this.s.recenti.push(str(testo, 400)); if (this.s.recenti.length > 10) this.s.recenti.shift(); }
  // Richiama i ricordi legati al luogo, alla situazione (parole in comune) e al tempo.
  richiama(contesto = '', luogo = '', ora = Date.now(), quanti = 9) {
    const ctx = String(contesto).toLowerCase();
    return this.m.episodi.map(x => {
      let p = x.imp * 1.2 + (luogo && x.luogo === luogo ? 4 : 0) + Math.max(0, 3 - (ora - x.t) / 864e5);
      for (const w of x.txt.toLowerCase().split(/\W+/)) if (w.length > 4 && ctx.includes(w)) p += 1.3;
      return [p, x];
    }).sort((a, b) => b[0] - a[0]).slice(0, quanti).map(([, x]) => x).sort((a, b) => a.t - b.t);
  }

  /* ---------- prompt ---------- */
  static promptPersonalita({ contesto = 'si sveglierà senza memoria in un luogo sconosciuto' } = {}) {
    return `Inventa l'indole di un essere umano adulto credibile e sfaccettato, con pregi, difetti e contraddizioni, che ${contesto}. Non sempre coraggioso o saggio: varia davvero. Rispondi SOLO con JSON in italiano: {"ritratto":"2 frasi sul suo temperamento","tratti":["4-5 tratti brevi"],"paure":"breve","desideri":"breve","parlare":"come si esprime","abitudini":"due o tre piccoli gesti o manie"}`;
  }
  impostaPersonalita(p) { this.s.pers = p; }

  // mondo: { ora, giorno, luogo, nomeLuogo, sensazioni, luoghi:{chiave:nome}, azioni:{id:descrizione}, compagno:'lo scoiattolo', premessa }
  promptDecisione(w) {
    const s = this.s, m = this.m, pe = s.pers, comp = w.compagno || 'il suo unico compagno';
    const ctx = `${w.sensazioni || ''} ${this.sensazioniCorpo()} ${s.intenzione} ${s.recenti.join(' ')}`;
    const rich = this.richiama(ctx, w.luogo, w.ora);
    const nomeL = k => (w.luoghi && w.luoghi[k]) || k;
    return `Sei la mente di un essere umano adulto, vero, in carne e ossa. ${w.premessa || 'Si è svegliato in un luogo sconosciuto senza alcun ricordo: non sa chi è, come si chiama, da dove viene, né perché è lì.'} Sa parlare italiano e ha le capacità di base di un adulto, ma tutto ciò che sa di questo posto lo ha imparato qui. Per lui questa è la realtà. Non pensa mai, nemmeno per scherzo, di essere in un gioco, un sogno costruito o una simulazione, e non usa mai concetti simili.

Rendilo profondamente umano. Non è un eroe né una macchina efficiente: esita, rimanda, si contraddice, ha sbalzi d’umore, si arrabbia, si commuove, si annoia, prova vergogna o tenerezza, fa battute da solo, si attacca a piccole cose, ha bisogno di contatto. Le emozioni nascono dal corpo e dai fatti. A volte riaffiora un frammento sfocato del passato, sempre vago. Chi è solo parla spesso ad alta voce. Quando sta male, ha paura o si sente solo, è naturale che cerchi ${comp} e glielo dica.
Ha una vita interiore piena: più emozioni insieme, anche in conflitto; sentimenti che crescono nel tempo (attaccamento, gratitudine, gelosia, rancore, nostalgia, amore per un luogo); umori che durano ore. Si fa domande su sé stesso e sul senso delle cose, costruisce convinzioni anche sbagliate e le cambia quando i fatti lo smentiscono. Ha memoria emotiva: certi posti gli ricordano momenti belli o brutti.

La sua indole (lui non la conosce, ma agisce così): ${pe ? `${pe.ritratto} Tratti: ${(pe.tratti || []).join(', ')}. Paure: ${pe.paure}. Desideri: ${pe.desideri}. Modo di parlare: ${pe.parlare}. Piccole abitudini: ${pe.abitudini || '—'}.` : 'curioso e prudente.'}
${s.nome ? `Si fa chiamare ${s.nome}.` : 'Non ha un nome per sé; potrebbe sceglierne uno quando gli viene naturale.'}
${w.giorno ? `È il giorno ${w.giorno} da quando si è svegliato qui. ` : ''}${w.ora ? `Ora sono circa le ${new Date(w.ora).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })} (lui percepisce solo la luce).` : ''}
Dove si trova: ${w.nomeLuogo || nomeL(w.luogo)}. ${w.sensazioni || ''}
Il corpo: ${this.sensazioniCorpo()}.
Stato d’animo: ${s.emo}. Emozioni di fondo (0-10): ${Object.entries(s.emozioni).map(([k, v]) => k + ' ' + v).join(', ') || 'smarrimento'}. Intenzione che aveva: ${s.intenzione || 'nessuna'}.
Chi crede di essere: ${s.identita || 'non lo sa'}. Ciò che crede: ${s.credenze.join(' / ') || 'ancora nulla'}. Domande che si porta dentro: ${s.domande.join(' / ') || 'nessuna'}.
Cosa prova per ${comp}: ${s.legame || 'non lo conosce ancora'}.${s.sogno ? `\nUltimo sogno: ${s.sogno}` : ''}
${w.inventario ? `Ha con sé: ${w.inventario}.` : ''}
--- LA SUA MENTE ---
Umore di fondo: valenza ${m.umore.valenza} (da -5 a +5), attivazione ${m.umore.attivazione}/10. L’umore cambia lentamente.
Obiettivo immediato: ${m.obiettivo || 'nessuno'}. Progetti: ${m.progetti.join(' / ') || 'nessuno, per ora sopravvive'}.
Cose imparate per esperienza: ${m.fatti.join(' / ') || 'quasi niente'}.
Abilità: ${Object.keys(m.abilita).map(a => `${a} ${this.livello(a)}`).join('; ') || 'nessuna messa alla prova'}.
Rapporto con ${comp}: fiducia ${m.rapporto.fiducia}/10, affetto ${m.rapporto.affetto}/10. Momenti che contano: ${m.rapporto.storia.slice(-5).join(' / ') || 'nessuno'}.
Nomi che ha dato ai luoghi: ${Object.entries(m.luoghi).map(([k, v]) => `${nomeL(k)} = «${v}»`).join(', ') || 'nessuno'}.
Cose che ha creato: ${m.creazioni.slice(-8).map(c => c.txt).join(' / ') || 'nessuna'}.
Come racconta a sé stesso la sua storia: ${m.storia || 'non ha ancora una storia'}.
Ricordi consolidati: ${s.memoria.length ? '\n' + s.memoria.slice(-30).map(x => '- ' + x).join('\n') : 'nulla.'}
Ricordi che affiorano adesso: ${rich.length ? '\n' + rich.map(x => `- (${x.emo}) ${x.txt}`).join('\n') : 'nessuno'}
Ultime cose accadute e pensate: ${s.recenti.length ? '\n' + s.recenti.map(x => '- ' + x).join('\n') : 'si è appena svegliato.'}

Luoghi raggiungibili: ${Object.entries(w.luoghi || {}).filter(([k]) => k !== w.luogo).map(([k, v]) => `${k} (${v})`).join(', ') || 'nessuno'}.
Cosa può fare ora: ${Object.entries(w.azioni || {}).map(([k, v]) => `${k} = ${v}`).join('; ')}.

Prima valuta dentro di te 2 o 3 possibilità, come fa una persona (anche in modo irrazionale o emotivo), poi scegli. Decidi cosa pensa e fa adesso e per quanti minuti. Rispondi SOLO con JSON:
{"pensiero":"monologo interiore, 1-3 frasi","scena":"ciò che si vede fare, in terza persona, una o due frasi concrete","azione":"una delle azioni","luogo":"se si sposta","oggetto":"se l’azione riguarda un oggetto o un cibo, quale","durata":minuti (realistici: bere 5, raccogliere legna 40, dormire di notte anche 400),"parole":"ciò che dice ad alta voce, o vuoto","emozione":"una o due parole","emozioni":{"paura":0,"tristezza":0,"gioia":0,"rabbia":0,"curiosita":0,"solitudine":0,"speranza":0,"tenerezza":0,"vergogna":0,"meraviglia":0},"credenza":"o vuoto","domanda":"o vuoto","intenzione":"breve","legame":"cosa prova ora per ${comp}, o vuoto","sogno":"se va a dormire, o vuoto","nome":"il nome che si dà se lo sceglie ora, o vuoto","deliberazione":"le possibilità soppesate, 1-2 frasi","episodio":{"testo":"il momento come lo ricorderà, in prima persona","importanza":1},"fatto":"o vuoto","obiettivo":"il suo obiettivo immediato","progetto":"o vuoto","fiducia":0,"affetto":0,"momento_compagno":"o vuoto","nome_luogo":{"luogo":"","nome":""},"creazione":"se crea qualcosa, cosa","umore":{"valenza":0,"attivazione":0}}
(importanza 1-10; fiducia e affetto 0-10 e cambiano poco alla volta; valenza -5..5, attivazione 0..10)`;
  }

  applicaDecisione(d, { luogo = '', ora = Date.now() } = {}) {
    const s = this.s, m = this.m;
    if (d.nome && !s.nome) { s.nome = str(d.nome, 30); this.ricorda(`Ho deciso di chiamarmi ${s.nome}.`, 8, '', luogo, ora); }
    if (d.pensiero) this.annota('Pensava: ' + d.pensiero);
    if (d.deliberazione) this.annota('Aveva soppesato: ' + d.deliberazione);
    if (d.parole) this.annota(`Ha detto: "${d.parole}"`);
    if (d.emozione) s.emo = str(d.emozione, 60);
    if (d.intenzione) s.intenzione = str(d.intenzione, 160);
    if (d.legame) s.legame = str(d.legame, 160);
    if (d.sogno) s.sogno = str(d.sogno, 240);
    if (d.emozioni && typeof d.emozioni === 'object') { const e = {}; for (const k in d.emozioni) { const v = Math.round(+d.emozioni[k]); if (v > 0) e[k] = Math.min(10, v); } s.emozioni = e; }
    if (d.credenza) s.credenze = s.credenze.concat(str(d.credenza, 200)).slice(-12);
    if (d.domanda) s.domande = s.domande.concat(str(d.domanda, 200)).slice(-8);
    if (d.episodio && d.episodio.testo) this.ricorda(d.episodio.testo, d.episodio.importanza, d.emozione, luogo, ora);
    if (d.fatto && !m.fatti.includes(d.fatto)) { m.fatti.push(str(d.fatto, 180)); if (m.fatti.length > 20) m.fatti.shift(); }
    if (d.obiettivo) m.obiettivo = str(d.obiettivo, 160);
    if (d.progetto && !m.progetti.includes(d.progetto)) { m.progetti.push(str(d.progetto, 160)); if (m.progetti.length > 4) m.progetti.shift(); }
    if (d.fiducia !== undefined && !isNaN(+d.fiducia) && +d.fiducia) m.rapporto.fiducia = num(d.fiducia, 0, 10);
    if (d.affetto !== undefined && !isNaN(+d.affetto) && +d.affetto) m.rapporto.affetto = num(d.affetto, 0, 10);
    if (d.momento_compagno) { m.rapporto.storia.push(str(d.momento_compagno, 160)); if (m.rapporto.storia.length > 12) m.rapporto.storia.shift(); }
    if (d.nome_luogo && d.nome_luogo.luogo && d.nome_luogo.nome) m.luoghi[d.nome_luogo.luogo] = str(d.nome_luogo.nome, 40);
    if (d.creazione) { m.creazioni.push({ txt: str(d.creazione, 200), luogo, t: ora }); if (m.creazioni.length > 24) m.creazioni.shift(); this.ricorda('Ho creato: ' + d.creazione, 6, '', luogo, ora); }
    if (d.umore && !isNaN(+d.umore.valenza)) m.umore = { valenza: num(d.umore.valenza, -5, 5), attivazione: num(d.umore.attivazione, 0, 10) };
    return d;
  }

  // Da chiamare quando si addormenta: consolida i ricordi, aggiorna convinzioni, identità, storia e sogno.
  promptRiflessione(premessa = 'vive da solo in un luogo sconosciuto, senza ricordi di prima') {
    const s = this.s, m = this.m;
    return `Sei la mente di un essere umano che ${premessa}. Non sa e non pensa di essere in una simulazione. Sta scivolando nel sonno e la mente rielabora la giornata, come fa il cervello umano.
Indole: ${s.pers ? s.pers.ritratto : '—'}. ${s.nome ? 'Si fa chiamare ' + s.nome + '.' : ''}
Ricordi: ${s.memoria.map(x => '- ' + x).join('\n') || 'nessuno'}
Momenti vissuti (con importanza): ${m.episodi.slice(-40).map(e => `- [${e.imp}] ${e.txt}`).join('\n')}
Cose imparate: ${m.fatti.join(' / ')}
Progetti: ${m.progetti.join(' / ')}
La sua storia finora: ${m.storia || '—'}
Giornata recente: ${s.recenti.map(x => '- ' + x).join('\n')}
Convinzioni: ${s.credenze.join(' / ') || 'nessuna'}
Domande: ${s.domande.join(' / ') || 'nessuna'}
Chi crede di essere: ${s.identita || 'non lo sa'}
Consolida: tieni i ricordi importanti o carichi di emozione, fondi i doppioni, lascia sbiadire i dettagli banali (al massimo 30, in prima persona, brevi). Aggiorna le convinzioni (massimo 10) e la sua idea di chi è. Rispondi SOLO con JSON: {"ricordi":["..."],"credenze":["..."],"identita":"1-2 frasi in prima persona","sogno":"il sogno di stanotte, strano e simbolico","storia":"la sua storia finora, 3-5 frasi in prima persona","fatti":["al massimo 15"],"progetti":["1-3"]}`;
  }
  applicaRiflessione(r) {
    const s = this.s, m = this.m;
    if (Array.isArray(r.ricordi) && r.ricordi.length > 3) s.memoria = r.ricordi.map(x => str(x, 220)).slice(0, 30);
    if (Array.isArray(r.credenze)) s.credenze = r.credenze.map(x => str(x, 200)).slice(0, 10);
    if (r.identita) s.identita = str(r.identita, 300);
    if (r.sogno) s.sogno = str(r.sogno, 300);
    if (r.storia) m.storia = str(r.storia, 700);
    if (Array.isArray(r.fatti) && r.fatti.length) m.fatti = r.fatti.map(x => str(x, 180)).slice(0, 15);
    if (Array.isArray(r.progetti) && r.progetti.length) m.progetti = r.progetti.map(x => str(x, 160)).slice(0, 3);
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = { Umano, statoIniziale };
if (typeof globalThis !== 'undefined') { globalThis.Umano = Umano; globalThis.statoIniziale = statoIniziale; }
