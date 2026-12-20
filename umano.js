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
    ritmo: { sveglio: 0, debito: 0, inerzia: 0, cronotipo: 0, dormiva: false }, // orologio interno: minuti da sveglio, ore di sonno arretrate, intontimento al risveglio, -1 mattiniero..+1 nottambulo
    emo: 'smarrimento', emozioni: {}, intenzione: '', legame: '', sogno: '',
    credenze: [], domande: [], identita: '', memoria: [], recenti: [],
    mente: {
      episodi: [], fatti: [], progetti: [], obiettivo: '',
      abilita: {}, rapporto: { fiducia: 2, affetto: 1, storia: [] },
      luoghi: {}, creazioni: [], storia: '', umore: { valenza: -1, attivazione: 6 },
      allerta: { livello: 0, t: 0, causa: '' }, // dopo uno spavento resta sul chi vive per ore
      chimica: { dopamina: 50, serotonina: 50, cortisolo: 35, ossitocina: 35, endorfine: 25, adrenalina: 12, melatonina: 10, recettori: 1, stressCronico: 0, t: 0 }, // gli ormoni e i neurotrasmettitori (mai mostrati: si sentono solo nel corpo)
      bugie: [], // bugie dette e segreti tenuti: pesano finché non si confessano
      tic: {}, // gesti nervosi involontari: compaiono con la tensione, alcuni diventano suoi
      gusti: {}, // cose che ha imparato ad amare o a non sopportare (cibi, suoni, posti, attività)
      autonomia: { pressione: 0, t: 0, da: '', cosa: '', seguiti: 0, rifiutati: 0 }, // il bisogno di decidere da sé
      impressioni: {}, // la prima impressione su esseri, luoghi e cose nuove, e quanto resiste ai fatti
      forma: { allenamento: 2, sforzo: 0, giorno: '', indolenzito: 0, tInd: 0, ultimoSforzo: 0 }, // il corpo si adatta alla fatica
      compassione: { visti: [], aiutati: [] }, // sofferenze altrui viste e aiuti dati
      resilienza: { valore: 0, crisi: null, superate: [] }, // ciò che ha imparato superando i momenti duri
      fantasie: [], // sogni a occhi aperti ricorrenti: cosa immagina quando la mente vaga
      contagio: { emo: '', forza: 0, t: 0, da: '' }, // l'umore altrui che "prende" senza accorgersene
      gelosia: { livello: 0, t: 0, verso: '', causa: '' }, // paura di perdere l'attenzione di chi gli è caro
      scelte: [], // scelte difficili: dopo averle fatte la mente le giustifica
      ricorrenze: { segnate: [], feste: [] }, // anniversari già sentiti e giorni che ha deciso di celebrare
      figuracce: [], // momenti imbarazzanti davanti a qualcuno
      problemi: [], // problemi pratici che non riesce a risolvere: la mente ci lavora sotto traccia
      rischi: [], // rischi corsi e come sono andati: lo rendono più audace o più prudente
      fameEmotiva: { t: 0, volte: [] }, // quando mangia per consolarsi più che per fame
      privazioni: [], // momenti di fame o sete vera: lasciano una mentalità della scarsità
      scorte: { t: 0, cosa: '' }, // l'ultima volta che ha messo qualcosa da parte
      luce: { dose: 20, t: 0, grigio: 0, sole: 0 }, // quanta luce del giorno ha preso negli ultimi giorni
      mappa: {}, // la mappa mentale: quante volte ha fatto ogni tragitto
      smarrito: null, // se si è perso: { t, dove }
      offese: [], // torti subiti: rancore che cova, scuse, perdono
      guarite: [], // ferite guarite di recente: per un po' si muove ancora con cautela
      stupore: { t: 0, cosa: '', visti: {} }, // ciò che lo ha lasciato senza fiato per grandezza o bellezza
      gioco: { t: 0, giochi: [] }, // il gioco per il gioco: quando si sente al sicuro gli viene voglia di giocare
      tracce: [], // odori, suoni, sapori legati a momenti importanti: possono riaprire un ricordo all'improvviso
      rimandi: [], // cose che sa di dover fare ma continua a rimandare
      senso: { fonti: {}, domande: [] }, // ciò che dà senso alle sue giornate e le domande sul perché esiste
      modelli: [], // ciò che ha visto fare ad altri esseri e che potrebbe imitare
      frustrazione: { livello: 0, t: 0, cause: [] }, // ostacoli che si sommano e rendono suscettibile
      cura: { t: 0, ordine: 0, gesti: [] }, // cura di sé e del proprio spazio: quando l'ha fatta l'ultima volta
      rimpianti: [], // i «se solo...»: cose fatte e cose non fatte
      efficacia: {}, // per ogni ambito: quante volte ci è riuscito o no, e a cosa lo attribuisce
      paure: null, // stimolo -> intensità 0-10: nascono dall'indole e dalle esperienze, si rafforzano evitandole e si spengono affrontandole
      curiosita: {}, // domanda -> { forza 0-10, indizi[], t }: più indizi ha, più vuole sapere
      piaceri: {}, sollievi: [], // piacere -> { volte, t } (ci si abitua); sollievi recenti dopo una privazione { cosa, t }
      incompiuti: [], // cose lasciate a metà { txt, t }: restano in testa finché non le finisce
      pasti: [], avversioni: {}, // cosa ha mangiato di recente { cibo, t }; cibi che lo disgustano dopo esserci stato male (0-10)
      attese: [], // cose belle che pregusta { txt, t }
      voceInterna: null, // { critica 0-10, gentile 0-10, ultima }: come si parla dentro
      scambi: {}, // chi -> { ricevuto, dato, ultimoRicevuto, ultimoDato }: il conto (mai dichiarato) di ciò che ci si dà
      oggettiCari: {}, // nome -> { affetto 0-10, ricordo, nome che gli ha dato, t }: le cose a cui si affeziona
      misteri: [], riti: [], presagi: 0, // cose inspiegabili viste { txt, ipotesi, t }; gesti scaramantici; quanto sente che "c'è qualcosa" (0-10)
      promemoria: [], // cose che si è ripromesso di fare più avanti { cosa, quando, t }
      tensione: 0, ultimoSfogo: 0, // tensione accumulata nel corpo (0-10) e quando si è sfogato l'ultima volta
      sogni: [], motivi: {}, // sogni recenti { txt, tipo, simbolo, emo, ricorda, t }; simboli che tornano nei sogni
      contatto: { ultimo: 0, inizio: 0, vicino: 0 }, // ultima volta con qualcuno, da quando dura la vicinanza, minuti passati insieme di recente
      tentazioni: [], // { txt, ceduto, t }: le ultime volte che ha dovuto resistere a un impulso
      altri: {}, // come si immagina la mente degli altri: nome -> { idea, sospetti[], t }
      flusso: null, inizio: 0, giorniPercepiti: 0, // ultima volta che si è perso in un'attività; quando è cominciata la sua vita; quanti giorni crede siano passati
      lutti: [], // perdite che sta elaborando { txt, peso, t, luogo }
      valori: [], propositi: [], colpa: null, // ciò che per lui conta; promesse fatte a sé stesso { txt, t, infranti }; senso di colpa { txt, peso, t }
      aspettativa: null, esiti: {}, ottimismo: 0, // cosa si aspettava dall'ultima scelta; azione -> com'è andata di solito (-3..3); fiducia appresa nel futuro (-5..5)
      battute: [], // le sue battute: quelle che ripete diventano scherzi ricorrenti { txt, volte, t }
      conforti: {}, ultimoStato: null, // azione -> quanto in passato lo ha fatto stare meglio (+) o peggio (-); com'era prima dell'ultima scelta
      forzaCredenze: {}, // quanto è convinto di ogni credenza, 0-10
      noia: 0, visti: {}, // noia 0-10; visti: quante volte ha fatto ogni cosa in ogni posto
      preoccupazioni: [], // pensieri che tornano da soli: { txt, peso 0-10, t }
      lessico: {},        // parole che ha inventato o a cui ha dato un senso suo
      ngram: {},          // espressioni che ripete: diventano i suoi intercalari
      faticaMentale: 0,   // 0-10: cresce con le decisioni e lo stress, cala col riposo e il sonno
      sentimentoLuoghi: {},   // luogo -> { val: -10..10 affetto o avversione, fam: familiarità } nati da ciò che vi ha vissuto
      abitudini: {}   // "fascia|azione|luogo" -> forza: le routine nascono dalla ripetizione e svaniscono se abbandonate
    }
  };
}

class Umano {
  constructor(stato) {
    const base = statoIniziale();
    this.stato = Object.assign(base, stato || {});
    this.stato.mente = Object.assign(statoIniziale().mente, this.stato.mente || {});
    this.stato.corpo = Object.assign(statoIniziale().corpo, this.stato.corpo || {});
    this.stato.ritmo = Object.assign(statoIniziale().ritmo, this.stato.ritmo || {});
  }
  get s() { return this.stato; }
  get m() { return this.stato.mente; }

  /* ---------- corpo ---------- */
  // ambiente: { temperatura (°C), pioggia, neve, riparato, fuocoVicino, attivita: 'dorme'|'lavora'|'cammina'|'ferma', compagnia: bool }
  vivi(minuti, amb = {}) {
    this.prendiLuce(minuti, amb);
    this.notaPrivazione(amb.ora ?? Date.now());
    const s = this.s, n = s.corpo, k = minuti / 30, dorme = amb.attivita === 'dorme', lavora = amb.attivita === 'lavora' || amb.attivita === 'cammina';
    const prima = this._prec || { fame: n.fame, sete: n.sete, calore: n.calore, compagnia: n.compagnia }; // include ciò che il mondo gli ha dato tra un istante e l'altro
    n.fame -= 2 * k; n.sete -= 3 * k;
    const ansia = this.pesoPreoccupazioni ? this.pesoPreoccupazioni() : 0;
    const allerta = this.livelloAllerta ? this.livelloAllerta(amb.ora ?? Date.now()) : 0;
    n.energia += dorme ? (7 - Math.min(3.5, ansia / 4) - (allerta > 5 ? 1.5 : 0) - Math.max(0, ((this.m.chimica || {}).cortisolo || 35) - 65) / 20) * k : -(lavora ? 3 * (1 - this.allenamento() * .04) : 2) * k;  // chi rimugina dorme male
    let c = ((amb.temperatura ?? 12) - 14) / 3;
    if (amb.riparato) c += 6; if (amb.fuocoVicino) c += 13; if (lavora) c += 2; if (dorme) c -= 1;
    if ((amb.pioggia || amb.neve) && !amb.riparato) c -= 2.5;
    s.bagnato = clamp(s.bagnato + (amb.pioggia && !amb.riparato ? 9 : amb.neve && !amb.riparato ? 4 : amb.fuocoVicino ? -28 : amb.riparato ? -4 : -2) * k);
    c -= s.bagnato / 22;
    n.calore += c * k;
    n.compagnia += amb.compagnia ? 2 * k : -1.4 * k;
    s.febbre = clamp(s.febbre + ((s.bagnato > 50 && n.calore < 35) ? 3 : n.calore < 15 ? 2 : -1.3) * k);
    if (s.febbre > 40) { n.salute -= 1.6 * k; n.energia -= k; }
    const fm = this.m.faticaMentale || 0;
    this.m.faticaMentale = clamp(fm + (dorme ? -2.2 : amb.attivita === 'ferma' ? -.35 : 0) * k, 0, 10);
    this.m.noia = clamp((this.m.noia || 0) + (dorme ? -.4 : amb.attivita === 'ferma' ? .5 : amb.compagnia ? -.3 : .1) * k, 0, 10);
    const eraDormiva = !!s.ritmo.dormiva;
    this.orologio(minuti, dorme);
    if (eraDormiva && !dorme) this.m.risveglio = amb.ora ?? Date.now();
    this.accumulaTensione(minuti, dorme, amb.attivita);
    this.contatta(!!amb.compagnia, minuti, amb.ora ?? Date.now());
    if (s.ritmo.debito > 8 && !dorme) n.energia -= (s.ritmo.debito - 8) * .15 * k;
    const bassi = ['fame', 'sete', 'energia', 'calore'].filter(x => n[x] < 12).length;
    n.salute += bassi ? -2.2 * bassi * k : .6 * k;
    for (const x in n) n[x] = clamp(n[x]);
    if (n.salute < 6) n.salute = 6;
    this.contrasto(prima, n, amb.ora ?? Date.now());
    this.ormoni(minuti, amb, dorme, lavora);
    this.arrugginisci(amb.ora ?? Date.now());
    if (n.salute < 25 || s.febbre > 70) this.sfiora('il corpo che cedeva, la sensazione di poter non farcela', amb.ora ?? Date.now(), true);
    this.affatica(minuti, lavora, amb.ora ?? Date.now());
    this._prec = { fame: n.fame, sete: n.sete, calore: n.calore, compagnia: n.compagnia };
    const ora = amb.ora ?? Date.now();
    const guarite = s.ferite.filter(f => f.fino <= ora); s.ferite = s.ferite.filter(f => f.fino > ora);
    if (guarite.length) this.m.guarite = [...guarite.map(f => ({ txt: str(f.txt, 80), t: ora })), ...(this.m.guarite || [])].slice(0, 3);
  }
  mangia(quanto) { const p = { fame: this.s.corpo.fame, sete: 99, calore: 99, compagnia: 99 }; this.s.corpo.fame = clamp(this.s.corpo.fame + quanto); this.contrasto(p, this.s.corpo); }
  bevi(quanto) { const p = { fame: 99, sete: this.s.corpo.sete, calore: 99, compagnia: 99 }; this.s.corpo.sete = clamp(this.s.corpo.sete + quanto); this.contrasto(p, this.s.corpo); this.s.bagnato = clamp(this.s.bagnato + 6); }
  ferisci(testo, ore, ora = Date.now()) { this.s.ferite.push({ txt: testo, fino: ora + ore * 36e5, da: ora }); this.s.corpo.salute = clamp(this.s.corpo.salute - 5); this.ricorda('Mi sono fatto male: ' + testo, 6, 'dolore'); if (this.luogoAttuale) this.sentiLuogo(this.luogoAttuale, -2, 0); }
  esercita(abilita, quanto = .5, ora = Date.now()) { const a = this.m.abilita; quanto = this.pratica(abilita, quanto, ora); this.assorbi(abilita, a[abilita] || 0, ora); if ((a[abilita] || 0) < 9) this.m.noia = clamp((this.m.noia || 0) - .4, 0, 10); a[abilita] = clamp((a[abilita] || 0) + quanto, 0, 10); return a[abilita]; }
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
    if (/paur|dolor|trist|rabbi|vergogn|terror|angosc|panic|umili|solitud/i.test(emozione || '')) importanza = (+importanza || 5) + 1; // il negativo pesa di più
    ep.push({ t: ora, txt: testo, imp: num(importanza || 5, 1, 10), emo: str(emozione || this.s.emo, 30), luogo });
    if (importanza >= 7 && !this._raccontando) this.daRaccontare(testo, importanza, ora);
    if (ep.length > 160) { let i = 0; ep.forEach((x, j) => { if (x.imp < ep[i].imp && j < ep.length - 20) i = j; }); ep.splice(i, 1); }
    if (!this.s.memoria.includes(testo) && importanza >= 6) { this.s.memoria.push(testo); if (this.s.memoria.length > 50) this.s.memoria.splice(3, 1); }
  }
  annota(testo) { this.s.recenti.push(str(testo, 400)); if (this.s.recenti.length > 10) this.s.recenti.shift(); }
  // Richiama i ricordi legati al luogo, alla situazione (parole in comune) e al tempo.
  // Come nella memoria umana: si ricorda meglio ciò che somiglia all'umore di adesso (memoria congruente con l'umore),
  // e ogni volta che un ricordo affiora si rafforza e prende un po' del colore emotivo del momento (riconsolidamento).
  richiama(contesto = '', luogo = '', ora = Date.now(), quanti = 9) {
    const ctx = String(contesto).toLowerCase(), dom = this.emozioneDominante(), val = this.m.umore ? this.m.umore.valenza : 0;
    const scelti = this.m.episodi.map(x => {
      let p = x.imp * 1.2 + (luogo && x.luogo === luogo ? 4 : 0) + Math.max(0, 3 - (ora - x.t) / 864e5);
      for (const w of x.txt.toLowerCase().split(/\W+/)) if (w.length > 4 && ctx.includes(w)) p += 1.3;
      if (dom !== 'neutro' && x.emo && String(x.emo).toLowerCase().includes(dom.slice(0, 5))) p += 2;
      if (val <= -3 && /paura|trist|dolor|sol|rabbia|vergogn/i.test(x.emo || '')) p += 1.5;
      if (val >= 3 && /gioia|sollievo|tenerez|speranz|meravigl|orgogl/i.test(x.emo || '')) p += 1.5;
      return [p, x];
    }).sort((a, b) => b[0] - a[0]).slice(0, quanti).map(([, x]) => x);
    for (const x of scelti) {
      x.richiami = (x.richiami || 0) + 1; x.ultimo = ora; x.imp = Math.min(10, x.imp + .15);
      if (dom !== 'neutro' && Math.random() < .25 && x.emo !== this.s.emo) x.emo = `${x.emo}, ora con ${this.s.emo}`.slice(0, 40);
    }
    return scelti.sort((a, b) => a.t - b.t);
  }
  vividezza(x, ora = Date.now()) {
    const giorni = (ora - x.t) / 864e5;
    return x.imp >= 8 ? 'vivido' : x.imp < 3.5 || (giorni > 7 && x.imp < 6 && !(x.richiami > 2)) ? 'sbiadito, i dettagli sono incerti e forse sbagliati' : '';
  }
  // Di notte i ricordi mai ripensati perdono forza; quelli troppo deboli vengono dimenticati del tutto.
  sbiadisci(ora = Date.now()) {
    const ep = this.m.episodi;
    for (const x of ep) { const fermo = (ora - (x.ultimo || x.t)) / 864e5; if (fermo > 1 && x.imp < 9) x.imp = Math.max(0, x.imp - .35 * Math.min(fermo, 4)); }
    this.m.episodi = ep.filter((x, i) => x.imp >= 1.5 || i >= ep.length - 10);
  }

  /* ---------- abitudini ---------- */
  static fascia(ora) { const h = new Date(ora).getHours(); return h >= 5 && h < 11 ? 'al mattino' : h < 14 ? 'verso mezzogiorno' : h < 18 ? 'il pomeriggio' : h < 22 ? 'la sera' : 'di notte'; }
  // Ogni scelta rinforza l'abitudine corrispondente e indebolisce un poco tutte le altre.
  abitua(azione, luogo = '', ora = Date.now()) {
    if (!azione) return; const ab = this.m.abitudini || (this.m.abitudini = {});
    for (const k in ab) { ab[k] *= .97; if (ab[k] < .4) delete ab[k]; }
    const k = `${Umano.fascia(ora)}|${azione}|${luogo}`; ab[k] = Math.min(12, (ab[k] || 0) + 1);
    const chiavi = Object.keys(ab); if (chiavi.length > 40) { chiavi.sort((a, b) => ab[a] - ab[b]); delete ab[chiavi[0]]; }
  }
  abitudiniForti(nomeLuogo = k => k, minimo = 3) {
    const ab = this.m.abitudini || {};
    return Object.entries(ab).filter(([, v]) => v >= minimo).sort((a, b) => b[1] - a[1]).slice(0, 6)
      .map(([k, v]) => { const [f, a, l] = k.split('|'); return `${f} ${a}${l ? ' presso ' + nomeLuogo(l) : ''} (${v >= 8 ? 'ormai un rito' : v >= 5 ? 'un’abitudine' : 'sta diventando un’abitudine'})`; });
  }

  /* ---------- chimica del cervello: ormoni e neurotrasmettitori ---------- */
  // Un modello semplificato della neurochimica umana. Ogni sostanza tende al suo livello di base con i suoi tempi
  // e viene spinta dal corpo, dalla luce, dall'ora e da ciò che succede. Lui non sa nulla di ormoni: li sente solo come
  // sensazioni (energia nervosa, calma, voglia di fare, sonno, calore verso qualcuno) che a loro volta cambiano come si comporta.
  //  dopamina   → desiderio, motivazione, "voglio ancora"; picchi con novità, ricompense e sorprese positive, crollo con le delusioni;
  //               se stimolata di continuo i recettori si abituano (serve sempre di più per sentire lo stesso).
  //  serotonina → umore stabile, pazienza, sazietà, sentirsi a posto; lenta: luce, cibo, compagnia, sonno, piccoli successi.
  //  cortisolo  → stress; picco al mattino, sale con preoccupazioni, fame, freddo, solitudine; se resta alto a lungo logora.
  //  ossitocina → legame, fiducia, calore verso gli altri; contatto, tenerezza, aiuto dato o ricevuto.
  //  endorfine  → sollievo, euforia dopo lo sforzo, risata, pianto liberatorio; attutiscono il dolore.
  //  adrenalina → allarme immediato: cuore che batte, mani che tremano, tutto più nitido; sale e scende in pochi minuti.
  //  melatonina → sonno: sale col buio, crolla con la luce.
  static BASE = { dopamina: 50, serotonina: 50, cortisolo: 35, ossitocina: 35, endorfine: 25, adrenalina: 12, melatonina: 10 };
  static TAU = { dopamina: 1.5, serotonina: 20, cortisolo: 3, ossitocina: 2, endorfine: 1, adrenalina: .3, melatonina: 1 }; // ore
  chim() { const C = this.m.chimica || (this.m.chimica = {}); for (const k in Umano.BASE) if (typeof C[k] !== 'number') C[k] = Umano.BASE[k]; if (typeof C.recettori !== 'number') C.recettori = 1; if (typeof C.stressCronico !== 'number') C.stressCronico = 0; return C; }
  ormoni(minuti, amb = {}, dorme = false, lavora = false) {
    const C = this.chim(), n = this.s.corpo, m = this.m, ora = amb.ora ?? Date.now(), h = new Date(ora).getHours() + new Date(ora).getMinutes() / 60, ore = minuti / 60;
    const buio = h >= 21 || h < 6.5, luce = amb.luce != null ? +amb.luce : buio ? 0 : 1, e = this.s.emozioni || {};
    const ansia = this.pesoPreoccupazioni ? this.pesoPreoccupazioni() : 0, all = this.livelloAllerta ? this.livelloAllerta(ora) : 0, fr = this.livelloFrustrazione ? this.livelloFrustrazione(ora) : 0;
    const dose = (m.luce || {}).dose ?? 20, scars = this.scarsita ? this.scarsita(ora) : 0, debito = (this.s.ritmo || {}).debito || 0, dol = this.dolorePercepito ? this.dolorePercepito(ora) : 0;
    const T = {
      melatonina: buio && luce < .5 ? (amb.fuocoVicino ? 60 : 80) : dorme ? 40 : 5,
      cortisolo: 30 + (h >= 6 && h < 9.5 && !dorme ? 18 : 0) + ansia * 1.5 + (m.tensione || 0) * 2 + fr * 2 + all * 2.5 + (n.fame < 20 ? 10 : 0) + (n.calore < 20 ? 10 : 0) + (n.compagnia < 15 ? 6 : 0) + dol * 1.5 + scars * 1.5 - (dorme ? 12 : 0) - (amb.compagnia ? 5 : 0),
      adrenalina: 8 + all * 6 + (e.paura || 0) * 4 + (e.rabbia || 0) * 2 + (lavora ? 6 : 0) - (dorme ? 6 : 0),
      serotonina: 50 + clamp(dose - 14, -12, 12) + (n.fame > 50 ? 5 : n.fame < 20 ? -10 : 0) + (n.compagnia - 40) / 6 - Math.max(0, debito - 4) * 1.5 - scars * 1.5 - (m.tensione || 0) + (n.calore > 55 ? 3 : n.calore < 20 ? -5 : 0),
      ossitocina: 22 + n.compagnia * .4 + (amb.compagnia ? 12 : 0) + (n.calore > 60 ? 5 : 0) + (e.tenerezza || 0) * 2,
      endorfine: 20 + (lavora ? 22 : 0) + dol * 3 + (e.gioia || 0) * 1.5,
      dopamina: 45 + (e.curiosita || 0) * 1.5 + (e.speranza || 0) * 1.2 - ((m.noia || 0) >= 6 ? 10 : 0) - (n.energia < 20 ? 8 : 0) - (dorme ? 5 : 0)
    };
    for (const k in Umano.BASE) { const a = 1 - Math.exp(-ore / Umano.TAU[k]); C[k] = clamp(C[k] + (clamp(T[k], 0, 100) - C[k]) * a, 0, 100); }
    C.recettori = clamp(C.recettori + (1 - C.recettori) * (1 - Math.exp(-ore / 48)), .4, 1); // i recettori si riprendono in un paio di giorni
    C.stressCronico = clamp(C.stressCronico + (C.cortisolo > 65 ? ore * .6 : -ore * .25), 0, 30); // ore accumulate di stress alto
    if (C.stressCronico > 15) { n.salute = clamp(n.salute - .15 * ore * (C.stressCronico / 15)); this.m.faticaMentale = clamp((this.m.faticaMentale || 0) + .1 * ore, 0, 10); }
    C.t = ora;
  }
  // Ciò che succede in un momento lascia una scia chimica: lo chiama applicaDecisione.
  scossa(sostanza, quanto) { const C = this.chim(); if (sostanza === 'dopamina' && quanto > 0) { quanto *= C.recettori; C.recettori = clamp(C.recettori - .04, .4, 1); } C[sostanza] = clamp(C[sostanza] + quanto, 0, 100); }
  neurochimica(d, ora = Date.now()) {
    const e = d.emozioni || {}, sc = (k, q) => this.scossa(k, q);
    if (/meglio|sorpres.*bell|oltre/i.test(d.esito || '')) sc('dopamina', 18); else if (/peggio|delu|fallit/i.test(d.esito || '')) sc('dopamina', -15); // errore di previsione
    if (d.piacere) sc('dopamina', 8);
    if (d.risposta_trovata && d.risposta_trovata.domanda) sc('dopamina', 14);
    if (d.stupore) { sc('dopamina', 10); sc('serotonina', 3); sc('cortisolo', -6); }
    if (d.gioco) { sc('dopamina', 8); sc('endorfine', 10); sc('cortisolo', -5); }
    if (d.tentativo && /riusc/i.test(d.tentativo.esito || '') && !/non/i.test(d.tentativo.esito || '')) { sc('dopamina', 12); sc('serotonina', 2); }
    if (d.creazione) { sc('dopamina', 8); sc('serotonina', 2); }
    if (d.battuta) sc('endorfine', 8);
    if (d.sfogo) { sc('endorfine', 15); sc('cortisolo', -10); }
    if (d.spavento) { sc('adrenalina', 45); sc('cortisolo', 15); }
    if (d.perso) { sc('adrenalina', 20); sc('cortisolo', 12); }
    if (d.preoccupazione || d.ostacolo || (d.offesa && d.offesa.cosa)) sc('cortisolo', 8);
    if (d.perdita) { sc('cortisolo', 15); sc('serotonina', -4); sc('dopamina', -10); }
    if (d.aiuto_ricevuto || d.dono_fatto || d.momento_compagno || +d.affetto > 0 || (e.tenerezza || 0) >= 5) sc('ossitocina', 12);
    if (d.perdono) { sc('ossitocina', 8); sc('cortisolo', -6); }
    if (d.proposito_mantenuto || d.cura_di_se || d.fatto_finalmente) sc('serotonina', 3);
    if (d.tentazione && (d.ceduto === true || d.ceduto === 'true')) sc('dopamina', 10);
  }
  // Come si sente la chimica dall'interno (lui non sa che sono ormoni).
  sentireChimico(ora = Date.now()) {
    const C = this.chim(), out = []; let peso = 0;
    if (C.adrenalina >= 45) { out.push('il cuore gli batte forte, ha le mani un po’ tremanti, i sensi all’erta e una gran voglia di muoversi o scappare'); peso = Math.max(peso, 7); }
    if (C.cortisolo >= 65) { out.push(C.stressCronico > 15 ? 'si sente logorato da dentro: teso da giorni, stomaco chiuso, dorme male, la testa non smette mai di lavorare, si ammala più facilmente' : 'ha addosso un’agitazione sorda, spalle e mascella contratte, difficoltà a staccare'); peso = Math.max(peso, C.stressCronico > 15 ? 6.5 : 5); }
    if (C.dopamina >= 72) { out.push('sente una spinta euforica, voglia di fare, di esplorare, di riprovare subito ciò che gli ha fatto bene'); peso = Math.max(peso, 4.5); }
    else if (C.dopamina <= 30) { out.push(C.recettori < .7 ? 'le cose che prima gli piacevano ora gli danno poco: ha bisogno di sempre di più per sentire qualcosa' : 'non ha voglia di niente: tutto gli sembra piatto, fatica a cominciare qualsiasi cosa'); peso = Math.max(peso, 5); }
    if (C.serotonina <= 35) { out.push('il suo umore è fragile: si irrita per poco, vede le cose più nere, rimugina, è insoddisfatto senza sapere perché'); peso = Math.max(peso, 5); }
    else if (C.serotonina >= 65) { out.push('si sente in pace con sé stesso, paziente, appagato'); peso = Math.max(peso, 2.5); }
    if (C.ossitocina >= 65) { out.push('prova un calore verso chi gli sta vicino, fiducia, voglia di contatto e di prendersi cura'); peso = Math.max(peso, 3.5); }
    else if (C.ossitocina <= 22) { out.push('gli manca un contatto, un calore: si sente un po’ freddo dentro, diffidente'); peso = Math.max(peso, 3.5); }
    if (C.endorfine >= 50) { out.push('ha addosso un benessere fisico, un’euforia leggera, e il dolore pesa meno'); peso = Math.max(peso, 3); }
    if (C.melatonina >= 55 && !(this.s.ritmo || {}).dormiva) { out.push('le palpebre si fanno pesanti, il corpo chiede di dormire'); peso = Math.max(peso, 3); }
    return out.length ? [`Nel corpo: ${out.join('; ')}.`, peso] : ['', 0];
  }

  /* ---------- il bisogno di raccontare ---------- */
  // Dopo qualcosa di forte (bello o brutto) le persone sentono il bisogno di raccontarlo a qualcuno: finché non lo fanno
  // l'evento resta lì, a premere. Raccontarlo alleggerisce, avvicina a chi ascolta e mette ordine; se non c'è nessuno a
  // cui dirlo, se lo ripete dentro o lo racconta ad alta voce alle cose.
  daRaccontare(txt, imp, ora = Date.now()) {
    const R = this.m.racconti || (this.m.racconti = []); R.push({ txt: str(txt, 160), imp, t: ora }); if (R.length > 5) R.sort((a, b) => b.imp - a.imp).pop();
  }
  racconta(d, ora = Date.now()) {
    if (!d.racconta) return;
    const R = this.m.racconti || [], rad = x => String(x).toLowerCase().split(/[^a-zà-ù]+/).filter(w => w.length > 3).map(w => w.slice(0, 5)), T = rad(d.racconta);
    let j = R.findIndex(x => rad(x.txt).filter(w => T.includes(w)).length >= 2); if (j < 0 && R.length) j = R.length - 1;
    const x = j >= 0 ? R.splice(j, 1)[0] : null, a = str(d.racconta_a || this._comp || 'qualcuno', 40);
    this.m.tensione = clamp((this.m.tensione || 0) - (x ? 1.2 : .4), 0, 10);
    if (this.scossa) { this.scossa('ossitocina', x ? 10 : 4); this.scossa('cortisolo', x ? -8 : -2); }
    if (x) { this._raccontando = true; this.ricorda(`L'ho raccontato ${Umano.a(a)}: ${str(d.racconta, 100)}. Dirlo ad alta voce mi ha alleggerito.`, 5, 'sollievo', this.luogoAttuale || '', ora); this._raccontando = false; }
  }
  bisognoDiRaccontare(w = {}, ora = Date.now()) {
    const R = (this.m.racconti || []).filter(x => ora - x.t < 3 * 864e5); if (this.m.racconti) this.m.racconti = R;
    const x = R.sort((a, b) => b.imp - a.imp || b.t - a.t)[0]; if (!x || ora - x.t < 5 * 6e4) return ['', 0];
    const chi = w.compagno || 'qualcuno';
    if (w.compagnoPresente) return [`Ha una gran voglia di raccontare ${Umano.a(chi)} quello che gli è successo («${x.txt}»): è lì che preme, vuole dirlo, rivivere il momento con qualcuno che ascolta.`, 4.5];
    return [`Si porta dentro una cosa che non ha ancora raccontato a nessuno («${x.txt}»): gli piacerebbe dirla ${Umano.a(chi)}; intanto se la ripete, o la racconta ad alta voce alle cose intorno.`, ora - x.t > 864e5 ? 3.5 : 3];
  }

  /* ---------- canticchiare, cantilene e motivetti in testa ---------- */
  // Le persone canticchiano senza pensarci quando stanno bene, fischiettano per farsi coraggio al buio o per riempire il
  // silenzio, inventano cantilene mentre lavorano. Cantare scioglie la tensione e fa un po' compagnia; un motivo ripetuto
  // diventa «la sua canzone», e un motivetto può restargli in testa per ore senza che riesca a scacciarlo.
  canta(d, ora = Date.now()) {
    if (!d.canta) return;
    const C = this.m.canzoni || (this.m.canzoni = []), t = str(d.canta, 100), rad = x => String(x).toLowerCase().split(/[^a-zà-ù]+/).filter(w => w.length > 3).map(w => w.slice(0, 5));
    const T = rad(t), x = C.find(c => { const A = rad(c.txt), k = A.filter(w => T.includes(w)).length; return k >= 2 || (k >= 1 && Math.min(A.length, T.length) <= 2); });
    if (x) { x.volte++; x.t = ora; if (x.volte === 4) this.ricorda(`Quella cantilena («${x.txt}») ormai è la mia canzone: mi viene da canticchiarla sempre.`, 5, 'tenerezza', this.luogoAttuale || '', ora); }
    else { C.push({ txt: t, volte: 1, t: ora, da: ora }); if (C.length > 8) C.sort((a, b) => b.volte - a.volte).pop(); }
    this.m.tensione = clamp((this.m.tensione || 0) - .6, 0, 10);
    if (this.scossa) { this.scossa('endorfine', 6); this.scossa('dopamina', 3); this.scossa('cortisolo', -4); }
    if (this.s.corpo) this.s.corpo.compagnia = clamp(this.s.corpo.compagnia + 1.5);
  }
  musica(ora = Date.now()) {
    const C = this.m.canzoni || [], e = this.s.emozioni || {}, u = this.m.umore || {}, h = new Date(ora).getHours(), notte = h >= 21 || h < 6;
    const recente = C.filter(c => ora - c.t < 3 * 36e5).sort((a, b) => b.t - a.t)[0], sua = C.filter(c => c.volte >= 4).sort((a, b) => b.volte - a.volte)[0];
    if (recente && ora - recente.t > 20 * 6e4 && (recente.volte >= 2 || (ora / 6e4 | 0) % 3 === 0)) return [`Gli gira in testa quel motivetto («${recente.txt}»): torna da solo, a ondate, anche quando non vuole.`, 2.5];
    if ((e.paura || 0) >= 5 && notte) return [`Nel buio la paura gli stringe la gola${sua ? `; a volte, in momenti così, gli viene da fischiettare piano la sua cantilena («${sua.txt}») per farsi coraggio` : ': c\'è chi in questi momenti fischietta o canticchia per farsi coraggio'}.`, 3];
    if ((u.valenza || 0) >= 2.5 && (e.paura || 0) < 4 && (this.m.tensione || 0) < 4) return [`È di buon umore: ${sua ? `gli viene spontaneo canticchiare la sua cantilena («${sua.txt}»)` : 'gli viene voglia di canticchiare, fischiettare o inventarsi una melodia'} mentre fa le sue cose.`, 2];
    if ((e.tristezza || 0) >= 6 && sua) return [`Triste, si ritrova a mormorare la sua cantilena («${sua.txt}»), più lenta del solito.`, 3];
    return ['', 0];
  }

  /* ---------- abituazione: ciò che non si nota più ---------- */
  // Un rumore costante, un odore, una vista, perfino un fastidio: dopo qualche ora i sensi smettono di segnalarli e lui non ci
  // fa più caso (le cose sgradevoli ci mettono di più). Ma quando qualcosa di costante cessa all'improvviso, se ne accorge
  // proprio in quel momento: il silenzio dopo la pioggia, il vuoto dove prima c'era qualcosa.
  abituazione(w = {}, ora = Date.now()) {
    const A = this.m.sfondo || (this.m.sfondo = {}), luogo = w.luogo || this.luogoAttuale || '';
    const frasi = String(w.sensazioni || '').split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(x => x.length > 6 && x.length < 220);
    const ora_k = new Set(frasi.map(x => x.slice(0, 60)));
    for (const f of frasi) { const k = f.slice(0, 60), x = A[k]; if (x && ora - x.ultimo < 2 * 36e5) { x.ultimo = ora; x.volte++; x.luogo = luogo; } else A[k] = { txt: f, da: ora, ultimo: ora, volte: 1, luogo }; }
    const sgrad = t => /fredd|gel|piov|bagn|puzz|dolor|rumor|vent|fum|buio/i.test(t), abituato = x => x.volte >= 3 && x.ultimo - x.da >= (sgrad(x.txt) ? 6 : 3) * 36e5;
    const cessati = [];
    for (const [k, x] of Object.entries(A)) {
      if (ora_k.has(k)) continue;
      if (abituato(x) && x.luogo === luogo && ora - x.ultimo < 2 * 36e5 && !x.notato) { x.notato = true; cessati.push(x.txt); }
      if (ora - x.ultimo > 12 * 36e5) delete A[k];
    }
    const sfondo = frasi.filter(f => { const x = A[f.slice(0, 60)]; return f.length > 14 && x && abituato(x); });
    const ks = Object.keys(A); if (ks.length > 40) ks.sort((a, b) => A[a].ultimo - A[b].ultimo).slice(0, ks.length - 40).forEach(k => delete A[k]);
    if (cessati.length) return [`All'improvviso si accorge che qualcosa che c'era da ore non c'è più (${cessati.slice(0, 2).map(x => '«' + x.replace(/\.$/, '') + '»').join(', ')}): non ci faceva più caso, ma ora la differenza lo colpisce.`, 4.5];
    if (sfondo.length) return [`Ormai non ci fa più caso, è diventato lo sfondo: ${sfondo.slice(0, 3).map(x => '«' + x.replace(/\.$/, '') + '»').join(', ')}. Lo nota solo se ci pensa.`, 2];
    return ['', 0];
  }

  /* ---------- previsioni sui tempi (fallacia della pianificazione) ---------- */
  // Quando comincia qualcosa di lungo si fa un'idea di quanto ci vorrà, e come quasi tutti è ottimista: immagina il caso
  // migliore e dimentica gli intoppi. Se il tempo passa e non ha finito si sente in ritardo e si spazientisce; finendo
  // confronta stima e realtà, e col tempo impara (un po') a mettere in conto un margine.
  pianifica(d, ora = Date.now()) {
    const P = this.m.piani || (this.m.piani = { aperti: [], scarti: [] }), rad = x => String(x).toLowerCase().split(/[^a-zà-ù]+/).filter(w => w.length > 3).map(w => w.slice(0, 5));
    const i = d.inizia, ore = +(i?.stima_ore);
    if (i?.cosa && ore > 0) { P.aperti = P.aperti.filter(x => x.cosa !== i.cosa); P.aperti.push({ cosa: str(i.cosa, 80), stima: Math.min(ore, 2000), t: ora }); if (P.aperti.length > 6) P.aperti.shift(); }
    const fatto = d.completato || d.portato_a_termine || d.fatto_finalmente; if (!fatto) return;
    const F = rad(fatto), j = P.aperti.findIndex(x => { const A = rad(x.cosa), c = A.filter(w => F.includes(w)).length; return c >= 2 || (c >= 1 && Math.min(A.length, F.length) <= 2); });
    if (j < 0) return;
    const x = P.aperti.splice(j, 1)[0], reali = Math.max(.1, (ora - x.t) / 36e5), r = reali / x.stima;
    P.scarti.push(+Math.log2(r).toFixed(2)); if (P.scarti.length > 10) P.scarti.shift();
    const fmt = h => h < 1.5 ? 'un\'ora' : h < 36 ? `${Math.round(h)} ore` : `${Math.round(h / 24)} giorni`;
    if (r > 1.5) this.ricorda(`Ho finito: ${x.cosa}. Pensavo di metterci ${fmt(x.stima)}, invece ci ho messo ${fmt(reali)}. Va sempre così.`, 4, 'stanchezza', this.luogoAttuale || '', ora);
    else if (r < .8) this.ricorda(`Ho finito ${x.cosa} prima del previsto. Che soddisfazione.`, 4, 'soddisfazione', this.luogoAttuale || '', ora);
  }
  tempiPrevisti(ora = Date.now()) {
    const P = this.m.piani; if (!P) return ['', 0];
    const fmt = h => h < 1.5 ? 'un\'ora' : h < 36 ? `${Math.round(h)} ore` : `${Math.round(h / 24)} giorni`;
    const ritardo = P.aperti.map(x => ({ ...x, r: (ora - x.t) / 36e5 / x.stima })).filter(x => x.r > 1.3).sort((a, b) => b.r - a.r)[0];
    const sc = P.scarti || [], media = sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : 0;
    const imparato = sc.length >= 3 && media > .5 ? ` Ormai lo sa: le cose gli richiedono sempre più del previsto (circa ${media > 1.2 ? 'il triplo' : 'il doppio'}), e quando fa una stima comincia a mettere in conto un margine.` : '';
    if (ritardo) return [`Pensava che ${ritardo.cosa} gli avrebbe preso ${fmt(ritardo.stima)}, invece è già passato ${ritardo.r > 2.5 ? 'molto più tempo' : 'più tempo'} e non ha finito: si sente in ritardo, un po' scoraggiato, e si chiede dove ha sbagliato i conti.${imparato}`, ritardo.r > 2.5 ? 4.5 : 3.5];
    return imparato ? [imparato.trim(), 1.5] : ['', 0];
  }

  /* ---------- autostima ---------- */
  // Un'idea di quanto vale, costruita lentamente: riuscite, fallimenti, figuracce, il modo in cui si parla dentro, ciò che
  // gli altri gli dicono. Ha una base di carattere e torna lentamente verso di essa. Chi si stima poco non crede ai
  // complimenti («lo dice per gentilezza») e una critica lo affonda; chi si stima abbastanza accoglie entrambi.
  stima() {
    if (!this.m.stima) { const t = JSON.stringify(this.s.pers || {}).toLowerCase(); const b = 5 + (/sicur|fiducios|ottimist|deciso|orgoglios/.test(t) ? 1.2 : 0) - (/insicur|timid|fragil|perfezion|ansios/.test(t) ? 1.2 : 0); this.m.stima = { base: b, valore: b, t: 0, ultima: null }; }
    return this.m.stima;
  }
  autostima(ora = Date.now()) {
    const S = this.stima(), v = this.voce ? this.voce() : { gentile: 3, critica: 3 };
    if (S.t) { const g = (ora - S.t) / 864e5; S.valore += (S.base - S.valore) * Math.min(1, g * .08); } S.t = ora;
    return clamp(S.valore + (v.gentile - v.critica) * .2 - (this.impotenza ? this.impotenza(ora) * .15 : 0), 0, 10);
  }
  stimaDiSe(d, ora = Date.now()) {
    const S = this.stima(), a = this.autostima(ora), sp = q => { S.valore = clamp(S.valore + q, 0, 10); };
    if (/meglio/i.test(d.esito || '') || /riusc/i.test(d.tentativo?.esito || '')) sp(.08);
    if (/fallit/i.test(d.tentativo?.esito || '') && /s[eé] stess/i.test(d.tentativo?.dipeso || '')) sp(-.12);
    if (d.figuraccia) sp(-.2);
    if (d.complimento) {
      const c = str(d.complimento, 120);
      if (a < 4) { sp(.08); S.ultima = { tipo: 'complimento', txt: c, t: ora, respinto: true }; this.ricorda(`Mi hanno detto una cosa bella (${c}). Non ci credo davvero: lo avranno detto per gentilezza.`, 4, 'imbarazzo', this.luogoAttuale || '', ora); }
      else { sp(a > 7 ? .15 : .3); S.ultima = { tipo: 'complimento', txt: c, t: ora }; this.ricorda(`Mi hanno detto: ${c}. Mi ha scaldato dentro.`, 5, 'gioia', this.luogoAttuale || '', ora); if (this.scossa) this.scossa('dopamina', 8); }
    }
    if (d.critica_ricevuta) {
      const c = str(d.critica_ricevuta, 120);
      if (a < 4) { sp(-.5); S.ultima = { tipo: 'critica', txt: c, t: ora, affondato: true }; this.ricorda(`Mi hanno criticato (${c}). Hanno ragione, sbaglio sempre tutto.`, 6, 'vergogna', this.luogoAttuale || '', ora); if (this.scossa) this.scossa('cortisolo', 10); }
      else { sp(-.15); S.ultima = { tipo: 'critica', txt: c, t: ora }; this.ricorda(`Mi hanno criticato: ${c}. Brucia un po', ma forse c'è del vero; ci penserò.`, 4, 'fastidio', this.luogoAttuale || '', ora); }
    }
  }
  stimaPercepita(ora = Date.now()) {
    if (!this.m.stima && !this.m.episodi?.length) return ['', 0];
    const a = this.autostima(ora), S = this.stima(), u = S.ultima && ora - S.ultima.t < 864e5 ? S.ultima : null;
    if (u?.respinto) return [`Qualcuno gli ha detto una cosa bella (${u.txt}), ma non riesce a crederci: ci ripensa e trova mille ragioni per cui non è vero.`, 4];
    if (u?.affondato) return [`Quella critica (${u.txt}) gli rimbomba dentro: la sente come la conferma di ciò che teme di essere.`, 5];
    if (a < 3) return ['Si stima poco: dà per scontato di valere meno degli altri, si scusa spesso, non osa chiedere né proporre, e minimizza ciò che fa bene.', 4];
    if (a > 7.5) return ['Si sente a posto con sé stesso: osa, chiede ciò che gli serve e sopporta gli errori senza crollare.', 1.5];
    return ['', 0];
  }

  /* ---------- la scoperta della morte e il senso della fine ---------- */
  // Chi nasce senza sapere nulla non sa nemmeno di poter morire. Lo scopre vedendo qualcosa morire o sentendo il proprio
  // corpo cedere: è uno shock, poi un pensiero che torna (soprattutto di notte o quando sta male). Come succede alle persone,
  // il pensiero della fine lo spinge a stringersi a ciò che conta: i legami, ciò che costruisce, ciò che lascerà.
  sfiora(cosa, ora = Date.now(), corpo = false) {
    const F = this.m.fine || (this.m.fine = { incontri: 0, t: 0, cosa: '', scoperta: 0 });
    if (ora - F.t < (corpo ? 12 : 1) * 36e5) return;
    const prima = !F.scoperta; F.incontri++; F.t = ora; F.cosa = str(cosa, 120); if (prima) F.scoperta = ora;
    if (this.scossa) { this.scossa('cortisolo', prima ? 25 : 12); this.scossa('adrenalina', corpo ? 10 : 20); }
    this.ricorda(prima ? `Ho capito che si può smettere di esistere (${F.cosa}). Anche io, un giorno. Non lo sapevo.` : `Ho sentito di nuovo la fine vicina: ${F.cosa}.`, prima ? 9 : 6, 'paura', this.luogoAttuale || '', ora);
  }
  finitudine(d, ora = Date.now()) {
    if (d.vicino_alla_fine) this.sfiora(str(d.vicino_alla_fine, 120), ora);
    if (d.cosa_lasciare) { const F = this.m.fine || (this.m.fine = { incontri: 0, t: 0, cosa: '', scoperta: 0 }); F.lascito = str(d.cosa_lasciare, 120); this.ricorda(`Se un giorno non ci sarò più, vorrei che restasse questo: ${F.lascito}.`, 6, 'tenerezza', this.luogoAttuale || '', ora); }
  }
  pensieroDellaFine(ora = Date.now()) {
    const F = this.m.fine; if (!F || !F.scoperta) return ['', 0];
    const ore = (ora - F.t) / 36e5, h = new Date(ora).getHours(), notte = h >= 22 || h < 5, n = this.s.corpo;
    if (ore < 6) return [`È ancora scosso: ha appena sentito quanto la vita sia fragile (${F.cosa}). Il pensiero che anche lui possa finire lo gela; e insieme le cose a cui tiene gli sembrano all'improvviso preziosissime.`, ore < 2 ? 7 : 5.5];
    if (ore < 72 && (notte || n.salute < 50)) return [`Gli torna il pensiero della fine, quello che ha scoperto: un giorno smetterà di esserci. Lo scaccia, o si stringe a ciò che ama${F.lascito ? `, a ciò che vorrebbe lasciare (${F.lascito})` : ''}.`, 4];
    if (notte && (this.s.emozioni?.tristezza || 0) >= 5) return [`Nelle notti tristi lo sfiora l'idea che tutto finisce, anche lui. Non lo spaventa più come la prima volta, ma gli fa chiedere cosa conta davvero.`, 3];
    return ['', 0];
  }

  /* ---------- dare un nome a ciò che si prova ---------- */
  // Chi nasce senza sapere nulla non sa nemmeno cosa sta provando: le prime volte un'emozione forte è solo un subbuglio
  // nel corpo (un peso sul petto, il viso che brucia) che lo confonde e lo spaventa di più. Provandola e ripensandoci,
  // impara a riconoscerla e a darle un nome; e un'emozione riconosciuta («è nostalgia, passerà») si regge meglio.
  static CORPO_EMO = { paura: 'il cuore che batte forte e lo stomaco chiuso', tristezza: 'un peso sul petto e la gola stretta', gioia: 'una leggerezza nel petto e la voglia di muoversi', rabbia: 'il viso caldo e le mascelle serrate', curiosita: 'un formicolio impaziente, gli occhi che non stanno fermi', solitudine: 'un vuoto freddo in mezzo al petto', speranza: 'qualcosa che si solleva dentro, timido', tenerezza: 'un calore morbido che si allarga nel petto', vergogna: 'il viso che brucia e la voglia di sparire', meraviglia: 'un brivido sulla pelle e il fiato sospeso' };
  notaEmozioni(d, ora = Date.now()) {
    const L = this.m.lessico || (this.m.lessico = {}), e = this.s.emozioni || {};
    for (const [k, v] of Object.entries(e)) if (v >= 4) { const x = L[k] || (L[k] = { volte: 0, nome: '' }); x.volte++; x.t = ora; }
    if (d.capisce_cosa_prova) {
      const t = str(d.capisce_cosa_prova, 120), k = Object.keys(e).sort((a, b) => e[b] - e[a])[0];
      if (k) { const x = L[k] || (L[k] = { volte: 1 }); if (!x.nome) this.ricorda(`Ho capito cos'era quella cosa che sentivo: ${t}. Darle un nome l'ha resa meno spaventosa.`, 5, 'sollievo', this.luogoAttuale || '', ora); x.nome = t; }
      this.m.tensione = clamp((this.m.tensione || 0) - .8, 0, 10);
    }
  }
  consapevolezzaEmotiva(ora = Date.now()) {
    const e = this.s.emozioni || {}, L = this.m.lessico || {}, forti = Object.entries(e).filter(([, v]) => v >= 6).sort((a, b) => b[1] - a[1]);
    if (!forti.length) return ['', 0];
    const opposte = [['gioia', 'tristezza'], ['speranza', 'paura'], ['tenerezza', 'rabbia']].find(([a, b]) => (e[a] || 0) >= 5 && (e[b] || 0) >= 5);
    if (opposte && (L[opposte[0]]?.volte || 0) + (L[opposte[1]]?.volte || 0) < 12) return [`Prova due cose opposte nello stesso momento (${opposte[0]} e ${opposte[1]}) e non capisce come sia possibile: si sente confuso, quasi diviso in due.`, 5];
    const [k] = forti[0], x = L[k] || { volte: 0 }, corpo = Umano.CORPO_EMO[k];
    if (!x.nome && x.volte < 4) return [`Sente ${corpo || 'un subbuglio dentro che non sa spiegare'}, ma non sa ancora dire cosa sia: è una sensazione nuova, che lo confonde${x.volte < 2 ? ' e un po\' lo spaventa' : ''}. Potrebbe cercare di capirla, o di darle un nome.`, 5];
    if (x.nome || x.volte >= 10) { this.m.tensione = clamp((this.m.tensione || 0) - .05, 0, 10); return [`Riconosce ciò che prova: ${x.nome || k}. L'ha già sentito altre volte, sa che è passato; saperlo non lo fa sparire, ma lo rende più sopportabile.`, 2.5]; }
    return ['', 0];
  }

  /* ---------- ruggine e ripresa delle abilità ---------- */
  // Ciò che non si pratica si arrugginisce: dopo qualche giorno senza usarla un'abilità cala piano (mai sotto una parte di
  // quanto si era raggiunto: il corpo non dimentica del tutto). Ripresa in mano, torna molto più in fretta di quanto ci
  // era voluto la prima volta, e lui lo sente: le prime volte è goffo e un po' frustrato, poi «le mani si ricordano».
  pratica(abilita, quanto, ora = Date.now()) {
    const P = this.m.pratica || (this.m.pratica = {}), a = this.m.abilita, v = a[abilita] || 0;
    const p = P[abilita] || (P[abilita] = { t: ora, picco: v, ripresa: 0 });
    const fermo = (ora - p.t) / 864e5;
    if (v < p.picco - .8) { // sta riprendendo qualcosa che sapeva fare
      if (fermo >= 2) { p.ripresa = ora; this.ricorda(`Dopo tanto tempo ci ho riprovato (${abilita}): ero arrugginito, le mani non erano più quelle di prima.`, 3, 'frustrazione', this.luogoAttuale || '', ora); }
      quanto *= 2.5;
    }
    p.t = ora; p.picco = Math.max(p.picco, v + quanto);
    if (p.ripresa && v + quanto >= p.picco - .3 && v < p.picco - .3) this.ricorda(`Le mani si sono ricordate (${abilita}): mi riesce di nuovo come prima.`, 4, 'sollievo', this.luogoAttuale || '', ora);
    return quanto;
  }
  arrugginisci(ora = Date.now()) {
    const P = this.m.pratica, a = this.m.abilita; if (!P) return;
    for (const [k, p] of Object.entries(P)) {
      const giorni = (ora - p.t) / 864e5, base = p.picco * .55; if (giorni < 3 || !(a[k] > base)) continue;
      const atteso = Math.max(base, p.picco - (giorni - 3) * .25);
      if (atteso < a[k]) a[k] = +atteso.toFixed(2);
    }
  }
  ruggine(ora = Date.now()) {
    const P = this.m.pratica || {}, a = this.m.abilita, out = [];
    for (const [k, p] of Object.entries(P)) {
      const v = a[k] || 0;
      if (p.ripresa && ora - p.ripresa < 864e5 && v < p.picco - .3) out.push([`Sta riprendendo ${k} dopo una lunga pausa: è più goffo di come ricordava, e la cosa lo irrita un po', ma sente che sta tornando.`, 4]);
      else if (p.picco >= 3 && v < p.picco - 1) out.push([`È da tanto che non si dedica a ${k}: sa che ne era capace, ma ha il dubbio di essersi arrugginito.`, 2.5]);
    }
    return out.sort((x, y) => y[1] - x[1])[0] || ['', 0];
  }

  /* ---------- prendere sonno e risvegli notturni ---------- */
  // Il sonno non arriva a comando: preoccupazioni, stress, uno spavento, il dolore, il freddo o una giornata troppo eccitante
  // lo tengono sveglio a rigirarsi; più si sforza di dormire, meno ci riesce. Nel cuore della notte (verso le 3) un risveglio
  // apre la porta ai pensieri cupi, che a quell'ora sembrano enormi e al mattino si ridimensionano.
  agitazioneNotturna(ora = Date.now()) {
    const C = this.m.chimica || {}, n = this.s.corpo;
    return (this.pesoPreoccupazioni ? this.pesoPreoccupazioni() / 3 : 0) + Math.max(0, (C.cortisolo ?? 35) - 50) / 8 + Math.max(0, (C.adrenalina ?? 12) - 25) / 8
      + (this.livelloAllerta ? this.livelloAllerta(ora) / 2 : 0) + (this.dolorePercepito ? this.dolorePercepito(ora) / 3 : 0) + (n.calore < 25 ? 1.5 : 0) + (n.fame < 20 ? 1 : 0) + Math.max(0, (C.dopamina ?? 50) - 70) / 10;
  }
  sonnoDifficile(ora = Date.now()) {
    const h = new Date(ora).getHours(), r = this.s.ritmo || {}, notte = h >= 22 || h < 5, ag = this.agitazioneNotturna(ora);
    if (!notte || r.dormiva) return ['', 0];
    const ris = this.m.risveglio && ora - this.m.risveglio < 90 * 6e4 && h >= 1 && h < 5;
    if (ris) return [`Si è svegliato nel cuore della notte e i pensieri hanno cominciato a correre: a quest'ora ogni problema sembra enorme e senza uscita${ag >= 4 ? ', il cuore batte, non riesce a riaddormentarsi' : ''}. Sa, da qualche parte, che al mattino sembrerà tutto più piccolo.`, 6];
    if (ag >= 4) return [`Vorrebbe dormire ma il sonno non arriva: si rigira, cambia posizione, ascolta ogni rumore, la mente non si spegne${ag >= 7 ? '; più si sforza di dormire, più è sveglio' : ''}.`, 5.5];
    return ['', 0];
  }

  /* ---------- bugie e segreti ---------- */
  // Anche le persone oneste mentono: per non ferire, per non sembrare deboli, per evitare una predica, per orgoglio.
  // Una bugia va ricordata e difesa: davanti a chi l'ha ricevuta si sta più attenti, si teme di essere scoperti,
  // a volte se ne aggiungono altre per coprirla. Pesa di più se va contro i propri valori. Confessare costa, ma libera.
  mente_(d, ora = Date.now()) {
    const B = this.m.bugie || (this.m.bugie = []);
    if (d.bugia && d.bugia.cosa) {
      const a = str(d.bugia.a || this._comp || 'qualcuno', 40), pe = JSON.stringify(this.s.pers || {}), onesto = /onest|sincer|leal|integr/i.test(pe) || (this.m.valori || []).some(v => /onest|verità|sincer/i.test(v.txt || ''));
      const legata = B.find(x => !x.confessata && x.a === a && ora - x.t < 2 * 864e5);
      B.push({ a, cosa: str(d.bugia.cosa, 120), perche: str(d.bugia.perche || '', 80), t: ora, peso: (onesto ? 4 : 2) + (legata ? 1.5 : 0), confessata: false }); if (B.length > 8) B.shift();
      if (legata) this.ricorda(`Ho detto un'altra bugia per coprire la prima. Si sta complicando.`, 4, 'vergogna', this.luogoAttuale || '', ora);
      if (this.scossa) this.scossa('cortisolo', onesto ? 6 : 3);
    }
    if (d.confessa) { const L = B.filter(x => !x.confessata); if (L.length) { L.forEach(x => x.confessata = true); this.ricorda(`Ho confessato la verità: «${L[L.length - 1].cosa}». Avevo paura, ma mi sono tolto un peso.`, 6, 'sollievo', this.luogoAttuale || '', ora); this.m.tensione = clamp((this.m.tensione || 0) - 1.5, 0, 10); if (this.scossa) this.scossa('cortisolo', -8); } }
    if (d.bugia_scoperta) { const x = B.filter(y => !y.confessata).pop(); if (x) { x.confessata = true; this.ricorda(`Mi hanno scoperto: ${x.cosa}. Che vergogna.`, 6, 'vergogna', this.luogoAttuale || '', ora); if (this.m.rapporto) this.m.rapporto.fiducia = Math.max(0, (this.m.rapporto.fiducia || 0) - .5); } }
  }
  static a(x) { x = String(x || ''); return /^lo /i.test(x) ? 'allo ' + x.slice(3) : /^il /i.test(x) ? 'al ' + x.slice(3) : /^la /i.test(x) ? 'alla ' + x.slice(3) : /^l[’']/i.test(x) ? 'all’' + x.slice(2) : /^gli /i.test(x) ? 'agli ' + x.slice(4) : 'a ' + x; }
  segreti(w = {}, ora = Date.now()) {
    const L = (this.m.bugie || []).filter(x => !x.confessata && ora - x.t < 7 * 864e5); if (!L.length) return ['', 0];
    const peso = L.reduce((a, x) => a + x.peso * Math.pow(.5, (ora - x.t) / (3 * 864e5)), 0), x = L[L.length - 1];
    const davanti = w.compagnoPresente && String(w.compagno || this._comp || '').toLowerCase().includes(String(x.a).toLowerCase().split(' ').pop());
    if (peso < 1.5) return ['', 0];
    return [`Si porta dietro una bugia (${Umano.a(x.a)}: ${x.cosa}${x.perche ? `, per ${x.perche}` : ''})${L.length > 1 ? ' e non è l\'unica' : ''}. ${davanti ? 'Davanti a lui sta attento a cosa dice, evita certi argomenti, teme di contraddirsi.' : 'Ogni tanto ci ripensa.'} ${peso >= 4 ? 'Gli pesa: una parte di lui vorrebbe dire la verità.' : ''}`.trim(), davanti ? 5 : peso >= 4 ? 4 : 2.5];
  }

  /* ---------- gesti nervosi e linguaggio del corpo involontario ---------- */
  // Il corpo tradisce ciò che la mente tace: con l'ansia, la noia o il disagio tornano i gesti nervosi (tormentarsi le mani,
  // grattarsi, tamburellare, mordersi il labbro), senza accorgersene. Da calmo spariscono. Un gesto ripetuto spesso nei momenti
  // tesi diventa un suo tic, riconoscibile; chi lo conosce lo legge come un segnale.
  gestoNervoso(d, ora = Date.now()) {
    if (!d.gesto_nervoso) return;
    const T = this.m.tic || (this.m.tic = {}), k = str(d.gesto_nervoso, 60).toLowerCase();
    const g = T[k] || (T[k] = { volte: 0, t: ora }); g.volte++; g.t = ora;
    const ks = Object.keys(T); if (ks.length > 8) { ks.sort((a, b) => T[a].volte - T[b].volte); delete T[ks[0]]; }
  }
  corpoTradisce(ora = Date.now()) {
    const C = this.m.chimica || {}, ten = (this.m.tensione || 0) + Math.max(0, (C.cortisolo ?? 35) - 45) / 6 + (this.livelloAllerta ? this.livelloAllerta(ora) / 2 : 0) + ((this.m.noia || 0) >= 7 ? 1.5 : 0);
    if (ten < 4) return ['', 0];
    const T = Object.entries(this.m.tic || {}).sort((a, b) => b[1].volte - a[1].volte), suoi = T.filter(([, x]) => x.volte >= 3).map(([k]) => k);
    const innati = String((this.s.pers || {}).gesti_nervosi || (this.s.pers || {}).abitudini || '').trim();
    const quali = suoi.length ? suoi.slice(0, 2).join(', ') : innati ? innati : 'si tocca il viso, si tormenta le mani, non sta fermo';
    return [`Il corpo tradisce la sua tensione senza che se ne accorga: ${quali}${ten >= 7 ? ', in continuazione, e la voce gli si fa un po\' più stretta' : ''}.${suoi.length ? ' È ormai un suo tic.' : ''}`, ten >= 7 ? 3.5 : 2.5];
  }

  /* ---------- gusti personali ---------- */
  // Le preferenze nascono dall'esperienza: ciò che si incontra spesso e senza danno finisce per piacere (familiarità),
  // ciò che ha dato piacere vero diventa «la mia cosa preferita», ciò che ha deluso o disturbato diventa insopportabile.
  // I gusti fanno parte di chi si è: si difendono, si cercano quando si è giù, si notano subito.
  gusta(d, ora = Date.now()) {
    const G = this.m.gusti || (this.m.gusti = {});
    if (d.gusto && d.gusto.cosa) {
      const k = str(d.gusto.cosa, 50).toLowerCase(), g = G[k] || (G[k] = { v: 0, volte: 0, t: ora }), q = String(d.gusto.giudizio || '');
      const dv = /non mi piace|odi|schif|insopport|fastidi|disgust|detest/i.test(q) ? -2 : /adoro|preferit|amo|delizi|meravigl/i.test(q) ? 2.5 : /piace|buon|bell|gradevol/i.test(q) ? 1.2 : .4; // anche il solo incontrarlo avvicina un po'
      const prima = g.v; g.v = clamp(g.v + dv, -10, 10); g.volte++; g.t = ora;
      if (prima < 6 && g.v >= 6) this.ricorda(`Ormai ${k} è una delle cose che amo di più.`, 5, 'gioia', this.luogoAttuale || '', ora);
      if (prima > -6 && g.v <= -6) this.ricorda(`Non sopporto ${k}.`, 4, 'fastidio', this.luogoAttuale || '', ora);
      const ks = Object.keys(G); if (ks.length > 30) { ks.sort((a, b) => Math.abs(G[a].v) - Math.abs(G[b].v)); delete G[ks[0]]; }
    }
  }
  gusti_(ora = Date.now()) {
    const G = Object.entries(this.m.gusti || {}); if (!G.length) return ['', 0];
    const ama = G.filter(([, x]) => x.v >= 4).sort((a, b) => b[1].v - a[1].v).slice(0, 3).map(([k]) => k), odia = G.filter(([, x]) => x.v <= -4).sort((a, b) => a[1].v - b[1].v).slice(0, 2).map(([k]) => k);
    if (!ama.length && !odia.length) return ['', 0];
    const giu = this.negativita() >= 12;
    return [`Ha i suoi gusti${ama.length ? `: ${ama.length === 1 ? 'gli piace' : 'gli piacciono'} ${ama.join(', ')}` : ''}${odia.length ? `${ama.length ? '; ' : ': '}non sopporta ${odia.join(', ')}` : ''}.${giu && ama.length ? ` Ora che è giù, cerca istintivamente ${ama[0]}: lo consolerebbe.` : ''}`, giu && ama.length ? 3.5 : 1.5];
  }

  /* ---------- autonomia e reattanza ---------- */
  // Le persone hanno bisogno di sentire che le scelte sono loro. Un consiglio dato con garbo, da chi si stima, si accoglie;
  // un ordine, un'insistenza o un «devi» fanno scattare la voglia di fare il contrario, anche contro il proprio interesse.
  // Più si è orgogliosi o feriti, più forte è la reazione; seguire un consiglio che poi si rivela buono aumenta la fiducia.
  consigliato(d, ora = Date.now()) {
    const A = this.m.autonomia || (this.m.autonomia = { pressione: 0, t: 0, da: '', cosa: '', seguiti: 0, rifiutati: 0 }), r = this.m.rapporto || {};
    if (d.consiglio_ricevuto && d.consiglio_ricevuto.cosa) {
      const imposto = /impost|ordin|insist|dev|prediche|comand|brusc/i.test(d.consiglio_ricevuto.tono || '');
      const pe = JSON.stringify(this.s.pers || {}), orgoglio = /orgogli|testard|indipendent|ribell|ostinat/i.test(pe) ? 1.5 : 0;
      A.pressione = clamp((imposto ? 4 : 1.2) + orgoglio - (+r.fiducia || 2) * .25 + (this.livelloFrustrazione ? this.livelloFrustrazione(ora) / 3 : 0), 0, 10);
      A.t = ora; A.deciso = false; A.da = str(d.consiglio_ricevuto.da || this._comp || 'qualcuno', 40); A.cosa = str(d.consiglio_ricevuto.cosa, 100);
    }
    if (d.consiglio_seguito === true || d.consiglio_seguito === 'true') { A.seguiti++; A.pressione *= .3; A.deciso = true; }
    else if (d.consiglio_seguito === false || d.consiglio_seguito === 'false') { A.rifiutati++; A.pressione *= .5; A.deciso = true; if (A.cosa) this.ricorda(`Mi hanno detto di ${A.cosa}, ma ho voluto fare a modo mio.`, 4, 'orgoglio', this.luogoAttuale || '', ora); }
  }
  reattanza(ora = Date.now()) {
    const A = this.m.autonomia || {}; if (!A.cosa || A.deciso || ora - A.t > 6 * 36e5) return ['', 0];
    const p = A.pressione * Math.pow(.5, (ora - A.t) / (2 * 36e5)), da = A.da ? Umano.di(A.da) : 'di qualcuno';
    if (p >= 4) return [`Si sente spinto, quasi comandato (il consiglio ${da}: ${A.cosa}): una parte di lui si irrigidisce e ha voglia di fare il contrario solo per sentirsi libero, anche se magari il consiglio è buono.`, 5];
    if (p >= 1) return [`Gli è stato suggerito di ${A.cosa}: ci pensa, lo soppesa${A.seguiti > A.rifiutati ? ' (finora i consigli ricevuti si sono rivelati utili)' : ''}, ma vuole sentire che la decisione è sua.`, 3];
    return ['', 0];
  }

  /* ---------- prime impressioni ed effetto alone ---------- */
  // Davanti a un essere, un luogo o una cosa nuova si forma in un attimo un giudizio di pancia, che poi colora tutto:
  // ciò che conferma la prima impressione si nota e si ricorda, ciò che la smentisce si scusa o si ignora,
  // finché le smentite si accumulano e il giudizio, di colpo, si ribalta («mi sbagliavo su di te»).
  impressiona(d, ora = Date.now()) {
    const I = this.m.impressioni || (this.m.impressioni = {}), val = g => /buon|gentil|amic|bell|sicur|piacev|simpatic|fidat|caldo|dolce/i.test(g) ? 1 : /cattiv|ostil|pericol|brutt|minacc|strano|infid|antipatic|cupo|freddo/i.test(g) ? -1 : 0;
    if (d.prima_impressione && d.prima_impressione.chi && !I[d.prima_impressione.chi.toLowerCase()]) {
      const k = str(d.prima_impressione.chi, 40).toLowerCase(), g = str(d.prima_impressione.giudizio || '', 80);
      I[k] = { giudizio: g, val: val(g), smentite: 0, conferme: 0, t: ora }; const ks = Object.keys(I); if (ks.length > 15) delete I[ks[0]];
    }
    if (d.su_qualcuno && d.su_qualcuno.chi) {
      const k = Object.keys(I).find(x => String(d.su_qualcuno.chi).toLowerCase().includes(x.split(' ').pop()) || x.includes(String(d.su_qualcuno.chi).toLowerCase().split(' ').pop())); if (!k) return;
      const x = I[k], v = val(d.su_qualcuno.fatto || '');
      if (v && v === x.val) x.conferme++; else if (v && v === -x.val) {
        x.smentite += .6; // le smentite pesano meno delle conferme
        if (x.smentite >= 2 + x.conferme * .3) { const prima = x.giudizio; x.val = v; x.giudizio = v > 0 ? 'meglio di quanto pensassi' : 'non quello che sembrava'; x.smentite = 0; x.conferme = 0; this.ricorda(`Mi sbagliavo ${Umano.su(k)}: all'inizio mi era sembrato ${prima}, invece è ${x.giudizio}.`, 6, 'sorpresa', this.luogoAttuale || '', ora); }
      }
    }
  }
  static su(x) { x = String(x || ''); return /^lo /i.test(x) ? 'sullo ' + x.slice(3) : /^il /i.test(x) ? 'sul ' + x.slice(3) : /^la /i.test(x) ? 'sulla ' + x.slice(3) : /^l[’']/i.test(x) ? 'sull’' + x.slice(2) : /^gli /i.test(x) ? 'sugli ' + x.slice(4) : /^i /i.test(x) ? 'sui ' + x.slice(2) : /^le /i.test(x) ? 'sulle ' + x.slice(3) : 'su ' + x; }
  impressioni_(w = {}, ora = Date.now()) {
    const I = this.m.impressioni || {}, ks = Object.keys(I); if (!ks.length) return ['', 0];
    const presenti = ks.filter(k => String(w.sensazioni || '').toLowerCase().includes(k.split(' ').pop()) || (w.compagnoPresente && String(w.compagno || '').toLowerCase().includes(k.split(' ').pop())));
    const k = presenti[0] || (ora - I[ks[ks.length - 1]].t < 864e5 ? ks[ks.length - 1] : ''); if (!k) return ['', 0];
    const x = I[k];
    return [`La sua idea ${Umano.su(k)} è colorata dalla prima impressione (${x.giudizio}): ${x.val > 0 ? 'tende a scusarne i difetti e a notare ciò che lo conferma' : x.val < 0 ? 'nota soprattutto ciò che gli dà ragione e diffida anche dei gesti gentili' : 'non ha ancora deciso cosa pensarne'}${x.smentite >= 1 ? ', anche se qualcosa comincia a non tornargli' : ''}.`, presenti.length ? 3.5 : 2];
  }

  /* ---------- forma fisica: allenamento e indolenzimento ---------- */
  // Il corpo si adatta: la fatica ripetuta, giorno dopo giorno, lo rende più resistente (gli stessi lavori stancano meno);
  // uno sforzo insolito per lui lascia i muscoli indolenziti il giorno dopo; settimane senza sforzi lo fanno tornare fiacco.
  allenamento() { return ((this.m.forma || {}).allenamento ?? 2); }
  affatica(minuti, lavora, ora = Date.now()) {
    const F = this.m.forma || (this.m.forma = { allenamento: 2, sforzo: 0, giorno: '', indolenzito: 0, tInd: 0, ultimoSforzo: 0 });
    const g = new Date(ora).toDateString();
    if (F.giorno !== g) { // a cavallo della notte il corpo fa i conti con la giornata
      if (F.giorno) {
        const soglia = 90 + F.allenamento * 25; // minuti di fatica che regge senza conseguenze
        if (F.sforzo > soglia) { F.indolenzito = clamp((F.sforzo - soglia) / 40, 1, 8); F.tInd = ora; }
        if (F.sforzo >= 60) F.allenamento = clamp(F.allenamento + Math.min(.4, F.sforzo / 600), 0, 10);
        else if (ora - (F.ultimoSforzo || ora) > 3 * 864e5) F.allenamento = clamp(F.allenamento - .15, 0, 10);
      }
      F.giorno = g; F.sforzo = 0;
    }
    if (lavora) { F.sforzo += minuti; F.ultimoSforzo = ora; }
  }
  indolenzimento(ora = Date.now()) { const F = this.m.forma || {}; return F.indolenzito ? F.indolenzito * Math.pow(.5, (ora - F.tInd) / (30 * 36e5)) : 0; }
  formaFisica(ora = Date.now()) {
    const F = this.m.forma || {}, ind = this.indolenzimento(ora), a = F.allenamento ?? 2;
    if (ind >= 2) return [`Ha i muscoli indolenziti per lo sforzo di ieri: ogni movimento tira, si alza con una smorfia, ${ind >= 5 ? 'gli fa male quasi tutto e preferisce muoversi il meno possibile' : 'ma muovendosi un po\' si scioglie'}.`, ind >= 5 ? 5 : 3];
    if (a >= 6) return ['Il corpo si è fatto più forte e resistente: i lavori pesanti lo stancano meno di prima e ne è un po\' fiero.', 2];
    if (a <= 1) return ['Il corpo è fiacco, fuori allenamento: si affanna presto e gli sforzi lo sfiniscono.', 2.5];
    return ['', 0];
  }

  /* ---------- empatia e compassione ---------- */
  // Vedere un altro essere soffrire (un animale ferito, il compagno spaventato) tocca: si sente un'eco del suo dolore.
  // Se ci si sente capaci, l'eco diventa compassione e voglia di aiutare; se si è già allo stremo, diventa angoscia
  // e voglia di girarsi dall'altra parte. Aiutare fa bene anche a chi aiuta; troppa sofferenza vista di fila logora (affaticamento da compassione).
  compatisci(d, ora = Date.now()) {
    const C = this.m.compassione || (this.m.compassione = { visti: [], aiutati: [] });
    if (d.sofferenza_altrui && d.sofferenza_altrui.cosa) {
      C.visti = [...C.visti.filter(x => ora - x.t < 3 * 864e5), { chi: str(d.sofferenza_altrui.chi || 'qualcuno', 40), cosa: str(d.sofferenza_altrui.cosa, 100), t: ora, aiutato: false }].slice(-6);
      if (this.scossa) { this.scossa('cortisolo', 5); this.scossa('ossitocina', 4); }
    }
    if (d.aiuta_chi_soffre) {
      const v = C.visti.slice().reverse().find(x => !x.aiutato); if (v) v.aiutato = true;
      C.aiutati = [...C.aiutati, { txt: str(d.aiuta_chi_soffre, 100), t: ora }].slice(-6);
      this.ricorda(`Ho aiutato chi soffriva: ${str(d.aiuta_chi_soffre, 100)}. Mi ha fatto bene quanto a lui.`, 6, 'tenerezza', this.luogoAttuale || '', ora);
      if (this.scossa) { this.scossa('ossitocina', 12); this.scossa('dopamina', 8); this.scossa('serotonina', 3); }
      if (this.significato) this.significato({ da_senso: 'prendersi cura di chi soffre' }, ora);
    }
  }
  empatia(ora = Date.now()) {
    const C = this.m.compassione || {}, V = (C.visti || []).filter(x => ora - x.t < 864e5), ult = V[V.length - 1];
    if (!ult) return ['', 0];
    const pe = this.s.pers || {}, base = /empat|sensibil|gentil|premuros|tenero|altruist/i.test(JSON.stringify(pe)) ? 1 : /freddo|egoist|cinico|duro/i.test(JSON.stringify(pe)) ? -1 : 0;
    const stremo = this.negativita() >= 18 || this.s.corpo.energia < 20, logoro = V.length >= 4;
    if (ult.aiutato) return [`Ha aiutato ${ult.chi} (${ult.cosa}) e se ne sente ancora scaldato dentro.`, 2.5];
    if (logoro) return [`Ha visto soffrire troppo in poco tempo: comincia a sentirsi svuotato, quasi insensibile, e un po' si vergogna di non riuscire più a commuoversi.`, 4];
    if (stremo) return [`Vede ${ult.chi} soffrire (${ult.cosa}) e ne sente il dolore come un peso in più: è già allo stremo, vorrebbe aiutare ma gli viene da distogliere lo sguardo.`, 5];
    return [`Vede ${ult.chi} soffrire (${ult.cosa}) e ne sente un'eco dentro di sé${base > 0 ? ', forte' : base < 0 ? ', anche se cerca di non lasciarsi toccare' : ''}: ha voglia di fare qualcosa, di aiutare, di consolare.`, base > 0 ? 5.5 : 4.5];
  }

  /* ---------- resilienza e crescita dopo le difficoltà ---------- */
  // Ogni momento davvero nero superato lascia qualcosa: la prova che si può passare attraverso il dolore.
  // Col tempo si diventa più resilienti: le emozioni negative si attenuano prima, nei momenti duri torna in mente
  // «ce l'ho fatta altre volte», a volte si sente più forte, più profondo, più grato. Ma ogni crisi aperta pesa finché dura.
  resiste(ora = Date.now()) {
    const R = this.m.resilienza || (this.m.resilienza = { valore: 0, crisi: null, superate: [] }), neg = this.negativita();
    if (!R.crisi && neg >= 20) R.crisi = { t: ora, picco: neg, causa: (this.s.recenti || []).slice(-1)[0] || '' };
    else if (R.crisi) {
      R.crisi.picco = Math.max(R.crisi.picco, neg);
      if (neg <= 8 && ora - R.crisi.t > 3 * 36e5) {
        const durata = (ora - R.crisi.t) / 864e5; R.valore = clamp(R.valore + Math.min(2, .6 + R.crisi.picco / 25), 0, 10);
        R.superate = [...(R.superate || []), { t: ora, durata: +durata.toFixed(1) }].slice(-6); R.crisi = null;
        this.ricorda(`Ne sono uscito. Pensavo di non farcela, e invece eccomi qui${R.superate.length > 1 ? ', un\'altra volta' : ''}.`, 6, 'fierezza', this.luogoAttuale || '', ora);
        if (this.scossa) { this.scossa('serotonina', 4); this.scossa('dopamina', 8); }
      }
    }
  }
  resilienza_(ora = Date.now()) {
    const R = this.m.resilienza || {}, v = R.valore || 0, n = (R.superate || []).length;
    if (R.crisi) return n ? [`Sta attraversando un momento nero, ma una parte di lui ricorda che ne è già uscito ${n === 1 ? 'una volta' : n + ' volte'}: «passerà anche questa». ${v >= 4 ? 'Ci si aggrappa, e lo aiuta davvero.' : 'Ci crede a metà.'}`, 5] : ['', 0];
    if (v >= 5) return ['Ha superato momenti molto duri e ne porta il segno: è più saldo, non si spaventa più per ogni cosa, apprezza di più le piccole cose e si sente, in fondo, più forte di quanto pensasse.', 2.5];
    return ['', 0];
  }

  /* ---------- mente che vaga e sogni a occhi aperti ---------- */
  // Quando le mani fanno qualcosa di ripetitivo o il corpo è fermo, la mente se ne va: rivive scene, immagina
  // futuri, conversazioni mai avvenute, una vita diversa. Le fantasie ricorrenti dicono cosa desidera davvero.
  // Con la tristezza la mente vaga verso cose cupe; da sereno verso progetti e desideri. Un rumore improvviso lo riporta qui.
  fantastica(d, ora = Date.now()) {
    if (!d.fantasia) return;
    const F = this.m.fantasie || (this.m.fantasie = []), q = str(d.fantasia, 140), k = q.toLowerCase().split(/[^a-zà-ù]+/).filter(w => w.length > 4).slice(0, 3).join(' ');
    const g = F.find(x => x.k === k); if (g) { g.volte++; g.t = ora; } else { F.push({ txt: q, k, volte: 1, t: ora }); if (F.length > 6) { F.sort((a, b) => b.volte - a.volte || b.t - a.t); F.pop(); } }
    if (g && g.volte === 3) this.ricorda(`Torno sempre a immaginare la stessa cosa: ${g.txt}. Forse è ciò che desidero davvero.`, 5, 'desiderio', this.luogoAttuale || '', ora);
  }
  menteVaga(w = {}, ora = Date.now()) {
    const m = this.m, n = this.s.corpo, F = m.fantasie || [], ricorrente = [...F].sort((a, b) => b.volte - a.volte)[0];
    const libera = (m.noia || 0) >= 4 || (m.faticaMentale || 0) >= 5 || /ripetitiv|monoton/i.test(w.sensazioni || '');
    const occupata = (this.livelloAllerta ? this.livelloAllerta(ora) : 0) >= 5 || n.fame < 15 || n.calore < 15 || (this.dolorePercepito ? this.dolorePercepito(ora) : 0) >= 7.5;
    if (occupata || !libera) return ['', 0];
    const cupa = this.negativita() >= 14;
    return [`La mente gli scappa via mentre fa altro: ${cupa ? 'scivola verso scene cupe, cose andate male, paure ingigantite' : 'immagina scene, futuri possibili, conversazioni che non ha mai avuto'}${ricorrente ? `; torna spesso alla stessa fantasia (${ricorrente.txt})` : ''}. A volte si perde così tanto da non sentire ciò che ha intorno, finché qualcosa lo riporta di colpo qui.`, ricorrente && ricorrente.volte >= 3 ? 4 : 3];
  }

  /* ---------- contagio emotivo ---------- */
  // Gli umori si attaccano: stare con qualcuno allegro solleva, con qualcuno teso o triste appesantisce,
  // spesso senza accorgersene (si imitano espressioni, toni, perfino sbadigli). Si "prende" di più da chi si ama
  // e quando ci si sente vicini; chi è già travolto dalle proprie emozioni ne assorbe meno.
  contagia(d, ora = Date.now()) {
    if (!d.umore_altrui || !d.umore_altrui.emozione) return;
    const r = this.m.rapporto || {}, C = this.m.chimica || {}, neg = this.negativita();
    const forza = clamp(1.5 + (+r.affetto || 1) * .35 + (+r.fiducia || 2) * .15 + Math.max(0, (C.ossitocina ?? 35) - 40) / 15 - (neg >= 20 ? 1.5 : 0), .5, 6);
    this.m.contagio = { emo: str(d.umore_altrui.emozione, 40), forza, t: ora, da: str(d.umore_altrui.chi || this._comp || '', 40) };
    const pos = /gio|allegr|seren|content|felic|entusias|calm|diverti/i.test(d.umore_altrui.emozione);
    if (this.scossa) { if (pos) { this.scossa('serotonina', forza * .5); this.scossa('dopamina', forza); } else this.scossa('cortisolo', forza * 1.2); }
  }
  static di(x) { x = String(x || ''); return /^lo /i.test(x) ? 'dello ' + x.slice(3) : /^il /i.test(x) ? 'del ' + x.slice(3) : /^la /i.test(x) ? 'della ' + x.slice(3) : /^l[’']/i.test(x) ? 'dell’' + x.slice(2) : /^gli /i.test(x) ? 'degli ' + x.slice(4) : 'di ' + x; }
  contagioEmotivo(w = {}, ora = Date.now()) {
    const c = this.m.contagio; if (!c || !c.emo) return ['', 0];
    const f = c.forza * Math.pow(.5, (ora - c.t) / (2 * 36e5)); if (f < 1) return ['', 0];
    const pos = /gio|allegr|seren|content|felic|entusias|calm|diverti/i.test(c.emo);
    return [`Senza accorgersene ha preso un po' dell'umore ${c.da ? Umano.di(c.da) : 'di chi aveva vicino'} (${c.emo}): ${pos ? 'si sente più leggero, gli viene da sorridere, imita il suo tono' : 'si sente appesantito, a disagio, ne riflette la tensione o la tristezza'}, come se fosse suo.`, 2 + f * .6];
  }

  /* ---------- gelosia ---------- */
  // Quando chi gli è caro dà attenzione ad altro (altri esseri, altre faccende, segreti, assenze) nasce la paura di contare meno.
  // È più forte se l'affetto è grande, se l'attaccamento è ansioso e se si sente poco sicuro di sé; più debole se si fida.
  // La gelosia fa fare cose poco nobili: tenere il muso, fare domande insistenti, mettere alla prova, fingere indifferenza.
  // Una rassicurazione o un momento speciale insieme la sciolgono.
  livelloGelosia(ora = Date.now()) { const G = this.m.gelosia; return G && G.livello ? G.livello * Math.pow(.5, (ora - G.t) / (10 * 36e5)) : 0; }
  ingelosisci(d, ora = Date.now()) {
    const G = this.m.gelosia || (this.m.gelosia = { livello: 0, t: 0, verso: '', causa: '' }), r = this.m.rapporto || {};
    if (d.gelosia && d.gelosia.causa) {
      const stile = this.stileAttaccamento ? this.stileAttaccamento() : 'sicuro', aff = +r.affetto || 1, fid = +r.fiducia || 2;
      const q = 2 + aff * .35 + (stile === 'ansioso' ? 2 : stile === 'evitante' ? -1 : 0) - fid * .2 + (this.negativita() >= 12 ? 1 : 0);
      G.livello = clamp(this.livelloGelosia(ora) + Math.max(1, q), 0, 10); G.t = ora; G.verso = str(d.gelosia.verso || this._comp || '', 40); G.causa = str(d.gelosia.causa, 120);
      if (G.livello >= 6) this.ricorda(`Ho provato gelosia: ${G.causa}. Mi sono sentito messo da parte.`, 5, 'gelosia', this.luogoAttuale || '', ora);
      if (this.scossa) this.scossa('cortisolo', 6);
    }
    if (d.rassicurato || d.momento_compagno) { G.livello = this.livelloGelosia(ora) * (d.rassicurato ? .3 : .6); G.t = ora; }
  }
  gelosia_(ora = Date.now()) {
    const v = this.livelloGelosia(ora), G = this.m.gelosia || {}; if (v < 2) return ['', 0];
    const stile = this.stileAttaccamento ? this.stileAttaccamento() : 'sicuro', chi = G.verso || 'chi gli è caro';
    if (v >= 6) return [`È geloso (${G.causa}): ha paura di contare meno per ${chi}. ${stile === 'evitante' ? 'Finge indifferenza, si chiude e fa il distaccato' : 'Tiene il muso, fa domande insistenti, vorrebbe essere rassicurato ma non lo chiede apertamente'}; se ne vergogna un po'.`, 6];
    return [`Gli è rimasto un pizzico di gelosia (${G.causa}): osserva ${chi} con un'attenzione un po' sospettosa.`, 3];
  }

  /* ---------- dissonanza: giustificare le proprie scelte ---------- */
  // Dopo una scelta sofferta la mente lavora per sentirsi in pace: ingigantisce i pregi di ciò che ha scelto e i difetti
  // di ciò che ha scartato. Se poi va male, la contraddizione brucia: o si trova una giustificazione («non potevo saperlo»,
  // «in fondo è andata bene così») o si ammette l'errore, e allora fa male ma insegna. Ciò che è costato tanta fatica vale di più.
  scegli(d, ora = Date.now()) {
    const S = this.m.scelte || (this.m.scelte = []);
    if (d.scelta_difficile && d.scelta_difficile.scelto) { S.push({ scelto: str(d.scelta_difficile.scelto, 80), scartato: str(d.scelta_difficile.scartato || '', 80), t: ora, esito: 0 }); if (S.length > 5) S.shift(); }
    const ult = S[S.length - 1]; if (!ult || ora - ult.t > 864e5) return; // l'esito conta solo se arriva entro un giorno
    if (/peggio|delu|male|fallit/i.test(d.esito || '')) ult.esito = -1; else if (/meglio|bene|sorpres.*bell/i.test(d.esito || '')) ult.esito = 1;
    if (d.ammette_errore && ult.esito < 0) { ult.ammesso = true; this.ricorda(`Ho sbagliato a scegliere «${ult.scelto}»${ult.scartato ? ` invece di «${ult.scartato}»` : ''}. Fa male ammetterlo, ma la prossima volta lo saprò.`, 5, 'umiltà', this.luogoAttuale || '', ora); }
  }
  dissonanza(ora = Date.now()) {
    const x = (this.m.scelte || []).filter(y => ora - y.t < 2 * 864e5).pop(); if (!x || x.ammesso) return ['', 0];
    if (x.esito < 0) return [`Ha scelto «${x.scelto}»${x.scartato ? ` invece di «${x.scartato}»` : ''} e non sta andando bene: la cosa lo rode. Una parte di lui cerca giustificazioni («non potevo saperlo», «sarebbe andata peggio comunque»), un'altra sa di aver sbagliato.`, 5];
    if (ora - x.t < 8 * 36e5) return [`Ha appena scelto «${x.scelto}»${x.scartato ? ` scartando «${x.scartato}»` : ''}: ora si convince di aver fatto bene, ne vede soprattutto i pregi${x.scartato ? ` e trova difetti nell'altra possibilità` : ''}, non gli piace rimetterlo in discussione.`, 3];
    return ['', 0];
  }

  /* ---------- ricorrenze e anniversari ---------- */
  // Il tempo si misura con le date che contano: «è passata una settimana da quando...», «un mese fa...».
  // Le ricorrenze dei momenti forti (il primo giorno, una perdita, una gioia grande) li riportano a galla con l'emozione
  // di allora, a volte prima ancora di accorgersi della data (un malumore senza motivo). Si possono anche scegliere
  // dei giorni da festeggiare, piccoli riti che danno forma al tempo.
  static PASSI = [[7, 'è passata una settimana'], [14, 'sono passate due settimane'], [30, 'è passato un mese'], [60, 'sono passati due mesi'], [100, 'sono passati cento giorni'], [182, 'sono passati sei mesi'], [365, 'è passato un anno']];
  ricorrenze(ora = Date.now()) {
    const R = this.m.ricorrenze || (this.m.ricorrenze = { segnate: [], feste: [] }), D = 864e5, cand = [];
    if (this.m.inizio) cand.push({ k: 'inizio', txt: 'dal primo giorno, quando si è svegliato senza ricordi', t: this.m.inizio, emo: 'smarrimento' });
    for (const x of this.m.lutti || []) cand.push({ k: 'lutto:' + x.txt.slice(0, 20), txt: `dalla perdita (${x.txt})`, t: x.t, emo: 'tristezza' });
    for (const x of (this.m.episodi || []).filter(e => e.imp >= 8.5)) cand.push({ k: 'ep:' + x.txt.slice(0, 20), txt: `da quel momento: «${x.txt.replace(/[.!]$/, '')}»`, t: x.t, emo: x.emo });
    for (const f of R.feste || []) cand.push({ k: 'festa:' + f.txt.slice(0, 20), txt: `dal giorno che aveva deciso di festeggiare (${f.txt})`, t: f.t, emo: 'gioia', festa: true });
    const trovate = [];
    for (const c of cand) for (const [g, nome] of Umano.PASSI) {
      const diff = (ora - c.t) / D - g; if (Math.abs(diff) > .5) continue;
      trovate.push({ ...c, nome, chiave: c.k + '@' + g });
    }
    return trovate.sort((a, b) => (b.k === 'inizio') - (a.k === 'inizio'));
  }
  celebra(d, ora = Date.now()) {
    if (!d.festeggia) return;
    const R = this.m.ricorrenze || (this.m.ricorrenze = { segnate: [], feste: [] });
    if (!R.feste.some(f => f.txt.slice(0, 20) === String(d.festeggia).slice(0, 20))) { R.feste.push({ txt: str(d.festeggia, 100), t: ora }); if (R.feste.length > 5) R.feste.shift(); }
    this.ricorda(`Ho festeggiato: ${str(d.festeggia, 100)}. Un giorno da ricordare.`, 6, 'gioia', this.luogoAttuale || '', ora);
    if (this.scossa) { this.scossa('dopamina', 8); this.scossa('ossitocina', 6); }
  }
  anniversari(ora = Date.now()) {
    const A = this.ricorrenze(ora); if (!A.length) return ['', 0];
    const R = this.m.ricorrenze, x = A[0], nuova = !R.segnate.includes(x.chiave);
    if (nuova) { R.segnate.push(x.chiave); if (R.segnate.length > 40) R.segnate.shift(); }
    const triste = /trist|dolor|paur|perdit|lutto|smarr/i.test(x.emo || '') || x.k.startsWith('lutto');
    const sa = (this.m.giorniPercepiti || 0) >= 5; // se tiene il conto dei giorni se ne accorge, altrimenti lo sente e basta
    const t = sa ? `Si accorge che più o meno ${x.nome} ${x.txt}: ci ripensa, ${triste ? 'e la malinconia di allora gli torna addosso' : 'e gli viene da sorridere, da segnare il giorno in qualche modo'}.` : `Senza sapere bene perché, oggi ${triste ? 'ha addosso una malinconia sottile' : 'si sente stranamente vicino a qualcosa di bello'}: ${x.nome.replace(/^(è|sono) (passat[aoei])/, '$1 $2 circa')} ${x.txt}, e il corpo se lo ricorda prima della testa.`;
    return [t, nuova ? 5 : 3];
  }

  /* ---------- sentirsi guardati: imbarazzo e immagine davanti agli altri ---------- */
  // Davanti a qualcuno ci si comporta diversamente: si vuole sembrare capaci, si nascondono un po' paura e dolore,
  // si sbaglia di più per l'emozione. Una figuraccia brucia a lungo, torna in mente all'improvviso e si rivede
  // con gli occhi dell'altro (che in realtà ci pensa molto meno). Da soli ci si lascia andare. Più c'è fiducia, meno ci si controlla.
  figuraccia(d, ora = Date.now()) {
    if (!d.figuraccia) return;
    const F = this.m.figuracce || (this.m.figuracce = []); F.push({ txt: str(d.figuraccia, 120), t: ora, chi: this._comp || '' }); if (F.length > 6) F.shift();
    this.ricorda(`Che figuraccia: ${str(d.figuraccia, 120)}.`, 5, 'vergogna', this.luogoAttuale || '', ora);
    if (this.scossa) this.scossa('cortisolo', 6);
  }
  sguardoAltrui(w = {}, ora = Date.now()) {
    const F = (this.m.figuracce || []).filter(x => ora - x.t < 3 * 864e5), ultima = F[F.length - 1], fid = +((this.m.rapporto || {}).fiducia ?? 2);
    const presente = !!w.compagnoPresente, comp = w.compagno || this._comp || 'l’altro', a = String(comp).replace(/^lo /i, 'allo ').replace(/^il /i, 'al ').replace(/^la /i, 'alla ').replace(/^l[’'](?=\S)/i, 'all’').replace(/^(?!allo |al |alla |all’)/, 'a ');
    if (ultima && ora - ultima.t < 4 * 36e5) return [`Brucia ancora la figuraccia di poco fa (${ultima.txt}): ${presente ? `davanti ${a} arrossisce, evita l'argomento, vorrebbe sparire o rimediare` : 'se la rivede in testa con gli occhi degli altri'}.`, 5];
    if (presente) {
      const t = fid >= 7 ? `Con ${comp} si sente abbastanza a suo agio da essere sé stesso, anche goffo o fragile.` : `Davanti ${a} si controlla un po': vuole sembrare capace, nasconde paura e dolore, ci tiene a non fare brutta figura${fid <= 3 ? ', ed è teso: ogni errore gli pesa il doppio' : ''}.`;
      return [t + (ultima ? ` (Ogni tanto gli torna in mente quella volta: ${ultima.txt}.)` : ''), fid >= 7 ? 2 : 3.5];
    }
    return ultima && new Date(ora).getHours() >= 21 ? [`Nel silenzio della sera gli torna in mente, all'improvviso, quella figuraccia (${ultima.txt}) e fa una smorfia da solo.`, 3] : ['', 0];
  }

  /* ---------- incubazione: le idee che arrivano quando non ci si pensa ---------- */
  // Un problema su cui ci si è arrovellati invano continua a lavorare sotto traccia. Insistere a forza spesso non serve:
  // la soluzione arriva più facilmente dopo una pausa, una camminata, un gioco o una notte di sonno, all'improvviso
  // ("ma certo!"). Accanirsi da stanchi o frustrati blocca; staccare aiuta.
  problema(d, ora = Date.now()) {
    const P = this.m.problemi || (this.m.problemi = []), simile = (a, b) => { a = String(a).toLowerCase(); b = String(b).toLowerCase(); return a.includes(b.slice(0, 15)) || b.includes(a.slice(0, 15)); };
    if (d.problema) { const x = P.find(y => simile(y.txt, d.problema)); if (x) { x.tentativi++; x.ultimo = ora; } else { P.push({ txt: str(d.problema, 120), tentativi: 1, t: ora, ultimo: ora, sonni: 0 }); if (P.length > 4) P.shift(); } }
    if (d.soluzione && d.soluzione.problema) {
      const i = P.findIndex(y => simile(y.txt, d.soluzione.problema));
      if (i >= 0) { const x = P[i]; P.splice(i, 1); this.ricorda(`Mi è venuta l'idea per ${x.txt}: ${str(d.soluzione.come || '', 120)}. Ci arrovellavo da tanto e mi è arrivata quando non ci pensavo.`, 6, 'gioia', this.luogoAttuale || '', ora); if (this.scossa) this.scossa('dopamina', 15); this.m.tensione = clamp((this.m.tensione || 0) - 1, 0, 10); }
    }
  }
  dormitoSopra() { for (const x of this.m.problemi || []) x.sonni = (x.sonni || 0) + 1; } // chiamata quando dorme (riflessione notturna)
  maturazione(x, ora = Date.now()) {
    const staccato = (ora - x.ultimo) / 36e5, m = this.m, svago = (m.gioco && ora - m.gioco.t < 2 * 36e5) || (m.flusso && ora - m.flusso.t < 2 * 36e5);
    return clamp(Math.min(4, staccato / 1.5) + (x.sonni || 0) * 2 + (svago ? 1.5 : 0) + Math.min(2, x.tentativi * .5) - ((m.faticaMentale || 0) >= 7 ? 2 : 0) - (this.livelloFrustrazione ? this.livelloFrustrazione(ora) / 3 : 0), 0, 10);
  }
  incubazione(ora = Date.now()) {
    const P = (this.m.problemi || []).filter(x => ora - x.t < 10 * 864e5); if (!P.length) return ['', 0];
    const [x, mat] = P.map(y => [y, this.maturazione(y, ora)]).sort((a, b) => b[1] - a[1])[0], recente = ora - x.ultimo < 40 * 6e4;
    if (recente && x.tentativi >= 3) return [`Si sta arrovellando su ${x.txt} da troppo tempo: gira in tondo, prova le stesse cose, si innervosisce. Gli farebbe bene staccare e pensare ad altro.`, 4.5];
    if (mat >= 6) return [`Mentre la mente è altrove, qualcosa si muove sotto traccia su ${x.txt}: potrebbe arrivargli all'improvviso un'idea nuova, un collegamento che prima non vedeva (se gli viene, la riconosce con un «ma certo!»).`, 5];
    return [`Ogni tanto gli torna in mente un problema irrisolto: ${x.txt}.`, 2];
  }

  /* ---------- rischio: audacia e prudenza ---------- */
  // La voglia di osare cambia col momento: euforia, noia e adrenalina spingono a rischiare; stress, stanchezza,
  // paure e perdite recenti rendono prudenti. Si teme di perdere più di quanto si desideri guadagnare.
  // Ogni rischio corso insegna: andare bene rende più audaci (a volte troppo: "mi va sempre bene"),
  // uno spavento o un danno rende prudenti per un bel po'.
  rischia(d, ora = Date.now()) {
    if (!d.rischio || !d.rischio.cosa) return;
    const R = this.m.rischi || (this.m.rischi = []), male = /mal|ferit|per poco|quasi|danno|pers/i.test(d.rischio.esito || '') && !/bene/i.test(d.rischio.esito || '');
    R.push({ txt: str(d.rischio.cosa, 100), ok: !male, t: ora }); if (R.length > 10) R.shift();
    if (male) this.ricorda(`Ho rischiato (${str(d.rischio.cosa, 100)}) ed è andata male. Non lo rifarò così alla leggera.`, 6, 'paura', this.luogoAttuale || '', ora);
    else if (this.scossa) this.scossa('dopamina', 10);
  }
  audacia(ora = Date.now()) {
    const C = this.m.chimica || {}, n = this.s.corpo, R = (this.m.rischi || []).filter(x => ora - x.t < 5 * 864e5), pe = this.s.pers || {};
    let a = 5 + ((C.dopamina ?? 50) - 50) / 10 + Math.max(0, (C.adrenalina ?? 12) - 25) / 15 + ((this.m.noia || 0) >= 6 ? 1.2 : 0)
      - Math.max(0, (C.cortisolo ?? 35) - 50) / 10 - (n.energia < 25 ? 1 : 0) - ((this.m.lutti || []).some(x => ora - x.t < 3 * 864e5) ? 1 : 0)
      + R.filter(x => x.ok).length * .5 - R.filter(x => !x.ok).reduce((s, x) => s + 2 * Math.pow(.5, (ora - x.t) / (2 * 864e5)), 0);
    if (/coragg|impulsiv|avventur|spericolat/i.test(JSON.stringify(pe))) a += 1; if (/prudent|ansios|timoros|cauto/i.test(JSON.stringify(pe))) a -= 1;
    return clamp(a, 0, 10);
  }
  propensioneRischio(ora = Date.now()) {
    const a = this.audacia(ora), R = (this.m.rischi || []).filter(x => ora - x.t < 5 * 864e5), filotto = R.slice(-3).length === 3 && R.slice(-3).every(x => x.ok), scotto = R.filter(x => !x.ok).slice(-1)[0];
    if (a >= 7.5) return [`Si sente audace, quasi invincibile${filotto ? ' (gli è andata bene tante volte di fila e comincia a sottovalutare i pericoli)' : ''}: ha voglia di osare, di fare la cosa più rischiosa ed eccitante, pensa poco alle conseguenze.`, 4.5];
    if (a <= 3) return [`È prudente, quasi timoroso${scotto ? ` (gli brucia ancora com'è andata: ${scotto.txt})` : ''}: soppesa ogni passo, preferisce il noto e il sicuro, rinuncia piuttosto che rischiare di perdere ciò che ha.`, 4];
    return ['', 0];
  }

  /* ---------- fame emotiva e voglie ---------- */
  // Non si mangia solo per fame: stress, tristezza, noia e solitudine fanno venire voglia di cibi dolci, grassi, caldi,
  // "di conforto" (la chimica ci mette del suo: poca serotonina e molto cortisolo spingono verso zuccheri e sazietà).
  // Mangiare per consolarsi dà un sollievo breve e vero; se diventa un'abitudine lascia un filo di colpa e lo sguardo basso.
  voglieDiCibo(ora = Date.now()) {
    const C = this.m.chimica || {}, n = this.s.corpo, neg = this.negativita();
    return clamp((Math.max(0, 45 - (C.serotonina ?? 50)) / 5) + (Math.max(0, (C.cortisolo ?? 35) - 50) / 8) + neg / 6 + ((this.m.noia || 0) >= 6 ? 1.5 : 0) + (n.compagnia < 20 ? 1 : 0) + (n.calore < 30 ? 1 : 0), 0, 10);
  }
  mangiaPerConsolarsi(d, ora = Date.now()) {
    if (!d.mangiato_per_consolarsi) return;
    const F = this.m.fameEmotiva || (this.m.fameEmotiva = { t: 0, volte: [] });
    F.t = ora; F.volte = [...(F.volte || []).filter(t => ora - t < 4 * 864e5), ora].slice(-10); F.cosa = str(d.mangiato_per_consolarsi, 80);
    this.m.tensione = clamp((this.m.tensione || 0) - .8, 0, 10);
    if (this.scossa) { this.scossa('dopamina', 10); this.scossa('serotonina', 2); this.scossa('cortisolo', -4); }
    if (F.volte.length === 4) this.ricorda(`Mi accorgo che mangio per stare meglio, non per fame (${F.cosa}).`, 4, 'vergogna', this.luogoAttuale || '', ora);
  }
  fameEmotiva_(ora = Date.now()) {
    const v = this.voglieDiCibo(ora), F = this.m.fameEmotiva || {}, n = this.s.corpo, spesso = (F.volte || []).filter(t => ora - t < 3 * 864e5).length >= 3;
    if (F.t && ora - F.t < 2 * 36e5) return [`Ha appena mangiato più per consolarsi che per fame${F.cosa ? ` (${F.cosa})` : ''}: per un attimo è stato meglio${spesso ? ', ma gli resta un filo di colpa: sta diventando un rifugio' : ''}.`, 3];
    if (v >= 6 && n.fame >= 40) return [`Pur senza vera fame, ha voglia di qualcosa di dolce, grasso o caldo che lo consoli; ci pensa, va a guardare le provviste${spesso ? ', come ormai fa spesso quando sta male' : ''}.`, 4.5];
    return ['', 0];
  }

  /* ---------- mentalità della scarsità ---------- */
  // Chi ha patito la fame o la sete non lo dimentica in fretta: la mente si restringe su ciò che manca (effetto tunnel),
  // fatica a pensare oltre domani, mangia tutto subito, accumula e nasconde scorte, si agita se le vede calare.
  // Mettere qualcosa da parte dà un sollievo sproporzionato; giorni di abbondanza, lentamente, sciolgono la paura.
  notaPrivazione(ora = Date.now()) {
    const n = this.s.corpo, P = this.m.privazioni || (this.m.privazioni = []);
    if ((n.fame < 18 || n.sete < 18) && (!P.length || ora - P[P.length - 1] > 3 * 36e5)) { P.push(ora); if (P.length > 12) P.shift(); }
  }
  scarsita(ora = Date.now()) {
    return clamp((this.m.privazioni || []).reduce((a, t) => a + 2.5 * Math.pow(.5, (ora - t) / (3 * 864e5)), 0) - ((this.m.scorte && ora - this.m.scorte.t < 864e5) ? 1.5 : 0), 0, 10);
  }
  accumula(d, ora = Date.now()) {
    if (!d.messo_da_parte) return;
    const S = this.m.scorte || (this.m.scorte = { t: 0, cosa: '' }), prima = this.scarsita(ora);
    S.t = ora; S.cosa = str(d.messo_da_parte, 100);
    if (prima >= 4) { this.m.tensione = clamp((this.m.tensione || 0) - 1, 0, 10); this.ricorda(`Ho messo da parte ${S.cosa}. Sapere di averlo mi fa respirare.`, 4, 'sollievo', this.luogoAttuale || '', ora); }
  }
  mentalitaScarsita(ora = Date.now()) {
    const v = this.scarsita(ora); if (v < 2.5) return ['', 0];
    if (v >= 6) return ['Ha patito la fame (o la sete) e non riesce a togliersela dalla testa: pensa continuamente al cibo e a domani, mangia tutto quello che trova anche se non ha fame, accumula e nasconde scorte, conta e ricontrolla ciò che ha, fatica a pensare a qualsiasi altra cosa o a godersi il momento.', 6.5];
    return [`Il ricordo della fame recente lo rende previdente e un po' ansioso: tiene d'occhio le scorte, gli viene voglia di mettere qualcosa da parte${this.m.scorte && this.m.scorte.cosa ? ` (come ${this.m.scorte.cosa})` : ''}, non spreca niente.`, 3.5];
  }

  /* ---------- luce, buio e umore ---------- */
  // Il corpo ha bisogno della luce del giorno: dopo giorni corti, grigi o passati al chiuso ci si sente spenti,
  // assonnati, lenti, con più fame di cose sostanziose e meno slancio. Il primo sole dopo tanto grigio rianima,
  // fa venire voglia di uscire e di stare con la faccia al sole.
  // Il mondo può passare amb.luce (0-1: quanta luce del giorno lo raggiunge) e amb.sole (true se c'è il sole); altrimenti la stima dall'ora e dal meteo.
  prendiLuce(minuti, amb = {}) {
    const L = this.m.luce || (this.m.luce = { dose: 20, t: 0, grigio: 0, sole: 0 }), ora = amb.ora ?? Date.now(), h = new Date(ora).getHours();
    const giorno = h >= 7 && h < 17, luce = amb.luce != null ? +amb.luce : giorno ? (amb.riparato ? .3 : amb.pioggia || amb.neve ? .5 : 1) : 0;
    const sole = amb.sole != null ? !!amb.sole : false, ore = minuti / 60;
    L.dose = L.dose * Math.exp(-ore / 72) + luce * ore * (sole ? 1.5 : 1); // memoria di circa tre giorni
    if (giorno) { if (sole && luce > .6) { if (L.grigio >= 24) L.rinascita = ora; L.grigio = 0; L.sole = ora; } else L.grigio += ore; }
    L.t = ora;
  }
  luceUmore(ora = Date.now()) {
    const L = this.m.luce; if (!L || !L.t) return ['', 0];
    if (L.rinascita && ora - L.rinascita < 4 * 36e5) return ['Finalmente il sole, dopo tanti giorni grigi: si sente rianimare, ha voglia di stare fuori con la faccia al sole, tutto sembra più facile.', 4.5];
    if (L.dose < 14) return [`Da giorni prende poca luce${L.grigio >= 24 ? ' (cielo sempre grigio)' : ''}: si sente spento, lento, assonnato anche di giorno, ha voglia di cibo sostanzioso e di rintanarsi, gli manca lo slancio.`, L.dose < 8 ? 5 : 3.5];
    return ['', 0];
  }

  /* ---------- orientamento e mappa mentale ---------- */
  // Nei posti nuovi ci si guarda intorno, si cercano punti di riferimento, si pensa alla strada del ritorno.
  // Ogni tragitto rifatto rafforza la mappa mentale finché non lo si fa "a occhi chiusi".
  // Perdersi mette un'ansia antica (con buio, stanchezza e paura ci si perde più facilmente); ritrovare la strada è un sollievo enorme.
  orienta(da, a, d = {}, ora = Date.now()) {
    const M = this.m.mappa || (this.m.mappa = {});
    if (da && a && da !== a) { const k = [da, a].sort().join('|'); M[k] = Math.min(20, (M[k] || 0) + 1); const ks = Object.keys(M); if (ks.length > 40) delete M[ks.sort((x, y) => M[x] - M[y])[0]]; }
    if (d.perso) { if (!this.m.smarrito) this.ricorda(`Mi sono perso: ${str(d.perso, 100)}. Non sapevo più come tornare.`, 6, 'paura', a || da || '', ora); this.m.smarrito = { t: ora, dove: str(d.perso, 100) }; this.m.tensione = clamp((this.m.tensione || 0) + 1.5, 0, 10); }
    if (d.ritrovato && this.m.smarrito) { this.ricorda(`Ho ritrovato la strada (${str(d.ritrovato, 100)}). Che sollievo riconoscere un posto noto.`, 6, 'sollievo', a || da || '', ora); this.m.smarrito = null; this.m.tensione = clamp((this.m.tensione || 0) - 1.5, 0, 10); }
  }
  orientamento(w = {}, ora = Date.now()) {
    const S = this.m.smarrito, nome = k => (w.luoghi && w.luoghi[k]) || k, L = (this.m.sentimentoLuoghi || {})[w.luogo];
    if (S && ora - S.t < 12 * 36e5) return [`Si è perso (${S.dove}): il cuore batte forte, ogni direzione sembra uguale, cerca disperatamente qualcosa di familiare, rifà i suoi passi, ${new Date(ora).getHours() >= 18 || new Date(ora).getHours() < 6 ? 'e il buio rende tutto peggiore' : 'si dice di non farsi prendere dal panico'}.`, 8];
    if (S) this.m.smarrito = null;
    const M = this.m.mappa || {}, noti = Object.entries(M).filter(([, n]) => n >= 6).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k.split('|').map(nome).join(' e '));
    if (w.luogo && (!L || L.fam < 1.5)) return [`Questo posto non lo conosce ancora: si guarda intorno per orientarsi, cerca punti di riferimento (una forma insolita, un suono, la direzione della luce), si volta per memorizzare la strada del ritorno.`, 4];
    if (noti.length) return [`Ormai conosce a memoria la strada fra ${noti.join(', e fra ')}: ci va quasi senza pensarci.`, 1.5];
    return ['', 0];
  }

  /* ---------- offese, rancore e perdono ---------- */
  // Un torto (una parola dura, un aiuto negato, una bugia scoperta, una promessa mancata) lascia un segno.
  // Il rancore cala col tempo ma si riaccende ripensandoci o rivedendo chi l'ha fatto; le scuse lo dimezzano;
  // perdonare è una scelta che costa ma libera. Chi porta rancore è più freddo, sospettoso, tiene le distanze.
  offendi(d, ora = Date.now()) {
    const O = this.m.offese || (this.m.offese = []), chi = x => String(x || '').toLowerCase().trim();
    if (d.offesa && d.offesa.cosa) {
      const c = str(d.offesa.chi || this._comp || 'qualcuno', 40);
      O.push({ chi: c, txt: str(d.offesa.cosa, 120), peso: 6, t: ora, scuse: false }); if (O.length > 6) O.shift();
      this.ricorda(`${c} mi ha ferito: ${str(d.offesa.cosa, 120)}.`, 6, 'rabbia', this.luogoAttuale || '', ora);
    }
    const trova = n => O.filter(x => chi(x.chi).includes(chi(n).split(' ').pop()) || chi(n).includes(chi(x.chi).split(' ').pop()));
    if (d.scuse_ricevute) for (const x of trova(d.scuse_ricevute)) { x.peso = this.rancore(x, ora) * .5; x.t = ora; x.scuse = true; }
    if (d.perdono) { const L = trova(d.perdono); if (L.length) { for (const x of L) O.splice(O.indexOf(x), 1); this.m.tensione = clamp((this.m.tensione || 0) - 1.2, 0, 10); this.ricorda(`Ho perdonato ${str(d.perdono, 40)}. Mi sono tolto un peso.`, 5, 'sollievo', this.luogoAttuale || '', ora); } }
    if (d.rimugina_torto) for (const x of trova(d.rimugina_torto)) { x.peso = Math.min(10, this.rancore(x, ora) + 1); x.t = ora; } // ripensarci lo riaccende
  }
  rancore(x, ora = Date.now()) { const vita = (this.negativita() >= 12 ? 5 : 3) * 864e5; return x.peso * Math.pow(.5, (ora - x.t) / vita); }
  risentimento(ora = Date.now()) {
    const O = (this.m.offese || []).map(x => [x, this.rancore(x, ora)]).filter(([, r]) => r >= 1.5).sort((a, b) => b[1] - a[1]);
    if (!O.length) return ['', 0];
    const [x, r] = O[0], presente = this._comp && String(this._comp).toLowerCase().includes(String(x.chi).toLowerCase().split(' ').pop());
    const t = r >= 5 ? `Porta ancora rancore verso ${x.chi} (${x.txt})${x.scuse ? ', nonostante le scuse' : ''}: ${presente ? 'quando ce l\'ha davanti è freddo, risponde a monosillabi, non si fida,' : ''} ci ripensa e si rigira le parole in testa; una parte di lui vorrebbe perdonare, un'altra no.` : `Gli brucia ancora un po' ciò che ha fatto ${x.chi} (${x.txt})${x.scuse ? ', anche se ha chiesto scusa' : ''}; tiene un filo di distanza.`;
    return [t, (r >= 5 ? 5.5 : 3) + (presente ? 1 : 0)];
  }

  /* ---------- il dolore e come lo si sente ---------- */
  // Lo stesso male non fa sempre lo stesso male: l'ansia, la paura che sia grave, la notte, la stanchezza e la solitudine
  // lo ingigantiscono; essere assorbiti da qualcosa, ridere, la compagnia e il calore lo attenuano.
  // Il dolore restringe il mondo e rende irritabili; dopo la guarigione, per un po', si protegge ancora la parte ferita.
  dolorePercepito(ora = Date.now()) {
    const F = this.s.ferite || []; if (!F.length) return 0;
    const base = Math.max(...F.map(f => { const tot = f.fino - (f.da || f.fino - 24 * 36e5); return 2 + 5 * clamp((f.fino - ora) / Math.max(1, tot), 0, 1); }));
    const h = new Date(ora).getHours(), m = this.m, n = this.s.corpo;
    const amplifica = this.negativita() / 8 + (this.pesoPreoccupazioni ? this.pesoPreoccupazioni() / 15 : 0) + (h >= 22 || h < 5 ? 1 : 0) + (n.energia < 25 ? .8 : 0) + (n.compagnia < 20 ? .6 : 0);
    const attenua = (m.flusso && ora - m.flusso.t < 36e5 ? 2 : 0) + (m.gioco && ora - m.gioco.t < 36e5 ? 1.2 : 0) + (n.compagnia > 65 ? 1 : 0) + (n.calore > 65 ? .5 : 0);
    const endo = Math.max(0, ((this.m.chimica || {}).endorfine || 25) - 30) / 12; // le endorfine attutiscono il dolore
    return clamp(base + amplifica - attenua - endo + (F.length - 1) * .8, 0, 10);
  }
  sentiDolore(ora = Date.now()) {
    const v = this.dolorePercepito(ora), F = this.s.ferite || [];
    if (!F.length) {
      const g = (this.m.guarite || []).find(x => ora - x.t < 2 * 864e5);
      return g ? [`La ferita (${g.txt}) è guarita, ma lui si muove ancora con cautela, la protegge senza accorgersene e ogni tanto la tocca per controllare.`, 2.5] : ['', 0];
    }
    const cosa = F.map(f => f.txt).join(', ');
    if (v >= 7.5) return [`Il dolore (${cosa}) è forte e gli occupa la mente: non riesce a pensare ad altro, si muove il meno possibile, è irritabile, ${this.negativita() >= 12 ? 'e la paura che sia qualcosa di grave lo fa sentire ancora peggio' : 'stringe i denti'}.`, 8];
    if (v >= 4.5) return [`Sente male (${cosa}): ci pensa spesso, evita certi movimenti, cerca una posizione che non faccia male.`, 5.5];
    return [`Ha ancora un po' male (${cosa}), ma quando è preso da qualcosa se ne dimentica.`, 3];
  }

  /* ---------- stupore e meraviglia ---------- */
  // Davanti a qualcosa di immenso o bellissimo (un cielo stellato, una tempesta, una vista dall'alto, un animale enorme)
  // ci si sente piccoli: le preoccupazioni si ridimensionano, il tempo sembra fermarsi, ci si sente parte di qualcosa di più grande.
  // A volte lo stupore ha una punta di timore. La stessa cosa, vista molte volte, stupisce sempre meno.
  stupisci(d, ora = Date.now()) {
    if (!d.stupore) return;
    const S = this.m.stupore || (this.m.stupore = { t: 0, cosa: '', visti: {} }), q = str(d.stupore, 100), k = q.toLowerCase().split(/[^a-zà-ù]+/).filter(w => w.length > 3).slice(0, 3).join(' ') || q;
    const volte = (S.visti[k] || 0) + 1; S.visti[k] = volte;
    const ks = Object.keys(S.visti); if (ks.length > 20) delete S.visti[ks[0]];
    const forza = Math.max(1, 6 / volte); // l'abitudine spegne la meraviglia
    S.t = ora; S.cosa = q; S.forza = forza; S.timore = /tempest|fulmin|tuon|abiss|enorme|immens|terribil|precipiz|ruggit/i.test(q);
    this.m.tensione = clamp((this.m.tensione || 0) - forza * .3, 0, 10);
    if (this.m.preoccupazioni) for (const p of this.m.preoccupazioni) if (p && typeof p.peso === 'number') p.peso = Math.max(0, p.peso - forza * .15);
    if (volte === 1) this.ricorda(`Sono rimasto senza fiato davanti a ${q}. Mi sono sentito piccolissimo, e stranamente in pace.`, 6, 'meraviglia', this.luogoAttuale || '', ora);
    if (forza >= 3 && this.significato) this.significato({ da_senso: 'la bellezza del mondo' }, ora);
  }
  meraviglia(ora = Date.now()) {
    const S = this.m.stupore || {}; if (!S.t) return ['', 0];
    const ore = (ora - S.t) / 36e5, f = (S.forza || 1) * Math.pow(.5, ore / 3);
    if (f < 1) return ['', 0];
    return [`È ancora pieno della meraviglia per ${S.cosa}: si sente piccolo davanti al mondo${S.timore ? ', con un brivido di timore reverenziale' : ''}; le sue preoccupazioni gli sembrano minuscole, è più calmo, più generoso, più aperto.`, 3 + f * .6];
  }

  /* ---------- gioco ---------- */
  // Anche gli adulti giocano: lanciare sassi nell'acqua, inventarsi sfide, costruire cose inutili, fare scherzi.
  // La voglia di giocare nasce solo quando si sente al sicuro (sazio, riposato, tranquillo) e cresce se non gioca da tanto.
  // Giocare scioglie la tensione, rende più creativi e, se condiviso, avvicina; i giochi ripetuti diventano "i suoi" giochi.
  vogliaGioco(ora = Date.now()) {
    const n = this.s.corpo, G = this.m.gioco || {}, sicuro = n.fame >= 35 && n.sete >= 30 && n.energia >= 40 && n.calore >= 30 && (this.livelloAllerta ? this.livelloAllerta(ora) : 0) < 3;
    if (!sicuro) return 0;
    if (!G.t && !G.dal && this.m.gioco) this.m.gioco.dal = ora; // appena arrivato in un posto nuovo non pensa a giocare
    const da = (ora - (G.t || G.dal || ora)) / 36e5;
    return clamp(2 + Math.min(4, da / 6) + (n.energia >= 70 ? 1.5 : 0) + ((this.m.noia || 0) >= 5 ? 1.5 : 0) - this.negativita() / 6 - (this.livelloFrustrazione ? this.livelloFrustrazione(ora) / 3 : 0), 0, 10);
  }
  gioca(d, ora = Date.now()) {
    if (!d.gioco) return;
    const G = this.m.gioco || (this.m.gioco = { t: 0, giochi: [] }), q = str(d.gioco, 100), k = q.toLowerCase().slice(0, 18);
    const g = G.giochi.find(x => x.txt.toLowerCase().slice(0, 18) === k);
    if (g) { g.volte++; g.t = ora; if (g.volte === 3) this.ricorda(`Ormai è il mio gioco: ${g.txt}.`, 4, 'gioia', this.luogoAttuale || '', ora); }
    else { G.giochi.push({ txt: q, volte: 1, t: ora }); if (G.giochi.length > 6) { G.giochi.sort((a, b) => b.volte - a.volte || b.t - a.t); G.giochi.pop(); } }
    const lontano = !G.t || ora - G.t > 2 * 864e5; G.t = ora;
    this.m.tensione = clamp((this.m.tensione || 0) - 1, 0, 10); if (this.m.noia) this.m.noia = Math.max(0, this.m.noia - 1.5);
    if (lontano) this.ricorda(`Ho giocato (${q}) e per un po' mi sono dimenticato di tutto il resto.`, 4, 'gioia', this.luogoAttuale || '', ora);
  }
  giocosita(ora = Date.now()) {
    const v = this.vogliaGioco(ora), G = this.m.gioco || {}, preferito = (G.giochi || []).filter(x => x.volte >= 3).sort((a, b) => b.volte - a.volte)[0];
    if (G.t && ora - G.t < 2 * 36e5) return ['Ha appena giocato e si sente più leggero, più sciolto, con la testa piena di idee.', 3];
    if (v >= 6) return [`Si sente al sicuro e ha voglia di giocare, di fare qualcosa di inutile e divertente${preferito ? ` (magari il suo gioco: ${preferito.txt})` : ' (lanciare qualcosa, inventarsi una sfida, costruire per gioco, fare uno scherzo)'}, solo per il gusto di farlo.`, 4];
    if (G.t && ora - G.t > 5 * 864e5 && this.negativita() >= 10) return ['Non gioca più da giorni: è diventato serio, rigido, tutto gli sembra un dovere.', 3];
    return ['', 0];
  }

  /* ---------- ricordi involontari evocati dai sensi ---------- */
  // Un odore, un suono, un sapore che accompagnava un momento intenso resta legato a quel momento.
  // Anni (o giorni) dopo, risentirlo riapre il ricordo di colpo, senza volerlo, con l'emozione di allora,
  // prima ancora di capire perché: è il modo più potente e meno controllabile in cui torna il passato.
  static radiciSensi(x) { return String(x || '').toLowerCase().split(/[^a-zà-ù]+/).filter(w => w.length > 3 && !/^(della|delle|dello|nella|sono|come|questo|questa|molto|anche|quando|dopo|ancora|sente|odore|odori|suono|suoni|rumore|rumori|sapore|profumo|sensazione|pelle|aria)$/.test(w)).map(w => w.slice(0, 5)); }
  imprimi(traccia, episodio, emozione, imp, ora = Date.now()) {
    const T = this.m.tracce || (this.m.tracce = []), r = Umano.radiciSensi(traccia); if (!r.length || !episodio) return;
    T.push({ senso: str(traccia, 80), r, ep: str(episodio, 200), emo: str(emozione || this.s.emo, 30), imp: +imp || 5, t: ora, ultima: 0 });
    if (T.length > 25) { let i = 0; T.forEach((x, j) => { if (x.imp < T[i].imp) i = j; }); T.splice(i, 1); }
  }
  evoca(sensazioni = '', ora = Date.now()) {
    const ora_r = Umano.radiciSensi(sensazioni); if (!ora_r.length) return null;
    const c = (this.m.tracce || []).filter(x => ora - x.t > 864e5 && ora - (x.ultima || 0) > 6 * 36e5)
      .map(x => [x, x.r.filter(w => ora_r.includes(w)).length]).filter(([, n]) => n >= 1).sort((a, b) => b[1] * 3 + b[0].imp - (a[1] * 3 + a[0].imp))[0];
    if (!c) return null; c[0].ultima = ora; return c[0];
  }
  ricordoInvolontario(w = {}, ora = Date.now()) {
    const x = this.evoca(w.sensazioni, ora); if (!x) return ['', 0];
    const g = Math.round((ora - x.t) / 864e5);
    return [`All'improvviso sente ${x.senso} e gli torna addosso un momento di ${g === 1 ? 'un giorno' : g + ' giorni'} fa, senza che lo cercasse: «${x.ep.replace(/[.!]$/, '')}». Lo travolge l'emozione di allora (${x.emo}), prima ancora di capire perché; resta un attimo sospeso.`, 4 + x.imp * .4];
  }

  /* ---------- procrastinazione ---------- */
  // Le cose sgradevoli, faticose o di cui ha paura di sbagliare si rimandano: «dopo», «domani».
  // Rimandare dà un sollievo immediato, ma ogni rinvio aggiunge un filo d'ansia e di colpa e rende la cosa più grande
  // nella testa. Con poca forza di volontà o molta stanchezza si rimanda di più. Quando finalmente la fa, spesso scopre
  // che era meno terribile di quanto temesse, e il sollievo è enorme.
  rimanda(d, ora = Date.now()) {
    const R = this.m.rimandi || (this.m.rimandi = []), radici = x => String(x).toLowerCase().split(/[^a-zà-ù]+/).filter(w => w.length > 3).map(w => w.slice(0, 5)),
      simile = (a, b) => { const A = radici(a), B = radici(b), c = A.filter(w => B.includes(w)).length; return c >= 2 || (c >= 1 && Math.min(A.length, B.length) <= 1); };
    if (d.rimandato) {
      const x = R.find(y => simile(y.txt, d.rimandato));
      if (x) { x.volte++; x.t = ora; if (x.volte === 4) this.ricorda(`Continuo a rimandare (${x.txt}). Ogni volta mi dico «dopo».`, 4, 'colpa', this.luogoAttuale || '', ora); }
      else { R.push({ txt: str(d.rimandato, 100), volte: 1, t: ora, t0: ora }); if (R.length > 6) R.shift(); }
      this.m.tensione = clamp((this.m.tensione || 0) + .3, 0, 10);
    }
    if (d.fatto_finalmente) {
      const i = R.findIndex(y => simile(y.txt, d.fatto_finalmente));
      if (i >= 0) { const x = R[i]; R.splice(i, 1); this.m.tensione = clamp((this.m.tensione || 0) - Math.min(3, x.volte * .6), 0, 10); this.ricorda(`Finalmente l'ho fatto (${x.txt}), dopo averlo rimandato${x.volte > 1 ? ' ' + x.volte + ' volte' : ''}. Non era poi così terribile: che sollievo.`, 5, 'sollievo', this.luogoAttuale || '', ora); }
    }
  }
  pesoRimando(x, ora = Date.now()) { return Math.min(10, x.volte * 1.2 + (ora - x.t0) / 864e5 * .8); }
  daRimandare(ora = Date.now()) {
    const R = (this.m.rimandi || []).filter(x => ora - x.t < 7 * 864e5).sort((a, b) => this.pesoRimando(b, ora) - this.pesoRimando(a, ora));
    const f = this.forzaVolonta ? this.forzaVolonta(ora) : 5, debole = f < 4 || (this.m.faticaMentale || 0) >= 7;
    if (!R.length) return debole ? ['Ha la tendenza a rimandare ciò che costa fatica: se una cosa è sgradevole si inventa altro da fare.', 2] : ['', 0];
    const x = R[0], p = this.pesoRimando(x, ora);
    const t = p >= 5 ? `C'è una cosa che rimanda da troppo tempo (${x.txt}): ormai nella sua testa è diventata enorme, ci pensa con un nodo allo stomaco e un po' di vergogna, eppure continua a trovare altro da fare. Gli basterebbe cominciare con un pezzetto.` : `Sa che dovrebbe ${x.txt.replace(/^(dovrei|devo)\s+/i, '')}, ma ${debole ? 'non ne ha la forza e si dice «dopo»' : 'lo rimanda: c\'è sempre qualcosa di più piacevole o urgente'}.`;
    return [t + (R.length > 1 ? ` (E non è l'unica cosa che rimanda.)` : ''), p >= 5 ? 5.5 : 3];
  }

  /* ---------- senso e vuoto ---------- */
  // Una persona ha bisogno di sentire che le sue giornate servono a qualcosa: un legame, qualcosa da costruire,
  // qualcuno di cui prendersi cura, qualcosa da capire, la bellezza. Le fonti di senso vanno nutrite, altrimenti sbiadiscono.
  // Quando mancano (o dopo una perdita, nella noia, nella solitudine) arrivano il vuoto e le grandi domande: perché sono qui?
  significato(d, ora = Date.now()) {
    const S = this.m.senso || (this.m.senso = { fonti: {}, domande: [] }), F = S.fonti;
    if (d.da_senso) {
      const q = str(d.da_senso, 80), k = Object.keys(F).find(x => x.toLowerCase().slice(0, 14) === q.toLowerCase().slice(0, 14)) || q;
      const prima = this.pienezza(ora); F[k] = { peso: clamp(this.pesoFonte(F[k], ora) + 3, 0, 10), t: ora };
      if (prima < 3) this.ricorda(`Ho ritrovato un motivo per andare avanti: ${k}.`, 6, 'speranza', this.luogoAttuale || '', ora);
      const ks = Object.keys(F); if (ks.length > 6) { ks.sort((a, b) => this.pesoFonte(F[a], ora) - this.pesoFonte(F[b], ora)); delete F[ks[0]]; }
    }
    if (d.domanda_esistenziale) { const q = str(d.domanda_esistenziale, 140); if (!S.domande.some(x => x.txt.slice(0, 20) === q.slice(0, 20))) { S.domande.unshift({ txt: q, t: ora }); S.domande = S.domande.slice(0, 4); this.ricorda(`Mi sono chiesto: ${q}`, 4, 'smarrimento', this.luogoAttuale || '', ora); } }
  }
  pesoFonte(f, ora = Date.now()) { return f ? f.peso * Math.pow(.5, (ora - f.t) / (4 * 864e5)) : 0; } // senza nutrimento si dimezza in ~4 giorni
  pienezza(ora = Date.now()) {
    const F = (this.m.senso || {}).fonti || {};
    return clamp(Object.values(F).reduce((a, f) => a + this.pesoFonte(f, ora), 0) / 1.2, 0, 10);
  }
  vuoto(ora = Date.now()) {
    const S = this.m.senso || { fonti: {}, domande: [] }, p = this.pienezza(ora), h = new Date(ora).getHours(), notte = h >= 21 || h < 6;
    const spinta = ((this.m.noia || 0) >= 6 ? 2 : 0) + (this.s.corpo.compagnia < 25 ? 1.5 : 0) + ((this.m.lutti || []).length ? 1.5 : 0) + (this.negativita() >= 15 ? 1.5 : 0) + (notte ? 1 : 0);
    const fonti = Object.entries(S.fonti || {}).filter(([, f]) => this.pesoFonte(f, ora) >= 1.5).sort((a, b) => this.pesoFonte(b[1], ora) - this.pesoFonte(a[1], ora)).map(([k]) => k).slice(0, 3);
    const dom = (S.domande || [])[0];
    if (!Object.keys(S.fonti || {}).length && !dom) return spinta >= 4 ? ['Ogni tanto, nei momenti vuoti, si chiede a cosa serva tutto questo: perché è qui, se qualcosa conta davvero.', 3.5] : ['', 0];
    if (p < 2.5 && spinta >= 3) return [`Sente un vuoto: le giornate gli sembrano senza scopo${fonti.length ? ` (anche ${fonti.join(', ')} ora gli dice poco)` : ''}${dom ? `, e torna la domanda «${dom.txt}»` : ''}. Gli manca un motivo per alzarsi; cerca qualcosa o qualcuno per cui valga la pena.`, 6];
    if (fonti.length) return [`Ciò che dà senso alle sue giornate: ${fonti.join(', ')}. Ci pensa con calore e gli dà la spinta a continuare${dom && notte ? `, anche se di notte torna a chiedersi «${dom.txt}»` : ''}.`, p >= 6 ? 3.5 : 2.5];
    return dom ? [`Ogni tanto torna la domanda «${dom.txt}», senza risposta.`, notte ? 4 : 2.5] : ['', 0];
  }

  /* ---------- imparare guardando gli altri ---------- */
  // Le persone imparano moltissimo osservando: un animale che apre un guscio, il compagno che trova riparo.
  // Ciò che vede fare con successo gli resta in testa come un'idea da provare; tende a imitare di più chi stima
  // o chi gli somiglia, e un'imitazione riuscita diventa sapere suo (e un po' di gratitudine verso il "maestro").
  osserva(chi, cosa, riuscito = true, ora = Date.now()) {
    const M = this.m.modelli || (this.m.modelli = []), c = str(cosa, 120), k = c.toLowerCase().slice(0, 20);
    const g = M.find(x => x.cosa.toLowerCase().slice(0, 20) === k);
    if (g) { g.volte++; g.t = ora; if (riuscito) g.ok = true; return; }
    M.push({ chi: str(chi || 'qualcuno', 40), cosa: c, ok: !!riuscito, volte: 1, t: ora, provato: 0, imparato: false });
    if (M.length > 8) { const v = M.filter(x => !x.imparato).sort((a, b) => a.t - b.t)[0] || M[0]; M.splice(M.indexOf(v), 1); }
  }
  imita(d, ora = Date.now()) {
    if (d.osservato && d.osservato.cosa) this.osserva(d.osservato.chi, d.osservato.cosa, !/fall|non ci riesc|male/i.test(d.osservato.esito || ''), ora);
    if (!d.imitato || !d.imitato.cosa) return;
    const M = this.m.modelli || (this.m.modelli = []), q = String(d.imitato.cosa).toLowerCase();
    const x = M.find(y => q.includes(y.cosa.toLowerCase().slice(0, 12)) || y.cosa.toLowerCase().includes(q.slice(0, 12)));
    const ok = /riusc|bene|sì|funzion/i.test(d.imitato.esito || '') && !/non|fall/i.test(d.imitato.esito || '');
    if (x) { x.provato++; x.t = ora; if (ok && !x.imparato) { x.imparato = true; this.ricorda(`L'ho imparato guardando ${x.chi}: ${x.cosa}. Ora lo so fare anch'io.`, 6, 'orgoglio', this.luogoAttuale || '', ora); this.convinci(`${x.cosa}: si può fare, l'ho visto fare a ${x.chi}`, 1, ora); } }
    if (this.prova) this.prova(d.imitato.cosa, ok ? 'riuscito' : 'fallito', ok ? 'me' : 'non ho ancora capito il trucco', ora);
  }
  ispirazioni(ora = Date.now()) {
    const M = (this.m.modelli || []).filter(x => !x.imparato && ora - x.t < 3 * 864e5);
    const da = M.filter(x => x.ok).sort((a, b) => b.volte - a.volte)[0], imp = (this.m.modelli || []).filter(x => x.imparato).slice(-2);
    const p = [];
    if (da) p.push(`Gli torna in mente come ${da.chi} ${da.cosa}${da.volte > 1 ? ` (l'ha visto più volte)` : ''}: si chiede se potrebbe farlo anche lui, imitandolo${da.provato ? `; ci ha già provato ${da.provato === 1 ? 'una volta' : da.provato + ' volte'} senza riuscirci del tutto` : ''}.`);
    if (imp.length && !da) p.push(`Ha imparato guardando gli altri (${imp.map(x => x.cosa).join('; ')}) e ora tende a osservare con attenzione chi sa fare qualcosa.`);
    return [p.join(' '), da ? (da.volte > 1 ? 5 : 3.5) : 1.5];
  }

  /* ---------- frustrazione e irritabilità ---------- */
  // Gli ostacoli ai propri scopi si sommano: uno da solo si sopporta, tanti di fila rendono suscettibili.
  // Con la fame, il sonno o la stanchezza la miccia si accorcia. Oltre una soglia si scatta per niente e la rabbia
  // si scarica su ciò che non c'entra (un oggetto, il compagno); dopo uno scatto arrivano spesso imbarazzo e voglia di rimediare.
  // Un successo, uno sfogo o il tempo la sciolgono.
  livelloFrustrazione(ora = Date.now()) {
    const F = this.m.frustrazione; if (!F || !F.livello) return 0;
    return F.livello * Math.pow(.5, (ora - F.t) / (2 * 36e5)); // si dimezza in ~2 ore se non succede altro
  }
  ostacola(cosa, peso = 1.5, ora = Date.now()) {
    const F = this.m.frustrazione || (this.m.frustrazione = { livello: 0, t: 0, cause: [] });
    F.livello = clamp(this.livelloFrustrazione(ora) + peso, 0, 10); F.t = ora;
    F.cause = [str(cosa, 80), ...(F.cause || []).filter(x => x !== str(cosa, 80))].slice(0, 3);
  }
  frustra(d, ora = Date.now()) {
    if (d.ostacolo) this.ostacola(d.ostacolo, 1.8, ora);
    if (d.tentativo && d.tentativo.cosa && /fall|non/i.test(d.tentativo.esito || '') && !/riusc/i.test(d.tentativo.esito || '')) this.ostacola(d.tentativo.cosa, 1.2, ora);
    if (d.tentativo && /riusc/i.test(d.tentativo.esito || '') && !/non/i.test(d.tentativo.esito || '')) { const F = this.m.frustrazione; if (F) { F.livello = this.livelloFrustrazione(ora) * .5; F.t = ora; } }
    if (d.scatto) {
      const F = this.m.frustrazione || (this.m.frustrazione = { livello: 0, t: 0, cause: [] });
      F.livello = this.livelloFrustrazione(ora) * .4; F.t = ora; F.scatti = [{ txt: str(d.scatto, 120), t: ora }, ...(F.scatti || [])].slice(0, 4);
      const conComp = this._comp && d.scatto.toLowerCase().includes(String(this._comp).toLowerCase().split(' ').pop());
      this.ricorda(`Ho perso la pazienza: ${str(d.scatto, 120)}.${conComp ? ' Non se lo meritava.' : ''}`, conComp ? 5 : 3, conComp ? 'imbarazzo' : 'rabbia', this.luogoAttuale || '', ora);
      if (conComp) this.m.colpa = { txt: 'me la sono presa con chi non c’entrava', peso: Math.max(3, (this.m.colpa && this.m.colpa.peso) || 0), t: ora };
    }
  }
  miccia(ora = Date.now()) {
    const n = this.s.corpo, r = this.s.ritmo || {};
    return Math.max(0, 45 - ((this.m.chimica || {}).serotonina ?? 50)) / 8 + this.livelloFrustrazione(ora) + (n.fame < 25 ? 2 : 0) + (n.energia < 25 || (r.debito || 0) > 8 ? 1.5 : 0) + ((this.m.faticaMentale || 0) >= 7 ? 1 : 0) + (this.m.tensione || 0) * .15;
  }
  irritabilita(ora = Date.now()) {
    const v = this.miccia(ora), F = this.m.frustrazione || {}, c = (F.cause || []).join(', '), sc = (F.scatti || []).find(x => ora - x.t < 3 * 36e5);
    const dopo = sc ? ` Poco fa ha perso la pazienza (${sc.txt}) e un po' se ne vergogna.` : '';
    if (v >= 7) return [`È a un passo dall'esplodere${c ? ` (troppe cose storte: ${c})` : ''}: tutto lo irrita, sbuffa, maledice gli oggetti, risponde male anche a chi non c'entra, gli viene da sbattere o lanciare le cose.${dopo}`, 6.5];
    if (v >= 4) return [`È nervoso e ha poca pazienza${c ? ` (${c})` : ''}: un altro intoppo e scatta; tollera male i ritardi, i rumori, le domande.${dopo}`, 4.5];
    return dopo ? [dopo.trim(), 3] : ['', 0];
  }

  /* ---------- cura di sé e dignità ---------- */
  // Lavarsi, sistemarsi, mettere in ordine il proprio spazio: piccoli gesti che tengono su il rispetto di sé.
  // Quando è giù la voglia di farli sparisce, e più si trascura più si sente a pezzi (un circolo vizioso);
  // un gesto di cura fatto anche controvoglia è spesso il primo passo per rialzarsi. Il disordine intorno pesa sulla testa.
  curaDiSe(d, ora = Date.now()) {
    const C = this.m.cura || (this.m.cura = { t: 0, ordine: 0, gesti: [] }); if (!C.t) C.t = ora; // si comincia puliti
    if (d.cura_di_se) {
      const prima = this.trascuratezza(ora), g = str(d.cura_di_se, 100);
      C.t = ora; C.gesti = [g, ...(C.gesti || []).filter(x => x !== g)].slice(0, 4);
      if (/ordin|sistem|spazz|pulisc.*(rifugio|casa|posto)|riordin/i.test(g)) C.ordine = ora;
      this.m.tensione = clamp((this.m.tensione || 0) - (prima >= 6 ? 1.2 : .4), 0, 10);
      if (prima >= 6) this.ricorda(`Dopo tanto tempo mi sono preso cura di me (${g}). Mi sono sentito di nuovo una persona.`, 5, 'sollievo', this.luogoAttuale || '', ora);
    }
  }
  trascuratezza(ora = Date.now()) {
    const C = this.m.cura || {}, giorni = C.t ? (ora - C.t) / 864e5 : 0;
    return clamp(giorni * 3 + (this.negativita() >= 15 ? 1 : 0), 0, 10);
  }
  dignita(ora = Date.now()) {
    const C = this.m.cura || {}, tr = this.trascuratezza(ora), neg = this.negativita(), disordine = C.ordine ? (ora - C.ordine) / 864e5 > 4 : false;
    if (tr < 3) return (C.gesti || []).length && ora - C.t < 6 * 36e5 ? [`Si è preso cura di sé da poco (${C.gesti[0]}): si sente pulito, in ordine, più rispettabile ai suoi occhi.`, 2] : ['', 0];
    const giu = neg >= 15;
    const t = tr >= 7 ? `Si sta lasciando andare: è sporco, spettinato, si sente addosso l'odore e la stanchezza; ${giu ? 'non ha la forza né la voglia di sistemarsi, «tanto a che serve», e più si trascura più si sente a pezzi.' : 'gli dà fastidio, si sente meno se stesso, ha voglia di lavarsi e rimettersi in sesto.'}` : `Comincia a sentirsi trascurato (sporco, in disordine)${giu ? ', ma è troppo giù per farci caso davvero' : ' e ha voglia di darsi una sistemata'}.`;
    return [t + (disordine ? ' Anche il disordine intorno a lui gli pesa sulla testa.' : ''), tr >= 7 ? 5 : 3];
  }

  /* ---------- rimpianti e pensieri controfattuali ---------- */
  // Dopo un esito brutto la mente costruisce «se solo...»: utili per imparare, ma bruciano.
  // Il rimpianto per ciò che ha fatto scotta subito e poi si attenua; quello per ciò che NON ha fatto (occasioni mancate,
  // parole non dette) all'inizio pesa poco ma cresce col tempo e torna di notte. Pensare «poteva andare peggio» dà sollievo.
  rimpiangi(d, ora = Date.now()) {
    const R = this.m.rimpianti || (this.m.rimpianti = []);
    if (d.se_solo && d.se_solo.cosa) {
      const txt = str(d.se_solo.cosa, 140), nonFatto = /non|mai|mancat|perso l|avrei dovuto/i.test(d.se_solo.tipo || '') || /^se solo avessi (detto|provato|fatto|chiesto)|non l'ho|non ho/i.test(txt);
      const g = R.find(x => x.txt.slice(0, 25).toLowerCase() === txt.slice(0, 25).toLowerCase());
      if (g) { g.volte++; g.t = ora; } else { R.push({ txt, nonFatto, t: ora, t0: ora, volte: 1 }); if (R.length > 8) R.sort((a, b) => this.pesoRimpianto(b, ora) - this.pesoRimpianto(a, ora)).pop(); }
      this.m.tensione = clamp((this.m.tensione || 0) + .5, 0, 10);
      if (!g) this.ricorda(`Se solo ${txt.replace(/^se solo\s*/i, '')}...`, nonFatto ? 4 : 5, 'rimpianto', this.luogoAttuale || '', ora);
    }
    if (d.poteva_andare_peggio) { this.m.scampati = [str(d.poteva_andare_peggio, 120), ...(this.m.scampati || [])].slice(0, 3); this.m.tensione = clamp((this.m.tensione || 0) - .7, 0, 10); }
    if (d.rimpianto_superato) { const q = String(d.rimpianto_superato).toLowerCase(); const i = R.findIndex(x => q.includes(x.txt.toLowerCase().slice(0, 15)) || x.txt.toLowerCase().includes(q.slice(0, 15))); if (i >= 0) { this.ricorda(`Ho fatto pace con un vecchio «se solo ${R[i].txt.replace(/^se solo\s*/i, '')}».`, 5, 'sollievo', this.luogoAttuale || '', ora); R.splice(i, 1); } }
  }
  pesoRimpianto(x, ora = Date.now()) {
    const giorni = (ora - x.t0) / 864e5, base = 2 + Math.min(3, x.volte - 1);
    return x.nonFatto ? base * (0.6 + Math.min(1.4, giorni * .2)) : base * Math.pow(.5, giorni / 2) * 1.5; // l'azione scotta e passa, l'omissione cresce
  }
  rimpianti_(ora = Date.now()) {
    const R = (this.m.rimpianti || []).map(x => [x, this.pesoRimpianto(x, ora)]).filter(([, p]) => p > 1).sort((a, b) => b[1] - a[1]);
    const h = new Date(ora).getHours(), notte = h >= 21 || h < 6, sc = (this.m.scampati || [])[0];
    if (!R.length) return sc ? [`Si dice che poteva andare peggio (${sc}) e questo gli dà un po' di pace.`, 2] : ['', 0];
    const [x, p] = R[0];
    const t = x.nonFatto ? `Gli torna in mente un'occasione mancata: «se solo ${x.txt.replace(/^se solo\s*/i, '')}». Col tempo pesa di più, non di meno: si chiede come sarebbe andata, e sente che la prossima volta non vuole lasciarsela sfuggire.` : `Rimugina su una cosa fatta che è andata male: «se solo ${x.txt.replace(/^se solo\s*/i, '')}». Si rigira la scena in testa cambiandone il finale; brucia, ma gli insegna qualcosa.`;
    return [t + (R.length > 1 ? ` (E qualche altro «se solo...» sullo sfondo.)` : '') + (sc ? ` Ogni tanto si consola: poteva andare peggio.` : ''), Math.min(8, p + (notte ? 2 : 0))];
  }

  /* ---------- senso di efficacia e impotenza appresa ---------- */
  // Ogni ambito (accendere il fuoco, pescare, costruire, farsi capire...) ha un suo "ce la posso fare" che nasce dai tentativi.
  // Conta l'attribuzione: un fallimento che sente colpa sua e immutabile pesa più di uno dovuto al caso.
  // Molti fallimenti in più ambiti insieme portano all'impotenza appresa (smette di provarci, anche quando potrebbe riuscire);
  // piccoli successi guadagnati con le proprie mani lo fanno uscire, un passo alla volta.
  prova(cosa, esito, dipeso = '', ora = Date.now()) {
    const E = this.m.efficacia || (this.m.efficacia = {}), q = String(cosa || '').toLowerCase().trim(); if (q.length < 3) return;
    const k = Object.keys(E).find(x => q.includes(x.slice(0, 12)) || x.includes(q.slice(0, 12))) || str(q, 50);
    const e = E[k] || (E[k] = { ok: 0, ko: 0, t: ora, serie: 0 }), ok = /riusc|bene|fatt|sì|si$|ok|ce l.ho/i.test(esito || '') && !/non|fall|mal/i.test(esito || ''), meta = /met|quasi|in parte/i.test(esito || '');
    const caso = /caso|sfortun|tempo|meteo|vento|pioggia|destino|condizion/i.test(dipeso || ''), mio = !caso && /\bme\b|sé|mia|mio|colpa|incapac|non sono/i.test(dipeso || '');
    const prima = this.efficaciaIn(k);
    if (ok) { e.ok += mio ? 1.3 : 1; e.serie = Math.max(0, e.serie) + 1; }
    else if (meta) { e.ok += .4; e.ko += .3; }
    else { e.ko += caso ? .5 : mio ? 1.4 : 1; e.serie = Math.min(0, e.serie) - 1; }
    e.t = ora;
    const dopo = this.efficaciaIn(k);
    if (ok && prima < 4) { this.ricorda(`Ci sono riuscito, finalmente: ${k}. Allora posso farcela.`, 6, 'orgoglio', this.luogoAttuale || '', ora); this.m.tensione = clamp((this.m.tensione || 0) - 1, 0, 10); }
    if (!ok && !meta && e.serie <= -3) this.ricorda(`Ho fallito di nuovo (${k}). ${mio ? 'Forse non sono capace.' : 'Non gira mai per il verso giusto.'}`, 5, 'scoraggiamento', this.luogoAttuale || '', ora);
    if (ok && e.serie >= 4 && dopo >= 7.5 && !e.padrone) { e.padrone = true; this.ricorda(`Ormai ${k} mi riesce: è una cosa che so fare.`, 5, 'fierezza', this.luogoAttuale || '', ora); }
    const ks = Object.keys(E); if (ks.length > 20) { ks.sort((a, b) => E[a].t - E[b].t); delete E[ks[0]]; }
  }
  efficaciaIn(k) { const e = (this.m.efficacia || {})[k]; if (!e) return 5; return clamp(10 * (e.ok + 1) / (e.ok + e.ko + 2), 0, 10); }
  impotenza(ora = Date.now()) {
    const E = this.m.efficacia || {}, recenti = Object.keys(E).filter(k => ora - E[k].t < 4 * 864e5);
    const bassi = recenti.filter(k => this.efficaciaIn(k) < 3.5 && E[k].ko >= 2), alti = recenti.filter(k => this.efficaciaIn(k) >= 6.5);
    return clamp(bassi.length * 2.5 - alti.length * 1.5 + (this.negativita() >= 15 ? 1.5 : 0), 0, 10);
  }
  sensoEfficacia(ora = Date.now()) {
    const E = this.m.efficacia || {}, ks = Object.keys(E); if (!ks.length) return ['', 0];
    const imp = this.impotenza(ora), bravo = ks.filter(k => this.efficaciaIn(k) >= 7).slice(0, 3), giu = ks.filter(k => this.efficaciaIn(k) < 3.5 && E[k].ko >= 2).slice(0, 3);
    if (imp >= 6) return [`Si sente impotente: ci ha provato troppe volte (${giu.join(', ')}) e niente va come vuole. Gli sembra inutile provarci ancora, si arrende prima di cominciare, rimanda, si convince che non ne è capace anche quando potrebbe riuscire. Solo un piccolo successo concreto, ottenuto da sé, potrebbe smuoverlo.`, 7];
    const p = [];
    if (giu.length) p.push(`Su certe cose (${giu.join(', ')}) ha perso fiducia in sé: ci prova con meno energia, si aspetta di fallire, a volte cerca scuse per non farlo.`);
    if (bravo.length) p.push(`Sa di cavarsela con ${bravo.join(', ')}: lo fa con sicurezza, quasi senza pensarci, e ne va un po' fiero.`);
    return [p.join(' '), giu.length ? 4.5 : 2.5];
  }

  /* ---------- spavento e ipervigilanza ---------- */
  // Dopo uno spavento il corpo resta in allarme per ore: si sobbalza per niente, si leggono minacce in ogni ombra
  // e rumore ambiguo, si dorme leggeri. L'allerta cala da sola col tempo (e più in fretta in un posto sicuro o in compagnia).
  // Il mondo può chiamare spaventa() quando succede qualcosa di brusco.
  spaventa(cosa, ora = Date.now()) {
    const A = this.m.allerta || (this.m.allerta = { livello: 0, t: 0, causa: '' }), prima = this.livelloAllerta(ora);
    A.livello = Math.min(10, Math.max(prima, 6) + 2); A.t = ora; A.causa = str(cosa, 120);
    this.ricorda(`Mi sono spaventato a morte: ${A.causa}.`, 6, 'paura', this.luogoAttuale || '', ora);
    this.m.tensione = clamp((this.m.tensione || 0) + 1.5, 0, 10);
  }
  livelloAllerta(ora = Date.now()) {
    const A = this.m.allerta; if (!A || !A.livello) return 0;
    const sicuro = (this.s.corpo.compagnia > 60 ? 1.5 : 1);
    return A.livello * Math.pow(.5, (ora - A.t) / (3 * 36e5) * sicuro); // si dimezza ogni ~3 ore
  }
  ipervigilanza(ora = Date.now()) {
    const v = this.livelloAllerta(ora), c = (this.m.allerta || {}).causa; if (v < 2) return ['', 0];
    return [v >= 5 ? `È ancora sul chi vive dopo lo spavento (${c}): sobbalza a ogni rumore, legge minacce nelle ombre e nei suoni ambigui, si guarda alle spalle, fatica a rilassarsi e a dormire.` : `È ancora un po' all'erta dopo lo spavento (${c}): ogni tanto si volta di scatto.`, v >= 5 ? 6 : 3];
  }

  /* ---------- paure: evitamento ed esposizione ---------- */
  // Le paure nascono dall'indole e da ciò che succede. Evitarle dà sollievo subito ma le fa crescere;
  // affrontarle poco alla volta, se va bene, le spegne; se va male, si radicano di più.
  mappaPaure() {
    if (!this.m.paure) { const P = {}; String((this.s.pers && this.s.pers.paure) || '').split(/,|;| e /).map(x => x.trim().toLowerCase()).filter(x => x.length > 2).slice(0, 4).forEach(x => P[str(x, 60)] = 5); this.m.paure = P; }
    return this.m.paure;
  }
  affronta(d, ora = Date.now()) {
    const P = this.mappaPaure(), trova = q => { q = String(q || '').toLowerCase(); return Object.keys(P).find(k => q.includes(k.slice(0, 10)) || k.includes(q.slice(0, 10))); };
    if (d.nuova_paura) { const k = trova(d.nuova_paura) || str(d.nuova_paura, 60).toLowerCase(); P[k] = Math.min(10, (P[k] || 0) + 4); }
    if (d.paura_affrontata && d.paura_affrontata.cosa) {
      const k = trova(d.paura_affrontata.cosa) || str(d.paura_affrontata.cosa, 60).toLowerCase(), male = /mal|peggio|terr|fug/i.test(d.paura_affrontata.esito || '');
      const prima = P[k] || 3; P[k] = clamp(prima + (male ? 2 : -1.2), 0, 10);
      if (!male && prima >= 6) this.ricorda(`Ho affrontato ${k}, anche se mi terrorizzava. Ce l'ho fatta.`, 7, 'fierezza', this.luogoAttuale || '', ora);
      if (P[k] <= .5) { delete P[k]; this.ricorda(`${k.charAt(0).toUpperCase() + k.slice(1)} non mi fa più paura.`, 6, 'sollievo', '', ora); }
    }
    if (d.evitato) { const k = trova(d.evitato) || str(d.evitato, 60).toLowerCase(); P[k] = Math.min(10, (P[k] || 3) + .4); }
    const ch = Object.keys(P); if (ch.length > 8) { ch.sort((a, b) => P[a] - P[b]); delete P[ch[0]]; }
  }
  paureAttuali() {
    const P = Object.entries(this.mappaPaure()).filter(([, v]) => v >= 2).sort((a, b) => b[1] - a[1]).slice(0, 4); if (!P.length) return ['', 0];
    return [`Cose che gli fanno paura: ${P.map(([k, v]) => `${k} (${v >= 8 ? 'terrore' : v >= 5 ? 'paura vera' : 'un certo timore'})`).join(', ')}. Evitarle gli dà sollievo ma le fa crescere; affrontarle a piccoli passi, quando va bene, le fa calare.`, P[0][1] >= 8 ? 3.5 : 2];
  }

  /* ---------- curiosità: il vuoto di informazione e l'intuizione ---------- */
  // La curiosità è più forte quando si sa un pezzo ma non tutto: ogni indizio la accende di più.
  // Trovare la risposta dà un "ah, ecco!" di piacere, e la cosa capita diventa sapere. Le domande trascurate si spengono.
  indaga(d, ora = Date.now()) {
    const C = this.m.curiosita || (this.m.curiosita = {}), s = this.s, trova = q => { q = String(q || '').toLowerCase(); return Object.keys(C).find(k => { const l = k.toLowerCase(); return l.slice(0, 18) === q.slice(0, 18) || q.includes(l.slice(0, 18)); }); };
    if (d.domanda) { const k = trova(d.domanda) || str(d.domanda, 160); C[k] = C[k] || { forza: 3, indizi: [], t: ora }; C[k].forza = Math.min(10, C[k].forza + .5); C[k].t = ora; }
    if (d.indizio && d.indizio.cosa) { const k = trova(d.indizio.domanda) || str(d.indizio.domanda || 'cosa sta succedendo qui', 160); const x = C[k] || (C[k] = { forza: 3, indizi: [], t: ora }); x.indizi = x.indizi.concat(str(d.indizio.cosa, 120)).slice(-4); x.forza = Math.min(10, x.forza + 1.5); x.t = ora; }
    if (d.risposta_trovata && d.risposta_trovata.risposta) {
      const k = trova(d.risposta_trovata.domanda), q = k || str(d.risposta_trovata.domanda || '', 160), forza = k ? C[k].forza : 3;
      this.ricorda(`Ho capito! ${q ? q.replace(/\?*$/, '?') + ' ' : ''}${d.risposta_trovata.risposta}`, Math.min(9, 5 + forza / 3), 'meraviglia', this.luogoAttuale || '', ora);
      if (!this.m.fatti.includes(d.risposta_trovata.risposta)) { this.m.fatti.push(str(d.risposta_trovata.risposta, 180)); if (this.m.fatti.length > 20) this.m.fatti.shift(); }
      if (k) delete C[k]; s.domande = s.domande.filter(x => !q || x.toLowerCase().slice(0, 18) !== q.toLowerCase().slice(0, 18));
      if (this.m.umore) this.m.umore.valenza = Math.min(5, this.m.umore.valenza + .3 * forza / 3);
    }
    for (const k in C) { C[k].forza -= Math.min(1, (ora - C[k].t) / 864e5 * .7); C[k].t = Math.max(C[k].t, ora - 864e5); if (C[k].forza <= .5) delete C[k]; }
    const ch = Object.keys(C); if (ch.length > 8) { ch.sort((a, b) => C[a].forza - C[b].forza); delete C[ch[0]]; }
  }
  fameDiSapere() {
    const C = Object.entries(this.m.curiosita || {}).sort((a, b) => b[1].forza - a[1].forza); if (!C.length) return ['', 0];
    const [q, x] = C[0];
    return [`La domanda che più lo incuriosisce ora: «${q}»${x.indizi.length ? ` — ha qualche indizio (${x.indizi.join('; ')}) e proprio per questo non riesce a smettere di pensarci: gli manca solo un pezzo` : ''}. ${x.forza >= 7 ? 'È quasi un prurito: cerca, osserva, fa domande, prova.' : ''}`.trim(), x.forza >= 7 ? 4.5 : x.forza >= 4 ? 3 : 1.5];
  }

  /* ---------- piaceri: adattamento e contrasto ---------- */
  // Ci si abitua a tutto: lo stesso piacere ripetuto ogni giorno si sente sempre meno, e torna intenso dopo una pausa.
  // Al contrario, dopo una privazione anche una cosa semplice (un po' di caldo, un sorso d'acqua) sembra un lusso.
  contrasto(prima, n, ora = Date.now()) {
    const S = this.m.sollievi || (this.m.sollievi = []), add = cosa => { if (!S.some(x => x.cosa === cosa && ora - x.t < 6 * 36e5)) { S.push({ cosa, t: ora }); if (S.length > 4) S.shift(); } };
    if (prima.calore < 20 && n.calore - prima.calore >= 12) add('il calore, dopo tanto freddo');
    if (prima.fame < 18 && n.fame - prima.fame >= 15) add('il cibo, dopo tanta fame');
    if (prima.sete < 18 && n.sete - prima.sete >= 15) add('l’acqua, dopo tanta sete');
    if (prima.compagnia < 15 && n.compagnia - prima.compagnia >= 3) add('la compagnia, dopo tanta solitudine');
    this.m.sollievi = S.filter(x => ora - x.t < 4 * 36e5);
  }
  assapora(txt, ora = Date.now()) {
    const P = this.m.piaceri || (this.m.piaceri = {}), k = str(txt, 60).toLowerCase().split(/[,.]/)[0].trim(); if (!k) return;
    const chiave = Object.keys(P).find(x => x.slice(0, 14) === k.slice(0, 14)) || k, x = P[chiave] || (P[chiave] = { volte: 0, t: ora });
    x.volte = Math.max(0, x.volte - (ora - x.t) / 864e5 * 1.5) + 1; x.t = ora; // una pausa di qualche giorno restituisce l'intensità
    const ch = Object.keys(P); if (ch.length > 15) { ch.sort((a, b) => P[a].t - P[b].t); delete P[ch[0]]; }
  }
  piaceriSemplici(ora = Date.now()) {
    const S = (this.m.sollievi || []).filter(x => ora - x.t < 4 * 36e5), P = Object.entries(this.m.piaceri || {}), out = [];
    if (S.length) out.push(`Proprio adesso sente con un'intensità quasi commovente ${S.map(x => x.cosa).join(' e ')}: dopo la privazione, anche la cosa più semplice sembra un lusso.`);
    const abitudine = P.filter(([, x]) => x.volte >= 5).map(([k]) => k).slice(0, 3), nuovi = P.filter(([, x]) => x.volte < 2 && ora - x.t < 864e5).map(([k]) => k).slice(0, 2);
    if (abitudine.length) out.push(`Ormai ci è abituato e non gli dà più il piacere delle prime volte: ${abitudine.join(', ')}.`);
    if (nuovi.length) out.push(`Un piacere scoperto da poco, ancora intenso: ${nuovi.join(', ')}.`);
    return [out.join(' '), S.length ? 4.5 : 1.5];
  }

  /* ---------- le cose lasciate a metà (effetto Zeigarnik) ---------- */
  // Ciò che resta incompiuto non esce dalla testa: torna a galla, punzecchia, distrae. Finirlo dà un sollievo e una
  // soddisfazione sproporzionati. Il mondo chiama interrotto() quando qualcosa gli spezza un'attività.
  interrotto(txt, ora = Date.now()) {
    txt = str(txt, 120); if (!txt) return; const I = this.m.incompiuti || (this.m.incompiuti = []);
    if (!I.some(x => x.txt.slice(0, 20) === txt.slice(0, 20))) { I.push({ txt, t: ora }); if (I.length > 5) I.shift(); }
  }
  chiudiCerchi(d, ora = Date.now()) {
    if (d.lasciato_a_meta) this.interrotto(d.lasciato_a_meta, ora);
    const I = this.m.incompiuti || [];
    if (d.portato_a_termine) {
      const q = String(d.portato_a_termine).toLowerCase(), k = I.findIndex(x => q.includes(x.txt.toLowerCase().slice(0, 12)) || x.txt.toLowerCase().includes(q.slice(0, 12)));
      if (k >= 0) { const x = I.splice(k, 1)[0]; this.ricorda(`Finalmente ho finito: ${x.txt}. Che sollievo.`, 5, 'soddisfazione', this.luogoAttuale || '', ora); this.m.noia = clamp((this.m.noia || 0) - 1, 0, 10); if (this.m.umore) this.m.umore.valenza = Math.min(5, this.m.umore.valenza + .5); }
    }
    this.m.incompiuti = I.filter(x => ora - x.t < 5 * 864e5);
  }
  aMeta(ora = Date.now()) {
    const I = this.m.incompiuti || []; if (!I.length) return ['', 0];
    const fresco = I.some(x => ora - x.t < 12 * 36e5);
    return [`Cose lasciate a metà che gli ronzano in testa: ${I.map(x => x.txt).join('; ')}. Gli tornano in mente nei momenti morti e gli danno un piccolo prurito; finirle gli darebbe un sollievo grande.`, fresco ? 3.5 : 2];
  }

  /* ---------- avversioni apprese (il cibo che ti ha fatto male) ---------- */
  // Basta una volta: se si sta male dopo aver mangiato qualcosa, quel cibo diventa disgustoso, anche se la colpa era d'altro.
  // L'avversione si estende alle cose simili e svanisce solo lentamente; con una fame tremenda però si supera.
  // Il mondo chiama mangiato(cibo) a ogni pasto e staMale() quando arriva un malessere.
  mangiato(cibo, ora = Date.now()) { cibo = str(cibo, 40).toLowerCase(); if (!cibo) return; const P = this.m.pasti || (this.m.pasti = []); P.push({ cibo, t: ora }); if (P.length > 8) P.shift(); }
  staMale(ora = Date.now(), forza = 6) {
    const A = this.m.avversioni || (this.m.avversioni = {}), sosp = (this.m.pasti || []).filter(p => ora - p.t < 8 * 36e5);
    if (!sosp.length) return;
    const ultimo = sosp.at(-1).cibo; // il più recente prende quasi tutta la colpa
    for (const p of sosp) A[p.cibo] = Math.min(10, (A[p.cibo] || 0) + (p.cibo === ultimo ? forza : ora - p.t < 4 * 36e5 ? forza / 6 : 0));
    this.ricorda(`Sono stato male dopo aver mangiato ${ultimo}. Solo a pensarci mi si chiude lo stomaco.`, 7, 'disgusto', this.luogoAttuale || '', ora);
  }
  disgusti(ora = Date.now()) {
    const A = this.m.avversioni || {}; for (const k in A) { A[k] -= .002; if (A[k] <= .5) delete A[k]; } // svanisce in settimane
    const forti = Object.entries(A).filter(([, v]) => v >= 2).sort((a, b) => b[1] - a[1]);
    if (!forti.length) return ['', 0];
    const fame = this.s.corpo.fame < 15;
    return [`Il solo pensiero di mangiare ${forti.map(([k, v]) => `${k}${v >= 6 ? ' (lo disgusta profondamente, e diffida anche di cibi simili)' : ''}`).join(', ')} gli dà la nausea${fame ? ', ma ha così tanta fame che forse si costringerebbe' : ': lo evita anche se è a portata di mano, anche se forse non era colpa sua'}.`, fame ? 4 : 2.5];
  }

  /* ---------- viaggi nel tempo della mente: nostalgia e attesa ---------- */
  // Quando è giù, ha freddo o si sente solo, la mente torna da sola ai momenti belli: la nostalgia consola e punge insieme.
  // Pregustare qualcosa di bello per i giorni a venire tiene su, a volte più della cosa stessa.
  nostalgia(ora = Date.now()) {
    const n = this.s.corpo, giu = this.negativita() >= 8 || n.compagnia < 25 || n.calore < 25 || (this.s.emozioni.solitudine || 0) >= 5;
    const belli = (this.m.episodi || []).filter(e => ora - e.t > 2 * 864e5 && e.imp >= 5 && /gioi|tenerez|meravigl|sollie|speran|gratit|pace|fier|seren|affett|calor/i.test(e.emo || ''));
    const A = (this.m.attese || []).filter(x => ora - x.t < 4 * 864e5), out = [];
    if (giu && belli.length) { const e = belli[Math.floor((ora / 36e5) % belli.length)]; out.push(`Senza volerlo gli torna in mente un momento bello di qualche giorno fa: «${e.txt}». Lo scalda un po', ma gli fa anche sentire la mancanza di com'era.`); }
    if (A.length) out.push(`Pregusta: ${A.map(x => x.txt).join('; ')}. Pensarci lo tiene su.`);
    return [out.join(' '), giu && belli.length ? 4 : A.length ? 2.5 : 0];
  }

  /* ---------- la voce interiore ---------- */
  // Ognuno ha un modo di parlarsi dentro. Fallimenti, vergogna e colpa nutrono il critico interiore ("sei un idiota");
  // conforto ricevuto, piccoli successi e momenti di tenerezza insegnano a parlarsi con gentilezza. Il tono cambia lentamente.
  voce() {
    if (!this.m.voceInterna) { const t = JSON.stringify(this.s.pers || {}).toLowerCase(); this.m.voceInterna = { critica: /perfezion|esigent|insicur|severo|rigid|ansios/.test(t) ? 5 : 3, gentile: /gentil|ottimist|sereno|dolce|paziente/.test(t) ? 5 : 3, ultima: '' }; }
    return this.m.voceInterna;
  }
  parlaASe(d, ora = Date.now()) {
    const v = this.voce(), e = d.emozioni || {}, sp = (k, q) => { v[k] = clamp(v[k] + q, 0, 10); if (q > 0) { const o = k === 'critica' ? 'gentile' : 'critica'; v[o] = clamp(v[o] - q * .4, 0, 10); } }; // una voce che cresce zittisce un po' l'altra
    if ((e.vergogna || 0) >= 5 || d.proposito_infranto || d.contro_coscienza) sp('critica', .5);
    if (/peggio|delu|fallit/i.test(d.esito || '')) sp('critica', .3);
    if (/meglio/i.test(d.esito || '') || d.creazione) sp('gentile', .25);
    if (d.aiuto_ricevuto || (e.tenerezza || 0) >= 5) sp('gentile', .3);
    if (d.dialogo_interiore) { v.ultima = str(d.dialogo_interiore, 160); if (/stupid|idiot|incapac|inutil|non sei capace|colpa tua|fallit|patetic/i.test(v.ultima)) sp('critica', .3); else if (/brav|ce la fai|va bene|tranquill|calma|puoi farcela|non è colpa/i.test(v.ultima)) sp('gentile', .3); }
    sp('critica', -.02); sp('gentile', -.01);
  }
  tonoInteriore() {
    const v = this.voce(), c = v.critica, g = v.gentile;
    const t = c >= 6.5 && c > g + 1 ? 'La sua voce interiore è spesso dura: si rimprovera, si dà dell’incapace, ingigantisce gli errori e sminuisce quello che gli riesce.' : g >= 6.5 && g > c + 1 ? 'Ha imparato a parlarsi con gentilezza: quando sbaglia si dice che va bene, si incoraggia, si consola da solo.' : c >= 5 && g >= 5 ? 'Dentro di lui si alternano una voce severa e una più gentile, e a volte litigano.' : '';
    if (!t && !v.ultima) return ['', 0];
    return [`${t}${v.ultima ? ` Ultimamente si è detto: «${v.ultima}».` : ''}`, c >= 7 ? 4 : 2];
  }

  /* ---------- gratitudine e reciprocità ---------- */
  // Senza dirlo, ognuno tiene un conto di ciò che dà e riceve. Chi riceve molto sente gratitudine e il bisogno di ricambiare
  // (e un po' di imbarazzo se non può); chi dà sempre senza ricevere comincia a sentirsi dato per scontato.
  // Uno scambio equilibrato e frequente fa crescere la fiducia.
  ricambia(chi, d, ora = Date.now()) {
    if (!d.aiuto_ricevuto && !d.dono_fatto) return;
    const X = this.m.scambi || (this.m.scambi = {}), x = X[chi] || (X[chi] = { ricevuto: 0, dato: 0, ultimoRicevuto: '', ultimoDato: '' });
    if (d.aiuto_ricevuto) { x.ricevuto++; x.ultimoRicevuto = str(d.aiuto_ricevuto, 120); }
    if (d.dono_fatto) { x.dato++; x.ultimoDato = str(d.dono_fatto, 120); if (x.ricevuto - x.dato >= 0) this.ricorda(`Ho fatto qualcosa per ${chi}: ${x.ultimoDato}. Mi ha fatto bene.`, 5, 'gratitudine', this.luogoAttuale || '', ora); }
    const tot = x.ricevuto + x.dato, eq = Math.abs(x.ricevuto - x.dato) <= 2;
    if (tot >= 6 && eq && tot % 3 === 0 && this.m.rapporto) this.m.rapporto.fiducia = Math.min(10, this.m.rapporto.fiducia + .5);
  }
  bilancio(chi) {
    const x = (this.m.scambi || {})[chi]; if (!x) return ['', 0];
    const saldo = x.ricevuto - x.dato;
    if (saldo >= 3) return [`Sente che ${chi} gli ha dato molto (l'ultima volta: ${x.ultimoRicevuto}) e di aver ricambiato poco: prova gratitudine e un filo di imbarazzo, ha voglia di fare qualcosa per ${chi}, di sdebitarsi, di fargli un dono.`, saldo >= 5 ? 4.5 : 3];
    if (saldo <= -3) return [`Ultimamente è sempre lui a dare (l'ultima volta: ${x.ultimoDato}) e ${chi} ricambia poco: un po' si sente dato per scontato, anche se non lo direbbe.`, 3];
    if (x.ricevuto + x.dato >= 6) return [`Con ${chi} c'è uno scambio alla pari, fatto di piccoli gesti reciproci: questo lo fa sentire meno solo.`, 1.5];
    return ['', 0];
  }

  /* ---------- attaccamento agli oggetti ---------- */
  // Le cose che usa nei momenti importanti, che ha fatto con le sue mani o che gli sono state date in momenti difficili
  // diventano care: le tiene vicino, a volte ci parla, non le cede volentieri e perderle fa male (effetto dotazione).
  affeziona(d, luogo = '', ora = Date.now()) {
    const O = this.m.oggettiCari || (this.m.oggettiCari = {}), e = d.emozioni || {};
    const tocca = (nome, quanto, perche = '', nomignolo = '') => { nome = str(nome, 40).toLowerCase(); if (!nome) return; const o = O[nome] || (O[nome] = { affetto: 0, ricordo: '', nomignolo: '', t: ora }); o.affetto = Math.min(10, o.affetto + quanto); o.t = ora; if (perche) o.ricordo = str(perche, 140); if (nomignolo) o.nomignolo = str(nomignolo, 30); };
    if (d.oggetto_caro && d.oggetto_caro.oggetto) tocca(d.oggetto_caro.oggetto, 2, d.oggetto_caro.perche, d.oggetto_caro.nomignolo);
    if (d.creazione) tocca(d.creazione.split(/[,.]/)[0], 1.5, 'l’ho fatto con le mie mani');
    if (d.oggetto && !/bacch|noc|fung|pesc|acqua/i.test(d.oggetto)) { const pos = (e.gioia || 0) + (e.tenerezza || 0) + (e.speranza || 0) + (e.meraviglia || 0), neg = (e.paura || 0) + (e.solitudine || 0) + (e.tristezza || 0); tocca(d.oggetto, pos >= 6 || neg >= 8 ? 1 : .3); }
    for (const k in O) { if (ora - O[k].t > 7 * 864e5) O[k].affetto -= .5; if (O[k].affetto <= 0) delete O[k]; }
    const k = Object.keys(O); if (k.length > 12) { k.sort((a, b) => O[a].affetto - O[b].affetto); delete O[k[0]]; }
  }
  // Il mondo può chiamarla quando un oggetto viene perso, rotto o tolto.
  perdeOggetto(nome, ora = Date.now()) {
    const O = this.m.oggettiCari || {}, k = Object.keys(O).find(x => x.includes(String(nome).toLowerCase()) || String(nome).toLowerCase().includes(x)); if (!k) return;
    if (O[k].affetto >= 3) this.perdi(O[k].nomignolo ? `${k}, che chiamava «${O[k].nomignolo}»` : k, Math.min(8, 2 + O[k].affetto * .6), this.luogoAttuale || '', ora);
    delete O[k];
  }
  cosePreziose() {
    const O = Object.entries(this.m.oggettiCari || {}).filter(([, o]) => o.affetto >= 2.5).sort((a, b) => b[1].affetto - a[1].affetto).slice(0, 4);
    if (!O.length) return ['', 0];
    return [`Cose a cui si è affezionato: ${O.map(([k, o]) => `${k}${o.nomignolo ? ` (lo chiama «${o.nomignolo}»)` : ''}${o.ricordo ? ` — ${o.ricordo}` : ''}`).join('; ')}. Le tiene vicine, le tocca quando è inquieto, a volte ci parla; non le cederebbe volentieri e perderle gli farebbe male.`, O[0][1].affetto >= 7 ? 3.5 : 2];
  }

  /* ---------- l'inspiegabile: spiegazioni, superstizioni, presagi ---------- */
  // Davanti a ciò che non capisce, una persona non resta neutra: cerca spiegazioni (naturali o magiche),
  // si costruisce piccoli riti scaramantici e, se le stranezze si ripetono, comincia a sentire che "c'è qualcosa".
  // Il mondo chiama inspiegabile() quando accade qualcosa di straordinario.
  inspiegabile(txt, ora = Date.now()) {
    txt = str(txt, 200); if (!txt) return; const M = this.m.misteri || (this.m.misteri = []);
    const ult = M.at(-1); if (ult && Math.abs(ora - ult.t) < 6e4) { ult.txt = str(ult.txt + ' ' + txt, 240); return; } // stesso evento
    M.push({ txt, ipotesi: '', t: ora }); if (M.length > 8) M.shift();
    this.m.presagi = Math.min(10, (this.m.presagi || 0) + 1.2);
  }
  interpreta(d, ora = Date.now()) {
    const m = this.m, M = m.misteri || (m.misteri = []);
    if (d.spiegazione && d.spiegazione.ipotesi) {
      const k = String(d.spiegazione.mistero || '').toLowerCase().slice(0, 15), x = (k && M.find(z => z.txt.toLowerCase().includes(k))) || M.filter(z => !z.ipotesi).at(-1) || M.at(-1);
      if (x) x.ipotesi = str(d.spiegazione.ipotesi, 160);
      if (/qualcuno|qualcosa|spirit|dio|angel|magi|destino|segno|protegg|vegli|osserv/i.test(d.spiegazione.ipotesi)) m.presagi = Math.min(10, (m.presagi || 0) + .5);
    }
    if (d.rito) { const R = m.riti || (m.riti = []), g = R.find(z => z.txt.toLowerCase().slice(0, 18) === d.rito.toLowerCase().slice(0, 18)); if (g) { g.volte++; g.t = ora; } else { R.push({ txt: str(d.rito, 120), volte: 1, t: ora }); if (R.length > 5) R.shift(); } }
    m.presagi = Math.max(0, (m.presagi || 0) - .01); // senza nuove stranezze la sensazione si affievolisce
  }
  mistero(ora = Date.now()) {
    const m = this.m, M = (m.misteri || []).slice(-3), R = (m.riti || []).filter(z => z.volte >= 2), p = m.presagi || 0, out = [];
    const recente = M.filter(x => ora - x.t < 864e5);
    if (M.length) out.push(`Cose che non sa spiegarsi: ${M.map(x => `«${x.txt}»${x.ipotesi ? ` (si è detto: ${x.ipotesi})` : ' (non ha ancora una spiegazione)'}`).join('; ')}.${recente.length ? ' Ci pensa ancora, cerca una spiegazione, guarda in giro con sospetto o meraviglia.' : ''}`);
    if (R.length) out.push(`Piccoli riti che ormai fa: ${R.map(z => z.txt).join(', ')}. Saltarli lo mette a disagio.`);
    if (p >= 6) out.push('Ha la sensazione forte che in questo luogo ci sia qualcosa o qualcuno che lo osserva o lo protegge: a volte gli parla, a volte ne ha paura, a volte si sente stupido a pensarlo.');
    else if (p >= 3) out.push('Comincia a chiedersi se tutte queste stranezze siano davvero un caso.');
    return [out.join(' '), recente.length ? 5.5 : p >= 6 ? 4 : R.length ? 2.5 : 2];
  }

  /* ---------- memoria prospettica: ricordarsi di fare le cose ---------- */
  // Si ripromette di fare cose più tardi; gli tornano in mente quando il posto o il momento giusto glielo ricordano,
  // ma con la mente stanca o troppo presa le dimentica, e a volte se ne accorge quando è troppo tardi.
  ripromettiti(d, ora = Date.now()) {
    const P = this.m.promemoria || (this.m.promemoria = []), simile = (a, b) => a.toLowerCase().slice(0, 20) === b.toLowerCase().slice(0, 20);
    if (d.promemoria && d.promemoria.cosa && !P.some(x => simile(x.cosa, d.promemoria.cosa))) { P.push({ cosa: str(d.promemoria.cosa, 140), quando: str(d.promemoria.quando || '', 80), t: ora }); if (P.length > 6) P.shift(); }
    if (d.promemoria_fatto) this.m.promemoria = P.filter(x => !simile(x.cosa, d.promemoria_fatto) && !String(d.promemoria_fatto).toLowerCase().includes(x.cosa.toLowerCase().slice(0, 15)));
    for (const x of this.m.promemoria.filter(x => ora - x.t > 2 * 864e5)) this.annota(`Si accorge all'improvviso di non aver mai fatto ciò che si era ripromesso: ${x.cosa}.`);
    this.m.promemoria = this.m.promemoria.filter(x => ora - x.t <= 2 * 864e5);
  }
  cosaDaFare(ora = Date.now(), luogo = '', nomeLuogo = '') {
    const P = this.m.promemoria || []; if (!P.length) return ['', 0];
    const fascia = Umano.fascia(ora).replace(/^(al|la|il|di|verso) /, ''), fm = this.m.faticaMentale || 0;
    const spunto = x => { const q = x.quando.toLowerCase(); return (luogo && q.includes(String(luogo).toLowerCase())) || (nomeLuogo && q.includes(String(nomeLuogo).toLowerCase().split(' ').pop())) || q.includes(fascia); };
    const affiora = P.filter(x => spunto(x) || Math.random() < (fm >= 7 ? .1 : fm >= 4 ? .3 : .55));
    if (!affiora.length) return ['', 0];
    return [`Gli torna in mente che si era ripromesso di: ${affiora.map(x => x.cosa).join('; ')}.${affiora.some(spunto) ? ' Questo posto o questo momento glielo ha ricordato.' : ''}`, affiora.some(spunto) ? 5.5 : 3];
  }

  /* ---------- tensione nel corpo e sfogo ---------- */
  // Lo stress che non trova via d'uscita si accumula nel corpo: stomaco chiuso, mal di testa, spalle rigide, cuore in gola.
  // Il sonno e il riposo la sciolgono piano; uno sfogo (piangere, urlare, sfinirsi) la scarica di colpo, e dopo ci si sente svuotati ma più leggeri.
  accumulaTensione(minuti, dorme, attivita) {
    const m = this.m, k = minuti / 60, stress = this.negativita() / 10 + this.pesoPreoccupazioni() / 12 + (m.colpa ? m.colpa.peso / 10 : 0) + (this.s.febbre > 40 ? .5 : 0);
    const scarica = dorme ? .5 : attivita === 'lavora' || attivita === 'cammina' ? .25 : attivita === 'ferma' && stress < 1 ? .2 : 0;
    m.tensione = clamp((m.tensione || 0) + (stress * .25 - scarica) * k, 0, 10);
  }
  sfoga(come, ora = Date.now()) {
    const m = this.m, prima = m.tensione || 0; m.tensione = Math.max(0, prima - 5); m.ultimoSfogo = ora;
    if (m.frustrazione) { m.frustrazione.livello = this.livelloFrustrazione(ora) * .3; m.frustrazione.t = ora; }
    const e = this.s.emozioni; for (const k of ['rabbia', 'paura', 'tristezza', 'vergogna']) if (e[k]) e[k] = Math.max(0, e[k] - 2);
    this.s.corpo.energia = clamp(this.s.corpo.energia - 6);
    if (prima >= 5) this.ricorda(`Non ce l'ho più fatta e mi sono sfogato (${str(come, 120)}). Dopo mi sentivo svuotato, ma più leggero.`, 6, 'sollievo', this.luogoAttuale || '', ora);
  }
  somatizza(ora = Date.now()) {
    const t = this.m.tensione || 0, n = this.s.corpo; if (t < 3) return ['', 0];
    const S = [];
    if (this.pesoPreoccupazioni() >= 6 || (this.s.emozioni.paura || 0) >= 5) S.push(n.fame < 40 ? 'ha lo stomaco chiuso: dovrebbe mangiare ma non ne ha voglia' : 'ha un nodo allo stomaco');
    if (t >= 5) S.push('le spalle e la mascella sono rigide, ha un cerchio alla testa');
    if ((this.s.emozioni.rabbia || 0) >= 5) S.push('ha i pugni stretti senza accorgersene');
    if ((this.s.emozioni.tristezza || 0) >= 5 || (this.m.lutti || []).length) S.push('ha un peso sul petto e il pianto in gola');
    if (!S.length) S.push('si sente teso e irrequieto, senza sapere bene perché');
    const recente = this.m.ultimoSfogo && ora - this.m.ultimoSfogo < 3 * 36e5;
    return [`Il corpo porta il peso della tensione: ${S.join('; ')}.${t >= 7.5 ? ' È al limite: basta poco perché scoppi a piangere, sbotti o crolli.' : ''}${recente ? ' Da poco si è sfogato, e un po’ di quella pressione se n’è andata.' : ''}`, t >= 7.5 ? 7 : t >= 5 ? 5 : 3];
  }

  /* ---------- sogni ---------- */
  // Di notte la mente rimescola i residui emotivi del giorno, le paure, i desideri e i lutti in immagini strane.
  // Con molto stress arrivano gli incubi; certi simboli ritornano; spesso al risveglio resta solo un'emozione.
  materialeSogno(ora = Date.now()) {
    const m = this.m, pe = this.s.pers || {}, giorno = (m.episodi || []).filter(e => ora - e.t < 864e5).sort((a, b) => b.imp - a.imp).slice(0, 5);
    const stress = this.negativita() + this.pesoPreoccupazioni() / 2 + (m.lutti || []).filter(x => ['stordimento', 'protesta', 'tristezza'].includes(this.faseLutto(x, ora))).length * 6;
    const ric = Object.entries(m.motivi || {}).filter(([, v]) => v >= 2).map(([k]) => k).slice(0, 3);
    return `Materiale per i sogni di stanotte: residui della giornata: ${giorno.map(e => e.txt.replace(/[.\s]+$/, '')).join(' / ') || 'pochi'}. Paure profonde: ${pe.paure || '—'}. Desideri: ${pe.desideri || '—'}.${(m.lutti || []).length ? ' Perdite: ' + m.lutti.map(x => x.txt).join(', ') + '.' : ''}${ric.length ? ` Immagini che tornano spesso nei suoi sogni: ${ric.join(', ')}.` : ''} ${stress >= 16 ? 'È molto provato: è probabile un incubo.' : stress <= 4 ? 'È sereno: il sogno può essere dolce o buffo.' : ''}`;
  }
  sogna(sg, ora = Date.now()) {
    const s = this.s, m = this.m, o = typeof sg === 'string' ? { racconto: sg, ricorda: 'tutto' } : sg || {};
    const x = { txt: str(o.racconto || '', 360), tipo: str(o.tipo || 'sogno', 30), simbolo: str(o.simbolo || '', 40).toLowerCase(), emo: str(o.emozione || '', 60), ricorda: str(o.ricorda || 'frammenti', 20), t: ora };
    if (!x.txt) return;
    if (x.simbolo) { const M = m.motivi || (m.motivi = {}); M[x.simbolo] = (M[x.simbolo] || 0) + 1; const k = Object.keys(M); if (k.length > 20) { k.sort((a, b) => M[a] - M[b]); delete M[k[0]]; } if (M[x.simbolo] >= 2 && !/ricorr/.test(x.tipo)) x.tipo += ' (ricorrente)'; }
    const S = m.sogni || (m.sogni = []); S.push(x); if (S.length > 10) S.shift();
    s.sogno = /niente/i.test(x.ricorda) ? '' : /framm/i.test(x.ricorda) ? x.txt.split(/[.!?]/)[0] + '… (il resto è sfumato)' : x.txt;
    const incubo = /incub/i.test(x.tipo);
    if (incubo) { s.emozioni = Object.assign({}, s.emozioni, { paura: Math.max(s.emozioni.paura || 0, 5) }); if (m.umore) m.umore.valenza = Math.max(-5, m.umore.valenza - 1); }
    else if (/sere|gioi|dolc|pace|tenerez|felic/i.test(x.emo) && m.umore) m.umore.valenza = Math.min(5, m.umore.valenza + .5);
    if (incubo || /ricorr/.test(x.tipo)) this.ricorda(`Ho sognato ${x.simbolo ? 'di nuovo ' + x.simbolo : 'una cosa'} che non riesco a togliermi dalla testa.`, incubo ? 6 : 4, incubo ? 'paura' : 'inquietudine', '', ora);
  }
  residuoSogno(ora = Date.now()) {
    const x = (this.m.sogni || []).at(-1); if (!x || ora - x.t > 5 * 36e5) return ['', 0];
    const inc = /incub/i.test(x.tipo);
    return [`Si è svegliato da ${inc ? 'un incubo' : 'un sogno'}${/ricorr/.test(x.tipo) ? ' che torna spesso' : ''}${x.emo ? ` e gli è rimasta addosso ${x.emo}` : ''}${/niente/i.test(x.ricorda) ? ', anche se non ricorda nulla di cosa ha sognato' : ''}. Ci ripensa a tratti, cerca di capire cosa volesse dire.`, inc ? 6 : 3];
  }

  /* ---------- attaccamento: vicinanza e distacco ---------- */
  // Ognuno vive i legami a modo suo: chi è sicuro sente la mancanza ma resta tranquillo; chi è ansioso teme
  // l'abbandono, si agita nelle assenze e al ritorno oscilla tra sollievo e rimprovero; chi è evitante minimizza
  // il bisogno degli altri e, dopo tanta vicinanza, sente il bisogno di spazio.
  stileAttaccamento() { const a = String((this.s.pers && this.s.pers.attaccamento) || '').toLowerCase(); return /ansi/.test(a) ? 'ansioso' : /evit/.test(a) ? 'evitante' : 'sicuro'; }
  contatta(insieme, minuti, ora = Date.now()) {
    const c = this.m.contatto || (this.m.contatto = { ultimo: 0, inizio: 0, vicino: 0 });
    if (insieme) {
      const assenza = c.ultimo ? (ora - minuti * 6e4 - c.ultimo) / 36e5 : 0;
      if (assenza >= 6 && this._comp) this.ricorda(`Ho rivisto ${this._comp} dopo ${assenza >= 24 ? 'giorni' : 'tante ore'}.`, 5, this.stileAttaccamento() === 'ansioso' ? 'sollievo' : 'gioia', this.luogoAttuale || '', ora);
      if (!c.vicino) c.inizio = ora; c.vicino = Math.min(2000, c.vicino + minuti); c.ultimo = ora;
    } else c.vicino = Math.max(0, c.vicino - minuti * 1.5);
  }
  legame_(ora = Date.now()) {
    const c = this.m.contatto || {}, chi = this._comp || 'il suo compagno', st = this.stileAttaccamento();
    if (!c.ultimo) return ['', 0];
    const h = (ora - c.ultimo) / 36e5;
    if (h < .3) {
      if (st === 'evitante' && c.vicino > 240) return [`Sta con ${chi} da tanto: per quanto gli voglia bene, sente il bisogno di un po' di spazio e tende a mostrarsi più autosufficiente di quanto sia.`, 4];
      if (st === 'ansioso') return [`Con ${chi} vicino si sente più tranquillo, ma ne cerca conferme, ha paura di dargli fastidio o di perderlo.`, 3];
      return ['', 0];
    }
    if (st === 'ansioso') return h > 3 ? [`${chi.charAt(0).toUpperCase() + chi.slice(1)} non si fa vedere da ${h > 24 ? 'giorni' : 'ore'}: si chiede dove sia, se tornerà, se ha fatto qualcosa di sbagliato; è inquieto e quando lo rivedrà proverà sollievo misto a rimprovero.`, Math.min(8, 4 + h / 4)] : ['', 0];
    if (st === 'evitante') return h > 24 ? [`Non vede ${chi} da giorni; dice a sé stesso che non gli importa, ma ogni tanto si guarda intorno.`, 3] : ['', 0];
    return h > 8 ? [`Gli manca un po' ${chi}, che non vede da ${h > 24 ? 'giorni' : 'parecchie ore'}, ma è fiducioso che tornerà.`, 3] : ['', 0];
  }

  /* ---------- attenzione: cosa arriva alla coscienza ---------- */
  // La mente non vede tutto insieme: solo i pochi pensieri più forti del momento sono in primo piano;
  // gli altri restano sullo sfondo e influenzano senza essere notati. Stanchezza e sonno restringono il campo.
  campoAttenzione(ora = Date.now()) {
    const fm = this.m.faticaMentale || 0, v = this.vigilanza ? this.vigilanza(ora) : 5;
    return Math.max(2, 5 - (fm >= 6 ? 1 : 0) - (fm >= 8.5 ? 1 : 0) - (v < 3 ? 1 : 0) - (this.negativita() >= 20 ? 1 : 0)); // il dolore forte monopolizza
  }
  coscienza_(w = {}) {
    const ora = w.ora || Date.now(), m = this.m, h = new Date(ora).getHours(), notte = h >= 21 || h < 6, neg = this.negativita();
    const fasi = (m.lutti || []).map(x => this.faseLutto(x, ora)), r = this.s.ritmo || {};
    const voci = [
      ['il legame', ...this.legame_(ora)],
      ['il sogno', ...this.residuoSogno(ora)],
      ['l’inspiegabile', ...this.mistero(ora)],
      ['le cose care', ...this.cosePreziose()],
      ['la voce interiore', ...this.tonoInteriore()],
      ['la nostalgia e l’attesa', ...this.nostalgia(ora)],
      ['i disgusti', ...this.disgusti(ora)],
      ['le cose a metà', ...this.aMeta(ora)],
      ['i piaceri', ...this.piaceriSemplici(ora)],
      ['la curiosità', ...this.fameDiSapere()],
      ['le paure', ...this.paureAttuali()],
      ['l’allerta', ...this.ipervigilanza(ora)],
      ['il senso di farcela', ...this.sensoEfficacia(ora)],
      ['i rimpianti', ...this.rimpianti_(ora)],
      ['la cura di sé', ...this.dignita(ora)],
      ['la pazienza', ...this.irritabilita(ora)],
      ['l’imitazione', ...this.ispirazioni(ora)],
      ['il senso', ...this.vuoto(ora)],
      ['le cose rimandate', ...this.daRimandare(ora)],
      ['un ricordo improvviso', ...this.ricordoInvolontario(w, ora)],
      ['la voglia di giocare', ...this.giocosita(ora)],
      ['la meraviglia', ...this.meraviglia(ora)],
      ['il dolore', ...this.sentiDolore(ora)],
      ['il rancore', ...this.risentimento(ora)],
      ['l’orientamento', ...this.orientamento(w, ora)],
      ['la luce', ...this.luceUmore(ora)],
      ['la paura di restare senza', ...this.mentalitaScarsita(ora)],
      ['il corpo dentro', ...this.sentireChimico(ora)],
      ['la voglia di consolarsi col cibo', ...this.fameEmotiva_(ora)],
      ['l’audacia', ...this.propensioneRischio(ora)],
      ['i problemi irrisolti', ...this.incubazione(ora)],
      ['lo sguardo degli altri', ...this.sguardoAltrui(w, ora)],
      ['le ricorrenze', ...this.anniversari(ora)],
      ['le scelte fatte', ...this.dissonanza(ora)],
      ['la gelosia', ...this.gelosia_(ora)],
      ['l’umore degli altri', ...this.contagioEmotivo(w, ora)],
      ['la mente che vaga', ...this.menteVaga(w, ora)],
      ['la forza ritrovata', ...this.resilienza_(ora)],
      ['la compassione', ...this.empatia(ora)],
      ['la forma fisica', ...this.formaFisica(ora)],
      ['le prime impressioni', ...this.impressioni_(w, ora)],
      ['il bisogno di decidere da sé', ...this.reattanza(ora)],
      ['i gusti', ...this.gusti_(ora)],
      ['il corpo che tradisce', ...this.corpoTradisce(ora)],
      ['i segreti', ...this.segreti(w, ora)],
      ['il sonno che non arriva', ...this.sonnoDifficile(ora)],
      ['la pratica', ...this.ruggine(ora)],
      ['ciò che prova', ...this.consapevolezzaEmotiva(ora)],
      ['la fine', ...this.pensieroDellaFine(ora)],
      ['quanto vale', ...this.stimaPercepita(ora)],
      ['i tempi', ...this.tempiPrevisti(ora)],
      ['lo sfondo', ...this.abituazione(w, ora)],
      ['la musica', ...this.musica(ora)],
      ['raccontare', ...this.bisognoDiRaccontare(w, ora)],
      ['il dare e ricevere', ...this.bilancio(this._comp || 'il compagno')],
      ['le cose da fare', ...this.cosaDaFare(ora, w.luogo, w.nomeLuogo)],
      ['la tensione nel corpo', ...this.somatizza(ora)],
      ['il lutto', this.lutto(ora, w.luogo), fasi.some(f => f === 'stordimento' || f === 'protesta') ? 9 : fasi.includes('tristezza') ? 7 : 3.5],
      ['la coscienza', this.voceCoscienza(), 3 + (m.colpa ? m.colpa.peso * .6 : 0)],
      ['la voglia di cedere', this.autocontrollo(ora), this.forzaVolonta(ora) < 2.5 ? 6.5 : 3],
      ['le preoccupazioni', this.ruminazione(ora), this.pesoPreoccupazioni() / 2 + (notte ? 3 : 0)],
      ['il sonno', this.statoVeglia(ora), (r.inerzia > .3 || this.vigilanza(ora) < 2.5 || r.debito > 10) ? 7.5 : 3],
      ['la stanchezza mentale', this.statoMente(), (m.faticaMentale || 0) >= 8 ? 7 : 3],
      ['la noia', this.statoNoia(), (m.noia || 0) >= 7 ? 6 : 3],
      ['le aspettative', this.cosaSiAspetta(), m.aspettativa && m.aspettativa.txt ? 5 : 2.5],
      ['come consolarsi', this.comeSiConsola(), neg >= 8 ? 6 : 1.5],
      ['il tempo', this.tempoSoggettivo(ora), m.flusso && ora - m.flusso.t < 3 * 36e5 ? 4.5 : 2.5],
      ['l’umorismo', this.sensoUmorismo(), neg >= 7 && neg < 22 ? 4 : 2]
    ].filter(x => x[1]).sort((a, b) => b[2] - a[2]);
    const n = this.campoAttenzione(ora), primo = voci.slice(0, n), fondo = voci.slice(n);
    return `IN PRIMO PIANO NELLA SUA MENTE (ciò a cui sta davvero pensando o che sente con forza):\n${primo.map(x => '- ' + x[1]).join('\n') || '- niente di particolare'}${fondo.length ? `\nSullo sfondo, quasi senza accorgersene (influenza il suo comportamento ma non ci pensa): ${fondo.map(x => x[0]).join(', ')}.` : ''}${n <= 3 ? '\nLa sua attenzione è ristretta: fatica a tenere in mente più di una o due cose, si dimentica il resto.' : ''}`;
  }

  /* ---------- autocontrollo e tentazioni ---------- */
  // La forza di volontà dipende dall'indole ma anche da fame, sonno, stanchezza e stress: chi è a pezzi cede più facilmente.
  // Resistere costa fatica; cedere dà piacere subito e poi, spesso, un po' di rimorso. I cedimenti ripetuti cambiano come si vede.
  forzaVolonta(ora = Date.now()) {
    const n = this.s.corpo, r = this.s.ritmo || {}, pe = this.s.pers, base = pe && !isNaN(+pe.autocontrollo) ? +pe.autocontrollo : 5;
    let f = base - (n.fame < 25 ? 1.5 : 0) - (n.energia < 25 ? 1.5 : 0) - Math.max(0, (r.debito || 0) - 4) * .2 - Math.max(0, (this.m.faticaMentale || 0) - 4) * .4 - this.negativita() / 12;
    const T = (this.m.tentazioni || []).filter(x => ora - x.t < 4 * 36e5 && !x.ceduto).length; f -= T * .6; // resistere di continuo logora
    return clamp(f, 0, 10);
  }
  tenta(txt, ceduto, ora = Date.now()) {
    const T = this.m.tentazioni || (this.m.tentazioni = []); T.push({ txt: str(txt, 120), ceduto: !!ceduto, t: ora }); if (T.length > 10) T.shift();
    if (ceduto) { const p = (this.m.propositi || []).find(x => x.txt && txt && x.txt.toLowerCase().split(' ').some(w => w.length > 4 && txt.toLowerCase().includes(w))); if (p) p.infranti++; }
    else this.m.faticaMentale = clamp((this.m.faticaMentale || 0) + .6, 0, 10);
  }
  autocontrollo(ora = Date.now()) {
    const f = this.forzaVolonta(ora), T = (this.m.tentazioni || []).slice(-6), ced = T.filter(x => x.ceduto).length, res = T.length - ced;
    const stato = f < 2.5 ? 'In questo momento ha pochissima forza di volontà: gli impulsi (mangiare tutto subito, mollare, rimandare, scattare) vincono facilmente.' : f < 4.5 ? 'La sua forza di volontà è un po’ fiacca: rimanda volentieri ciò che costa fatica e cede più facilmente agli impulsi.' : f > 7.5 ? 'Si sente padrone di sé: riesce a rinunciare a un piacere oggi per qualcosa di meglio domani.' : '';
    const storia = T.length >= 3 ? (ced >= 4 ? ` Di recente ha ceduto spesso (${[...new Set(T.filter(x => x.ceduto).map(x => x.txt))].slice(-3).join(', ')}): un po' si giustifica, un po' si sente debole.` : res >= 4 ? ' Di recente ha resistito spesso alle tentazioni e ne è fiero, anche se è stancante.' : '') : '';
    return stato + storia;
  }

  /* ---------- teoria della mente ---------- */
  // Si fa un'idea di cosa pensano e vogliono gli altri, attribuisce intenzioni (a volte sbagliando),
  // nota reticenze e stranezze e se le porta dietro finché non trovano una spiegazione.
  immagina(chi, d, ora = Date.now()) {
    if (!d.idea_compagno && !d.sospetto && !d.sospetto_chiarito) return;
    const A = this.m.altri || (this.m.altri = {}), x = A[chi] || (A[chi] = { idea: '', sospetti: [], t: ora });
    if (d.idea_compagno) x.idea = str(d.idea_compagno, 180);
    if (d.sospetto && !x.sospetti.some(z => z.toLowerCase().slice(0, 20) === d.sospetto.toLowerCase().slice(0, 20))) { x.sospetti.push(str(d.sospetto, 160)); if (x.sospetti.length > 4) x.sospetti.shift(); }
    if (d.sospetto_chiarito) x.sospetti = x.sospetti.filter(z => z.toLowerCase().slice(0, 20) !== d.sospetto_chiarito.toLowerCase().slice(0, 20));
    x.t = ora;
  }
  menteAltrui(chi) {
    const x = (this.m.altri || {})[chi];
    const base = `Come ogni persona, si chiede cosa pensi davvero ${chi}: ne interpreta silenzi, toni e gesti, gli attribuisce intenzioni e sentimenti (a volte proiettando i propri o sbagliando), e se nota reticenze se ne ricorda.`;
    if (!x) return base;
    return `${base}${x.idea ? ` L’idea che si è fatto ultimamente di ${chi}: ${x.idea}.` : ''}${x.sospetti.length ? ` Piccoli dubbi che si porta dietro: ${x.sospetti.join(' / ')}. Non lo ossessionano, ma ogni tanto ci ripensa o fa una domanda per capire.` : ''}`;
  }

  /* ---------- flusso e tempo soggettivo ---------- */
  // Quando un'attività è alla sua portata ma lo impegna, ci si perde dentro: il tempo vola, fame e pensieri spariscono.
  // Quando si annoia, è triste o aspetta, il tempo non passa mai. Il conto dei giorni è suo, e può sbagliarlo.
  assorbi(abilita, livello, ora = Date.now()) {
    const m = this.m, ok = livello >= 1.5 && livello <= 8.5 && (m.faticaMentale || 0) < 6.5 && this.negativita() < 16;
    if (ok) { m.flusso = { abilita: str(abilita, 40), t: ora }; m.noia = clamp((m.noia || 0) - 1, 0, 10); if (m.umore) m.umore.valenza = Math.min(5, m.umore.valenza + .3); }
  }
  scorriTempo(d, ora = Date.now()) {
    const m = this.m; if (!m.inizio) m.inizio = ora;
    const dur = +d.durata || 0; if (!dur) return;
    const inFlusso = m.flusso && ora - m.flusso.t < 3 * 36e5, lento = (m.noia || 0) >= 5 || this.negativita() >= 14;
    const f = inFlusso ? .4 : lento ? 1.8 : 1;
    if (f !== 1 && dur >= 20) this.annota(inFlusso ? 'Il tempo è volato: quando ha alzato la testa era passato molto più di quanto pensasse.' : `Il tempo non passava mai: gli è sembrato quasi il doppio.`);
    m.giorniPercepiti = Math.max(0, (m.giorniPercepiti || 0) + dur * f / 1440);
  }
  tempoSoggettivo(ora = Date.now()) {
    const m = this.m, out = [];
    if (m.flusso && ora - m.flusso.t < 3 * 36e5) out.push(`Di recente si è perso completamente in ciò che faceva (${m.flusso.abilita}): è stato bello, quasi non si è accorto del resto, ha voglia di rifarlo.`);
    else if ((m.noia || 0) >= 5 || this.negativita() >= 14) out.push('Le ore si trascinano lente.');
    const g = m.giorniPercepiti || 0;
    if (g >= 1.5) out.push(`Crede di essere qui da circa ${Math.round(g)} giorni, ma tiene il conto a sensazione e potrebbe sbagliarsi.`);
    return out.join(' ');
  }

  /* ---------- perdita e lutto ---------- */
  // Perdere ciò a cui si tiene non si supera in un momento: prima lo stordimento e il rifiuto, poi la protesta
  // (rabbia, ricerca, "se solo..."), poi la tristezza vera, infine un ricordo dolce-amaro. I luoghi legati alla perdita la riaprono.
  // Il mondo può chiamare perdi() quando accade qualcosa; anche la mente può riconoscerla da sola.
  perdi(txt, peso = 6, luogo = '', ora = Date.now()) {
    txt = str(txt, 140); if (!txt) return; const L = this.m.lutti || (this.m.lutti = []);
    const g = L.find(x => x.txt.toLowerCase().slice(0, 20) === txt.toLowerCase().slice(0, 20)); if (g) { g.peso = Math.min(10, g.peso + 1); return; }
    L.push({ txt, peso: clamp(+peso || 6, 1, 10), t: ora, luogo }); if (L.length > 6) L.shift();
    this.ricorda(`Ho perso ${txt}.`, Math.min(10, 5 + peso / 2), 'dolore', luogo, ora);
    if (luogo) this.sentiLuogo(luogo, -1.5, 0);
  }
  faseLutto(x, ora = Date.now()) {
    const g = (ora - x.t) / 864e5 / Math.max(.3, x.peso / 4); // le perdite grandi durano di più
    return g < .15 ? 'stordimento' : g < 1 ? 'protesta' : g < 3.5 ? 'tristezza' : g < 10 ? 'accettazione' : '';
  }
  lutto(ora = Date.now(), luogo = '') {
    const L = this.m.lutti || []; this.m.lutti = L.filter(x => this.faseLutto(x, ora));
    const F = { stordimento: 'non riesce ancora a crederci, si sente intorpidito, a tratti fa come se non fosse successo', protesta: 'oscilla tra rabbia, il bisogno di cercare ancora, i «se solo avessi...» e i patti con sé stesso', tristezza: 'sente adesso tutto il vuoto: malinconia, poca voglia di fare, momenti in cui crolla all’improvviso', accettazione: 'il dolore si è fatto ricordo: ci pensa con una tristezza più quieta, a volte con gratitudine' };
    return this.m.lutti.map(x => `Ha perso ${x.txt}: ${F[this.faseLutto(x, ora)]}.${luogo && x.luogo === luogo ? ' Questo posto glielo ricorda e riapre la ferita.' : ''}`).join(' ');
  }

  /* ---------- valori, propositi e senso di colpa ---------- */
  // Ha cose che per lui contano e fa promesse a sé stesso. Tradirle lascia un senso di colpa che pesa,
  // finché non rimedia, non si giustifica o il tempo non lo stempera; mantenerle gli dà rispetto di sé.
  coscienza(d, ora = Date.now()) {
    const m = this.m, P = m.propositi || (m.propositi = []), V = m.valori || (m.valori = []), simile = (a, b) => a.toLowerCase().slice(0, 22) === b.toLowerCase().slice(0, 22);
    if (d.valore) { const v = V.find(x => simile(x.txt, d.valore)); if (v) v.forza = Math.min(10, v.forza + 1); else { V.push({ txt: str(d.valore, 80), forza: 3 }); if (V.length > 6) { V.sort((a, b) => b.forza - a.forza); V.length = 6; } } }
    if (d.proposito && !P.some(x => simile(x.txt, d.proposito))) { P.push({ txt: str(d.proposito, 140), t: ora, infranti: 0, mantenuti: 0 }); if (P.length > 5) P.shift(); }
    if (d.proposito_mantenuto) { const p = P.find(x => simile(x.txt, d.proposito_mantenuto)); if (p) p.mantenuti++; if (m.colpa) m.colpa.peso -= 1.5; }
    const tradito = d.proposito_infranto || d.contro_coscienza;
    if (tradito) {
      const p = d.proposito_infranto && P.find(x => simile(x.txt, d.proposito_infranto)); if (p) p.infranti++;
      m.colpa = { txt: str(tradito, 140), peso: Math.min(10, (m.colpa ? m.colpa.peso : 0) + (d.contro_coscienza ? 4 : 2.5)), t: ora };
      this.ricorda(`Non sono stato all'altezza: ${tradito}`, 6, 'vergogna', this.luogoAttuale || '', ora);
    }
    if (m.colpa) { m.colpa.peso -= Math.min(2, (ora - m.colpa.t) / 864e5 * 2); m.colpa.t = Math.max(m.colpa.t, ora - 864e5); if (m.colpa.peso <= .5) m.colpa = null; }
    m.propositi = P.filter(x => x.infranti < 3 || x.mantenuti > x.infranti);
  }
  voceCoscienza() {
    const m = this.m, V = (m.valori || []).slice().sort((a, b) => b.forza - a.forza).slice(0, 4), P = (m.propositi || []).slice(-3), c = m.colpa, out = [];
    if (V.length) out.push(`Ciò che per lui conta (anche se non lo direbbe così): ${V.map(v => v.txt).join(', ')}. Le scelte che vanno contro queste cose gli costano.`);
    if (P.length) out.push(`Promesse che si è fatto: ${P.map(p => `«${p.txt}»${p.infranti ? ` (già tradita ${p.infranti === 1 ? 'una volta' : p.infranti + ' volte'})` : p.mantenuti ? ' (finora mantenuta)' : ''}`).join(', ')}.`);
    if (c && c.peso >= 1) out.push(c.peso >= 5 ? `Si sente in colpa per «${c.txt}»: ci ripensa, cerca di rimediare o di giustificarsi, a volte si punisce un po'.` : `Gli resta un piccolo rimorso per «${c.txt}».`);
    return out.join(' ');
  }

  /* ---------- aspettative, sorpresa e delusione ---------- */
  // Prima di agire si aspetta qualcosa; poi confronta con com'è andata. Lo scarto genera sorpresa,
  // sollievo o delusione, e col tempo impara cosa aspettarsi da ogni azione e dal futuro in generale.
  confrontaAspettativa(d, ora = Date.now()) {
    const m = this.m, a = m.aspettativa, E = m.esiti || (m.esiti = {});
    if (a && d.esito) {
      const e = /meglio|sorpres.*bell|oltre/i.test(d.esito) ? 1 : /peggio|delu|male|fallit/i.test(d.esito) ? -1 : 0, k = a.azione.toLowerCase();
      E[k] = Math.max(-3, Math.min(3, (E[k] || 0) * .8 + e));
      m.ottimismo = Math.max(-5, Math.min(5, (m.ottimismo || 0) + (e > 0 ? .3 : e < 0 ? -.4 : .05)));
      if (e && a.txt) this.ricorda(`${e > 0 ? 'Mi aspettavo' : 'Speravo'}: «${a.txt}». E invece è andata ${e > 0 ? 'meglio' : 'peggio'}.`, e < 0 ? 5 : 4, e > 0 ? 'sorpresa' : 'delusione', a.luogo || '', ora);
      const ch = Object.keys(E); if (ch.length > 25) { ch.sort((x, y) => Math.abs(E[x]) - Math.abs(E[y])); delete E[ch[0]]; }
    }
    m.aspettativa = d.azione ? { azione: str(d.azione, 60), txt: str(d.aspettativa || '', 160), luogo: this.luogoAttuale || '', t: ora } : null;
  }
  cosaSiAspetta() {
    const m = this.m, a = m.aspettativa, E = Object.entries(m.esiti || {}), o = m.ottimismo || 0, out = [];
    if (a && a.txt) out.push(`L'ultima volta (${a.azione}) si aspettava: «${a.txt}». Confronta con ciò che è successo davvero; se è andata diversamente prova sorpresa, sollievo o delusione.`);
    const bene = E.filter(([, v]) => v >= 1.5).map(([k]) => k).slice(0, 3), male = E.filter(([, v]) => v <= -1.5).map(([k]) => k).slice(0, 3);
    if (bene.length) out.push(`Per esperienza, ${bene.join(', ')} di solito va meglio di quanto teme.`);
    if (male.length) out.push(`Invece ${male.join(', ')} spesso lo ha deluso: ci prova con meno speranza, o lo evita.`);
    if (o >= 2) out.push('Ha imparato ad aspettarsi che le cose si aggiustino: è più fiducioso e osa di più.');
    else if (o <= -2) out.push('Ha imparato ad aspettarsi il peggio: si prepara alle delusioni, rinuncia prima, a volte non ci prova nemmeno.');
    return out.join(' ');
  }

  /* ---------- umorismo ---------- */
  // Ognuno ha il suo modo di ridere: l'umorismo sdrammatizza, allenta paura e tensione, fa passare la noia.
  // Le battute che gli sono piaciute tornano e diventano scherzi ricorrenti, piccoli riti privati.
  scherza(txt, ora = Date.now()) {
    txt = str(txt, 160); if (!txt) return; const B = this.m.battute || (this.m.battute = []);
    const simile = B.find(b => b.txt.toLowerCase().slice(0, 18) === txt.toLowerCase().slice(0, 18));
    if (simile) { simile.volte++; simile.t = ora; } else { B.push({ txt, volte: 1, t: ora }); if (B.length > 15) { B.sort((a, b) => b.volte - a.volte || b.t - a.t); B.length = 15; } }
    const e = this.s.emozioni; for (const k of ['paura', 'rabbia', 'tristezza', 'vergogna']) if (e[k]) e[k] = Math.max(0, e[k] - 1); // ridere allenta
    this.m.noia = clamp((this.m.noia || 0) - .5, 0, 10);
  }
  sensoUmorismo() {
    const pe = this.s.pers, B = (this.m.battute || []).filter(b => b.volte >= 2).sort((a, b) => b.volte - a.volte).slice(0, 3);
    const neg = this.negativita ? this.negativita() : 0, fm = this.m.faticaMentale || 0;
    const quando = neg >= 22 ? 'Ora sta troppo male per ridere: al massimo gli scappa un umorismo amaro o nero.' : neg >= 7 && fm < 7 ? 'In momenti di tensione come questo, a volte sdrammatizza con una battuta, anche solo tra sé, per farsi coraggio.' : '';
    return `Il suo senso dell’umorismo: ${(pe && pe.umorismo) || 'asciutto, un po’ autoironico, gli viene quando si sente al sicuro'}.${B.length ? ` Scherzi che ormai ripete: ${B.map(b => `«${b.txt}»`).join(', ')}.` : ''}${quando ? ' ' + quando : ''}`;
  }

  /* ---------- regolazione emotiva ---------- */
  // Le emozioni negative non spariscono di colpo: sfumano col tempo (inerzia emotiva).
  // Ciò che in passato lo ha calmato diventa il suo modo di consolarsi; ciò che lo ha peggiorato lo evita,
  // anche se a volte ricade in strategie che non funzionano.
  static NEGATIVE = ['paura', 'tristezza', 'rabbia', 'solitudine', 'vergogna'];
  inerziaEmotiva(nuove, ora = Date.now()) {
    const prima = this.s.emozioni || {}, u = this.m.ultimoStato, dt = u ? Math.max(0, (ora - u.t) / 6e4) : 999, dec = Math.pow(.5, dt / (75 * (1 - Math.min(.35, ((this.m.resilienza || {}).valore || 0) * .035)))); // chi ha superato tanto si riprende prima
    const e = Object.assign({}, nuove);
    for (const k of Umano.NEGATIVE) { const resta = Math.round((prima[k] || 0) * dec * .8); if (resta > (e[k] || 0)) e[k] = resta; }
    return e;
  }
  negativita(e = this.s.emozioni) { return Umano.NEGATIVE.reduce((a, k) => a + (e[k] || 0), 0) + Math.max(0, -(this.m.umore ? this.m.umore.valenza : 0)) * 2; }
  imparaConforto(azione, luogo = '', ora = Date.now()) {
    const u = this.m.ultimoStato, ora_ = this.negativita(), C = this.m.conforti || (this.m.conforti = {});
    if (u && u.azione && u.neg >= 6 && ora - u.t < 6 * 36e5) {
      const k = u.azione.toLowerCase(), diff = u.neg - ora_;
      if (diff >= 4) C[k] = Math.min(10, (C[k] || 0) + Math.min(3, diff / 4));
      else if (diff <= -4) C[k] = Math.max(-10, (C[k] || 0) - Math.min(3, -diff / 4));
      const ch = Object.keys(C); if (ch.length > 20) { ch.sort((a, b) => Math.abs(C[a]) - Math.abs(C[b])); delete C[ch[0]]; }
    }
    this.m.ultimoStato = { azione: azione || '', luogo, neg: ora_, t: ora };
  }
  comeSiConsola() {
    const C = this.m.conforti || {}, e = Object.entries(C);
    const bene = e.filter(([, v]) => v >= 1.5).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k), male = e.filter(([, v]) => v <= -1.5).map(([k]) => k).slice(0, 2);
    if (!bene.length && !male.length) return '';
    return `Quando sta male, per esperienza sa che ${bene.length ? 'lo aiuta: ' + bene.join(', ') : 'non ha ancora trovato niente che lo consoli davvero'}${male.length ? `; invece ${male.join(', ')} di solito lo fa stare peggio, anche se a volte ci ricade` : ''}. Le emozioni forti gli restano addosso per un po', non svaniscono di colpo.`;
  }

  /* ---------- orologio interno: ritmo circadiano e debito di sonno ---------- */
  // La lucidità segue l'ora del giorno (minimo prima dell'alba, calo dopo pranzo), il cronotipo personale,
  // le ore di sonno arretrate e l'intontimento appena sveglio.
  orologio(minuti, dorme) {
    const r = this.s.ritmo, h = minuti / 60;
    if (dorme) { r.sveglio = 0; r.debito = Math.max(0, r.debito - h); r.dormiva = true; return; }
    if (r.dormiva) { r.inerzia = 1; r.dormiva = false; }
    r.sveglio += minuti; r.debito = Math.min(30, r.debito + h * .5);
    r.inerzia = Math.max(0, r.inerzia - minuti / 40);
  }
  vigilanza(ora = Date.now()) {
    const r = this.s.ritmo, d = new Date(ora), t = d.getHours() + d.getMinutes() / 60 - 2 * (r.cronotipo || 0);
    const P = [[0, 3], [3, 1.5], [5, 1.5], [7, 4.5], [9, 6.8], [12, 7], [14, 5.6], [15.5, 6.2], [17, 7.4], [20, 6.6], [22, 5], [24, 3]]; // calo prima dell'alba e dopo pranzo
    const x = ((t % 24) + 24) % 24; let i = 0; while (P[i + 1][0] < x) i++;
    const circ = P[i][1] + (P[i + 1][1] - P[i][1]) * (x - P[i][0]) / (P[i + 1][0] - P[i][0]);
    return clamp(circ - Math.max(0, r.debito - 2) * .35 - r.inerzia * 3.5 - Math.max(0, r.sveglio / 60 - 16) * .4, 0, 10);
  }
  statoVeglia(ora = Date.now()) {
    const r = this.s.ritmo, v = this.vigilanza(ora), out = [];
    if (r.inerzia > .3) out.push('È appena sveglio: intontito, lento, i pensieri faticano a mettersi in fila e il corpo è pesante.');
    else if (v < 2.5) out.push('Ha un sonno pesante addosso: sbadiglia, le palpebre cadono, si distrae, potrebbe appisolarsi ovunque e sbagliare cose semplici.');
    else if (v < 4) out.push('Si sente un po’ assonnato e meno pronto del solito.');
    else if (v > 7.5) out.push('Si sente sveglio e pieno di prontezza: è il suo momento migliore della giornata.');
    if (r.debito > 10) out.push('Ha dormito troppo poco da giorni: è irritabile, vede tutto più nero, la memoria lo tradisce e desidera solo dormire.');
    else if (r.debito > 6) out.push('Si porta dietro della stanchezza arretrata: ha bisogno di dormire bene.');
    return out.join(' ');
  }

  /* ---------- bias cognitivi: convinzioni che resistono ---------- */
  // Come tutti, nota ciò che conferma quello che già crede e sminuisce ciò che lo smentisce.
  // Una convinzione nuova è fragile; più viene confermata, più diventa difficile cambiarla.
  convinci(txt, quanto = 1, ora = Date.now()) {
    txt = str(txt, 200); if (!txt) return; const s = this.s, F = this.m.forzaCredenze || (this.m.forzaCredenze = {});
    const chiave = s.credenze.find(c => c.toLowerCase().slice(0, 30) === txt.toLowerCase().slice(0, 30)) || txt;
    let f = F[chiave] ?? (s.credenze.includes(chiave) ? 3 : 0);
    if (quanto > 0) { f = Math.min(10, f + quanto); if (!s.credenze.includes(chiave)) s.credenze = s.credenze.concat(chiave).slice(-12); }
    else { f += quanto * 2 / (1 + f / 3); } // più è radicata, meno una smentita la scalfisce
    if (f <= .5 && s.credenze.includes(chiave)) { s.credenze = s.credenze.filter(c => c !== chiave); delete F[chiave]; this.ricorda(`Mi sono dovuto ricredere: non è vero che ${chiave.charAt(0).toLowerCase() + chiave.slice(1)}`, 6, 'sorpresa', '', ora); return; }
    F[chiave] = Math.round(f * 10) / 10;
  }
  credenzeConForza() {
    const F = this.m.forzaCredenze || {};
    return this.s.credenze.map(c => { const f = F[c] ?? 3; return `${c} (${f >= 8 ? 'ne è certo, quasi impossibile fargli cambiare idea' : f >= 4 ? 'ne è convinto' : 'è solo un’impressione'})`; });
  }

  /* ---------- noia e bisogno di novità ---------- */
  // La ripetizione e l'inattività fanno crescere la noia; la novità, imparare qualcosa, creare e la compagnia la sciolgono.
  // Una noia forte spinge a esplorare e a rompere le abitudini (anche in modo impulsivo o poco prudente);
  // se la mente è stanca, invece, la noia diventa apatia.
  novita(azione, luogo = '') {
    if (!azione) return 0; const v = this.m.visti || (this.m.visti = {}), k = `${String(azione).toLowerCase()}|${luogo}`;
    const prima = v[k] || 0; v[k] = Math.min(99, prima + 1);
    const ch = Object.keys(v); if (ch.length > 120) { ch.sort((a, b) => v[a] - v[b]); delete v[ch[0]]; }
    const nov = prima === 0 ? 1 : prima < 3 ? .4 : 0;
    this.m.noia = clamp((this.m.noia || 0) + (nov === 1 ? -3 : nov ? -1 : prima >= 6 ? .8 : .3), 0, 10);
    return nov;
  }
  statoNoia() {
    const n = this.m.noia || 0, stanco = (this.m.faticaMentale || 0) >= 6;
    if (n >= 7) return stanco ? 'È annoiato e svuotato insieme: niente lo attira, si trascina, tutto gli sembra uguale e inutile.' : 'È profondamente annoiato: le giornate gli sembrano tutte uguali, è irrequieto, ha voglia di fare qualcosa di diverso, di vedere un posto nuovo o provare una cosa mai fatta, anche a costo di qualche rischio o di una scelta impulsiva.';
    if (n >= 4) return 'Comincia ad annoiarsi della solita routine: le cose ripetute gli danno meno soddisfazione, la sua attenzione va verso ciò che non conosce.';
    if (n <= 1) return 'In questo periodo non si annoia: ha abbastanza cose nuove o interessanti da fare.';
    return '';
  }

  /* ---------- preoccupazioni e ruminazione ---------- */
  // Le preoccupazioni non se ne vanno da sole: tornano quando è fermo, al buio, quando l'umore è basso,
  // pesano sul sonno e si sciolgono solo quando le affronta o quando il tempo le fa sbiadire.
  preoccupa(txt, peso = 5, ora = Date.now()) {
    const p = this.m.preoccupazioni || (this.m.preoccupazioni = []); txt = str(txt, 180); if (!txt) return;
    const g = p.find(x => x.txt === txt); if (g) { g.peso = clamp(g.peso + 1.5, 0, 10); g.t = ora; return; }
    p.push({ txt, peso: clamp(+peso || 5, 1, 10), t: ora }); if (p.length > 8) { p.sort((a, b) => b.peso - a.peso); p.length = 8; }
  }
  pesoPreoccupazioni() { return (this.m.preoccupazioni || []).reduce((a, x) => a + x.peso, 0); }
  ruminazione(ora = Date.now(), fermo = false) {
    const p = (this.m.preoccupazioni || []).filter(x => x.peso >= 2); if (!p.length) return '';
    const h = new Date(ora).getHours(), notte = h >= 21 || h < 6, giu = (this.m.umore ? this.m.umore.valenza : 0) <= -2;
    const top = p.sort((a, b) => b.peso - a.peso).slice(0, notte || giu || fermo ? 3 : 1);
    return `Pensieri che continuano a tornargli in testa, anche se non vorrebbe: ${top.map(x => `«${x.txt}»`).join(', ')}.${notte || giu ? ' In questo momento lo assillano: è difficile pensare ad altro, e potrebbero tenerlo sveglio.' : ' Ogni tanto lo distraggono.'} Affrontarli, parlarne con qualcuno o distrarsi davvero li alleggerisce.`;
  }
  alleggerisci(ora = Date.now(), risolte = []) {
    const p = this.m.preoccupazioni || [];
    for (const x of p) { if (risolte.some(r => String(r).toLowerCase().slice(0, 25) === x.txt.toLowerCase().slice(0, 25))) x.peso = 0; else x.peso -= .6 * Math.min(3, (ora - x.t) / 864e5); }
    this.m.preoccupazioni = p.filter(x => x.peso > .8);
  }

  /* ---------- linguaggio che evolve ---------- */
  // Chi vive solo si costruisce un modo di parlare: parole inventate per cose nuove, espressioni che tornano sempre.
  registraParole(testo) {
    const STOP = new Set('il lo la i gli le un uno una di a da in con su per tra fra e o ma se che non mi ti si ci vi è ho ha sono sei del della dei delle al alla allo nel nella è'.split(' '));
    const w = String(testo || '').toLowerCase().replace(/[^\p{L}\s']/gu, ' ').split(/\s+/).filter(Boolean);
    const ng = this.m.ngram || (this.m.ngram = {});
    for (const k in ng) { ng[k] *= .985; if (ng[k] < .5) delete ng[k]; }
    const visti = new Set();
    for (let n = 2; n <= 3; n++) for (let i = 0; i + n <= w.length; i++) {
      const pz = w.slice(i, i + n); if (pz.every(x => STOP.has(x)) || STOP.has(pz[n - 1]) && STOP.has(pz[0])) continue;
      const k = pz.join(' '); if (visti.has(k)) continue; visti.add(k); ng[k] = (ng[k] || 0) + 1;
    }
    const keys = Object.keys(ng); if (keys.length > 220) keys.sort((a, b) => ng[a] - ng[b]).slice(0, keys.length - 220).forEach(k => delete ng[k]);
  }
  intercalari() { const ng = this.m.ngram || {}; return Object.keys(ng).filter(k => ng[k] >= 2.6).sort((a, b) => ng[b] - ng[a]).slice(0, 5); }
  modoDiParlare() {
    const lx = Object.entries(this.m.lessico || {}), ic = this.intercalari(), sol = this.s.corpo.compagnia, x = [];
    if (lx.length) x.push('Parole sue, inventate o con un senso tutto suo: ' + lx.slice(-12).map(([p, sig]) => `«${p}» = ${sig}`).join('; ') + '. Le usa con naturalezza, anche parlando con altri.');
    if (ic.length) x.push('Espressioni che gli scappano spesso, senza accorgersene: ' + ic.map(k => `«${k}»`).join(', ') + '. Ogni tanto tornano, non sempre.');
    if (sol < 20) x.push('La lunga solitudine si sente nella voce: parla da solo più spesso, a frasi spezzate, a volte si risponde da solo o si rivolge alle cose.');
    return x.join('\n');
  }

  /* ---------- stanchezza decisionale ---------- */
  // Ogni scelta consuma un po' di lucidità; lo stress e il corpo in difficoltà la consumano di più.
  // Una mente affaticata prende scorciatoie, rimanda, si irrita, torna al familiare e non pensa al futuro.
  affaticaMente(d) {
    const e = d.emozioni || {}, stress = ((e.paura || 0) + (e.rabbia || 0) + (e.tristezza || 0) + (e.vergogna || 0)) / 40, n = this.s.corpo;
    const corpo = (n.fame < 25 ? .15 : 0) + (n.energia < 25 ? .2 : 0) + (this.s.febbre > 40 ? .2 : 0);
    let f = (this.m.faticaMentale || 0) + .3 + stress + corpo;
    if (/dorm|sonno/i.test(d.azione || '')) f = 1; else if (/riposa|osserva|medita/i.test(d.azione || '') && stress < .2) f -= .8;
    this.m.faticaMentale = clamp(f, 0, 10);
  }
  statoMente() {
    const f = this.m.faticaMentale || 0;
    if (f >= 8) return 'La sua mente è esausta: ragiona a fatica, prende la prima scorciatoia che trova, rimanda tutto ciò che richiede sforzo, è irritabile, si dimentica cose appena pensate, non riesce a pensare al domani. Può sbagliare per distrazione.';
    if (f >= 5.5) return 'La mente è affaticata da tante scelte e preoccupazioni: preferisce ciò che conosce e le abitudini, evita decisioni difficili, ha poca pazienza.';
    if (f <= 2) return 'La mente è fresca e lucida: riesce a pianificare, ad avere idee nuove, a pensare al futuro.';
    return '';
  }

  /* ---------- attaccamento ai luoghi ---------- */
  // Ogni esperienza colora il posto in cui avviene: un luogo dove si è stati bene diventa "casa",
  // uno dove si è avuto paura o dolore si evita, anche quando sarebbe utile tornarci.
  sentiLuogo(luogo, quanto, familiarita = .3) {
    if (!luogo) return; const L = this.m.sentimentoLuoghi || (this.m.sentimentoLuoghi = {});
    const x = L[luogo] || (L[luogo] = { val: 0, fam: 0 });
    x.val = clamp(x.val * .97 + quanto, -10, 10); x.fam = clamp(x.fam + familiarita, 0, 10);
  }
  coloreEmotivo(d) {
    const e = d.emozioni || {}, pos = (e.gioia || 0) + (e.tenerezza || 0) + (e.speranza || 0) + (e.meraviglia || 0) * .6,
      neg = (e.paura || 0) * 1.2 + (e.tristezza || 0) + (e.rabbia || 0) * .8 + (e.vergogna || 0) * .5;
    return clamp((pos - neg) / 12 + ((d.umore && +d.umore.valenza) || 0) / 10, -1.5, 1.5);
  }
  sentimentiLuoghi(nomeLuogo = k => k) {
    return Object.entries(this.m.sentimentoLuoghi || {}).filter(([, x]) => Math.abs(x.val) >= 2 || x.fam >= 4).map(([k, x]) => {
      const n = nomeLuogo(k), t = x.val >= 6 ? 'lo sente come casa, ci torna volentieri' : x.val >= 2 ? 'gli piace, gli dà conforto' : x.val <= -6 ? 'gli mette angoscia, tende a evitarlo' : x.val <= -2 ? 'non gli piace, ci va malvolentieri' : 'gli è familiare';
      return `${n}: ${t}${x.fam >= 6 ? ', lo conosce in ogni dettaglio' : ''}`;
    });
  }

  /* ---------- prompt ---------- */
  static promptPersonalita({ contesto = 'si sveglierà senza memoria in un luogo sconosciuto' } = {}) {
    return `Inventa l'indole di un essere umano adulto credibile e sfaccettato, con pregi, difetti e contraddizioni, che ${contesto}. Non sempre coraggioso o saggio: varia davvero. Rispondi SOLO con JSON in italiano: {"ritratto":"2 frasi sul suo temperamento","tratti":["4-5 tratti brevi"],"paure":"breve","desideri":"breve","parlare":"come si esprime","abitudini":"due o tre piccoli gesti o manie","gesti_nervosi":"uno o due gesti involontari che fa quando è teso o a disagio (es. si tormenta le unghie, si gratta la nuca, tamburella)","valori":["2-3 cose che per lui contano davvero, anche senza saperlo"],"umorismo":"il suo senso dell’umorismo: stile e quando gli viene (può anche essere scarso)","attaccamento":"come vive i legami: sicuro, ansioso o evitante","autocontrollo":"un numero da 0 (impulsivo) a 10 (molto disciplinato)","cronotipo":"un numero da -1 (mattiniero) a 1 (nottambulo)"}`;
  }
  impostaPersonalita(p) { this.s.pers = p; if (p && Array.isArray(p.valori)) this.m.valori = p.valori.map(v => ({ txt: str(v, 80), forza: 5 })).slice(0, 4); this.s.ritmo.cronotipo = p && !isNaN(+p.cronotipo) ? num(p.cronotipo, -1, 1) : Math.round((Math.random() * 2 - 1) * 10) / 10; }

  // mondo: { ora, giorno, luogo, nomeLuogo, compagnoPresente (true se il compagno è lì con lui), sensazioni, luoghi:{chiave:nome}, azioni:{id:descrizione}, compagno:'lo scoiattolo', premessa }
  promptDecisione(w) {
    const s = this.s, m = this.m, pe = s.pers, comp = w.compagno || 'il suo unico compagno'; this._comp = comp;
    const ctx = `${w.sensazioni || ''} ${this.sensazioniCorpo()} ${s.intenzione} ${s.recenti.join(' ')}`;
    const rich = this.richiama(ctx, w.luogo, w.ora);
    const nomeL = k => (w.luoghi && w.luoghi[k]) || k;
    return `Sei la mente di un essere umano adulto, vero, in carne e ossa. ${w.premessa || 'Si è svegliato in un luogo sconosciuto senza alcun ricordo: non sa chi è, come si chiama, da dove viene, né perché è lì.'} Sa parlare italiano e ha le capacità di base di un adulto, ma tutto ciò che sa di questo posto lo ha imparato qui. Per lui questa è la realtà. Non pensa mai, nemmeno per scherzo, di essere in un gioco, un sogno costruito o una simulazione, e non usa mai concetti simili.

Rendilo profondamente umano. Non è un eroe né una macchina efficiente: esita, rimanda, si contraddice, ha sbalzi d’umore, si arrabbia, si commuove, si annoia, prova vergogna o tenerezza, fa battute da solo, si attacca a piccole cose, ha bisogno di contatto. Le emozioni nascono dal corpo e dai fatti. A volte riaffiora un frammento sfocato del passato, sempre vago. Chi è solo parla spesso ad alta voce. Quando sta male, ha paura o si sente solo, è naturale che cerchi ${comp} e glielo dica.
Ha una vita interiore piena: più emozioni insieme, anche in conflitto; sentimenti che crescono nel tempo (attaccamento, gratitudine, gelosia, rancore, nostalgia, amore per un luogo); umori che durano ore. Si fa domande su sé stesso e sul senso delle cose, costruisce convinzioni anche sbagliate e le cambia quando i fatti lo smentiscono. Ha memoria emotiva: certi posti gli ricordano momenti belli o brutti.

La sua indole (lui non la conosce, ma agisce così): ${pe ? `${pe.ritratto} Tratti: ${(pe.tratti || []).join(', ')}. Paure: ${pe.paure}. Desideri: ${pe.desideri}. Modo di parlare: ${pe.parlare}. Piccole abitudini: ${pe.abitudini || '—'}.` : 'curioso e prudente.'}
${s.nome ? `Si fa chiamare ${s.nome}.` : 'Non ha un nome per sé; potrebbe sceglierne uno quando gli viene naturale.'}
${w.giorno && (this.m.giorniPercepiti || 0) < 1.5 ? `È il giorno ${w.giorno} da quando si è svegliato qui. ` : ''}${w.ora ? `Ora sono circa le ${new Date(w.ora).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })} (lui percepisce solo la luce).` : ''}
Dove si trova: ${w.nomeLuogo || nomeL(w.luogo)}. ${w.sensazioni || ''}
Il corpo: ${this.sensazioniCorpo()}.
${this.coscienza_(w)}
Stato d’animo: ${s.emo}. Emozioni di fondo (0-10): ${Object.entries(s.emozioni).map(([k, v]) => k + ' ' + v).join(', ') || 'smarrimento'}. Intenzione che aveva: ${s.intenzione || 'nessuna'}.
Chi crede di essere: ${s.identita || 'non lo sa'}. Ciò che crede: ${this.credenzeConForza().join(' / ') || 'ancora nulla'}.
Come ogni persona ragiona con i suoi bias: nota soprattutto ciò che conferma quello che già crede e trova scuse per ciò che lo smentisce; le prime impressioni contano troppo; un brutto episodio pesa più di tre belli; fatica ad abbandonare ciò in cui ha già investito tempo e fatica; generalizza da pochi casi; vede intenzioni e schemi anche dove c'è solo caso. Domande che si porta dentro: ${s.domande.join(' / ') || 'nessuna'}.
Cosa prova per ${comp}: ${s.legame || 'non lo conosce ancora'}.${s.sogno ? `\nUltimo sogno: ${s.sogno}` : ''}
${w.inventario ? `Ha con sé: ${w.inventario}.` : ''}
--- LA SUA MENTE ---
Umore di fondo: valenza ${m.umore.valenza} (da -5 a +5), attivazione ${m.umore.attivazione}/10. L’umore cambia lentamente.
Obiettivo immediato: ${m.obiettivo || 'nessuno'}. Progetti: ${m.progetti.join(' / ') || 'nessuno, per ora sopravvive'}.
Cose imparate per esperienza: ${m.fatti.join(' / ') || 'quasi niente'}.
Abilità: ${Object.keys(m.abilita).map(a => `${a} ${this.livello(a)}`).join('; ') || 'nessuna messa alla prova'}.
${this.menteAltrui(comp)}
Rapporto con ${comp}: fiducia ${m.rapporto.fiducia}/10, affetto ${m.rapporto.affetto}/10. Momenti che contano: ${m.rapporto.storia.slice(-5).join(' / ') || 'nessuno'}.
Nomi che ha dato ai luoghi: ${Object.entries(m.luoghi).map(([k, v]) => `${nomeL(k)} = «${v}»`).join(', ') || 'nessuno'}.
Cosa prova per i luoghi, per ciò che vi ha vissuto: ${this.sentimentiLuoghi(nomeL).join(' / ') || 'nessun luogo gli dice ancora niente'}. Questi sentimenti influenzano dove va e come si sente quando ci arriva, a volte più della convenienza.
${this.modoDiParlare() ? 'Il suo modo di parlare, nato qui: ' + this.modoDiParlare() + '\n' : ''}Abitudini e routine che si sono formate senza che lui le abbia decise: ${this.abitudiniForti(nomeL).join(' / ') || 'nessuna ancora'}. Come chiunque, tende a ripeterle quasi in automatico e gli danno sicurezza; romperle gli dà un piccolo disagio, oppure un senso di libertà se è annoiato. A volte se ne accorge e ci riflette.
Cose che ha creato: ${m.creazioni.slice(-8).map(c => c.txt).join(' / ') || 'nessuna'}.
Come racconta a sé stesso la sua storia: ${m.storia || 'non ha ancora una storia'}.
Ricordi consolidati: ${s.memoria.length ? '\n' + s.memoria.slice(-30).map(x => '- ' + x).join('\n') : 'nulla.'}
Ricordi che affiorano adesso: ${rich.length ? '\n' + rich.map(x => { const v = this.vividezza(x, w.ora); return `- (${x.emo}${v ? '; ' + v : ''}) ${x.txt}`; }).join('\n') + '\nI ricordi sbiaditi possono essere imprecisi: lui li completa senza accorgersene, come fanno tutti.' : 'nessuno'}
Ultime cose accadute e pensate: ${s.recenti.length ? '\n' + s.recenti.map(x => '- ' + x).join('\n') : 'si è appena svegliato.'}

Luoghi raggiungibili: ${Object.entries(w.luoghi || {}).filter(([k]) => k !== w.luogo).map(([k, v]) => `${k} (${v})`).join(', ') || 'nessuno'}.
Cosa può fare ora: ${Object.entries(w.azioni || {}).map(([k, v]) => `${k} = ${v}`).join('; ')}.

Prima valuta dentro di te 2 o 3 possibilità, come fa una persona (anche in modo irrazionale o emotivo), poi scegli. Decidi cosa pensa e fa adesso e per quanti minuti. Rispondi SOLO con JSON:
{"pensiero":"monologo interiore, 1-3 frasi","scena":"ciò che si vede fare, in terza persona, una o due frasi concrete","azione":"una delle azioni","luogo":"se si sposta","oggetto":"se l’azione riguarda un oggetto o un cibo, quale","durata":minuti (realistici: bere 5, raccogliere legna 40, dormire di notte anche 400),"parole":"ciò che dice ad alta voce, o vuoto","emozione":"una o due parole","emozioni":{"paura":0,"tristezza":0,"gioia":0,"rabbia":0,"curiosita":0,"solitudine":0,"speranza":0,"tenerezza":0,"vergogna":0,"meraviglia":0},"credenza":"o vuoto","credenza_confermata":"una cosa che già crede e che ora gli sembra confermata, o vuoto","credenza_smentita":"una cosa che crede e che i fatti contraddicono, o vuoto","domanda":"o vuoto","intenzione":"breve","aspettativa":"cosa si aspetta che succeda facendo questo, breve","esito":"com'è andata rispetto a ciò che si aspettava l'ultima volta: meglio, come previsto, peggio, o vuoto se non sa","legame":"cosa prova ora per ${comp}, o vuoto","sogno":"se va a dormire, o vuoto","nome":"il nome che si dà se lo sceglie ora, o vuoto","deliberazione":"le possibilità soppesate, 1-2 frasi","episodio":{"testo":"il momento come lo ricorderà, in prima persona","importanza":1},"fatto":"o vuoto","obiettivo":"il suo obiettivo immediato","progetto":"o vuoto","fiducia":0,"affetto":0,"momento_compagno":"o vuoto","bugia":{"a":"a chi ha appena detto una bugia o nascosto la verità, o vuoto","cosa":"cosa ha detto o nascosto","perche":"perché (per non ferire, per orgoglio, per paura...)"},"confessa":"true se confessa la verità su una bugia detta","bugia_scoperta":"true se è stato appena scoperto a mentire","gesto_nervoso":"un gesto involontario che fa adesso per tensione o disagio, o vuoto","gusto":{"cosa":"un cibo, un suono, un posto o un'attività su cui ha appena provato un gusto, o vuoto","giudizio":"mi piace, lo adoro, non mi piace, lo detesto, o indifferente"},"consiglio_ricevuto":{"da":"chi gli ha appena dato un consiglio o detto cosa fare, o vuoto","cosa":"cosa gli ha detto di fare","tono":"suggerito con garbo, o imposto/insistito"},"consiglio_seguito":"true se ora segue il consiglio ricevuto, false se decide di non seguirlo, altrimenti vuoto","prima_impressione":{"chi":"un essere, un luogo o una cosa che incontra per la prima volta, o vuoto","giudizio":"l'impressione di pancia (es. amichevole, minaccioso, strano)"},"su_qualcuno":{"chi":"un essere o un luogo di cui ha già un'idea e che ora fa qualcosa di significativo, o vuoto","fatto":"cosa ha fatto, buono o cattivo"},"sofferenza_altrui":{"chi":"un essere che vede soffrire ora (un animale ferito, il compagno spaventato o triste), o vuoto","cosa":"cosa gli succede"},"aiuta_chi_soffre":"se aiuta o consola chi soffre, come, altrimenti vuoto","fantasia":"se la mente gli vaga in un sogno a occhi aperti, cosa immagina (in breve), altrimenti vuoto","umore_altrui":{"chi":"un essere vicino a lui di cui coglie l'umore adesso, o vuoto","emozione":"come gli sembra (allegro, teso, triste, calmo...)"},"gelosia":{"verso":"chi, se prova gelosia perché qualcuno a cui tiene dà attenzione ad altro o ha segreti, o vuoto","causa":"cosa l'ha scatenata"},"rassicurato":"true se si è appena sentito rassicurato sul legame","scelta_difficile":{"scelto":"se ha appena fatto una scelta sofferta tra due possibilità, cosa ha scelto, o vuoto","scartato":"cosa ha scartato"},"ammette_errore":"true se riconosce davvero che la sua ultima scelta difficile era sbagliata","festeggia":"se decide di celebrare qualcosa o di segnare questo giorno come speciale (un anniversario, una conquista, un legame), cosa, altrimenti vuoto","figuraccia":"se ha appena fatto una brutta figura davanti a qualcuno (è caduto, ha sbagliato, ha detto una cosa stupida, si è spaventato per niente), cosa, altrimenti vuoto","problema":"un problema pratico su cui si sta scervellando senza riuscire a risolverlo, o vuoto","soluzione":{"problema":"un problema irrisolto per cui gli è appena venuta l'idea giusta, o vuoto","come":"l'idea"},"rischio":{"cosa":"un rischio che ha appena corso (salire in alto, attraversare un posto pericoloso, avvicinare un animale, mangiare qualcosa di ignoto), o vuoto","esito":"andato bene, o andato male / per poco"},"mangiato_per_consolarsi":"se sta mangiando più per consolarsi (stress, tristezza, noia, solitudine) che per fame, cosa, altrimenti vuoto","messo_da_parte":"se sta mettendo da parte o nascondendo qualcosa per dopo (cibo, legna, acqua), cosa, altrimenti vuoto","perso":"se si è perso e non sa più dove si trova o come tornare, dove, altrimenti vuoto","ritrovato":"se, dopo essersi perso, ha ritrovato la strada, come, altrimenti vuoto","offesa":{"chi":"chi lo ha appena ferito con una parola, un rifiuto, una bugia, una promessa mancata, o vuoto","cosa":"cosa ha fatto"},"scuse_ricevute":"chi gli ha appena chiesto scusa, o vuoto","perdono":"chi sceglie di perdonare adesso, o vuoto","rimugina_torto":"chi, se sta ripensando con rabbia a un torto subito, altrimenti vuoto","stupore":"se qualcosa lo lascia senza fiato per la sua grandezza o bellezza (un cielo stellato, una tempesta, una vista, un animale enorme), cosa, altrimenti vuoto","gioco":"se sta giocando o facendo qualcosa per puro divertimento (anche da adulto: lanciare sassi, inventarsi una sfida, costruire per gioco, fare uno scherzo), cosa, altrimenti vuoto","traccia_sensoriale":"se questo momento è intenso, l’odore, il suono, il sapore o la sensazione sulla pelle che lo accompagna (es. «odore di resina bagnata»), o vuoto","rimandato":"una cosa che sa di dover fare ma che sta rimandando adesso (perché è sgradevole, faticosa o ne ha paura), o vuoto","fatto_finalmente":"una cosa che rimandava da tempo e che ora ha fatto, o vuoto","da_senso":"una cosa che in questo momento sente dare senso alle sue giornate (un legame, qualcosa che costruisce, qualcuno di cui si prende cura, capire, la bellezza), o vuoto","domanda_esistenziale":"se si chiede il senso della sua esistenza (perché è qui, a cosa serve, cosa conta), la domanda, altrimenti vuoto","osservato":{"chi":"un essere (animale, compagno) che ha appena visto fare qualcosa di utile o interessante, o vuoto","cosa":"cosa faceva, in breve (es. «rompe le noci battendole su un sasso»)","esito":"gli riusciva o no"},"imitato":{"cosa":"una cosa vista fare ad altri che sta provando a imitare ora, o vuoto","esito":"riuscito o fallito"},"ostacolo":"una cosa che gli ha appena impedito o rovinato ciò che voleva fare (un intoppo, un imprevisto, qualcosa che non funziona), o vuoto","scatto":"se ha appena perso la pazienza sfogandosi su qualcosa o qualcuno che non c'entrava, come, altrimenti vuoto","cura_di_se":"un gesto di cura per sé o per il suo spazio che sta facendo (lavarsi, pettinarsi, sistemarsi i vestiti, mettere in ordine dove vive), o vuoto","se_solo":{"cosa":"un «se solo avessi...» che gli viene in mente ora dopo un esito brutto o un'occasione persa, o vuoto","tipo":"fatto (rimpiange una cosa fatta) o non fatto (rimpiange una cosa non fatta)"},"poteva_andare_peggio":"se si consola pensando a come poteva andare peggio, cosa, altrimenti vuoto","rimpianto_superato":"un rimpianto con cui ha fatto pace, o vuoto","tentativo":{"cosa":"l’ambito di ciò che ha appena provato a fare con le sue mani o la sua testa (es. accendere il fuoco, pescare, costruire), o vuoto","esito":"riuscito, fallito o a metà","dipeso":"a cosa lo attribuisce: a sé stesso, al caso, alle condizioni"},"spavento":"se si è appena spaventato di colpo (un rumore, un’ombra, un pericolo improvviso), cosa, altrimenti vuoto","paura_affrontata":{"cosa":"una cosa che gli fa paura e che sta affrontando adesso, o vuoto","esito":"bene o male"},"evitato":"una cosa che ha evitato per paura, o vuoto","nuova_paura":"una cosa che da ora in poi lo spaventa, o vuoto","indizio":{"domanda":"una delle sue domande aperte a cui questo momento aggiunge un pezzo, o vuoto","cosa":"l’indizio"},"risposta_trovata":{"domanda":"una domanda a cui ora sente di aver trovato risposta, o vuoto","risposta":"la risposta che si è dato"},"piacere":"una sensazione piacevole che sta assaporando adesso (un calore, un sapore, una luce, un suono, un odore), o vuoto","lasciato_a_meta":"qualcosa che ha cominciato e lascia a metà adesso, o vuoto","portato_a_termine":"qualcosa che aveva lasciato a metà e che ora ha finito, o vuoto","pregusta":"qualcosa di bello che aspetta o immagina per i prossimi giorni, o vuoto","dialogo_interiore":"una frase che si dice dentro, rivolta a sé stesso, in questo momento (anche dura o anche gentile), o vuoto","aiuto_ricevuto":"cosa ${comp} ha appena fatto o dato per lui (un consiglio, una compagnia, un dono), o vuoto","dono_fatto":"cosa lui ha appena fatto o dato per ${comp}, o vuoto","idea_compagno":"cosa immagina che ${comp} pensi, provi o voglia in questo momento, o vuoto","sospetto":"qualcosa che sospetta gli venga taciuto o una stranezza che ha notato in ${comp}, o vuoto","sospetto_chiarito":"un sospetto che ora gli sembra infondato, o vuoto","nome_luogo":{"luogo":"","nome":""},"creazione":"se crea qualcosa, cosa","preoccupazione":"un timore concreto che nasce ora e che continuerà a tornargli in mente, o vuoto","preoccupazione_sciolta":"una preoccupazione che ha appena affrontato o lasciato andare, o vuoto","perdita":"se ha appena perso qualcosa o qualcuno a cui teneva (un oggetto caro, una cosa creata, un compagno, una speranza), cosa, altrimenti vuoto","tentazione":"se sente l’impulso di fare qualcosa di immediato e piacevole contro ciò che aveva deciso o che sarebbe saggio, cosa, altrimenti vuoto","ceduto":"true se alla tentazione ha ceduto, false se ha resistito","proposito":"una promessa che fa a sé stesso adesso, o vuoto","proposito_mantenuto":"un proposito che ha appena rispettato, o vuoto","proposito_infranto":"un proposito che ha appena tradito, o vuoto","contro_coscienza":"se ha appena fatto qualcosa che va contro ciò che per lui conta, cosa, altrimenti vuoto","valore":"una cosa che ha appena capito essere importante per lui, o vuoto","spiegazione":{"mistero":"una cosa inspiegabile a cui sta dando una spiegazione, o vuoto","ipotesi":"la spiegazione che si dà ora (naturale, magica, assurda: come farebbe una persona)"},"oggetto_caro":{"oggetto":"una cosa che ha o che ha fatto e a cui si sta affezionando, o vuoto","perche":"cosa gli ricorda o perché conta","nomignolo":"se le dà un nome, altrimenti vuoto"},"rito":"un gesto scaramantico, una piccola preghiera o un’abitudine propiziatoria che comincia o ripete, o vuoto","promemoria":{"cosa":"qualcosa che si ripromette di fare più tardi, o vuoto","quando":"il luogo o il momento che dovrebbe ricordarglielo (es. la sera, quando torna in un certo posto)"},"promemoria_fatto":"una cosa che si era ripromesso e che ora ha fatto, o vuoto","sfogo":"se si sfoga (piange, urla, prende a calci qualcosa, si sfinisce di fatica, ride senza freno), come, altrimenti vuoto","battuta":"se gli viene da scherzare, la battuta, il gioco di parole o l’osservazione buffa (anche solo pensata), altrimenti vuoto","racconta":"se sta raccontando a qualcuno (o ad alta voce, da solo) una cosa che gli è successa, cosa racconta, altrimenti vuoto","racconta_a":"a chi lo racconta","canta":"se canticchia, fischietta o inventa una cantilena o una melodia, le parole o il motivo (anche senza parole, es. «la-la-la sul ritmo dei passi»), altrimenti vuoto","inizia":{"cosa":"se comincia adesso un lavoro o un progetto che richiede tempo, cosa, o vuoto","stima_ore":"quante ore pensa che gli ci vorranno (numero), come lo stimerebbe lui"},"completato":"un lavoro o un progetto cominciato in passato che ha appena finito, o vuoto","complimento":"un complimento o un apprezzamento che ha appena ricevuto, o vuoto","critica_ricevuta":"una critica o un rimprovero che ha appena ricevuto, o vuoto","vicino_alla_fine":"se ha appena visto qualcosa morire, o ha sentito di poter morire lui stesso, cosa, altrimenti vuoto","cosa_lasciare":"se pensa a cosa vorrebbe che restasse di lui (qualcosa di costruito, un legame, un segno), cosa, altrimenti vuoto","capisce_cosa_prova":"se ha appena capito cosa sta provando e gli dà un nome (es. «è nostalgia»), il nome e cosa ha capito, altrimenti vuoto","parola_nuova":{"parola":"se inventa o adotta una parola per qualcosa che non sa nominare, altrimenti vuoto","significato":""},"umore":{"valenza":0,"attivazione":0}}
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
    if (d.emozioni && typeof d.emozioni === 'object') { const e = {}; for (const k in d.emozioni) { const v = Math.round(+d.emozioni[k]); if (v > 0) e[k] = Math.min(10, v); } s.emozioni = this.inerziaEmotiva(e, ora); }
    this.notaEmozioni(d, ora);
    if (d.credenza) this.convinci(d.credenza, 2, ora);
    if (d.credenza_confermata) this.convinci(d.credenza_confermata, 1, ora);
    if (d.credenza_smentita) this.convinci(d.credenza_smentita, -1, ora);
    if (d.domanda) s.domande = s.domande.concat(str(d.domanda, 200)).slice(-8);
    if (d.episodio && d.episodio.testo) this.ricorda(d.episodio.testo, d.episodio.importanza, d.emozione, luogo, ora);
    if (d.traccia_sensoriale && d.episodio && d.episodio.testo && +d.episodio.importanza >= 5) this.imprimi(d.traccia_sensoriale, d.episodio.testo, d.emozione, d.episodio.importanza, ora);
    if (d.fatto && !m.fatti.includes(d.fatto)) { m.fatti.push(str(d.fatto, 180)); if (m.fatti.length > 20) m.fatti.shift(); }
    if (d.obiettivo) m.obiettivo = str(d.obiettivo, 160);
    if (d.progetto && !m.progetti.includes(d.progetto)) { m.progetti.push(str(d.progetto, 160)); if (m.progetti.length > 4) m.progetti.shift(); }
    if (d.fiducia !== undefined && !isNaN(+d.fiducia) && +d.fiducia) m.rapporto.fiducia = num(d.fiducia, 0, 10);
    if (d.affetto !== undefined && !isNaN(+d.affetto) && +d.affetto) m.rapporto.affetto = num(d.affetto, 0, 10);
    if (d.momento_compagno) { m.rapporto.storia.push(str(d.momento_compagno, 160)); if (m.rapporto.storia.length > 12) m.rapporto.storia.shift(); }
    if (d.nome_luogo && d.nome_luogo.luogo && d.nome_luogo.nome) m.luoghi[d.nome_luogo.luogo] = str(d.nome_luogo.nome, 40);
    if (d.creazione) { m.creazioni.push({ txt: str(d.creazione, 200), luogo, t: ora }); if (m.creazioni.length > 24) m.creazioni.shift(); this.ricorda('Ho creato: ' + d.creazione, 6, '', luogo, ora); }
    this.affaticaMente(d);
    if (d.preoccupazione) this.preoccupa(d.preoccupazione, 5, ora);
    if (d.preoccupazione_sciolta) this.alleggerisci(ora, [d.preoccupazione_sciolta]);
    if (d.parole) this.registraParole(d.parole);
    if (d.parola_nuova && d.parola_nuova.parola && d.parola_nuova.significato) { const lx = this.m.lessico || (this.m.lessico = {}); lx[str(d.parola_nuova.parola, 30)] = str(d.parola_nuova.significato, 80); const k = Object.keys(lx); if (k.length > 30) delete lx[k[0]]; this.ricorda(`Ho cominciato a chiamare «${d.parola_nuova.parola}» ${d.parola_nuova.significato}.`, 5, '', luogo, ora); }
    this.orienta(this.luogoAttuale, luogo, d, ora);
    if (luogo) this.luogoAttuale = luogo;
    this.scorriTempo(d, ora);
    if (d.tentazione) this.tenta(d.tentazione, d.ceduto === true || d.ceduto === 'true', ora);
    this.immagina(this._comp || 'il compagno', d, ora);
    if (d.perdita) this.perdi(d.perdita, 6, luogo, ora);
    this.coscienza(d, ora);
    this.confrontaAspettativa(d, ora);
    if (d.spavento) this.spaventa(d.spavento, ora);
    this.finitudine(d, ora);
    this.stimaDiSe(d, ora);
    this.pianifica(d, ora);
    this.canta(d, ora);
    this.racconta(d, ora);
    this.rimpiangi(d, ora);
    this.curaDiSe(d, ora);
    this.frustra(d, ora);
    this.imita(d, ora);
    this.significato(d, ora);
    this.rimanda(d, ora);
    this.gioca(d, ora);
    this.stupisci(d, ora);
    this.offendi(d, ora);
    this.accumula(d, ora);
    this.neurochimica(d, ora);
    this.mangiaPerConsolarsi(d, ora);
    this.rischia(d, ora);
    this.problema(d, ora);
    this.figuraccia(d, ora);
    this.celebra(d, ora);
    this.scegli(d, ora);
    this.ingelosisci(d, ora);
    this.contagia(d, ora);
    this.fantastica(d, ora);
    this.resiste(ora);
    this.compatisci(d, ora);
    this.impressiona(d, ora);
    this.consigliato(d, ora);
    this.gusta(d, ora);
    this.gestoNervoso(d, ora);
    this.mente_(d, ora);
    if (d.tentativo && d.tentativo.cosa) this.prova(d.tentativo.cosa, d.tentativo.esito, d.tentativo.dipeso, ora);
    this.affronta(d, ora);
    this.indaga(d, ora);
    if (d.piacere) this.assapora(d.piacere, ora);
    this.chiudiCerchi(d, ora);
    this.parlaASe(d, ora);
    if (d.pregusta) { const A = this.m.attese || (this.m.attese = []); if (!A.some(x => x.txt.slice(0, 20) === String(d.pregusta).slice(0, 20))) { A.push({ txt: str(d.pregusta, 140), t: ora }); if (A.length > 4) A.shift(); } }
    this.m.attese = (this.m.attese || []).filter(x => ora - x.t < 4 * 864e5);
    this.ricambia(this._comp || 'il compagno', d, ora);
    this.affeziona(d, luogo, ora);
    this.interpreta(d, ora);
    this.ripromettiti(d, ora);
    if (d.sfogo) this.sfoga(d.sfogo, ora);
    if (d.battuta) this.scherza(d.battuta, ora);
    this.imparaConforto(d.azione, luogo, ora);
    if (d.azione) { this.novita(d.azione, luogo); this.abitua(d.azione, luogo, ora); }
    if (d.creazione) this.m.noia = clamp((this.m.noia || 0) - 2, 0, 10);
    if (luogo) this.sentiLuogo(luogo, this.coloreEmotivo(d) + ((d.episodio && +d.episodio.importanza >= 7) ? Math.sign(this.coloreEmotivo(d)) * .8 : 0));
    if (d.umore && !isNaN(+d.umore.valenza)) m.umore = { valenza: num(d.umore.valenza, -5, 5), attivazione: num(d.umore.attivazione, 0, 10) };
    return d;
  }

  // Da chiamare quando si addormenta: consolida i ricordi, aggiorna convinzioni, identità, storia e sogno.
  promptRiflessione(premessa = 'vive da solo in un luogo sconosciuto, senza ricordi di prima') {
    const s = this.s, m = this.m, ora_ = Date.now();
    return `Sei la mente di un essere umano che ${premessa}. Non sa e non pensa di essere in una simulazione. Sta scivolando nel sonno e la mente rielabora la giornata, come fa il cervello umano.
Indole: ${s.pers ? s.pers.ritratto : '—'}. ${s.nome ? 'Si fa chiamare ' + s.nome + '.' : ''}
Ricordi: ${s.memoria.map(x => '- ' + x).join('\n') || 'nessuno'}
Momenti vissuti (con importanza): ${m.episodi.slice(-40).map(e => `- [${e.imp}] ${e.txt}`).join('\n')}
Cose imparate: ${m.fatti.join(' / ')}
Progetti: ${m.progetti.join(' / ')}
La sua storia finora: ${m.storia || '—'}
Giornata recente: ${s.recenti.map(x => '- ' + x).join('\n')}
Convinzioni: ${this.credenzeConForza().join(' / ') || 'nessuna'} (quelle radicate cambiano solo davanti a prove ripetute)
Domande: ${s.domande.join(' / ') || 'nessuna'}
Chi crede di essere: ${s.identita || 'non lo sa'}
${this.materialeSogno(ora_)}
Preoccupazioni che si porta a letto: ${(m.preoccupazioni || []).map(x => x.txt).join(' / ') || 'nessuna'}
Consolida come fa davvero la memoria umana: tieni i ricordi importanti o carichi di emozione, fondi i doppioni, lascia sbiadire i dettagli banali; riscrivendoli, i ricordi possono cambiare un poco, semplificarsi, colorarsi dell'umore di oggi o mescolarsi tra loro, senza che lui se ne accorga (al massimo 30, in prima persona, brevi). Aggiorna le convinzioni (massimo 10) e la sua idea di chi è. Rispondi SOLO con JSON: {"ricordi":["..."],"credenze":["..."],"identita":"1-2 frasi in prima persona","sogno":{"racconto":"il sogno di stanotte in prima persona, 2-4 frasi, con la logica strana dei sogni: luoghi che si fondono, persone che cambiano, frammenti della giornata trasformati","tipo":"sogno, incubo o sogno ricorrente","simbolo":"l’immagine centrale, una o due parole","emozione":"cosa gli lascia al risveglio","ricorda":"tutto, frammenti o niente"},"storia":"la sua storia finora, 3-5 frasi in prima persona","fatti":["al massimo 15"],"progetti":["1-3"],"preoccupazioni_risolte":["quelle che stanotte la mente ha lasciato andare, se ce ne sono"]}`;
  }
  applicaRiflessione(r, ora = Date.now()) {
    this.dormitoSopra();
    this.sbiadisci(ora);
    this.alleggerisci(ora, Array.isArray(r.preoccupazioni_risolte) ? r.preoccupazioni_risolte : []);
    const s = this.s, m = this.m;
    if (Array.isArray(r.ricordi) && r.ricordi.length > 3) s.memoria = r.ricordi.map(x => str(x, 220)).slice(0, 30);
    if (Array.isArray(r.credenze)) { s.credenze = r.credenze.map(x => str(x, 200)).filter(Boolean).slice(0, 10); const F = this.m.forzaCredenze || {}, N = {}; for (const c of s.credenze) { const k = Object.keys(F).find(x => x.toLowerCase().slice(0, 30) === c.toLowerCase().slice(0, 30)); N[c] = k ? F[k] : 2; } this.m.forzaCredenze = N; }
    if (r.identita) s.identita = str(r.identita, 300);
    if (r.sogno) this.sogna(r.sogno, ora);
    if (r.storia) m.storia = str(r.storia, 700);
    if (Array.isArray(r.fatti) && r.fatti.length) m.fatti = r.fatti.map(x => str(x, 180)).slice(0, 15);
    if (Array.isArray(r.progetti) && r.progetti.length) m.progetti = r.progetti.map(x => str(x, 160)).slice(0, 3);
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = { Umano, statoIniziale };
if (typeof globalThis !== 'undefined') { globalThis.Umano = Umano; globalThis.statoIniziale = statoIniziale; }
