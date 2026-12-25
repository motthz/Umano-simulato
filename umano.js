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

// Gli abitanti vivono lo stesso istante. Condividono solo le informazioni
// di calendario, senza memorizzare una tabella che cresca con il tempo.
let ultimoIstante;
function calendario(ora) {
  if (ultimoIstante && ultimoIstante.ora === ora) return ultimoIstante;
  const d = new Date(ora);
  ultimoIstante = { ora, h: d.getHours(), minuti: d.getMinutes(), giorno: d.toDateString() };
  return ultimoIstante;
}

// Compartimenti funzionali, non geometrie. Le riserve sono punti di simulazione.
function organiIniziali() {
  return {
    occhi: { luce: .6, adattamentoBuio: 0, faticaVicino: 0 },
    udito: { rumore: 0, affaticamento: 0, sforzoAscolto: 0 },
    vestibolo: { stabilita: 1, compensazione: 0 },
    locomozione: { cadenza: 0, passoM: 0, velocitaMS: 0, passi: 0, frazione: 0,
      metri: 0, salitaM: 0, discesaM: 0, giorno: '', passiOggi: 0, metriOggi: 0 },
    naso: { congestione: 0, odori: [] },
    lingua: { secchezza: 0 },
    bocca: { saliva: .8, secrezione: .8, faticaMandibola: 0, masticazioni: 0, deglutizioni: 0 },
    laringe: { fatica: 0, fonazioneSecondi: 0 },
    articolazioni: { rigidita: 0, immobilita: 0 },
    immunita: { infiammazione: 0 },
    linfa: { gonfiore: 0, lipidi: 0 },
    ipotalamo: { crh: .3, sete: 0, deficit: 0 },
    tessutoAdiposo: { riserva: 400, leptina: .5, mobilizzazione: 0 },
    ipofisi: { acth: .3, adh: .3, tsh: .5, gonadotropine: .5 },
    tiroide: { attivita: .5 },
    gonadi: { attivita: .5 },
    scheletro: { carico: 0, riserva: .8 },
    vasi: { tono: .5, pressioneRelativa: 1, postura: 'seduto', stasi: .08,
      ritorno: 1, riflesso: 0, capogiro: 0, transizione: 0 },
    surreni: { stimolo: .3, aldosterone: .15 },
    sistemaAutonomo: { simpatico: .2, parasimpatico: .5 },
    cuore: { gittataMl: 70, portataLMin: 5.04, battiti: 0 },
    polmoni: { volumeCorrenteMl: 500, ventilazioneLMin: 7, scambio: 1, respiri: 0,
      spazioMortoMl: 150, ventilazioneAlveolare: 4.9, resistenza: 0, lavoro: 0 },
    troncoEncefalico: { stimoloRespiratorio: 0 },
    sangue: { ossigenazione: 1, disponibilita: 1, nutrienti: 20, aminoacidi: .6, caricoSalino: 0, co2Relativa: 1 },
    cervello: { lucidita: 1, concentrazione: 0, pressioneSonno: .2, continuita: 1,
      accumuloCali: 0, cali: 0, ultimoCalo: null },
    muscoli: { richiesta: 1, debitoOssigeno: 0, fatica: 0, faticaPresa: 0, faticaFrenata: 0 },
    stomaco: { svuotamento: 0, grassi: 0, proteine: 0, fibre: 0, acqua: 0, sale: 0, grelina: .25 },
    tenue: { contenuto: 0, assorbimento: 0, grassi: 0, proteine: 0, cck: 0 },
    colecisti: { riserva: .8, flusso: 0 },
    colon: { residuiInArrivo: 0 },
    pancreas: { insulina: 0, glucagone: 0, enzimi: .2 },
    fegato: { glicogeno: 40 },
    reni: { diuresi: 0, concentrazione: 0, perfusione: 1, filtrazione: 1,
      renina: .1, angiotensina: .1, riassorbimento: .5, escrezioneSale: 0 },
    pelle: { dispersione: 0, isolamento: 0, evaporazione: 0, sudoreResiduo: 0, esposizioneSolare: 0 }
  };
}

function statoIniziale() {
  return {
    nome: '', pers: null,
    ora: null, luogoAttuale: '',
    sensibilita: { vista: 1, udito: 1, olfatto: 1, gusto: 1, tatto: 1 },
    percezioni: {},
    vita: { stato: 'cosciente', crisi: 0, fine: null, minuti: 0 },
    sonno: { fase: 'veglia', durata: 0, riposo: 0, qualita: 0, ultimaNotte: null,
      disturbo: 0, causa: '', risvegli: [], profondo: 0, rem: 0 },
    corpo: { fame: 60, sete: 52, energia: 72, calore: 45, salute: 92, compagnia: 40 },
    bagnato: 0, febbre: 0, ferite: [],
    organi: organiIniziali(),
    fisiologia: {
      stomaco: 0, acqua: 0, transito: 0, intestino: 0, vescica: 0,
      sudore: 0, brividi: 0, affanno: 0, battito: 72, respiro: 14,
      minimi: {} // minimi recenti di sazietà, idratazione, calore e compagnia, per accorgersi del sollievo graduale
    },
    ritmo: { sveglio: 0, debito: 0, inerzia: 0, cronotipo: 0, dormiva: false }, // orologio interno: minuti da sveglio, ore di sonno arretrate, intontimento al risveglio, -1 mattiniero..+1 nottambulo
    emo: 'smarrimento', emozioni: {}, intenzione: '', legame: '', sogno: '',
    temperamento: { sensibilita: .5, socialita: .5, esplorazione: .5, perseveranza: .5 },
    credenze: [], domande: [], identita: '', memoria: [], recenti: [],
    mente: {
      episodi: [], fatti: [], progetti: [], obiettivo: '',
      pensieri: [], filoSospeso: null, // dettagli attivi e punto a cui tornare dopo un'interruzione
      fontiFatti: {}, // per ogni fatto, le ultime osservazioni, testimonianze o deduzioni
      abilita: {}, rapporto: { fiducia: 2, affetto: 1, storia: [] },
      interlocutore: '', relazioni: [], // rapporto, contatto, limiti e impegni distinti per persona
      nozioni: [], // associazioni domanda-risposta, con fonte e durata del ricordo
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
      lessicoEmotivo: {}, regolazione: {}, esitiBisogni: [], sceltaInCorso: null,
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
  // Mappa descrittiva condivisa, separata dai dati dinamici di ogni individuo.
  static anatomia = {
    cuore: {
      percorso: ['vene cave', 'atrio destro', 'tricuspide', 'ventricolo destro', 'valvola polmonare',
        'arterie polmonari', 'capillari polmonari', 'vene polmonari', 'atrio sinistro', 'mitrale',
        'ventricolo sinistro', 'valvola aortica', 'aorta'],
      parete: ['endocardio', 'miocardio', 'epicardio']
    },
    polmoni: {
      destro: ['lobo superiore', 'lobo medio', 'lobo inferiore'],
      sinistro: ['lobo superiore', 'lobo inferiore'],
      percorso: ['trachea', 'bronchi', 'bronchioli', 'dotti alveolari', 'alveoli']
    },
    sangue: ['plasma', 'eritrociti', 'leucociti', 'piastrine'],
    cervello: ['emisferi cerebrali', 'diencefalo', 'tronco encefalico', 'cervelletto'],
    vestibolo: ['utricolo', 'sacculo', 'canali semicircolari', 'nervo vestibolare'],
    muscoli: ['fasci', 'fibre muscolari', 'miofibrille', 'sarcomeri'],
    tessutoAdiposo: ['depositi sottocutanei', 'depositi viscerali', 'adipociti'],
    stomaco: ['cardias', 'fondo', 'corpo', 'antro', 'piloro'],
    bocca: ['denti', 'palato', 'lingua', 'parotidi', 'ghiandole sottomandibolari', 'ghiandole sottolinguali'],
    laringe: ['epiglottide', 'glottide', 'pliche vocali', 'cartilagine tiroidea', 'cricoide'],
    tenue: ['duodeno', 'digiuno', 'ileo'],
    colon: ['ascendente', 'trasverso', 'discendente', 'sigmoideo'],
    pancreas: ['testa', 'corpo', 'coda', 'acini', 'isole endocrine'],
    fegato: ['lobuli', 'sinusoidi', 'epatociti', 'canalicoli biliari'],
    colecisti: ['fondo', 'corpo', 'collo', 'dotto cistico'],
    reni: { lati: ['destro', 'sinistro'], nefrone: ['corpuscolo renale', 'tubulo prossimale', 'ansa di Henle', 'tubulo distale'] },
    pelle: ['epidermide', 'derma', 'ghiandole sudoripare', 'recettori sensoriali']
  };

  // Fotogramma schematico di un ciclo. Le due pompe muovono la stessa
  // gittata. Le scale sub-secondo non richiedono passi di vita più piccoli.
  cicloCardiaco(secondi = 0) {
    const c = this.s.organi.cuore;
    if (!this.vivo) return { fase: 'arresto', volumeVentricolareMl: 0, aperte: [] };
    const fase = (c.battiti + Math.max(0, secondi) * this.s.fisiologia.battito / 60) % 1;
    const residuo = 50;
    if (fase < .06) return { fase: 'contrazione isovolumetrica', volumeVentricolareMl: residuo + c.gittataMl, aperte: [] };
    if (fase < .4) return { fase: 'eiezione', volumeVentricolareMl: residuo + c.gittataMl * (.4 - fase) / .34, aperte: ['aortica', 'polmonare'] };
    if (fase < .48) return { fase: 'rilasciamento isovolumetrico', volumeVentricolareMl: residuo, aperte: [] };
    return { fase: 'riempimento', volumeVentricolareMl: residuo + c.gittataMl * (fase - .48) / .52, aperte: ['mitrale', 'tricuspide'] };
  }

  constructor(stato) {
    const base = statoIniziale();
    this.stato = { ...base, ...stato };
    for (const k of ['mente', 'corpo', 'fisiologia', 'ritmo', 'sonno', 'vita', 'temperamento', 'sensibilita', 'percezioni']) {
      this.stato[k] = { ...base[k], ...stato?.[k] };
    }
    this.m.umore = { ...base.mente.umore, ...this.m.umore };
    this.m.chimica = { ...base.mente.chimica, ...this.m.chimica };
    for (const k in base.mente.chimica) {
      if (!Number.isFinite(this.m.chimica[k])) this.m.chimica[k] = base.mente.chimica[k];
    }
    // Nei vecchi salvataggi parole inventate e riconoscimento emotivo condividevano il dizionario.
    for (const [k, v] of Object.entries(this.m.lessico)) {
      if (v && typeof v === 'object') {
        this.m.lessicoEmotivo[k] = v;
        delete this.m.lessico[k];
      }
    }
    this.s.organi = Object.fromEntries(Object.entries(base.organi).map(([nome, valori]) =>
      [nome, { ...valori, ...stato?.organi?.[nome] }]));
    this._inizio = this.m.chimica?.t || Date.now();
    this._rapporti = new Map(this.m.relazioni.map(r => [r.chi.toLowerCase(), r]));
    this.selezionaCompagno(this.m.interlocutore);
  }
  get s() { return this.stato; }
  get m() { return this.stato.mente; }
  get ora() { return this.s.ora ?? this._inizio; }
  get luogoAttuale() { return this.s.luogoAttuale; }
  set luogoAttuale(luogo) { this.s.luogoAttuale = luogo; }
  get vivo() { return this.s.vita.stato !== 'morto'; }
  get cosciente() { return this.s.vita.stato === 'cosciente'; }

  // Il mondo può indicare l'ora di fine dell'intervallo. A parità di ambiente, una
  // giornata in una sola chiamata percorre gli stessi passi di 1440 chiamate.
  vivi(minuti, amb = {}) {
    if (!this.vivo || !Number.isFinite(minuti) || minuti <= 0) return;
    const durata = Math.round(minuti * 60000);
    if (!Number.isSafeInteger(durata) || durata < 1) return;
    const fine = Number.isFinite(amb.ora) ? amb.ora : this.ora + durata;
    const inizio = Math.max(this.s.ora ?? -Infinity, fine - durata);
    if (!Number.isFinite(new Date(inizio + durata).getTime())) throw new RangeError('Intervallo temporale non valido');
    const ambiente = { ...amb, attivita: amb.attivita || 'ferma' };
    if (typeof amb.compagnia === 'string') this.selezionaCompagno(amb.compagnia);
    else if (amb.compagno !== undefined) this.selezionaCompagno(amb.compagno);
    this._decisione = null;
    if (ambiente.attivita !== 'dorme' && this.cosciente && ambiente.stimoli?.length) {
      this._registraSensi(this.rileva(ambiente.stimoli, ambiente), inizio);
    }
    if (!this.m.inizio && !this.s.vita.minuti) this.m.inizio = inizio;
    for (let ms = 0; ms < durata && this.vivo;) {
      // Solo su richiesta, raggruppa i minuti tranquilli. Torna al minuto
      // durante sforzi, crisi e risvegli.
      const n = this.s.corpo, f = this.s.fisiologia;
      const stabile = durata - ms > 60000 && amb.economico && this.cosciente && n.salute > 35 &&
        Math.min(n.calore, 100 - n.calore, n.sete, n.fame, n.energia) > 20 &&
        !this.s.ferite.length && f.affanno < 10 && this.s.febbre < 20 &&
        !amb.intensita && (amb.ariaRespirabile ?? 1) === 1 && !amb.ostruzione &&
        this.s.organi.troncoEncefalico.stimoloRespiratorio < .15 &&
        this.s.organi.vasi.postura === this._postura(amb) && this.s.organi.vasi.transizione < .05 &&
        ['ferma', 'dorme'].includes(amb.attivita || 'ferma') &&
        this.s.ritmo.dormiva === (amb.attivita === 'dorme') && this.livelloAllerta() < 3;
      const dt = Math.min((durata - ms) / 60000, stabile ? 5 : 1);
      ambiente.ora = this.s.ora = inizio + ms + dt * 60000;
      ms += Math.round(dt * 60000);
      ambiente.attivita = this.cosciente ? amb.attivita || 'ferma' : 'incosciente';
      const dorme = ambiente.attivita === 'dorme';
      ambiente.qualitaSonno = this._sonno(dt, dorme, ambiente);
      this._viviPasso(dt, ambiente);
      // Dimezzamento convenzionale in sette giorni di vita simulata.
      for (const nome in this.m.avversioni) {
        const residuo = this.m.avversioni[nome] * Math.pow(.5, dt / 10080);
        if (residuo <= .5) delete this.m.avversioni[nome];
        else this.m.avversioni[nome] = residuo;
      }
      this.s.vita.minuti += dt;
      this._statoVitale(dt);
      this.sfoltisciPensieri(this.ora, dorme || !this.cosciente);
      if (!this.cosciente) continue;
      this._evolviEmozioni(dt, dorme, ambiente);
      this.scorriTempo(dt, this.ora, dorme);
    }
  }

  _statoVitale(dt) {
    const { corpo: n, vita, fisiologia } = this.s;
    if (n.salute <= 0) vita.crisi += dt;
    else vita.crisi = Math.max(0, vita.crisi - 2 * dt);
    if (vita.crisi >= 60) {
      vita.stato = 'morto';
      vita.fine = this.ora;
      fisiologia.battito = fisiologia.respiro = 0;
      this.s.organi.cuore.portataLMin = this.s.organi.polmoni.ventilazioneLMin = 0;
      this.s.organi.polmoni.ventilazioneAlveolare = this.s.organi.polmoni.lavoro = 0;
      this.s.organi.cervello.lucidita = this.s.organi.reni.diuresi = 0;
      this.s.emo = this.s.intenzione = '';
      this.s.emozioni = {};
    } else if (n.salute <= 3 && this.cosciente) {
      vita.stato = 'incosciente';
      this.s.intenzione = '';
    } else if (!this.cosciente && n.salute >= 8) {
      vita.stato = 'cosciente';
      this.m.faticaMentale = 9;
      this.ricorda('Ho ripreso i sensi. Non so quanto tempo sia passato.', 7, 'smarrimento', this.luogoAttuale, this.ora);
    }
  }

  /* ---------- corpo ---------- */
  // Lo sforzo effettivo dipende anche dalla forma fisica e dalla parte del corpo impegnata.
  _viviPasso(minuti, amb) {
    const s = this.s, n = s.corpo, f = s.fisiologia, ora = amb.ora, k = minuti / 30;
    const dorme = amb.attivita === 'dorme', cammina = amb.attivita === 'cammina';
    const intensita = dorme || !this.cosciente ? 0 : Number.isFinite(amb.intensita) ? clamp(amb.intensita, 0, 1)
      : cammina ? .38 : amb.attivita === 'lavora' ? .65 : amb.attivita === 'corre' ? .9 : 0;
    const lavora = intensita > 0;
    this._impegno(minuti, amb, dorme || !this.cosciente);
    this._guarisci(ora);
    this._recuperoTessuti(minuti, intensita, dorme);
    this._adattaSensi(minuti, amb);
    this._ritornoVenoso(minuti, amb);
    this.prendiLuce(minuti, amb);
    if (this.cosciente) this.notaPrivazione(ora);
    const capacita = this.capacitaFisiche(ora);
    const movimento = cammina || amb.attivita === 'corre' ? capacita.mobilita : capacita.manualita;
    const costo = 1.08 - this.allenamento() * .035 + (1 - movimento) * .5
      + (1 - capacita.resistenza) * .2 + this.indolenzimento(ora) * .025;
    const terreno = this._andatura(minuti, amb, capacita, intensita);
    const sforzo = clamp(intensita * costo * terreno, 0, 1);
    this._regolaAssi(minuti, sforzo, dorme);
    this._adattamentoLento(minuti, sforzo, cammina || amb.attivita === 'corre');
    this._termoregola(minuti, amb, sforzo, dorme);
    this._digerisci(minuti, sforzo, dorme || !this.cosciente);
    const battitoPrima = f.battito, respiroPrima = f.respiro;
    this._respira(minuti, sforzo, dorme);
    s.organi.cuore.battiti += minuti * (battitoPrima + f.battito) / 2;
    s.organi.polmoni.respiri += minuti * (respiroPrima + f.respiro) / 2;
    this._circolazione(minuti, sforzo, amb);
    const qualita = clamp(amb.qualitaSonno ?? 1, 0, 1);
    const assistito = amb.soccorso === true && !lavora && n.salute < 30;
    const costoVeglia = 2 + 3 * sforzo + Math.max(0, s.ritmo.debito - 8) * .15;
    const o = s.organi;
    const recuperoMetabolico = .55 + .45 * clamp(o.sangue.nutrienti / 10, 0, 1);
    const bilancio = dorme ? 5.8 * qualita * recuperoMetabolico : !this.cosciente ? 1
      : -costoVeglia - o.muscoli.debitoOssigeno * 2 - (1 - recuperoMetabolico);
    n.energia += (bilancio + (assistito ? 2 : 0) - f.brividi / 80 - f.sudore / 100 - s.febbre / 60) * k;
    if (this.cosciente) {
      const fm = this.m.faticaMentale || 0;
      const disagio = (Math.max(0, f.vescica - 80) + Math.max(0, f.intestino - 80)) / 80;
      const riposo = lavora ? 0 : amb.pausa ? 1.15 : .35;
      this.m.faticaMentale = clamp(fm + (dorme ? -2.2 * qualita : disagio + f.affanno / 150 + .65 * o.cervello.concentrazione - riposo) * k, 0, 10);
      this.m.noia = clamp(this.m.noia + (dorme ? -.4 : amb.compagnia ? -.3 : lavora ? .1 : .5) * k, 0, 10);
      if (s.ritmo.dormiva && !dorme) this.m.risveglio = ora;
      this.orologio(minuti, dorme, qualita);
      this.accumulaTensione(minuti, dorme, amb.attivita);
      if (!dorme) {
        n.compagnia += amb.compagnia ? 2 * k : -1.4 * k;
        this.contatta(!!amb.compagnia, minuti, ora);
      }
    } else s.ritmo.dormiva = false;

    const carenza = v => clamp(1 - v / 15, 0, 1);
    const danno = .25 * carenza(n.fame) + 1.2 * carenza(n.sete) + .35 * carenza(n.energia)
      + 4 * carenza(Math.min(n.calore, 100 - n.calore)) + Math.max(0, s.febbre - 40) / 30;
    const recupero = danno ? 0 : (dorme ? .6 * qualita : lavora ? .05 : .25)
      * (1 - .5 * o.immunita.infiammazione) * (.7 + .3 * Math.min(1, o.sangue.aminoacidi * 2));
    const soccorso = assistito ? 1.4 * clamp(n.sete / 15, 0, 1) : 0;
    const carenzaOssigeno = Math.max(0, .7 - o.sangue.ossigenazione);
    n.salute += (recupero + soccorso - danno - carenzaOssigeno * 25) * k;
    for (const x in n) n[x] = clamp(n[x]);
    this._sollievo(ora);
    this.ormoni(minuti, amb, dorme, lavora);
    this.arrugginisci(ora);
    if (this.cosciente && (n.salute < 25 || s.febbre > 70)) this.sfiora('il corpo che cedeva, la sensazione di poter non farcela', ora, true);
    this.affatica(minuti, lavora, ora);
  }

  // Pendenza come dislivello / distanza orizzontale. La distanza è quella
  // percorsa sul terreno, anche quando si torna al punto di partenza.
  _andatura(dt, amb, capacita, intensita) {
    const { locomozione: l, vestibolo: v, cervello, occhi, articolazioni, muscoli } = this.s.organi;
    muscoli.faticaFrenata = (muscoli.faticaFrenata || 0) * Math.exp(-dt/(amb.pausa ? 18 : 40));
    const tempo = calendario(this.ora), giorno = tempo.giorno;
    if (giorno !== l.giorno) {
      l.giorno = giorno;
      l.passiOggi = l.metriOggi = 0;
    }
    const corsa = amb.attivita === 'corre';
    if ((!corsa && amb.attivita !== 'cammina') || !intensita || !this.cosciente) {
      l.cadenza = l.passoM = l.velocitaMS = 0;
      if (v.stabilita < 1) v.stabilita += (1 - v.stabilita) * (1 - Math.exp(-dt / 3));
      v.compensazione = 0;
      return 1;
    }
    const pendenza = Number.isFinite(amb.pendenza) ? clamp(amb.pendenza, -.5, .5) : 0;
    const aderenza = Number.isFinite(amb.aderenza) ? clamp(amb.aderenza, 0, 1) : 1;
    const carico = Number.isFinite(amb.caricoKg) ? clamp(amb.caricoKg, 0, 40) : 0;
    const luce = amb.occhiChiusi ? 0 : clamp(occhi.luce * (1 + occhi.adattamentoBuio), 0, 1);
    const discesa = Math.max(0,-pendenza);
    const incerto = (1 - aderenza) * .55 + Math.abs(pendenza) * .35 + .16 * (1 - luce)
      + muscoli.faticaFrenata * (.12 + discesa*.4)
      + .25 * articolazioni.rigidita + .3 * (1 - cervello.lucidita);
    v.stabilita += (clamp(1 - incerto, 0, 1) - v.stabilita) * (1 - Math.exp(-dt / .4));
    v.compensazione = (1 - v.stabilita) * cervello.lucidita * capacita.resistenza;
    const sicurezza = clamp(v.stabilita + .32 * v.compensazione, 0, 1);
    const ritmo = Math.sqrt(capacita.mobilita) * (.6 + .4 * capacita.resistenza) *
      Math.min(1, intensita / .2) / (1 + carico * .012 + Math.max(0, pendenza) * 1.8);
    l.cadenza = (corsa ? 115 + 65 * intensita : 72 + 82 * intensita) * ritmo * (.55 + .45 * sicurezza);
    l.passoM = (corsa ? .85 + .48 * intensita : .46 + .55 * intensita) *
      Math.sqrt(capacita.mobilita) * sicurezza * Math.sqrt(aderenza);
    const previsti = l.cadenza * dt * l.passoM;
    const limitato = Number.isFinite(amb.metriRestanti);
    const metri = limitato ? Math.min(previsti,Math.max(0,amb.metriRestanti)) : previsti;
    const frazioneAttiva = previsti > 0 ? metri/previsti : 1;
    if (limitato) amb.metriRestanti -= metri;
    l.cadenza *= frazioneAttiva;
    const passi = l.cadenza * dt;
    const interi = Math.floor(passi + l.frazione);
    l.frazione = passi + l.frazione - interi;
    l.passi += interi;
    l.passiOggi += interi;
    l.velocitaMS = metri / (dt * 60);
    l.metri += metri;
    l.metriOggi += metri;
    if (tempo.h === 0 && tempo.minuti === 0) {
      // Il minuto appena concluso può appartenere in parte a ieri.
      const minutiOggi = (this.ora % 60000) / 60000;
      if (minutiOggi < dt) {
        l.metriOggi = metri * minutiOggi / dt;
        l.passiOggi = Math.max(0, Math.ceil(l.cadenza * minutiOggi - l.frazione));
      }
    }
    const dislivello = metri * pendenza / Math.sqrt(1 + pendenza * pendenza);
    l.salitaM += Math.max(0, dislivello);
    l.discesaM += Math.max(0, -dislivello);
    if (dislivello < 0) {
      const caricoFrenata = -dislivello * (1+carico/70) * (corsa ? 1.4 : 1);
      muscoli.faticaFrenata += (1-muscoli.faticaFrenata) * (1-Math.exp(-caricoFrenata/180));
    }
    return frazioneAttiva * (1 + .02 * carico + .35 * v.compensazione + Math.max(0, pendenza) * 2.2
      + Math.max(0,discesa-.1)*1.2);
  }

  // Risposta aggregata alle lesioni. Una volta chiusa la ferita, il gonfiore
  // e la rigidità si risolvono con tempi diversi.
  _recuperoTessuti(dt, intensita, dorme) {
    const { immunita, linfa, articolazioni: a } = this.s.organi;
    let lesione = 0;
    for (const f of this.s.ferite) {
      const durata = Math.max(1, f.fino - (f.da ?? f.fino - 864e5));
      lesione += clamp((f.fino - this.ora) / durata, 0, 1);
    }
    const obiettivo = Math.min(1, lesione);
    const tau = obiettivo > immunita.infiammazione ? 35 : dorme ? 95 : 140;
    immunita.infiammazione += (obiettivo - immunita.infiammazione) * (1 - Math.exp(-dt / tau));
    const drenaggio = 1 + (intensita > 0 && intensita < .5 ? intensita * 2 : 0);
    linfa.gonfiore += (immunita.infiammazione / drenaggio - linfa.gonfiore)
      * (1 - Math.exp(-dt * drenaggio / 80));
    a.immobilita = intensita > .05 ? 0 : Math.min(480, a.immobilita + dt);
    const rigidita = clamp((a.immobilita - 45) / 360, 0, 1);
    a.rigidita += (rigidita - a.rigidita) * (1 - Math.exp(-dt / (intensita > .05 ? 5 : 60)));
  }

  // Indici relativi. La tenuta della presa e la messa a fuoco recuperano
  // anche cambiando compito, senza dover aspettare il sonno.
  _impegno(dt, amb, riposo) {
    const { occhi, muscoli, cervello } = this.s.organi;
    const carico = v => riposo || !Number.isFinite(v) ? 0 : clamp(v, 0, 1);
    const presa = carico(amb.presa), vicino = carico(amb.vicino);
    const luce = Number.isFinite(amb.luce) ? clamp(amb.luce, 0, 1) : occhi.luce;
    const avvicina = (v, obiettivo, tau) => obiettivo + (v - obiettivo) * Math.exp(-dt / tau);
    muscoli.faticaPresa = avvicina(muscoli.faticaPresa, presa, presa ? 32 : 12);
    occhi.faticaVicino = avvicina(occhi.faticaVicino, Math.min(1, vicino * (1.3 - .6 * luce)), vicino ? 45 : 10);
    const udito = this.s.organi.udito;
    const residuo = udito.sforzoAscolto || 0;
    const tau = riposo || (amb.pausa && !(amb.rumore > .25)) ? 2 : 6;
    udito.sforzoAscolto = residuo * Math.exp(-dt/tau);
    // Media sull'intervallo anche quando vengono raggruppati più minuti.
    const ascolto = (residuo - udito.sforzoAscolto) * tau / dt;
    const rumore = Math.max(0, carico(amb.rumore) - .25) * this.s.temperamento.sensibilita;
    const distrazione = 1 - (1-rumore) * (1-.55*ascolto);
    const richiesta = carico(amb.concentrazione);
    const fatica = clamp((this.m.faticaMentale - 4) / 6, 0, 1);
    const sonnolenza = clamp((cervello.pressioneSonno - .55) * 1.6 + this.s.ritmo.debito / 20, 0, 1);
    const tenuta = 1 - richiesta * (.3 * fatica + .45 * sonnolenza);
    cervello.continuita = avvicina(cervello.continuita, tenuta, richiesta ? 18 : 6);
    if (richiesta) {
      const rischio = Math.max(0, sonnolenza + .45 * fatica + .35 * distrazione - .45);
      cervello.accumuloCali += dt * richiesta * rischio / 6;
      if (cervello.accumuloCali >= 1) {
        const cali = Math.floor(cervello.accumuloCali);
        cervello.accumuloCali -= cali;
        cervello.cali += cali;
        cervello.ultimoCalo = this.ora;
        cervello.concentrazione *= .3;
      }
    } else cervello.accumuloCali *= Math.exp(-dt / (riposo ? 5 : 20));
    const attenzione = richiesta * (1 - distrazione) * cervello.continuita;
    cervello.concentrazione = avvicina(cervello.concentrazione, attenzione, attenzione ? 3 : 1);
  }

  _adattaSensi(dt, amb) {
    const { occhi, udito, naso, lingua } = this.s.organi;
    const h = calendario(this.ora).h;
    occhi.luce = Number.isFinite(amb.luce) ? clamp(amb.luce, 0, 1) : h >= 7 && h < 19 ? 1 : .08;
    const buio = 1 - occhi.luce;
    occhi.adattamentoBuio += (buio - occhi.adattamentoBuio)
      * (1 - Math.exp(-dt / (buio > occhi.adattamentoBuio ? 12 : 1)));
    udito.rumore = Number.isFinite(amb.rumore) ? clamp(amb.rumore, 0, 1) : 0;
    const carico = clamp((udito.rumore - .55) / .45, 0, 1);
    udito.affaticamento += (carico - udito.affaticamento)
      * (1 - Math.exp(-dt / (carico > udito.affaticamento ? 25 : 45)));
    naso.congestione = Number.isFinite(amb.congestione) ? clamp(amb.congestione, 0, 1) : 0;
    const { bocca, laringe, sistemaAutonomo: a } = this.s.organi;
    const idratazione = clamp(this.s.corpo.sete / 35, 0, 1);
    const riposo = amb.attivita === 'dorme';
    let anticipazione = 0;
    if (!riposo && this.cosciente && amb.stimoli?.length) {
      for (const x of amb.stimoli) {
        if (x?.senso !== 'olfatto' || typeof x.alimento !== 'string' || !x.alimento) continue;
        const forza = this.rileva([x], amb)[0]?.forza || 0;
        const appetibilita = clamp(1 + .5 * this.attrattivaCibo(x.alimento), 0, 1.5);
        anticipazione = Math.max(anticipazione, forza * appetibilita);
      }
    }
    bocca.anticipazione = anticipazione;
    const flusso = (.55 + .5 * a.parasimpatico - .25 * a.simpatico + .25 * anticipazione) * idratazione;
    bocca.secrezione += ((riposo ? .5 : 1) * flusso - bocca.secrezione) * (1 - Math.exp(-dt / 3));
    const evaporazione = .2 * naso.congestione + .003 * this.s.fisiologia.affanno;
    bocca.saliva += (Math.max(0, bocca.secrezione - evaporazione) - bocca.saliva) * (1 - Math.exp(-dt / 5));
    lingua.secchezza = clamp(1 - bocca.saliva / .7, 0, 1);
    bocca.faticaMandibola *= Math.exp(-dt / 18);
    laringe.fatica *= Math.exp(-dt / (riposo ? 10 : 25));
    // Ogni odore ha la propria assuefazione. Lasciando il luogo la sensibilità ritorna.
    if (naso.odori.length || amb.stimoli?.length) {
      const odori = Array.isArray(amb.stimoli) ? amb.stimoli.filter(x =>
        x?.senso === 'olfatto' && x.testo && (x.intensita ?? .6) > 0 && !x.isolato).slice(0, 4) : [];
      for (const x of odori) {
        const nome = str(x.testo, 220).trim();
        if (!naso.odori.some(o => o.nome === nome)) naso.odori.push({ nome, livello: 0 });
      }
      for (const o of naso.odori) {
        const presente = odori.some(x => str(x.testo, 220).trim() === o.nome);
        o.livello += ((presente ? 1 : 0) - o.livello) * (1 - Math.exp(-dt / (presente ? 8 : 4)));
      }
      naso.odori = naso.odori.filter(o => o.livello > .005).slice(-8);
    }
  }

  static SENSI = ['vista', 'udito', 'olfatto', 'gusto', 'tatto'];

  // Lettura senza effetti collaterali. Distanza in metri, gli altri indici in 0..1.
  rileva(stimoli, ambiente = {}) {
    if (!this.cosciente || ambiente.attivita === 'dorme' || !Array.isArray(stimoli) || !stimoli.length) return [];
    const { occhi, udito, cervello, naso, lingua } = this.s.organi;
    const luce = Number.isFinite(ambiente.luce) ? clamp(ambiente.luce, 0, 1) : occhi.luce;
    const rumore = Number.isFinite(ambiente.rumore) ? clamp(ambiente.rumore, 0, 1) : udito.rumore;
    const vista = clamp(Math.sqrt(luce) * (1 + occhi.adattamentoBuio), 0, 1);
    const ascolto = (1 - .85 * rumore) * (1 - .45 * udito.affaticamento);
    const congestione = Number.isFinite(ambiente.congestione) ? clamp(ambiente.congestione, 0, 1) : naso.congestione;
    const soglia = .15 + (1 - cervello.lucidita) * .3 + this.m.faticaMentale * .012;
    const percepiti = [];
    for (const x of stimoli) {
      if (!x || typeof x.testo !== 'string' || !x.testo.trim() || !Umano.SENSI.includes(x.senso)) continue;
      const senso = x.senso, testo = str(x.testo.trim(), 220);
      const distanza = Number.isFinite(x.distanza) ? Math.max(0, x.distanza) : 0;
      let fattore;
      switch (senso) {
        case 'vista':
          if (ambiente.occhiChiusi || x.nascosto) continue;
          fattore = vista / (1 + distanza * .1);
          if (x.dettaglio) fattore *= 1 - .55 * occhi.faticaVicino;
          break;
        case 'udito':
          fattore = ascolto * (x.ovattato ? .35 : 1) / (1 + distanza * .18);
          break;
        case 'olfatto': {
          if (x.isolato) continue;
          const abitudine = naso.odori.find(o => o.nome === testo)?.livello ?? 0;
          fattore = (1 - congestione) * (1 - .85 * abitudine) / (1 + distanza * .35);
          break;
        }
        case 'gusto':
          if (x.inBocca !== true || distanza > 0) continue;
          fattore = 1 - .55 * lingua.secchezza;
          break;
        case 'tatto':
          if (x.contatto !== true || distanza > 0) continue;
          fattore = (x.zona === 'mano' && ambiente.guanti ? .35 : 1) * (1 - .005 * this.s.fisiologia.brividi);
          break;
      }
      const intensita = Number.isFinite(x.intensita) ? clamp(x.intensita, 0, 1) : .6;
      const forza = clamp(fattore * intensita * this.s.sensibilita[senso], 0, 1);
      if (forza >= soglia) percepiti.push({ senso, testo, forza, pericolo: x.pericolo === true });
    }
    return percepiti.sort((a, b) => Number(b.pericolo) - Number(a.pericolo) || b.forza - a.forza)
      .slice(0, this.campoAttenzione(ambiente.ora ?? this.ora));
  }

  // Confronta solo segnali già udibili. Il testo resta fuori dalla selezione.
  selezionaVoce(voci, ora = this.ora) {
    const o = this.s.organi, udito = o.udito;
    const recente = ora >= udito.ultimoAscolto && ora - udito.ultimoAscolto < 3*60000;
    let prima = 0, seconda = 0, scelta;
    for (const v of voci) {
      const continuita = recente && v.da === udito.interlocutore ? 1.35 : 1;
      const peso = v.forza * continuita;
      if (peso > prima) {
        seconda = prima;
        prima = peso;
        scelta = v.da;
      } else seconda = Math.max(seconda,peso);
    }
    const margine = .12 + .25 * udito.affaticamento + .2 * (1-o.cervello.lucidita)
      + .15 * (udito.sforzoAscolto || 0);
    const distinta = prima > seconda * (1+margine);
    if (seconda > 0) {
      const difficolta = seconda/prima * Math.min(1,.4 + .12*voci.length);
      const costo = difficolta * (distinta ? .3 : .5);
      udito.sforzoAscolto = 1 - (1-(udito.sforzoAscolto || 0)) * (1-costo);
    }
    udito.ultimoIncrocio = { ora, numero:voci.length, distinta };
    return distinta ? scelta : undefined;
  }

  percepisci(stimoli, ambiente = {}) {
    return this.rileva(stimoli, ambiente).map(x => x.testo);
  }

  // Valuta se un segnale esterno è sufficiente a interrompere ciò che si
  // sta facendo. Nel sonno prima del risveglio non c'è accesso alla scena.
  avvertiPericolo(ambiente) {
    if (!this.cosciente || !Array.isArray(ambiente.stimoli)) return;
    const dorme = ambiente.attivita === 'dorme';
    const stimoli = ambiente.stimoli.filter(x => x?.pericolo === true &&
      (!dorme || x.senso === 'udito' || x.senso === 'tatto'));
    if (!stimoli.length) return;
    const allarme = this.rileva(stimoli, dorme ? { ...ambiente, attivita: 'ferma' } : ambiente)[0];
    if (!allarme || !dorme) return allarme;
    const fase = this.s.sonno.fase;
    const soglia = (fase === 'profondo' ? .74 : fase === 'REM' ? .59 : .48)
      + Math.min(.12, this.s.ritmo.debito * .01) - this.livelloAllerta() * .012;
    return allarme.forza >= soglia ? allarme : undefined;
  }

  // Un solo campione per senso per persona. Anche con centinaia di abitanti
  // il ricordo sensoriale non cresce con il numero di passi.
  _registraSensi(percepiti, ora = this.ora) {
    if (!this.cosciente || !percepiti.length) return;
    const ultimo = this.s.percezioni;
    const allarme = percepiti.find(x => x.pericolo);
    if (allarme) {
      const prima = ultimo[allarme.senso];
      if (prima?.testo !== allarme.testo || !prima.pericolo || ora - prima.t > 10 * 60000) {
        this.sospendiFilo(allarme.testo, ora);
        this.spaventa(allarme.testo, ora);
        if (allarme.senso === 'tatto') this.annota('Si è ritratto di scatto.');
      }
    }
    for (let i = percepiti.length - 1; i >= 0; i--) {
      const x = percepiti[i];
      ultimo[x.senso] = { ...x, t: ora };
    }
  }

  senti(stimoli, ambiente = {}) {
    const percepiti = this.rileva(stimoli, ambiente);
    this._registraSensi(percepiti);
    return percepiti;
  }

  // Segnali relativi 0..1. Il cortisolo frena lo stimolo a monte.
  _regolaAssi(dt, sforzo, dorme) {
    const { ipotalamo: h, ipofisi: p, surreni, sistemaAutonomo: a, tessutoAdiposo, sangue, fegato } = this.s.organi;
    const c = this.chim(), n = this.s.corpo;
    const verso = (v, bersaglio, tau) => v + (clamp(bersaglio, 0, 1) - v) * (1 - Math.exp(-dt / tau));
    const stress = this.livelloAllerta() / 12 + this.dolorePercepito() / 18 + this.m.tensione / 20;
    h.crh = verso(h.crh, .3 + stress + .3 * sforzo - (c.cortisolo - 35) / 100, 8);
    p.acth = verso(p.acth, h.crh, 12);
    surreni.stimolo = verso(surreni.stimolo, p.acth, 18);
    h.sete = verso(h.sete, (55 - n.sete) / 50 + this.s.fisiologia.sudore / 400 + .45 * this.s.organi.sangue.caricoSalino, 6);
    tessutoAdiposo.leptina = verso(tessutoAdiposo.leptina, tessutoAdiposo.riserva / 800, 720);
    const scorte = Math.min(1, (sangue.nutrienti + fegato.glicogeno) / 38);
    h.deficit = verso(h.deficit, 1 - scorte + .6 * (.5 - tessutoAdiposo.leptina), 35);
    const { reni, vasi } = this.s.organi;
    const pressione = clamp(vasi.pressioneRelativa, 0, 1.3);
    const volume = .65 + .35 * clamp(n.sete / 35, 0, 1);
    reni.perfusione = verso(reni.perfusione, pressione * volume * (1 - .25 * sforzo), 3);
    const insufficienza = 1 - reni.perfusione;
    reni.renina = verso(reni.renina, .1 + 1.8 * insufficienza + .18 * a.simpatico
      - .22 * reni.angiotensina - .12 * sangue.caricoSalino, 9);
    reni.angiotensina = verso(reni.angiotensina, reni.renina, 5);
    surreni.aldosterone = verso(surreni.aldosterone, .06 + .9 * reni.angiotensina, 40);
    reni.filtrazione = verso(reni.filtrazione, reni.perfusione *
      (1 + .3 * reni.angiotensina), 4);
    p.adh = verso(p.adh, .15 + .85 * h.sete + .25 * insufficienza, 10);
    a.simpatico = verso(a.simpatico, .15 + stress + .6 * sforzo + (c.adrenalina - 12) / 140, 2);
    a.parasimpatico = verso(a.parasimpatico, (dorme ? 1 : .65) - .65 * a.simpatico, 6);
  }

  // Indici lenti del modello, senza unità cliniche. I cambiamenti ossei si
  // accumulano su settimane, anziché seguire le oscillazioni del singolo pasto.
  _adattamentoLento(dt, sforzo, inPiedi) {
    const { ipofisi, tiroide, gonadi, scheletro, sangue } = this.s.organi;
    const { calore } = this.s.corpo;
    const verso = (v, obiettivo, tau) => v + (clamp(obiettivo, 0, 1) - v) * (1 - Math.exp(-dt / tau));
    const carenza = clamp(1 - sangue.nutrienti / 12, 0, 1);
    const freddo = clamp((40 - calore) / 30, 0, 1);
    ipofisi.tsh = verso(ipofisi.tsh, 1 - tiroide.attivita + .25 * freddo - .2 * carenza, 180);
    tiroide.attivita = verso(tiroide.attivita, ipofisi.tsh, 1440);
    const stress = this.chim().stressCronico / 30;
    ipofisi.gonadotropine = verso(ipofisi.gonadotropine, 1 - gonadi.attivita - .25 * (stress + carenza), 360);
    gonadi.attivita = verso(gonadi.attivita, ipofisi.gonadotropine, 3 * 1440);
    scheletro.carico = verso(scheletro.carico, inPiedi ? sforzo : .2 * sforzo, 1440);
    const carico = clamp(scheletro.carico * 20, 0, 1);
    scheletro.riserva = verso(scheletro.riserva, .45 + .25 * carico + .35 * gonadi.attivita - .2 * carenza, 45 * 1440);
  }
  _termoregola(minuti, amb, sforzo, dorme) {
    const s = this.s, n = s.corpo, f = s.fisiologia;
    // La febbre segue un malessere segnalato dal mondo. Il freddo da solo provoca brividi.
    const febbre = Number.isFinite(amb.febbre) ? clamp(amb.febbre) : 0;
    s.febbre += (febbre - s.febbre) * (1 - Math.exp(-minuti / (febbre ? 35 : 360)));
    const piove = !amb.riparato && (amb.pioggia || amb.neve);
    const aria = Number.isFinite(amb.temperatura) ? amb.temperatura : 12;
    const umidita = Number.isFinite(amb.umidita) ? clamp(amb.umidita,0,1) : .45;
    const vento = !amb.riparato && Number.isFinite(amb.vento) ? clamp(amb.vento,0,1) : 0;
    const asciuga = (amb.fuocoVicino ? 28 : amb.riparato ? 8 : 4) * (1.45 - umidita + vento);
    s.bagnato = clamp(s.bagnato + (piove ? (amb.pioggia ? 18 : 8) : -asciuga) * minuti / 30);
    if (amb.riparato && this.cosciente && !dorme && Number.isFinite(amb.asciugatura))
      s.bagnato = Math.max(0, s.bagnato - minuti * 5 * clamp(amb.asciugatura, 0, 1));
    const pelle = s.organi.pelle;
    pelle.esposizioneSolare = amb.sole && !amb.riparato && !amb.allOmbra ? 1 : 0;
    const percepita = aria + (amb.riparato ? 3 : 4 * pelle.esposizioneSolare) + (amb.fuocoVicino ? 11 : 0)
      - (piove ? 3 : 0) - s.bagnato / 9 - vento * (2 + s.bagnato / 25);
    const carico = 55 + (percepita - 18) * 2.8 + sforzo * 17 - (dorme ? 3 : 0);
    const sudore = clamp((carico - 67) * 3 + sforzo * 35) * clamp(n.sete / 25, .1, 1);
    const brividi = clamp((40 - n.calore) * 5) * clamp(n.energia / 20, .1, 1);
    f.sudore += (sudore - f.sudore) * (1 - Math.exp(-minuti / 6));
    f.brividi += (brividi - f.brividi) * (1 - Math.exp(-minuti / 4));
    // Parte del sudore può restare sulla pelle prima di evaporare.
    const disponibile = pelle.sudoreResiduo + f.sudore * minuti;
    const capacita = 115 * (1 - .9 * umidita) * (1 + vento);
    pelle.evaporazione = Math.min(disponibile / minuti, capacita);
    pelle.sudoreResiduo = clamp(disponibile - pelle.evaporazione * minuti, 0, 100);
    pelle.dispersione = clamp((n.calore - 55) / 30, 0, 1);
    pelle.isolamento = clamp((50 - n.calore) / 35, 0, 1);
    const equilibrio = clamp(carico - pelle.evaporazione * .14 + f.brividi * .12
      + 4 * pelle.isolamento - 4 * pelle.dispersione + 8 * (s.organi.tiroide.attivita - .5));
    n.calore += (equilibrio - n.calore) * (1 - Math.exp(-minuti / 52));
  }

  _postura(amb) {
    if (!this.cosciente || amb.attivita === 'dorme') return 'sdraiato';
    if (amb.attivita === 'cammina' || amb.attivita === 'corre') return 'in piedi';
    if (amb.postura === 'sdraiato' || amb.postura === 'in piedi' || amb.postura === 'seduto') return amb.postura;
    return amb.attivita === 'lavora' ? 'in piedi' : 'seduto';
  }
  // Indici relativi, con un transitorio distinto dal ristagno a postura costante.
  _ritornoVenoso(dt, amb) {
    const { vasi: v, pelle } = this.s.organi;
    const postura = this._postura(amb);
    const altezza = p => p === 'in piedi' ? 1 : p === 'seduto' ? .4 : 0;
    const salto = altezza(postura) - altezza(v.postura);
    if (salto < 0) v.transizione = 0;
    else v.transizione = Math.min(1, v.transizione + salto);
    v.postura = postura;
    const pompa = amb.attivita === 'corre' ? .85 : amb.attivita === 'cammina' ? .7 : 0;
    const deficit = clamp((40 - this.s.corpo.sete) / 40, 0, 1);
    const stasi = altezza(postura) * (.2 + .12 * pelle.dispersione) * (1 - pompa);
    v.stasi += (stasi - v.stasi) * (1 - Math.exp(-dt / (pompa || !stasi ? .7 : 3)));
    const caduta = v.transizione * (.15 + .22 * deficit + .08 * pelle.dispersione);
    const stimolo = clamp(caduta + v.stasi + .5 * (1 - v.pressioneRelativa), 0, 1);
    v.riflesso += (stimolo - v.riflesso) * (1 - Math.exp(-dt / 1.2));
    v.ritorno = clamp(1 - v.stasi - caduta + .65 * v.riflesso, .35, 1.05);
    const sintomo = clamp((.86 - v.ritorno + .18 * deficit * altezza(postura)) * 3, 0, 1);
    v.capogiro = Math.max(sintomo, v.capogiro * Math.exp(-dt / 1.5));
    v.transizione *= Math.exp(-dt / .8);
  }

  _circolazione(dt, sforzo, amb) {
    const { cuore, polmoni, sangue, cervello, muscoli, pelle } = this.s.organi;
    const f = this.s.fisiologia, n = this.s.corpo;
    const avvicina = (v, obiettivo, tempo) => v + (obiettivo - v) * (1 - Math.exp(-dt / tempo));
    // Domanda e trasporto sono rapporti rispetto al riposo. Il collo di
    // bottiglia può essere ventilatorio oppure circolatorio.
    muscoli.richiesta = 1 + 3.5 * sforzo + f.brividi / 120 + this.s.febbre / 200 + .25 * polmoni.lavoro;
    const idratazione = .65 + .35 * clamp(n.sete / 30, 0, 1);
    cuore.gittataMl = avvicina(cuore.gittataMl, (70 + 42 * sforzo + this.allenamento()) * idratazione * this.s.organi.vasi.ritorno, 2);
    cuore.portataLMin = f.battito * cuore.gittataMl / 1000;
    const vasi = this.s.organi.vasi;
    const compenso = clamp(1 - vasi.pressioneRelativa, -.5, .5);
    const tono = .5 + .35 * compenso + .18 * vasi.riflesso + .2 * pelle.isolamento - .2 * pelle.dispersione - .35 * sforzo
      + .16 * (this.s.organi.reni.angiotensina - .1);
    vasi.tono = avvicina(vasi.tono, clamp(tono, 0, 1), 2);
    vasi.pressioneRelativa = avvicina(vasi.pressioneRelativa,
      (cuore.portataLMin / 5) * (.5 + vasi.tono) / (1 + sforzo * 1.5), 1.5);
    const stimolo = this.s.organi.troncoEncefalico.stimoloRespiratorio;
    const ostacolo = Number.isFinite(amb.ostruzione) ? clamp(amb.ostruzione, 0, 1) : 0;
    polmoni.resistenza = avvicina(polmoni.resistenza, ostacolo, ostacolo > polmoni.resistenza ? .5 : 2);
    const espansione = 500 + 1050 * sforzo + 300 * muscoli.debitoOssigeno + 220 * stimolo;
    polmoni.volumeCorrenteMl = avvicina(polmoni.volumeCorrenteMl, espansione * (1 - .9 * polmoni.resistenza), 1.5);
    polmoni.ventilazioneLMin = f.respiro * polmoni.volumeCorrenteMl / 1000;
    polmoni.ventilazioneAlveolare = f.respiro * Math.max(0, polmoni.volumeCorrenteMl - polmoni.spazioMortoMl) / 1000;
    polmoni.lavoro = clamp(polmoni.resistenza * (.5 + stimolo) + .1 * sforzo, 0, 1);
    // Rapporti rispetto al riposo. La CO2 prodotta varia con il lavoro,
    // mentre la sua eliminazione dipende dall'aria che raggiunge gli alveoli.
    const produzione = (amb.attivita === 'dorme' ? 4.2 : 4.9) * muscoli.richiesta;
    const rapporto = produzione / Math.max(1, polmoni.ventilazioneAlveolare);
    sangue.co2Relativa = avvicina(sangue.co2Relativa, clamp(rapporto, .45, 3), 3);
    const aria = Number.isFinite(amb.ariaRespirabile) ? clamp(amb.ariaRespirabile, 0, 1) : 1;
    polmoni.scambio = aria * clamp(polmoni.ventilazioneAlveolare / (3.5 * muscoli.richiesta), 0, 1);
    sangue.ossigenazione = avvicina(sangue.ossigenazione, polmoni.scambio, 1.5);
    const richiesta = Math.max(0, sangue.co2Relativa - 1) + 1.5 * Math.max(0, .94 - sangue.ossigenazione);
    this.s.organi.troncoEncefalico.stimoloRespiratorio = avvicina(stimolo, Math.min(1, richiesta), 1);
    const trasporto = cuore.portataLMin / 4.2 * sangue.ossigenazione;
    sangue.disponibilita = clamp((trasporto - .15 * pelle.dispersione) / muscoli.richiesta, 0, 1);
    muscoli.debitoOssigeno = avvicina(muscoli.debitoOssigeno, 1 - sangue.disponibilita, sforzo ? 3 : 6);
    muscoli.fatica = avvicina(muscoli.fatica, clamp(sforzo + muscoli.debitoOssigeno, 0, 1), sforzo ? 45 : 28);
    cervello.lucidita = clamp(Math.min(trasporto / .75, sangue.ossigenazione)
      * (.65 + .35 * clamp(sangue.nutrienti / 8, 0, 1)), 0, 1);
  }
  pronuncia(testo, volume = .7) {
    if (!this.cosciente || typeof testo !== 'string' || !testo.trim()) return null;
    const { polmoni, sangue } = this.s.organi;
    const fiato = clamp((1 - this.s.fisiologia.affanno / 115) * sangue.ossigenazione *
      (1 - .5 * polmoni.resistenza), 0, 1);
    if (fiato < .08) return null;
    const frase = testo.trim().slice(0, 220);
    const { bocca, lingua, laringe } = this.s.organi;
    const voce = (1 - .5 * laringe.fatica) * (1 - .22 * lingua.secchezza);
    const limite = Math.max(4, Math.floor(260 * fiato * voce));
    const interrotta = frase.length > limite;
    let parole = frase;
    if (interrotta) {
      const spazio = frase.lastIndexOf(' ', limite);
      parole = frase.slice(0, spazio > 0 ? spazio : limite) + '…';
    }
    const richiesta = clamp(Number.isFinite(volume) ? volume : .7, 0, 1);
    const secondi = parole.length / (14 * (1 - .25 * bocca.faticaMandibola));
    if (richiesta > 0) {
      laringe.fonazioneSecondi += secondi;
      laringe.fatica = clamp(laringe.fatica + secondi * richiesta ** 2 * (1 + lingua.secchezza) / 240, 0, 1);
      bocca.saliva = Math.max(0, bocca.saliva - secondi * .003);
    }
    return { testo: parole, senso: 'udito', interrotta,
      intensita: richiesta * Math.min(1, fiato * 1.5) * voce };
  }

  _respira(minuti, sforzo, dorme) {
    const s = this.s, f = s.fisiologia;
    const allarme = Math.max(0, this.chim().adrenalina - 12) / 100;
    const stress = allarme + s.febbre / 250 + Math.max(0, s.corpo.calore - 75) / 70
      + s.organi.muscoli.debitoOssigeno;
    const stimolo = s.organi.troncoEncefalico.stimoloRespiratorio;
    const carico = clamp(100 * sforzo + 45 * stress + 35 * stimolo + 20 * s.organi.polmoni.lavoro);
    const recupero = 6 - this.allenamento() * .3;
    f.affanno += (carico - f.affanno) * (1 - Math.exp(-minuti / (carico > f.affanno ? 2 : recupero)));
    const a = s.organi.sistemaAutonomo;
    const battito = (dorme ? 61 : 73) - this.allenamento() + f.affanno * .95 + 22 * stress
      + 12 * (a.simpatico - .2) - 8 * (a.parasimpatico - .5)
      + 16 * clamp(1 - s.organi.vasi.pressioneRelativa, -.4, .4) + 22 * s.organi.vasi.riflesso;
    const respiro = (dorme ? 12 : 14) + f.affanno * .23 + 4 * stress + 8 * stimolo;
    f.battito += (battito - f.battito) * (1 - Math.exp(-minuti / 1.5));
    f.respiro += (respiro - f.respiro) * (1 - Math.exp(-minuti));
  }
  // Fame e sete sono riserve: valori più alti indicano meno bisogno.
  // Una parte del sollievo è immediata. Il resto arriva man mano che il corpo assorbe il pasto.
  // Il gusto di base resta distinto dall'aroma percepito attraverso il naso.
  assaggia(cibo, profilo = {}) {
    if (!this.cosciente || !cibo) return [];
    const nome = str(cibo, 60), stimoli = [];
    for (const gusto of ['dolce', 'salato', 'acido', 'amaro', 'umami']) {
      const intensita = profilo.sapori?.[gusto];
      if (Number.isFinite(intensita) && intensita > 0) {
        stimoli.push({ senso: 'gusto', testo: gusto, intensita, inBocca: true });
      }
    }
    if (!profilo.sapori) stimoli.push({ senso: 'gusto', testo: 'il sapore di ' + nome, inBocca: true });
    if (profilo.aroma) stimoli.push({ senso: 'olfatto', testo: profilo.aroma, intensita: .65 });
    if (profilo.consistenza) stimoli.push({ senso: 'tatto', testo: profilo.consistenza, contatto: true, zona: 'bocca' });
    const percepiti = this.senti(stimoli);
    if (percepiti.length) {
      const impressione = percepiti.map(x => x.testo).join(', ');
      this.annota('Assaggiando ' + nome + ' ha sentito ' + impressione + '.');
      const avversione = this.m.avversioni[nome.toLowerCase()] >= 2;
      if (avversione) {
        this.m.tensione = clamp(this.m.tensione + .5, 0, 10);
        this.annota('Riconosce qualcosa che in passato lo ha fatto stare male.');
      }
      if (percepiti.some(x => x.senso === 'gusto')) {
        this.gusta({ gusto: { cosa: nome, giudizio: avversione ? 'non mi piace' : profilo.giudizio || '' } });
      }
    }
    return percepiti;
  }
  stimaPasto(q, cibo, profilo = {}) {
    const { bocca, lingua } = this.s.organi;
    const durezza = Number.isFinite(profilo.durezza) ? clamp(profilo.durezza, 0, 1) : .45;
    const difficolta = durezza * (.35 * bocca.faticaMandibola + .25 * lingua.secchezza);
    const bocconi = Math.ceil(q / ((6 - 2 * durezza) * (1 - difficolta)));
    const cicli = Math.round(bocconi * (3 + 15 * durezza) * (1 + .4 * lingua.secchezza));
    const secondi = cicli * (.7 + .45 * bocca.faticaMandibola) + bocconi * (2 + lingua.secchezza);
    return { cibo: str(cibo,60), quantita:q, bocconi, cicli, secondi, durezza, ora:this.ora };
  }
  mangia(quanto, cibo = '', profilo = {}, tranche = null) {
    if (!this.vivo || !Number.isFinite(+quanto) || quanto <= 0) return;
    const f = this.s.fisiologia, n = this.s.corpo, q = Math.min(+quanto, 100 - f.stomaco);
    if (q <= 0) return;
    this._sollievo(this.ora);
    // Frazioni del volume ingerito. La parte restante segue la via rapida.
    // La salinità è distinta dal sapore riportato dal personaggio.
    const stomaco = this.s.organi.stomaco, parti = profilo.composizione || {};
    if (this.cosciente) {
      const { bocca, lingua } = this.s.organi;
      const lavoro = tranche || this.stimaPasto(q,cibo,profilo);
      const { durezza, bocconi, cicli } = lavoro;
      if (!tranche) bocca.ultimoPasto = lavoro;
      bocca.masticazioni += cicli;
      bocca.deglutizioni += bocconi;
      bocca.faticaMandibola = clamp(bocca.faticaMandibola + cicli * durezza / 550, 0, 1);
      bocca.saliva = clamp(bocca.saliva + cicli * .002 * bocca.secrezione, 0, 1);
      lingua.secchezza = clamp(1 - bocca.saliva / .7, 0, 1);
    }
    const frazione = k => Number.isFinite(parti[k]) ? clamp(parti[k], 0, 1) : 0;
    const componenti = ['grassi', 'proteine', 'fibre', 'acqua'];
    const scala = q / Math.max(1, componenti.reduce((somma, k) => somma + frazione(k), 0));
    for (const k of componenti) stomaco[k] += scala * frazione(k);
    stomaco.sale += q * frazione('sale');
    f.stomaco += q;
    n.fame = clamp(n.fame + .4 * q);
    if (cibo && this.cosciente) {
      this.assaggia(cibo, profilo);
      this.mangiato(cibo, this.ora);
    }
    this._sollievo(this.ora);
  }
  bevi(quanto, bevanda = 'acqua', profilo = {}) {
    if (!this.vivo || !Number.isFinite(+quanto) || quanto <= 0) return;
    const f = this.s.fisiologia, n = this.s.corpo, q = Math.min(+quanto, 100 - f.acqua);
    if (q <= 0) return;
    this._sollievo(this.ora);
    if (this.cosciente) {
      const { bocca, lingua } = this.s.organi;
      bocca.deglutizioni += Math.ceil(q / 8);
      bocca.saliva = Math.min(1, bocca.saliva + q / 20);
      lingua.secchezza = clamp(1 - bocca.saliva / .7, 0, 1);
    }
    this.assaggia(bevanda, profilo);
    f.acqua += q;
    n.sete = clamp(n.sete + .55 * q);
    this._sollievo(this.ora);
  }
  // Il contenuto totale conserva la compatibilità con i pasti senza profilo.
  // Grassi e proteine sono sottoinsiemi dei totali, mai quantità aggiuntive.
  _assorbi(dt, bolo) {
    const f = this.s.fisiologia;
    const { stomaco: s, tenue: t, pancreas, colecisti, sangue, linfa, reni } = this.s.organi;
    const quota = f.stomaco > 0 ? bolo / f.stomaco : 0;
    const grassi = s.grassi * quota, proteine = s.proteine * quota;
    const fibre = s.fibre * quota, acqua = s.acqua * quota, sale = s.sale * quota;
    s.grassi -= grassi; s.proteine -= proteine; s.fibre -= fibre; s.acqua -= acqua; s.sale -= sale;
    f.transito = clamp(f.transito + fibre);
    f.acqua += acqua;
    const carico = clamp(sangue.caricoSalino + sale / 35, 0, 1);
    const eliminazione = reni.filtrazione * (1 - .75 * this.s.organi.surreni.aldosterone);
    reni.escrezioneSale = carico * (1 - Math.exp(-dt * eliminazione * (.5 + reni.diuresi) / 120)) / dt;
    sangue.caricoSalino = carico - reni.escrezioneSale * dt;
    t.contenuto += Math.max(0, bolo - fibre - acqua);
    t.grassi += grassi;
    t.proteine += proteine;
    const frazione = tau => 1 - Math.exp(-dt / tau);
    t.cck += (clamp((t.grassi + .7 * t.proteine) / 6, 0, 1) - t.cck) * frazione(8);
    pancreas.enzimi += (.2 + .8 * t.cck - pancreas.enzimi) * frazione(10);
    const bile = Math.min(colecisti.riserva, t.cck * dt / 75);
    colecisti.flusso = bile / dt;
    colecisti.riserva = Math.min(1, colecisti.riserva - bile + dt / 240);
    const rapidi = Math.max(0, t.contenuto - t.grassi - t.proteine) * frazione(22);
    const lipidi = t.grassi * frazione(55 / (.25 + pancreas.enzimi * (.3 + 50 * colecisti.flusso)));
    const ammino = t.proteine * frazione(34 / (.4 + .8 * pancreas.enzimi));
    t.grassi -= lipidi;
    t.proteine -= ammino;
    t.contenuto = Math.max(t.grassi + t.proteine, t.contenuto - rapidi - ammino - lipidi);
    t.assorbimento = (rapidi + ammino + lipidi) / dt;
    linfa.lipidi += lipidi;
    const trasporto = linfa.lipidi * frazione(38);
    linfa.lipidi -= trasporto;
    sangue.aminoacidi = clamp(sangue.aminoacidi * Math.exp(-dt / 720) + ammino / 12, 0, 1);
    const digiuno = clamp(1 - this.s.corpo.fame / 80 - f.stomaco / 40 - .4 * t.cck, 0, 1);
    s.grelina += (digiuno - s.grelina) * frazione(digiuno > s.grelina ? 55 : 10);
    return rapidi + ammino + trasporto;
  }
  _digerisci(minuti, sforzo, aRiposo) {
    const f = this.s.fisiologia, n = this.s.corpo;
    const { stomaco, tenue, colon, pancreas, fegato, sangue, reni, tessutoAdiposo: grasso } = this.s.organi;
    const motilita = .75 + .5 * this.s.organi.sistemaAutonomo.parasimpatico;
    const bolo = f.stomaco * (1 - Math.exp(-minuti * motilita / (55 + 40 * sforzo + 30 * tenue.cck)));
    stomaco.svuotamento = bolo / minuti;
    const cibo = this._assorbi(minuti, bolo);
    sangue.nutrienti += cibo;
    pancreas.insulina = clamp((sangue.nutrienti - 20) / 12, 0, 1);
    pancreas.glucagone = clamp((18 - sangue.nutrienti) / 10, 0, 1);
    const deposito = Math.min(80 - fegato.glicogeno, pancreas.insulina * minuti * .6);
    const rilascio = Math.min(fegato.glicogeno, pancreas.glucagone * minuti * .25);
    fegato.glicogeno += deposito - rilascio;
    const metabolismo = (aRiposo ? 1.4 : 2) * (.8 + .4 * this.s.organi.tiroide.attivita);
    const consumo = minuti * (metabolismo + 1.8 * sforzo + f.brividi / 70) / 30;
    const disponibili = sangue.nutrienti + rilascio - deposito;
    // La riserva lenta può coprire solo una parte del consumo e si
    // ricostituisce con il surplus quando il fegato è quasi pieno.
    const risparmio = Math.min(grasso.riserva, consumo * .7 * pancreas.glucagone);
    const surplus = Math.min(800 - grasso.riserva, Math.max(0, disponibili - consumo - 30),
      Math.max(0, fegato.glicogeno - 65) * minuti * .015);
    grasso.mobilizzazione = risparmio / minuti;
    grasso.riserva += surplus - risparmio;
    sangue.nutrienti = clamp(disponibili - consumo + risparmio - surplus, 0, 100);
    const acqua = f.acqua * (1 - Math.exp(-minuti / 14));
    const residui = f.transito * (1 - Math.exp(-minuti / 480));
    f.stomaco -= bolo;
    f.acqua -= acqua;
    f.transito = clamp(f.transito + .85 * cibo - residui);
    f.intestino = clamp(f.intestino + residui);
    colon.residuiInArrivo = residui / minuti;
    reni.concentrazione = clamp(.6 * (1 - n.sete / 100) + .4 * this.s.organi.ipofisi.adh + f.sudore / 300, 0, 1);
    reni.riassorbimento = clamp(reni.concentrazione + .18 * (this.s.organi.surreni.aldosterone - .15), 0, 1);
    reni.diuresi = reni.filtrazione * ((.06 + .24 * (1 - reni.riassorbimento)) * (aRiposo ? .45 : 1)
      + acqua / minuti * (1 - reni.riassorbimento));
    f.vescica = clamp(f.vescica + reni.diuresi * minuti);
    const k = minuti / 30;
    // La pienezza del pasto è transitoria. Solo la parte effettivamente
    // assorbita la sostituisce, così il volume d'acqua non diventa energia.
    n.fame = clamp(n.fame + cibo - .4 * bolo - consumo);
    // Vescica e idratazione hanno scale diverse. La quota urinaria è
    // distinta dalle perdite cutanee e respiratorie.
    const perditaUrinaria = .16 * reni.diuresi * minuti;
    n.sete = clamp(n.sete + .45 * acqua - perditaUrinaria
      - k * ((aRiposo ? 1.2 : 1.45) + sforzo + f.sudore / 15 + this.s.febbre / 60));
  }
  elimina(tipo = 'entrambi') {
    if (!this.vivo) return;
    const f = this.s.fisiologia;
    if (tipo === 'vescica' || tipo === 'entrambi') f.vescica = 0;
    if (tipo === 'intestino' || tipo === 'entrambi') f.intestino = 0;
  }
  // Il sollievo può maturare lungo più passi e anche dopo un salvataggio.
  _sollievo(ora) {
    if (!this.cosciente || this.s.ritmo.dormiva) return;
    const n = this.s.corpo, minimi = this.s.fisiologia.minimi;
    for (const k of ['fame', 'sete', 'calore', 'compagnia']) minimi[k] = Math.min(minimi[k] ?? n[k], n[k]);
    this.contrasto(minimi, n, ora);
    if (n.fame - minimi.fame >= 15) minimi.fame = n.fame;
    if (n.sete - minimi.sete >= 15) minimi.sete = n.sete;
    if (n.compagnia - minimi.compagnia >= 3) minimi.compagnia = n.compagnia;
    if (n.calore - minimi.calore >= 12) minimi.calore = n.calore;
  }
  zonaFerita(testo) {
    if (/gamb|pied|cavigli|ginocchi|cosci|polpacc|tallon|stinc|\banca\b/i.test(testo)) return 'gamba';
    if (/bracci|\bman[oi]\b|pols|gomit|\bdit[ao]\b|spall/i.test(testo)) return 'braccio';
    if (/testa|capo|occhi|viso|fronte|naso|bocca|orecchi/i.test(testo)) return 'testa';
    if (/torac|tronco|schiena|petto|costol|addom|pancia|fianco|collo/i.test(testo)) return 'tronco';
    return 'altro';
  }
  ferisci(testo, ore, ora = this.ora, zona = '') {
    const txt = str(testo, 140).trim(), fino = ora + ore * 36e5;
    if (!this.vivo || !txt || !Number.isFinite(fino) || fino <= ora) return;
    this.s.ferite.push({ txt, fino, da: ora, zona: this.zonaFerita(zona || txt) });
    this.s.corpo.salute = clamp(this.s.corpo.salute - 5);
    if (this.cosciente) {
      this.ricorda('Mi sono fatto male: ' + txt, 6, 'dolore', this.luogoAttuale || '', ora);
      if (this.luogoAttuale) this.sentiLuogo(this.luogoAttuale, -2, 0);
    }
    this._statoVitale(0);
  }
  _guarisci(ora) {
    if (!this.s.ferite.length) return;
    const guarite = this.s.ferite.filter(f => f.fino <= ora);
    if (!guarite.length) return;
    this.s.ferite = this.s.ferite.filter(f => f.fino > ora);
    this.m.guarite = [...guarite.map(f => ({ txt: f.txt, zona: f.zona, t: f.fino })), ...this.m.guarite].slice(0, 3);
  }
  // Indici fra 0 e 1. Il mondo può usarli per adattare durata, distanza o precisione.
  capacitaFisiche(ora = this.ora) {
    if (!this.cosciente) return { mobilita: 0, manualita: 0, resistenza: 0 };
    const n = this.s.corpo, f = this.s.fisiologia;
    const riserve = Math.min(n.salute / 60, .4 + n.energia / 75, .5 + n.sete / 60, 1);
    let mobilita = riserve, manualita = riserve * (1 - .006 * f.brividi);
    let resistenza = riserve * (1 - .007 * f.affanno) * (1 - .004 * this.s.febbre);
    for (const ferita of this.s.ferite) {
      const durata = ferita.fino - (ferita.da ?? ferita.fino - 24 * 36e5);
      const limite = .7 * clamp((ferita.fino - ora) / Math.max(1, durata), 0, 1);
      const zona = ferita.zona || this.zonaFerita(ferita.txt);
      if (zona === 'gamba') mobilita *= 1 - limite;
      if (zona === 'braccio' || zona === 'testa') manualita *= 1 - limite;
      resistenza *= 1 - limite * (zona === 'tronco' ? 1 : .25);
    }
    const { muscoli, cervello } = this.s.organi;
    resistenza *= (1 - .45 * muscoli.fatica) * (1 - .5 * muscoli.debitoOssigeno);
    const { articolazioni, linfa } = this.s.organi;
    mobilita *= 1 - .18 * articolazioni.rigidita;
    mobilita *= 1 - .65 * this.s.organi.vasi.capogiro;
    mobilita *= 1 - .3 * Math.max(0, .7 - this.s.organi.scheletro.riserva);
    resistenza *= 1 - .2 * linfa.gonfiore;
    return { mobilita: mobilita * (1 - .25 * muscoli.fatica),
      manualita: manualita * cervello.lucidita * (1 - .38 * muscoli.faticaPresa), resistenza };
  }
  esercita(abilita, quanto = .5, ora = this.ora) {
    const a = this.m.abilita;
    if (!this.cosciente || !Number.isFinite(+quanto) || quanto <= 0) return a[abilita] || 0;
    quanto = this.pratica(abilita, +quanto, ora);
    this.assorbi(abilita, a[abilita] || 0, ora);
    if ((a[abilita] || 0) < 9) this.m.noia = clamp((this.m.noia || 0) - .4, 0, 10);
    a[abilita] = clamp((a[abilita] || 0) + quanto, 0, 10);
    return a[abilita];
  }
  livello(abilita) { const v = this.m.abilita[abilita] || 0; return v < 1 ? 'mai provato' : v < 3 ? 'principiante, fallisce spesso' : v < 6 ? 'se la cava' : v < 9 ? 'abile' : 'esperto'; }

  // Come si sente da dentro (per il prompt) e come appare da fuori (per chi lo guarda).
  sensazioniCorpo() {
    if (!this.cosciente) return '';
    const s = this.s, n = s.corpo, f = s.fisiologia, x = [];
    if (s.bagnato > 25) x.push(s.bagnato > 60 ? 'vestiti zuppi che gli si incollano addosso' : 'vestiti umidi');
    if (s.febbre > 35) x.push(s.febbre > 60 ? 'febbre alta, testa che pulsa, ossa doloranti' : 'si sente febbricitante');
    if (n.calore < 40) x.push(n.calore < 20 ? 'freddo intenso, dita intorpidite' : 'sente freddo');
    if (n.calore > 75) x.push(n.calore > 88 ? 'il caldo lo stordisce, cerca di rinfrescarsi' : 'ha molto caldo');
    if (f.brividi > 35) x.push('i brividi gli rendono difficili i gesti precisi');
    if (f.sudore > 35) x.push('sente il sudore sulla pelle');
    if (s.organi.pelle.sudoreResiduo > 50) x.push('sente il sudore colare senza riuscire a rinfrescarsi');
    if (f.battito > 105) x.push('sente il cuore martellare');
    if (s.organi.laringe.fatica > .4) x.push('la voce è stanca e si abbassa');
    if (s.organi.bocca.faticaMandibola > .4) x.push('sente la mandibola stanca');
    if (s.organi.lingua.secchezza > .55) x.push('ha la bocca asciutta');
    if (s.organi.vasi.capogiro > .3) x.push('gli gira la testa e cerca un appoggio');
    if (s.organi.sangue.ossigenazione < .75) x.push('gli manca aria, la testa gira');
    if (s.organi.muscoli.fatica > .5) x.push('sente i muscoli pesanti e fatica a mantenere il ritmo');
    if (s.organi.vestibolo.stabilita < .55) x.push('sente l’appoggio instabile e accorcia il passo');
    if (s.organi.muscoli.faticaPresa > .45) x.push('sente le dita stanche e allenta la presa');
    if (s.organi.occhi.faticaVicino > .5) x.push('fa fatica a distinguere i dettagli da vicino');
    if (s.organi.articolazioni.rigidita > .4) x.push('dopo tanto tempo fermo sente il bisogno di sgranchirsi');
    if (s.organi.linfa.gonfiore > .25) x.push('sente ancora gonfia la zona dove si è fatto male');
    if (s.organi.udito.affaticamento > .5) x.push('dopo tanto rumore fa fatica a distinguere le voci');
    if (s.organi.udito.sforzoAscolto > .5) x.push('fatica a seguire più persone che parlano insieme');
    if (s.organi.muscoli.faticaFrenata > .45) x.push('sente le cosce affaticate dalla discesa');
    if (s.organi.cervello.lucidita < .8) x.push('gli costa mettere a fuoco i pensieri');
    if (f.affanno > 30) x.push(f.affanno > 65 ? 'ha il fiatone, deve fermarsi per parlare' : 'respira più in fretta');
    if (f.stomaco > 30) x.push(f.stomaco > 70 ? 'lo stomaco è così pieno da dargli fastidio' : 'sente il peso del pasto');
    else if (n.fame < 50) x.push(n.fame < 20 ? 'una fame che fa male' : 'ha fame');
    if (n.sete < 50) x.push(n.sete < 20 ? 'gola secca, sete forte' : 'un po’ di sete');
    if (f.vescica > 60) x.push(f.vescica > 85 ? 'fa fatica a trattenere la pipì, cerca un posto appartato' : 'comincia a sentire la vescica piena');
    if (f.intestino > 60) x.push(f.intestino > 85 ? 'ha urgente bisogno di evacuare' : 'sente lo stimolo di andare di corpo');
    if (n.energia < 50) x.push(n.energia < 20 ? 'è esausto, ogni sforzo gli pesa' : 'è stanco');
    if (n.salute < 50) x.push(n.salute < 20 ? 'si sente molto male, debole' : 'non si sente bene');
    if (n.compagnia < 50) x.push(n.compagnia < 20 ? 'una solitudine che stringe il petto' : 'si sente un po’ solo');
    if (s.ferite.length) {
      for (const ferita of s.ferite) x.push('sente dolore (' + ferita.txt + ')');
      const { mobilita, manualita, resistenza } = this.capacitaFisiche();
      if (mobilita < .7) x.push('fatica a camminare, rallenta');
      if (manualita < .7) x.push('deve concentrarsi per afferrare e maneggiare le cose');
      if (resistenza < .55) x.push('anche i lavori brevi richiedono pause frequenti');
    }
    return x.join('; ') || 'si sente a suo agio nel proprio corpo';
  }
  aspetto() {
    if (!this.vivo) return 'non respira e non reagisce';
    if (!this.cosciente) return 'ha perso i sensi';
    const s = this.s, n = s.corpo, f = s.fisiologia, x = [];
    const espressione = this.espressione();
    if (espressione) x.push(espressione);
    if (n.salute < 40) x.push('è pallido');
    if (f.brividi > 30) x.push('trema');
    if (f.sudore > 40) x.push('ha la fronte imperlata di sudore');
    if (f.respiro > 23) x.push('respira affannosamente');
    if (n.energia < 25 && !s.ritmo.dormiva) x.push('ha gli occhi pesti di stanchezza');
    if (s.bagnato > 50) x.push('è fradicio');
    if (s.febbre > 40 && !s.ritmo.dormiva) x.push('ha gli occhi lucidi');
    if (s.ferite.length && !s.ritmo.dormiva) {
      const zone = s.ferite.map(ferita => ferita.zona || this.zonaFerita(ferita.txt));
      if (zone.includes('gamba')) x.push('zoppica');
      if (zone.includes('braccio')) x.push('tiene un braccio vicino al corpo');
      if (!zone.includes('gamba') && !zone.includes('braccio')) x.push('protegge la parte ferita');
    }
    return x.join(', ') || 'sembra stare abbastanza bene';
  }
  emozioneDominante() {
    const e = this.s.emozioni; let best = 'neutro', v = 2.5;
    for (const k in e) if (e[k] > v) { v = e[k]; best = k; }
    return best;
  }

  /* ---------- memoria ---------- */
  // Mantiene le negazioni e le differenze a fine frase, anche quando due
  // affermazioni iniziano allo stesso modo.
  static chiaveMemoria(testo) {
    return typeof testo === 'string' ? testo.toLowerCase().trim().replace(/\s+/g, ' ').replace(/[.!?…]+$/, '') : '';
  }

  // Un posto dell'attenzione è occupato dall'azione in corso. Il resto
  // trattiene brevemente dettagli, che si possono ripetere o perdere.
  pensieriAttivi(ora = this.ora) {
    const posti = this.campoAttenzione(ora) - 1;
    return this.m.pensieri.filter(x => ora - x.t < (3 + 4 * posti) * 6e4).slice(-posti);
  }
  sfoltisciPensieri(ora = this.ora, dorme = false) {
    const m = this.m;
    if (m.pensieri.length) m.pensieri = dorme ? [] : this.pensieriAttivi(ora);
    if (m.filoSospeso && (dorme || ora - m.filoSospeso.t >= 3 * 36e5)) m.filoSospeso = null;
  }
  sospendiFilo(motivo, ora = this.ora) {
    const attivi = this.pensieriAttivi(ora);
    if (!attivi.length) return;
    this.m.filoSospeso = { ...attivi[attivi.length - 1], t: ora, motivo: str(motivo, 120) };
    this.m.pensieri = [];
  }
  filoDelPensiero(w = {}, ora = w.ora ?? this.ora) {
    const attivi = this.pensieriAttivi(ora), sospeso = this.m.filoSospeso, voci = [];
    if (attivi.length) voci.push(`Sta tenendo a mente «${attivi.map(x => x.txt).join('», «')}».`);
    if (sospeso && ora - sospeso.t < 3 * 36e5) {
      const indizi = new Set(Umano.radiciSensi(w.sensazioni));
      const diNuovoQui = ora - sospeso.t >= 2 * 6e4 && w.luogo && sospeso.luogo === w.luogo;
      const richiamo = diNuovoQui || Umano.radiciSensi(sospeso.txt).some(x => indizi.has(x));
      if (richiamo && this.livelloAllerta(ora) < 6) voci.push(`Gli torna in mente il punto in cui si era interrotto, «${sospeso.txt}».`);
      else if (ora - sospeso.t < 10 * 6e4) voci.push('Ha perso il filo e per un attimo fatica a ricordare a cosa stesse pensando.');
    }
    return voci.join(' ');
  }
  elaboraEsperienza(d, luogo = '', ora = this.ora) {
    this.aggiornaFatti(d, ora);
    this.sfoltisciPensieri(ora);
    const m = this.m, chiave = Umano.chiaveMemoria;
    const causa = d.spavento || d.ostacolo;
    if (causa) this.sospendiFilo(causa, ora);
    const concluso = chiave(d.portato_a_termine || d.completato);
    if (concluso) {
      m.pensieri = m.pensieri.filter(x => chiave(x.txt) !== concluso);
      if (m.filoSospeso && [m.filoSospeso.txt, m.filoSospeso.motivo].some(s => chiave(s) === concluso)) m.filoSospeso = null;
    }
    let dettaglio = d.attenzione || d.indizio?.cosa || d.inizia?.cosa || d.problema || d.oggetto;
    if (m.filoSospeso && chiave(d.riprende || dettaglio) === chiave(m.filoSospeso.txt)) {
      if (causa || d.lasciato_a_meta) return;
      dettaglio = m.filoSospeso.txt;
      m.filoSospeso = null;
      m.faticaMentale = clamp(m.faticaMentale + .15, 0, 10);
    }
    if (!chiave(dettaglio) || chiave(dettaglio) === concluso) return;
    const txt = str(dettaglio, 120).trim();
    m.pensieri = m.pensieri.filter(x => chiave(x.txt) !== chiave(txt));
    m.pensieri.push({ txt, luogo, t: ora });
    m.pensieri = this.pensieriAttivi(ora);
  }

  // I fatti restano stringhe per compatibilità con i salvataggi. Una voce
  // ripetuta dalla stessa persona vale come una sola testimonianza.
  aggiornaFatti(d, ora = this.ora) {
    if (!d.fatto && !d.fatto_smentito && !d.risposta_trovata?.risposta && !d.credenza_confermata && !d.credenza_smentita) return;
    const m = this.m, chiave = Umano.chiaveMemoria;
    const fatti = new Map(m.fatti.map(txt => [chiave(txt), txt]));
    const fonti = new Map(Object.entries(m.fontiFatti));
    const registra = (testo, fonte, contrario = false, nuovo = false) => {
      if (typeof testo !== 'string') return;
      const txt = str(testo.trim(), 180), k = chiave(txt);
      if (!k || (!nuovo && !fatti.has(k))) return;
      const originale = fatti.get(k) || txt;
      fatti.delete(k);
      fatti.set(k, originale);
      fonte = typeof fonte === 'string' && fonte.trim() ? str(fonte.trim(), 50) : 'fonte incerta';
      const precedenti = fonti.get(k) || [];
      const stessaFonte = p => chiave(p.fonte) === chiave(fonte) && (chiave(fonte) !== 'osservazione' || p.t === ora);
      if (precedenti.some(p => stessaFonte(p) && p.contrario === contrario)) return;
      const prove = precedenti.filter(p => !stessaFonte(p));
      prove.push({ fonte, contrario, t: ora });
      fonti.set(k, prove.slice(-5));
      // Se esiste già una convinzione corrispondente, la prova la modifica
      // una volta sola anche se la decisione contiene più campi equivalenti.
      if (this.s.credenze.some(c => chiave(c) === k) &&
          ![d.credenza, d.credenza_confermata, d.credenza_smentita].some(c => chiave(c) === k)) {
        this.convinci(originale, contrario ? -1 : 1, ora);
      }
    };
    const risposta = d.risposta_trovata?.risposta;
    const stessa = chiave(risposta) === chiave(d.fatto);
    if (!stessa) registra(risposta, 'deduzione', false, true);
    registra(d.fatto, d.fonte || (stessa ? 'deduzione' : ''), false, true);
    if (chiave(d.credenza_confermata) !== chiave(d.fatto)) registra(d.credenza_confermata, 'riscontro');
    if (chiave(d.credenza_smentita) !== chiave(d.fatto_smentito)) registra(d.credenza_smentita, 'riscontro', true);
    registra(d.fatto_smentito, d.fonte, true);
    m.fatti = [...fatti.values()].slice(-20);
    m.fontiFatti = Object.fromEntries(m.fatti.map(chiave).filter(k => fonti.has(k)).map(k => [k, fonti.get(k)]));
  }
  fattiAppresi() {
    return this.m.fatti.map(txt => {
      const prove = this.m.fontiFatti[Umano.chiaveMemoria(txt)];
      if (!Array.isArray(prove) || !prove.length) return `${txt} (non ricorda come lo sa)`;
      let sostegno = 0;
      const fonti = new Set();
      for (const p of prove) {
        const k = Umano.chiaveMemoria(p.fonte);
        const peso = k === 'osservazione' ? 2 : k === 'deduzione' || k === 'fonte incerta' ? .5 : 1;
        sostegno += p.contrario ? -peso : peso;
        fonti.add((p.contrario ? 'contro' : 'a favore') + ' — ' + p.fonte);
      }
      const dubbio = prove.some(p => p.contrario);
      const giudizio = sostegno < 0 ? 'gli sembra smentito' : dubbio && sostegno < 3 ? 'versioni in conflitto, da verificare'
        : sostegno >= 3 ? 'più conferme' : sostegno >= 2 ? 'plausibile' : 'ancora incerto';
      return `${txt} (${giudizio}, ${[...fonti].join(', ')})`;
    });
  }
  riordinaFatti(testi, ora = this.ora) {
    if (!Array.isArray(testi) || !testi.length) return;
    const m = this.m, chiave = Umano.chiaveMemoria;
    const originali = new Map(this.fattiAppresi().map((txt, i) => [chiave(txt), m.fatti[i]]));
    const fatti = new Map(), fonti = new Map(Object.entries(m.fontiFatti));
    for (const testo of testi) {
      if (!chiave(testo)) continue;
      const txt = originali.get(chiave(testo)) || str(testo.trim(), 180);
      const k = chiave(txt);
      fatti.set(k, txt);
      // Una nuova idea nata nel sonno resta un'ipotesi. Ricordare un fatto
      // già noto non costituisce una nuova prova.
      if (!fonti.has(k) && !m.fatti.some(x => chiave(x) === k)) fonti.set(k, [{ fonte: 'deduzione', contrario: false, t: ora }]);
      if (fatti.size === 15) break;
    }
    if (!fatti.size) return;
    m.fatti = [...fatti.values()];
    m.fontiFatti = Object.fromEntries([...fonti].filter(([k]) => fatti.has(k)));
  }

  ricorda(testo, importanza = 5, emozione = '', luogo = '', ora = this.ora) {
    const ep = this.m.episodi;
    testo = str(testo, 240).trim();
    if (!testo || ep.some(x => x.txt === testo)) return;
    importanza = num(+importanza || 5, 1, 10);
    if (/paur|dolor|trist|rabbi|vergogn|terror|angosc|panic|umili|solitud/i.test(emozione || '')) importanza = Math.min(10, importanza + 1);
    ep.push({ t: ora, txt: testo, imp: importanza, emo: str(emozione || this.s.emo, 30), luogo });
    if (importanza >= 7 && !this._raccontando) this.daRaccontare(testo, importanza, ora);
    if (ep.length > 160) { let i = 0; ep.forEach((x, j) => { if (x.imp < ep[i].imp && j < ep.length - 20) i = j; }); ep.splice(i, 1); }
    if (!this.s.memoria.includes(testo) && importanza >= 6) { this.s.memoria.push(testo); if (this.s.memoria.length > 50) this.s.memoria.splice(3, 1); }
  }
  annota(testo) { this.s.recenti.push(str(testo, 400)); if (this.s.recenti.length > 10) this.s.recenti.shift(); }
  // Richiama i ricordi legati al luogo, alla situazione (parole in comune) e al tempo.
  // Come nella memoria umana: si ricorda meglio ciò che somiglia all'umore di adesso (memoria congruente con l'umore),
  // e ogni volta che un ricordo affiora si rafforza e prende un po' del colore emotivo del momento (riconsolidamento).
  _forzaNozione(x, ora) {
    return x.forza * Math.pow(.5, Math.max(0, ora - x.t) / (x.ore * 36e5));
  }
  studia(domanda, risposta, fonte, qualita = .6, ora = this.ora) {
    if (!this.cosciente || !Number.isFinite(qualita) || qualita <= 0) return false;
    domanda = str(domanda, 120).trim();
    risposta = str(risposta, 160).trim();
    if (!domanda || !risposta) return false;
    const note = this.m.nozioni;
    const x = note.find(v => v.domanda === domanda);
    const q = Math.min(1, qualita);
    if (x && x.risposta !== risposta && this._forzaNozione(x, ora) > q) {
      this.annota('Ha dei dubbi su ciò che ha sentito. ' + domanda);
      return false;
    }
    const ripasso = x && x.risposta === risposta;
    const intervallo = ripasso ? Math.max(0, (ora - x.t) / 36e5) : 0;
    const forza = ripasso ? this._forzaNozione(x, ora) : 0;
    const ore = ripasso ? Math.min(720, x.ore * (1 + q * Math.min(1, intervallo / 6))) : 6 + 18 * q;
    const voce = { domanda, risposta, fonte: str(fonte, 48), forza: forza + (1 - forza) * q, ore, t: ora, daFissare: q };
    if (x) Object.assign(x, voce);
    else {
      if (note.length >= 32) {
        let debole = 0;
        for (let i=1; i<note.length; i++)
          if (this._forzaNozione(note[i], ora) < this._forzaNozione(note[debole], ora)) debole = i;
        note.splice(debole, 1);
      }
      note.push(voce);
    }
    return true;
  }
  rispondi(domanda, ora = this.ora) {
    const x = this.m.nozioni.find(v => v.domanda === domanda);
    if (!x || !this.cosciente) return '';
    const soglia = .24 + this.m.faticaMentale * .025 + (1 - this.s.organi.cervello.lucidita) * .3
      + Math.max(0, 5 - this.vigilanza(ora)) * .04;
    return this._forzaNozione(x, ora) >= soglia ? x.risposta : '';
  }
  richiama(contesto = '', luogo = '', ora = this.ora, quanti = 9, consolida = true) {
    const attivi = this.pensieriAttivi(ora).map(x => x.txt).join(' ');
    const ctx = new Set(Umano.radiciSensi(contesto + ' ' + attivi)), dom = this.emozioneDominante(), val = this.m.umore ? this.m.umore.valenza : 0;
    const scelti = this.m.episodi.map(x => {
      const indizi = new Set(Umano.radiciSensi(x.txt).filter(w => ctx.has(w)));
      let p = x.imp * 1.2 + (luogo && x.luogo === luogo ? 4 : 0) + clamp(3 - (ora - x.t) / 864e5, 0, 3);
      p += Math.min(4, indizi.size) * 1.3;
      if (dom !== 'neutro' && x.emo && String(x.emo).toLowerCase().includes(dom.slice(0, 5))) p += 2;
      if (val <= -3 && /paura|trist|dolor|sol|rabbia|vergogn/i.test(x.emo || '')) p += 1.5;
      if (val >= 3 && /gioia|sollievo|tenerez|speranz|meravigl|orgogl/i.test(x.emo || '')) p += 1.5;
      return [p, x];
    }).sort((a, b) => b[0] - a[0]).slice(0, quanti).map(([, x]) => x);
    if (consolida) this.riconsolida(scelti, ora);
    return scelti.sort((a, b) => a.t - b.t);
  }
  // La decisione può essere stata preparata su una copia. Non rafforzare episodi
  // eliminati nel frattempo né lo stesso ricordo a ogni tentativo dello stesso turno.
  riconsolida(scelti = [], ora = this.ora) {
    const dom = this.emozioneDominante();
    for (const ricordo of scelti) {
      const x = this.m.episodi.find(e => e.t === ricordo.t && e.txt === ricordo.txt);
      if (!x || x.ultimo >= ora) continue;
      x.richiami = (x.richiami || 0) + 1; x.ultimo = ora; x.imp = Math.min(10, x.imp + .15);
      if (dom !== 'neutro' && Math.random() < .25 && x.emo !== this.s.emo) {
        const origine = String(x.emo || '').split(', ora con ')[0];
        x.emo = str(origine ? `${origine}, ora con ${this.s.emo}` : this.s.emo, 40);
      }
    }
  }
  vividezza(x, ora = this.ora) {
    const giorni = (ora - x.t) / 864e5;
    return x.imp >= 8 ? 'vivido' : x.imp < 3.5 || (giorni > 7 && x.imp < 6 && !(x.richiami > 2)) ? 'sbiadito, i dettagli sono incerti e forse sbagliati' : '';
  }
  // Di notte i ricordi mai ripensati perdono forza; quelli troppo deboli vengono dimenticati del tutto.
  sbiadisci(ora = this.ora) {
    const ep = this.m.episodi;
    for (const x of ep) {
      const inizioOblio = (x.ultimo ?? x.t) + 864e5;
      const giorni = (ora - Math.max(inizioOblio, x.sbiadito ?? inizioOblio)) / 864e5;
      if (giorni > 0 && x.imp < 9) { x.imp = Math.max(0, x.imp - .35 * giorni); x.sbiadito = ora; }
    }
    this.m.episodi = ep.filter((x, i) => x.imp >= 1.5 || i >= ep.length - 10);
  }

  /* ---------- abitudini ---------- */
  static fascia(ora) { const h = new Date(ora).getHours(); return h >= 5 && h < 11 ? 'al mattino' : h < 14 ? 'verso mezzogiorno' : h < 18 ? 'il pomeriggio' : h < 22 ? 'la sera' : 'di notte'; }
  // Ogni scelta rinforza l'abitudine corrispondente e indebolisce un poco tutte le altre.
  abitua(azione, luogo = '', ora = this.ora) {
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
  chim() { return this.m.chimica; }
  ormoni(minuti, amb = {}, dorme = false, lavora = false) {
    const C = this.chim(), n = this.s.corpo, m = this.m, ora = amb.ora ?? this.ora;
    const tempo = calendario(ora), h = tempo.h + tempo.minuti / 60, ore = minuti / 60;
    const buio = h >= 21 || h < 6.5, luce = amb.luce != null ? +amb.luce : buio ? 0 : 1, e = this.s.emozioni || {};
    const ansia = this.pesoPreoccupazioni ? this.pesoPreoccupazioni() : 0, all = this.livelloAllerta ? this.livelloAllerta(ora) : 0, fr = this.livelloFrustrazione ? this.livelloFrustrazione(ora) : 0;
    const dose = (m.luce || {}).dose ?? 20, scars = this.scarsita ? this.scarsita(ora) : 0, debito = (this.s.ritmo || {}).debito || 0, dol = this.dolorePercepito ? this.dolorePercepito(ora) : 0;
    const T = {
      melatonina: buio && luce < .5 ? (amb.fuocoVicino ? 60 : 80) : dorme ? 40 : 5,
      cortisolo: 30 + (h >= 6 && h < 9.5 && !dorme ? 18 : 0) + ansia * 1.5 + (m.tensione || 0) * 2 + fr * 2 + all * 2.5 + (n.fame < 20 ? 10 : 0) + (n.calore < 20 || n.calore > 80 ? 10 : 0) + (n.compagnia < 15 ? 6 : 0) + dol * 1.5 + scars * 1.5 - (dorme ? 12 : 0) - (amb.compagnia ? 5 : 0),
      adrenalina: 8 + all * 6 + (e.paura || 0) * 4 + (e.rabbia || 0) * 2 + (lavora ? 6 : 0) - (dorme ? 6 : 0),
      serotonina: 50 + clamp(dose - 14, -12, 12) + (n.fame > 50 ? 5 : n.fame < 20 ? -10 : 0) + (n.compagnia - 40) / 6 - Math.max(0, debito - 4) * 1.5 - scars * 1.5 - (m.tensione || 0) + (n.calore > 55 && n.calore < 76 ? 3 : n.calore < 20 || n.calore > 80 ? -5 : 0),
      ossitocina: 22 + n.compagnia * .4 + (amb.compagnia ? 12 : 0) + (n.calore > 60 && n.calore < 76 ? 5 : 0) + (e.tenerezza || 0) * 2,
      endorfine: 20 + (lavora ? 22 : 0) + dol * 3 + (e.gioia || 0) * 1.5,
      dopamina: 45 + (e.curiosita || 0) * 1.5 + (e.speranza || 0) * 1.2 - ((m.noia || 0) >= 6 ? 10 : 0) - (n.energia < 20 ? 8 : 0) - (dorme ? 5 : 0)
    };
    for (const k in Umano.BASE) { const a = 1 - Math.exp(-ore / Umano.TAU[k]); C[k] = clamp(C[k] + (clamp(T[k], 0, 100) - C[k]) * a, 0, 100); }
    C.recettori = clamp(C.recettori + (1 - C.recettori) * (1 - Math.exp(-ore / 48)), .4, 1); // i recettori si riprendono in un paio di giorni
    C.stressCronico = clamp(C.stressCronico + (C.cortisolo > 65 ? ore * .6 : -ore * .25), 0, 30); // ore accumulate di stress alto
    if (C.stressCronico > 15) { n.salute = clamp(n.salute - .15 * ore * (C.stressCronico / 15)); this.m.faticaMentale = clamp((this.m.faticaMentale || 0) + .1 * ore, 0, 10); }
    C.cortisolo = clamp(C.cortisolo + (this.s.organi.surreni.stimolo - .3) * 15 * ore);
    C.t = ora;
  }
  // Ciò che succede in un momento lascia una scia chimica: lo chiama applicaDecisione.
  scossa(sostanza, quanto) { const C = this.chim(); if (sostanza === 'dopamina' && quanto > 0) { quanto *= C.recettori; C.recettori = clamp(C.recettori - .04, .4, 1); } C[sostanza] = clamp(C[sostanza] + quanto, 0, 100); }
  neurochimica(d, ora = this.ora) {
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
    if (d.perso) { sc('adrenalina', 20); sc('cortisolo', 12); }
    if (d.preoccupazione || d.ostacolo || (d.offesa && d.offesa.cosa)) sc('cortisolo', 8);
    if (d.perdita) { sc('cortisolo', 15); sc('serotonina', -4); sc('dopamina', -10); }
    if (d.aiuto_ricevuto || d.dono_fatto || d.momento_compagno || (e.tenerezza || 0) >= 5) sc('ossitocina', 12);
    if (d.perdono) { sc('ossitocina', 8); sc('cortisolo', -6); }
    if (d.proposito_mantenuto || d.cura_di_se || d.fatto_finalmente) sc('serotonina', 3);
    if (d.tentazione && (d.ceduto === true || d.ceduto === 'true')) sc('dopamina', 10);
  }
  // Come si sente la chimica dall'interno (lui non sa che sono ormoni).
  sentireChimico(ora = this.ora) {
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
  daRaccontare(txt, imp, ora = this.ora) {
    const R = this.m.racconti || (this.m.racconti = []); R.push({ txt: str(txt, 160), imp, t: ora }); if (R.length > 5) R.sort((a, b) => b.imp - a.imp).pop();
  }
  racconta(d, ora = this.ora) {
    if (!d.racconta) return;
    const R = this.m.racconti || [], rad = x => String(x).toLowerCase().split(/[^a-zà-ù]+/).filter(w => w.length > 3).map(w => w.slice(0, 5)), T = rad(d.racconta);
    let j = R.findIndex(x => rad(x.txt).filter(w => T.includes(w)).length >= 2); if (j < 0 && R.length) j = R.length - 1;
    const x = j >= 0 ? R.splice(j, 1)[0] : null, a = str(d.racconta_a || this._comp || 'qualcuno', 40);
    this.m.tensione = clamp((this.m.tensione || 0) - (x ? 1.2 : .4), 0, 10);
    if (this.scossa) { this.scossa('ossitocina', x ? 10 : 4); this.scossa('cortisolo', x ? -8 : -2); }
    if (x) { this._raccontando = true; this.ricorda(`L'ho raccontato ${Umano.a(a)}: ${str(d.racconta, 100)}. Dirlo ad alta voce mi ha alleggerito.`, 5, 'sollievo', this.luogoAttuale || '', ora); this._raccontando = false; }
  }
  bisognoDiRaccontare(w = {}, ora = this.ora) {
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
  canta(d, ora = this.ora) {
    if (!d.canta) return;
    const C = this.m.canzoni || (this.m.canzoni = []), t = str(d.canta, 100), rad = x => String(x).toLowerCase().split(/[^a-zà-ù]+/).filter(w => w.length > 3).map(w => w.slice(0, 5));
    const T = rad(t), x = C.find(c => { const A = rad(c.txt), k = A.filter(w => T.includes(w)).length; return k >= 2 || (k >= 1 && Math.min(A.length, T.length) <= 2); });
    if (x) { x.volte++; x.t = ora; if (x.volte === 4) this.ricorda(`Quella cantilena («${x.txt}») ormai è la mia canzone: mi viene da canticchiarla sempre.`, 5, 'tenerezza', this.luogoAttuale || '', ora); }
    else { C.push({ txt: t, volte: 1, t: ora, da: ora }); if (C.length > 8) C.sort((a, b) => b.volte - a.volte).pop(); }
    this.m.tensione = clamp((this.m.tensione || 0) - .6, 0, 10);
    if (this.scossa) { this.scossa('endorfine', 6); this.scossa('dopamina', 3); this.scossa('cortisolo', -4); }
    if (this.s.corpo) this.s.corpo.compagnia = clamp(this.s.corpo.compagnia + 1.5);
  }
  musica(ora = this.ora) {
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
  abituazione(w = {}, ora = this.ora) {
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
  pianifica(d, ora = this.ora) {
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
  tempiPrevisti(ora = this.ora) {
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
  autostima(ora = this.ora) {
    const S = this.stima(), v = this.voce ? this.voce() : { gentile: 3, critica: 3 };
    if (S.t) { const g = (ora - S.t) / 864e5; S.valore += (S.base - S.valore) * Math.min(1, g * .08); } S.t = ora;
    return clamp(S.valore + (v.gentile - v.critica) * .2 - (this.impotenza ? this.impotenza(ora) * .15 : 0), 0, 10);
  }
  stimaDiSe(d, ora = this.ora) {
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
  stimaPercepita(ora = this.ora) {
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
  sfiora(cosa, ora = this.ora, corpo = false) {
    const F = this.m.fine || (this.m.fine = { incontri: 0, t: 0, cosa: '', scoperta: 0 });
    if (ora - F.t < (corpo ? 12 : 1) * 36e5) return;
    const prima = !F.scoperta; F.incontri++; F.t = ora; F.cosa = str(cosa, 120); if (prima) F.scoperta = ora;
    if (this.scossa) { this.scossa('cortisolo', prima ? 25 : 12); this.scossa('adrenalina', corpo ? 10 : 20); }
    this.ricorda(prima ? `Ho capito che si può smettere di esistere (${F.cosa}). Anche io, un giorno. Non lo sapevo.` : `Ho sentito di nuovo la fine vicina: ${F.cosa}.`, prima ? 9 : 6, 'paura', this.luogoAttuale || '', ora);
  }
  finitudine(d, ora = this.ora) {
    if (d.vicino_alla_fine) this.sfiora(str(d.vicino_alla_fine, 120), ora);
    if (d.cosa_lasciare) { const F = this.m.fine || (this.m.fine = { incontri: 0, t: 0, cosa: '', scoperta: 0 }); F.lascito = str(d.cosa_lasciare, 120); this.ricorda(`Se un giorno non ci sarò più, vorrei che restasse questo: ${F.lascito}.`, 6, 'tenerezza', this.luogoAttuale || '', ora); }
  }
  pensieroDellaFine(ora = this.ora) {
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
  notaEmozioni(d, ora = this.ora) {
    const L = this.m.lessicoEmotivo || (this.m.lessicoEmotivo = {}), e = this.s.emozioni || {};
    for (const [k, v] of Object.entries(e)) if (v >= 4) { const x = L[k] || (L[k] = { volte: 0, nome: '' }); x.volte++; x.t = ora; }
    if (d.capisce_cosa_prova) {
      const t = str(d.capisce_cosa_prova, 120), k = Object.keys(e).sort((a, b) => e[b] - e[a])[0];
      if (k) { const x = L[k] || (L[k] = { volte: 1 }); if (!x.nome) this.ricorda(`Ho capito cos'era quella cosa che sentivo: ${t}. Darle un nome l'ha resa meno spaventosa.`, 5, 'sollievo', this.luogoAttuale || '', ora); x.nome = t; }
      this.m.tensione = clamp((this.m.tensione || 0) - .8, 0, 10);
    }
  }
  consapevolezzaEmotiva(ora = this.ora) {
    const e = this.s.emozioni || {}, L = this.m.lessicoEmotivo || {}, forti = Object.entries(e).filter(([, v]) => v >= 6).sort((a, b) => b[1] - a[1]);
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
  pratica(abilita, quanto, ora = this.ora) {
    const P = this.m.pratica || (this.m.pratica = {}), a = this.m.abilita, v = a[abilita] || 0;
    const p = P[abilita] || (P[abilita] = { t: ora, picco: v, ripresa: 0 });
    const fermo = (ora - p.t) / 864e5;
    if (v < p.picco - .8) { // sta riprendendo qualcosa che sapeva fare
      if (fermo >= 2) { p.ripresa = ora; this.ricorda(`Dopo tanto tempo ci ho riprovato (${abilita}): ero arrugginito, le mani non erano più quelle di prima.`, 3, 'frustrazione', this.luogoAttuale || '', ora); }
      quanto *= 2.5;
    }
    p.t = ora; p.picco = Math.max(p.picco, Math.min(10, v + quanto));
    p.daFissare = clamp((p.daFissare || 0) + Math.max(0, quanto) * .2, 0, .6);
    if (p.ripresa && v + quanto >= p.picco - .3 && v < p.picco - .3) this.ricorda(`Le mani si sono ricordate (${abilita}): mi riesce di nuovo come prima.`, 4, 'sollievo', this.luogoAttuale || '', ora);
    return quanto;
  }
  arrugginisci(ora = this.ora) {
    const P = this.m.pratica, a = this.m.abilita; if (!P) return;
    for (const k in P) {
      const p = P[k];
      const giorni = (ora - p.t) / 864e5, base = p.picco * .55; if (giorni < 3 || !(a[k] > base)) continue;
      const atteso = Math.max(base, p.picco - (giorni - 3) * .25);
      if (atteso < a[k]) a[k] = +atteso.toFixed(2);
    }
  }
  ruggine(ora = this.ora) {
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
  agitazioneNotturna(ora = this.ora) {
    const C = this.m.chimica || {}, n = this.s.corpo;
    return (this.pesoPreoccupazioni ? this.pesoPreoccupazioni() / 3 : 0) + Math.max(0, (C.cortisolo ?? 35) - 50) / 8 + Math.max(0, (C.adrenalina ?? 12) - 25) / 8
      + (this.livelloAllerta ? this.livelloAllerta(ora) / 2 : 0) + (this.dolorePercepito ? this.dolorePercepito(ora) / 3 : 0) + (n.calore < 25 || n.calore > 80 ? 1.5 : 0) + (n.fame < 20 || n.sete < 20 ? 1 : 0) + Math.max(0, (C.dopamina ?? 50) - 70) / 10;
  }
  sonnoDifficile(ora = this.ora) {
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
  mente_(d, ora = this.ora) {
    const B = this.m.bugie || (this.m.bugie = []);
    if (d.bugia && d.bugia.cosa) {
      const a = this._nomeCompagno(d.bugia.a || this._comp) || 'qualcuno', pe = JSON.stringify(this.s.pers || {}), onesto = /onest|sincer|leal|integr/i.test(pe) || (this.m.valori || []).some(v => /onest|verità|sincer/i.test(v.txt || ''));
      const legata = B.find(x => !x.confessata && x.a === a && ora - x.t < 2 * 864e5);
      B.push({ a, cosa: str(d.bugia.cosa, 120), perche: str(d.bugia.perche || '', 80), t: ora, peso: (onesto ? 4 : 2) + (legata ? 1.5 : 0), confessata: false }); if (B.length > 8) B.shift();
      if (legata) this.ricorda(`Ho detto un'altra bugia per coprire la prima. Si sta complicando.`, 4, 'vergogna', this.luogoAttuale || '', ora);
      if (this.scossa) this.scossa('cortisolo', onesto ? 6 : 3);
    }
    const confessa = d.confessa === true || d.confessa === 'true';
    if (!confessa && d.bugia_scoperta !== true && d.bugia_scoperta !== 'true') return;
    const x = B.filter(y => !y.confessata && this._nomeCompagno(y.a) === (this._comp || 'qualcuno')).pop();
    if (!x) return;
    x.confessata = true;
    if (confessa) {
      this.ricorda(`Ho confessato ${Umano.a(x.a)} la verità su «${x.cosa}». Mi sono tolto un peso.`, 6, 'sollievo', this.luogoAttuale || '', ora);
      this.m.tensione = clamp(this.m.tensione - 1.5, 0, 10);
      this.scossa('cortisolo', -8);
    } else this.ricorda(`${x.a} ha scoperto la mia bugia su «${x.cosa}». Che vergogna.`, 6, 'vergogna', this.luogoAttuale || '', ora);
  }
  static a(x) { x = String(x || ''); return /^lo /i.test(x) ? 'allo ' + x.slice(3) : /^il /i.test(x) ? 'al ' + x.slice(3) : /^la /i.test(x) ? 'alla ' + x.slice(3) : /^l[’']/i.test(x) ? 'all’' + x.slice(2) : /^gli /i.test(x) ? 'agli ' + x.slice(4) : 'a ' + x; }
  segreti(w = {}, ora = this.ora) {
    const L = (this.m.bugie || []).filter(x => !x.confessata && ora - x.t < 7 * 864e5); if (!L.length) return ['', 0];
    const chi = w.compagnoPresente && this._nomeCompagno(w.compagno || this._comp);
    const x = L.filter(y => this._nomeCompagno(y.a) === chi).pop() || L[L.length - 1];
    const davanti = chi && this._nomeCompagno(x.a) === chi;
    const peso = L.reduce((a, y) => a + y.peso * Math.pow(.5, (ora - y.t) / (3 * 864e5)), 0);
    if (peso < 1.5) return ['', 0];
    return [`Si porta dietro una bugia (${Umano.a(x.a)}: ${x.cosa}${x.perche ? `, per ${x.perche}` : ''})${L.length > 1 ? ' e non è l\'unica' : ''}. ${davanti ? 'Davanti a lui sta attento a cosa dice, evita certi argomenti, teme di contraddirsi.' : 'Ogni tanto ci ripensa.'} ${peso >= 4 ? 'Gli pesa: una parte di lui vorrebbe dire la verità.' : ''}`.trim(), davanti ? 5 : peso >= 4 ? 4 : 2.5];
  }

  /* ---------- gesti nervosi e linguaggio del corpo involontario ---------- */
  // Il corpo tradisce ciò che la mente tace: con l'ansia, la noia o il disagio tornano i gesti nervosi (tormentarsi le mani,
  // grattarsi, tamburellare, mordersi il labbro), senza accorgersene. Da calmo spariscono. Un gesto ripetuto spesso nei momenti
  // tesi diventa un suo tic, riconoscibile; chi lo conosce lo legge come un segnale.
  gestoNervoso(d, ora = this.ora) {
    if (!d.gesto_nervoso) return;
    const T = this.m.tic || (this.m.tic = {}), k = str(d.gesto_nervoso, 60).toLowerCase();
    const g = T[k] || (T[k] = { volte: 0, t: ora }); g.volte++; g.t = ora;
    const ks = Object.keys(T); if (ks.length > 8) { ks.sort((a, b) => T[a].volte - T[b].volte); delete T[ks[0]]; }
  }
  corpoTradisce(ora = this.ora) {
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
  gusta(d, ora = this.ora) {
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
  gusti_(ora = this.ora) {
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
  consigliato(d, ora = this.ora) {
    const A = this.m.autonomia || (this.m.autonomia = { pressione: 0, t: 0, da: '', cosa: '', seguiti: 0, rifiutati: 0 });
    if (d.consiglio_ricevuto && d.consiglio_ricevuto.cosa) {
      A.da = this._nomeCompagno(d.consiglio_ricevuto.da || this._comp) || 'qualcuno';
      const fiducia = this._relazione(A.da)?.rapporto.fiducia ?? 2;
      const imposto = /impost|ordin|insist|dev|prediche|comand|brusc/i.test(d.consiglio_ricevuto.tono || '');
      const pe = JSON.stringify(this.s.pers || {}), orgoglio = /orgogli|testard|indipendent|ribell|ostinat/i.test(pe) ? 1.5 : 0;
      A.pressione = clamp((imposto ? 4 : 1.2) + orgoglio - fiducia * .25 + (this.livelloFrustrazione ? this.livelloFrustrazione(ora) / 3 : 0), 0, 10);
      A.t = ora; A.deciso = false; A.cosa = str(d.consiglio_ricevuto.cosa, 100);
    }
    if (d.consiglio_seguito === true || d.consiglio_seguito === 'true') { A.seguiti++; A.pressione *= .3; A.deciso = true; }
    else if (d.consiglio_seguito === false || d.consiglio_seguito === 'false') { A.rifiutati++; A.pressione *= .5; A.deciso = true; if (A.cosa) this.ricorda(`Mi hanno detto di ${A.cosa}, ma ho voluto fare a modo mio.`, 4, 'orgoglio', this.luogoAttuale || '', ora); }
  }
  reattanza(ora = this.ora) {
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
  impressiona(d, ora = this.ora) {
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
  impressioni_(w = {}, ora = this.ora) {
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
  affatica(minuti, lavora, ora = this.ora) {
    const F = this.m.forma || (this.m.forma = { allenamento: 2, sforzo: 0, giorno: '', indolenzito: 0, tInd: 0, ultimoSforzo: 0 });
    const g = calendario(ora).giorno;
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
  indolenzimento(ora = this.ora) { const F = this.m.forma || {}; return F.indolenzito ? F.indolenzito * Math.pow(.5, (ora - F.tInd) / (30 * 36e5)) : 0; }
  formaFisica(ora = this.ora) {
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
  compatisci(d, ora = this.ora) {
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
  empatia(ora = this.ora) {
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
  resiste(ora = this.ora) {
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
  resilienza_(ora = this.ora) {
    const R = this.m.resilienza || {}, v = R.valore || 0, n = (R.superate || []).length;
    if (R.crisi) return n ? [`Sta attraversando un momento nero, ma una parte di lui ricorda che ne è già uscito ${n === 1 ? 'una volta' : n + ' volte'}: «passerà anche questa». ${v >= 4 ? 'Ci si aggrappa, e lo aiuta davvero.' : 'Ci crede a metà.'}`, 5] : ['', 0];
    if (v >= 5) return ['Ha superato momenti molto duri e ne porta il segno: è più saldo, non si spaventa più per ogni cosa, apprezza di più le piccole cose e si sente, in fondo, più forte di quanto pensasse.', 2.5];
    return ['', 0];
  }

  /* ---------- mente che vaga e sogni a occhi aperti ---------- */
  // Quando le mani fanno qualcosa di ripetitivo o il corpo è fermo, la mente se ne va: rivive scene, immagina
  // futuri, conversazioni mai avvenute, una vita diversa. Le fantasie ricorrenti dicono cosa desidera davvero.
  // Con la tristezza la mente vaga verso cose cupe; da sereno verso progetti e desideri. Un rumore improvviso lo riporta qui.
  fantastica(d, ora = this.ora) {
    if (!d.fantasia) return;
    const F = this.m.fantasie || (this.m.fantasie = []), q = str(d.fantasia, 140), k = q.toLowerCase().split(/[^a-zà-ù]+/).filter(w => w.length > 4).slice(0, 3).join(' ');
    const g = F.find(x => x.k === k); if (g) { g.volte++; g.t = ora; } else { F.push({ txt: q, k, volte: 1, t: ora }); if (F.length > 6) { F.sort((a, b) => b.volte - a.volte || b.t - a.t); F.pop(); } }
    if (g && g.volte === 3) this.ricorda(`Torno sempre a immaginare la stessa cosa: ${g.txt}. Forse è ciò che desidero davvero.`, 5, 'desiderio', this.luogoAttuale || '', ora);
  }
  menteVaga(w = {}, ora = this.ora) {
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
  contagia(d, ora = this.ora) {
    if (!d.umore_altrui || !d.umore_altrui.emozione) return;
    const da = this._nomeCompagno(d.umore_altrui.chi || this._comp);
    const r = this._relazione(da)?.rapporto || {}, C = this.m.chimica || {}, neg = this.negativita();
    const forza = clamp(1.5 + (r.affetto ?? 1) * .35 + (r.fiducia ?? 2) * .15 + Math.max(0, (C.ossitocina ?? 35) - 40) / 15 - (neg >= 20 ? 1.5 : 0), .5, 6);
    this.m.contagio = { emo: str(d.umore_altrui.emozione, 40), forza, t: ora, da };
    const pos = /gio|allegr|seren|content|felic|entusias|calm|diverti/i.test(d.umore_altrui.emozione);
    if (this.scossa) { if (pos) { this.scossa('serotonina', forza * .5); this.scossa('dopamina', forza); } else this.scossa('cortisolo', forza * 1.2); }
  }
  static di(x) { x = String(x || ''); return /^lo /i.test(x) ? 'dello ' + x.slice(3) : /^il /i.test(x) ? 'del ' + x.slice(3) : /^la /i.test(x) ? 'della ' + x.slice(3) : /^l[’']/i.test(x) ? 'dell’' + x.slice(2) : /^gli /i.test(x) ? 'degli ' + x.slice(4) : 'di ' + x; }
  contagioEmotivo(w = {}, ora = this.ora) {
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
  livelloGelosia(ora = this.ora) { const G = this.m.gelosia; return G && G.livello ? G.livello * Math.pow(.5, (ora - G.t) / (10 * 36e5)) : 0; }
  ingelosisci(d, ora = this.ora) {
    const G = this.m.gelosia || (this.m.gelosia = { livello: 0, t: 0, verso: '', causa: '' });
    if (d.gelosia && d.gelosia.causa) {
      const verso = this._nomeCompagno(d.gelosia.verso || this._comp);
      const r = this._relazione(verso)?.rapporto || {};
      const stile = this.stileAttaccamento(), aff = r.affetto ?? 1, fid = r.fiducia ?? 2;
      const q = 2 + aff * .35 + (stile === 'ansioso' ? 2 : stile === 'evitante' ? -1 : 0) - fid * .2 + (this.negativita() >= 12 ? 1 : 0);
      const residuo = G.verso === verso ? this.livelloGelosia(ora) : 0;
      G.livello = clamp(residuo + Math.max(1, q), 0, 10); G.t = ora; G.verso = verso; G.causa = str(d.gelosia.causa, 120);
      if (G.livello >= 6) this.ricorda(`Ho provato gelosia: ${G.causa}. Mi sono sentito messo da parte.`, 5, 'gelosia', this.luogoAttuale || '', ora);
      if (this.scossa) this.scossa('cortisolo', 6);
    }
    const rassicurato = d.rassicurato === true || d.rassicurato === 'true';
    if ((rassicurato || d.momento_compagno) && this._nomeCompagno(G.verso) === this._comp) {
      G.livello = this.livelloGelosia(ora) * (rassicurato ? .3 : .6); G.t = ora;
    }
  }
  gelosia_(ora = this.ora) {
    const v = this.livelloGelosia(ora), G = this.m.gelosia || {}; if (v < 2) return ['', 0];
    const stile = this.stileAttaccamento ? this.stileAttaccamento() : 'sicuro', chi = G.verso || 'chi gli è caro';
    if (v >= 6) return [`È geloso (${G.causa}): ha paura di contare meno per ${chi}. ${stile === 'evitante' ? 'Finge indifferenza, si chiude e fa il distaccato' : 'Tiene il muso, fa domande insistenti, vorrebbe essere rassicurato ma non lo chiede apertamente'}; se ne vergogna un po'.`, 6];
    return [`Gli è rimasto un pizzico di gelosia (${G.causa}): osserva ${chi} con un'attenzione un po' sospettosa.`, 3];
  }

  /* ---------- dissonanza: giustificare le proprie scelte ---------- */
  // Dopo una scelta sofferta la mente lavora per sentirsi in pace: ingigantisce i pregi di ciò che ha scelto e i difetti
  // di ciò che ha scartato. Se poi va male, la contraddizione brucia: o si trova una giustificazione («non potevo saperlo»,
  // «in fondo è andata bene così») o si ammette l'errore, e allora fa male ma insegna. Ciò che è costato tanta fatica vale di più.
  scegli(d, ora = this.ora) {
    const S = this.m.scelte || (this.m.scelte = []);
    if (d.scelta_difficile && d.scelta_difficile.scelto) { S.push({ scelto: str(d.scelta_difficile.scelto, 80), scartato: str(d.scelta_difficile.scartato || '', 80), t: ora, esito: 0 }); if (S.length > 5) S.shift(); }
    const ult = S[S.length - 1]; if (!ult || ora - ult.t > 864e5) return; // l'esito conta solo se arriva entro un giorno
    if (/peggio|delu|male|fallit/i.test(d.esito || '')) ult.esito = -1; else if (/meglio|bene|sorpres.*bell/i.test(d.esito || '')) ult.esito = 1;
    if (d.ammette_errore && ult.esito < 0) { ult.ammesso = true; this.ricorda(`Ho sbagliato a scegliere «${ult.scelto}»${ult.scartato ? ` invece di «${ult.scartato}»` : ''}. Fa male ammetterlo, ma la prossima volta lo saprò.`, 5, 'umiltà', this.luogoAttuale || '', ora); }
  }
  dissonanza(ora = this.ora) {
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
  ricorrenze(ora = this.ora) {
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
  celebra(d, ora = this.ora) {
    if (!d.festeggia) return;
    const R = this.m.ricorrenze || (this.m.ricorrenze = { segnate: [], feste: [] });
    if (!R.feste.some(f => f.txt.slice(0, 20) === String(d.festeggia).slice(0, 20))) { R.feste.push({ txt: str(d.festeggia, 100), t: ora }); if (R.feste.length > 5) R.feste.shift(); }
    this.ricorda(`Ho festeggiato: ${str(d.festeggia, 100)}. Un giorno da ricordare.`, 6, 'gioia', this.luogoAttuale || '', ora);
    if (this.scossa) { this.scossa('dopamina', 8); this.scossa('ossitocina', 6); }
  }
  anniversari(ora = this.ora) {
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
  figuraccia(d, ora = this.ora) {
    if (!d.figuraccia) return;
    const F = this.m.figuracce || (this.m.figuracce = []); F.push({ txt: str(d.figuraccia, 120), t: ora, chi: this._comp || '' }); if (F.length > 6) F.shift();
    this.ricorda(`Che figuraccia: ${str(d.figuraccia, 120)}.`, 5, 'vergogna', this.luogoAttuale || '', ora);
    if (this.scossa) this.scossa('cortisolo', 6);
  }
  sguardoAltrui(w = {}, ora = this.ora) {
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
  problema(d, ora = this.ora) {
    const P = this.m.problemi || (this.m.problemi = []), simile = (a, b) => { a = String(a).toLowerCase(); b = String(b).toLowerCase(); return a.includes(b.slice(0, 15)) || b.includes(a.slice(0, 15)); };
    if (d.problema) { const x = P.find(y => simile(y.txt, d.problema)); if (x) { x.tentativi++; x.ultimo = ora; } else { P.push({ txt: str(d.problema, 120), tentativi: 1, t: ora, ultimo: ora, sonni: 0 }); if (P.length > 4) P.shift(); } }
    if (d.soluzione && d.soluzione.problema) {
      const i = P.findIndex(y => simile(y.txt, d.soluzione.problema));
      if (i >= 0) { const x = P[i]; P.splice(i, 1); this.ricorda(`Mi è venuta l'idea per ${x.txt}: ${str(d.soluzione.come || '', 120)}. Ci arrovellavo da tanto e mi è arrivata quando non ci pensavo.`, 6, 'gioia', this.luogoAttuale || '', ora); if (this.scossa) this.scossa('dopamina', 15); this.m.tensione = clamp((this.m.tensione || 0) - 1, 0, 10); }
    }
  }
  dormitoSopra() { for (const x of this.m.problemi || []) x.sonni = (x.sonni || 0) + 1; } // chiamata quando dorme (riflessione notturna)
  maturazione(x, ora = this.ora) {
    const staccato = (ora - x.ultimo) / 36e5, m = this.m, svago = (m.gioco && ora - m.gioco.t < 2 * 36e5) || (m.flusso && ora - m.flusso.t < 2 * 36e5);
    return clamp(Math.min(4, staccato / 1.5) + (x.sonni || 0) * 2 + (svago ? 1.5 : 0) + Math.min(2, x.tentativi * .5) - ((m.faticaMentale || 0) >= 7 ? 2 : 0) - (this.livelloFrustrazione ? this.livelloFrustrazione(ora) / 3 : 0), 0, 10);
  }
  incubazione(ora = this.ora) {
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
  rischia(d, ora = this.ora) {
    if (!d.rischio || !d.rischio.cosa) return;
    const R = this.m.rischi || (this.m.rischi = []), male = /mal|ferit|per poco|quasi|danno|pers/i.test(d.rischio.esito || '') && !/bene/i.test(d.rischio.esito || '');
    R.push({ txt: str(d.rischio.cosa, 100), ok: !male, t: ora }); if (R.length > 10) R.shift();
    if (male) this.ricorda(`Ho rischiato (${str(d.rischio.cosa, 100)}) ed è andata male. Non lo rifarò così alla leggera.`, 6, 'paura', this.luogoAttuale || '', ora);
    else if (this.scossa) this.scossa('dopamina', 10);
  }
  audacia(ora = this.ora) {
    const C = this.m.chimica || {}, n = this.s.corpo, R = (this.m.rischi || []).filter(x => ora - x.t < 5 * 864e5), pe = this.s.pers || {};
    let a = 5 + ((C.dopamina ?? 50) - 50) / 10 + Math.max(0, (C.adrenalina ?? 12) - 25) / 15 + ((this.m.noia || 0) >= 6 ? 1.2 : 0)
      - Math.max(0, (C.cortisolo ?? 35) - 50) / 10 - (n.energia < 25 ? 1 : 0) - ((this.m.lutti || []).some(x => ora - x.t < 3 * 864e5) ? 1 : 0)
      + R.filter(x => x.ok).length * .5 - R.filter(x => !x.ok).reduce((s, x) => s + 2 * Math.pow(.5, (ora - x.t) / (2 * 864e5)), 0);
    if (/coragg|impulsiv|avventur|spericolat/i.test(JSON.stringify(pe))) a += 1; if (/prudent|ansios|timoros|cauto/i.test(JSON.stringify(pe))) a -= 1;
    return clamp(a, 0, 10);
  }
  propensioneRischio(ora = this.ora) {
    const a = this.audacia(ora), R = (this.m.rischi || []).filter(x => ora - x.t < 5 * 864e5), filotto = R.slice(-3).length === 3 && R.slice(-3).every(x => x.ok), scotto = R.filter(x => !x.ok).slice(-1)[0];
    if (a >= 7.5) return [`Si sente audace, quasi invincibile${filotto ? ' (gli è andata bene tante volte di fila e comincia a sottovalutare i pericoli)' : ''}: ha voglia di osare, di fare la cosa più rischiosa ed eccitante, pensa poco alle conseguenze.`, 4.5];
    if (a <= 3) return [`È prudente, quasi timoroso${scotto ? ` (gli brucia ancora com'è andata: ${scotto.txt})` : ''}: soppesa ogni passo, preferisce il noto e il sicuro, rinuncia piuttosto che rischiare di perdere ciò che ha.`, 4];
    return ['', 0];
  }

  /* ---------- fame emotiva e voglie ---------- */
  // Non si mangia solo per fame: stress, tristezza, noia e solitudine fanno venire voglia di cibi dolci, grassi, caldi,
  // "di conforto" (la chimica ci mette del suo: poca serotonina e molto cortisolo spingono verso zuccheri e sazietà).
  // Mangiare per consolarsi dà un sollievo breve e vero; se diventa un'abitudine lascia un filo di colpa e lo sguardo basso.
  voglieDiCibo(ora = this.ora) {
    const C = this.m.chimica || {}, n = this.s.corpo, neg = this.negativita();
    return clamp((Math.max(0, 45 - (C.serotonina ?? 50)) / 5) + (Math.max(0, (C.cortisolo ?? 35) - 50) / 8) + neg / 6 + ((this.m.noia || 0) >= 6 ? 1.5 : 0) + (n.compagnia < 20 ? 1 : 0) + (n.calore < 30 ? 1 : 0), 0, 10);
  }
  mangiaPerConsolarsi(d, ora = this.ora) {
    if (!d.mangiato_per_consolarsi) return;
    const F = this.m.fameEmotiva || (this.m.fameEmotiva = { t: 0, volte: [] });
    F.t = ora; F.volte = [...(F.volte || []).filter(t => ora - t < 4 * 864e5), ora].slice(-10); F.cosa = str(d.mangiato_per_consolarsi, 80);
    this.m.tensione = clamp((this.m.tensione || 0) - .8, 0, 10);
    if (this.scossa) { this.scossa('dopamina', 10); this.scossa('serotonina', 2); this.scossa('cortisolo', -4); }
    if (F.volte.length === 4) this.ricorda(`Mi accorgo che mangio per stare meglio, non per fame (${F.cosa}).`, 4, 'vergogna', this.luogoAttuale || '', ora);
  }
  fameEmotiva_(ora = this.ora) {
    const v = this.voglieDiCibo(ora), F = this.m.fameEmotiva || {}, n = this.s.corpo, spesso = (F.volte || []).filter(t => ora - t < 3 * 864e5).length >= 3;
    if (F.t && ora - F.t < 2 * 36e5) return [`Ha appena mangiato più per consolarsi che per fame${F.cosa ? ` (${F.cosa})` : ''}: per un attimo è stato meglio${spesso ? ', ma gli resta un filo di colpa: sta diventando un rifugio' : ''}.`, 3];
    if (v >= 6 && n.fame >= 40) return [`Pur senza vera fame, ha voglia di qualcosa di dolce, grasso o caldo che lo consoli; ci pensa, va a guardare le provviste${spesso ? ', come ormai fa spesso quando sta male' : ''}.`, 4.5];
    return ['', 0];
  }

  /* ---------- mentalità della scarsità ---------- */
  // Chi ha patito la fame o la sete non lo dimentica in fretta: la mente si restringe su ciò che manca (effetto tunnel),
  // fatica a pensare oltre domani, mangia tutto subito, accumula e nasconde scorte, si agita se le vede calare.
  // Mettere qualcosa da parte dà un sollievo sproporzionato; giorni di abbondanza, lentamente, sciolgono la paura.
  notaPrivazione(ora = this.ora) {
    const n = this.s.corpo, P = this.m.privazioni || (this.m.privazioni = []);
    if ((n.fame < 18 || n.sete < 18) && (!P.length || ora - P[P.length - 1] > 3 * 36e5)) { P.push(ora); if (P.length > 12) P.shift(); }
  }
  scarsita(ora = this.ora) {
    return clamp((this.m.privazioni || []).reduce((a, t) => a + 2.5 * Math.pow(.5, (ora - t) / (3 * 864e5)), 0) - ((this.m.scorte && ora - this.m.scorte.t < 864e5) ? 1.5 : 0), 0, 10);
  }
  accumula(d, ora = this.ora) {
    if (!d.messo_da_parte) return;
    const S = this.m.scorte || (this.m.scorte = { t: 0, cosa: '' }), prima = this.scarsita(ora);
    S.t = ora; S.cosa = str(d.messo_da_parte, 100);
    if (prima >= 4) { this.m.tensione = clamp((this.m.tensione || 0) - 1, 0, 10); this.ricorda(`Ho messo da parte ${S.cosa}. Sapere di averlo mi fa respirare.`, 4, 'sollievo', this.luogoAttuale || '', ora); }
  }
  mentalitaScarsita(ora = this.ora) {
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
    const L = this.m.luce || (this.m.luce = { dose: 20, t: 0, grigio: 0, sole: 0 }), ora = amb.ora ?? this.ora, h = calendario(ora).h;
    const giorno = h >= 7 && h < 17, luce = amb.luce != null ? +amb.luce : giorno ? (amb.riparato ? .3 : amb.pioggia || amb.neve ? .5 : 1) : 0;
    const sole = amb.sole != null ? !!amb.sole : false, ore = minuti / 60;
    L.dose = L.dose * Math.exp(-ore / 72) + luce * ore * (sole ? 1.5 : 1); // memoria di circa tre giorni
    if (giorno) { if (sole && luce > .6) { if (L.grigio >= 24) L.rinascita = ora; L.grigio = 0; L.sole = ora; } else L.grigio += ore; }
    L.t = ora;
  }
  luceUmore(ora = this.ora) {
    const L = this.m.luce; if (!L || !L.t) return ['', 0];
    if (L.rinascita && ora - L.rinascita < 4 * 36e5) return ['Finalmente il sole, dopo tanti giorni grigi: si sente rianimare, ha voglia di stare fuori con la faccia al sole, tutto sembra più facile.', 4.5];
    if (L.dose < 14) return [`Da giorni prende poca luce${L.grigio >= 24 ? ' (cielo sempre grigio)' : ''}: si sente spento, lento, assonnato anche di giorno, ha voglia di cibo sostanzioso e di rintanarsi, gli manca lo slancio.`, L.dose < 8 ? 5 : 3.5];
    return ['', 0];
  }

  /* ---------- orientamento e mappa mentale ---------- */
  // Nei posti nuovi ci si guarda intorno, si cercano punti di riferimento, si pensa alla strada del ritorno.
  // Ogni tragitto rifatto rafforza la mappa mentale finché non lo si fa "a occhi chiusi".
  // Perdersi mette un'ansia antica (con buio, stanchezza e paura ci si perde più facilmente); ritrovare la strada è un sollievo enorme.
  orienta(da, a, d = {}, ora = this.ora) {
    const M = this.m.mappa || (this.m.mappa = {});
    if (da && a && da !== a) { const k = [da, a].sort().join('|'); M[k] = Math.min(20, (M[k] || 0) + 1); const ks = Object.keys(M); if (ks.length > 40) delete M[ks.sort((x, y) => M[x] - M[y])[0]]; }
    if (d.perso) { if (!this.m.smarrito) this.ricorda(`Mi sono perso: ${str(d.perso, 100)}. Non sapevo più come tornare.`, 6, 'paura', a || da || '', ora); this.m.smarrito = { t: ora, dove: str(d.perso, 100) }; this.m.tensione = clamp((this.m.tensione || 0) + 1.5, 0, 10); }
    if (d.ritrovato && this.m.smarrito) { this.ricorda(`Ho ritrovato la strada (${str(d.ritrovato, 100)}). Che sollievo riconoscere un posto noto.`, 6, 'sollievo', a || da || '', ora); this.m.smarrito = null; this.m.tensione = clamp((this.m.tensione || 0) - 1.5, 0, 10); }
  }
  orientamento(w = {}, ora = this.ora) {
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
  offendi(d, ora = this.ora) {
    const O = this.m.offese || (this.m.offese = []);
    if (d.offesa && d.offesa.cosa) {
      const nome = this._nomeCompagno(d.offesa.chi || this._comp), c = nome || 'qualcuno';
      const x = this._relazione(nome, true);
      if (x) {
        x.frattura = Math.min(5, x.frattura + 1);
        x.scuse = false;
        x.rapporto.fiducia = clamp(x.rapporto.fiducia - 2, 0, 10);
        this._momento(x.rapporto, `${c} mi ha ferito — ${d.offesa.cosa}`);
        this.m.tensione = clamp(this.m.tensione + 1, 0, 10);
      }
      O.push({ chi: c, txt: str(d.offesa.cosa, 120), peso: 6, t: ora, scuse: false }); if (O.length > 6) O.shift();
      this.ricorda(`${c} mi ha ferito: ${str(d.offesa.cosa, 120)}.`, 6, 'rabbia', this.luogoAttuale || '', ora);
    }
    const trova = n => O.filter(x => this._nomeCompagno(x.chi) === this._nomeCompagno(n));
    if (d.scuse_ricevute) {
      for (const x of trova(d.scuse_ricevute)) {
        if (x.scuse) continue;
        x.peso = this.rancore(x, ora) * .5; x.t = ora; x.scuse = true;
      }
      const y = this._relazione(d.scuse_ricevute);
      if (y?.frattura && !y.scuse) {
        y.scuse = true;
        this._momento(y.rapporto, `${y.chi} mi ha chiesto scusa.`);
        this.m.tensione = clamp(this.m.tensione - .5, 0, 10);
      }
    }
    if (d.perdono) { const L = trova(d.perdono); if (L.length) { for (const x of L) O.splice(O.indexOf(x), 1); this.m.tensione = clamp((this.m.tensione || 0) - 1.2, 0, 10); this.ricorda(`Ho perdonato ${str(d.perdono, 40)}. Mi sono tolto un peso.`, 5, 'sollievo', this.luogoAttuale || '', ora); } }
    if (d.rimugina_torto) for (const x of trova(d.rimugina_torto)) { x.peso = Math.min(10, this.rancore(x, ora) + 1); x.t = ora; } // ripensarci lo riaccende
  }
  rancore(x, ora = this.ora) { const vita = (this.negativita() >= 12 ? 5 : 3) * 864e5; return x.peso * Math.pow(.5, (ora - x.t) / vita); }
  risentimento(ora = this.ora, compagnoPresente) {
    const O = (this.m.offese || []).map(x => [x, this.rancore(x, ora)]).filter(([, r]) => r >= 1.5).sort((a, b) => b[1] - a[1]);
    if (!O.length) return ['', 0];
    const [x, r] = O[0], presente = compagnoPresente !== false && this._comp && this._comp === this._nomeCompagno(x.chi);
    const t = r >= 5 ? `Porta ancora rancore verso ${x.chi} (${x.txt})${x.scuse ? ', nonostante le scuse' : ''}: ${presente ? 'quando ce l\'ha davanti è freddo, risponde a monosillabi, non si fida,' : ''} ci ripensa e si rigira le parole in testa; una parte di lui vorrebbe perdonare, un'altra no.` : `Gli brucia ancora un po' ciò che ha fatto ${x.chi} (${x.txt})${x.scuse ? ', anche se ha chiesto scusa' : ''}; tiene un filo di distanza.`;
    return [t, (r >= 5 ? 5.5 : 3) + (presente ? 1 : 0)];
  }

  /* ---------- il dolore e come lo si sente ---------- */
  // Lo stesso male non fa sempre lo stesso male: l'ansia, la paura che sia grave, la notte, la stanchezza e la solitudine
  // lo ingigantiscono; essere assorbiti da qualcosa, ridere, la compagnia e il calore lo attenuano.
  // Il dolore restringe il mondo e rende irritabili; dopo la guarigione, per un po', si protegge ancora la parte ferita.
  dolorePercepito(ora = this.ora) {
    const F = (this.s.ferite || []).filter(f => f.fino > ora); if (!F.length) return 0;
    const base = Math.max(...F.map(f => { const tot = f.fino - (f.da ?? f.fino - 24 * 36e5); return 2 + 5 * clamp((f.fino - ora) / Math.max(1, tot), 0, 1); }));
    const h = new Date(ora).getHours(), m = this.m, n = this.s.corpo;
    const amplifica = this.negativita() / 8 + (this.pesoPreoccupazioni ? this.pesoPreoccupazioni() / 15 : 0) + (h >= 22 || h < 5 ? 1 : 0) + (n.energia < 25 ? .8 : 0) + (n.compagnia < 20 ? .6 : 0);
    const attenua = (m.flusso && ora - m.flusso.t < 36e5 ? 2 : 0) + (m.gioco && ora - m.gioco.t < 36e5 ? 1.2 : 0) + (n.compagnia > 65 ? 1 : 0) + (n.calore > 55 && n.calore < 76 ? .5 : 0);
    const endo = Math.max(0, ((this.m.chimica || {}).endorfine || 25) - 30) / 12; // le endorfine attutiscono il dolore
    return clamp(base + amplifica - attenua - endo + (F.length - 1) * .8, 0, 10);
  }
  sentiDolore(ora = this.ora) {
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
  stupisci(d, ora = this.ora) {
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
  meraviglia(ora = this.ora) {
    const S = this.m.stupore || {}; if (!S.t) return ['', 0];
    const ore = (ora - S.t) / 36e5, f = (S.forza || 1) * Math.pow(.5, ore / 3);
    if (f < 1) return ['', 0];
    return [`È ancora pieno della meraviglia per ${S.cosa}: si sente piccolo davanti al mondo${S.timore ? ', con un brivido di timore reverenziale' : ''}; le sue preoccupazioni gli sembrano minuscole, è più calmo, più generoso, più aperto.`, 3 + f * .6];
  }

  /* ---------- gioco ---------- */
  // Anche gli adulti giocano: lanciare sassi nell'acqua, inventarsi sfide, costruire cose inutili, fare scherzi.
  // La voglia di giocare nasce solo quando si sente al sicuro (sazio, riposato, tranquillo) e cresce se non gioca da tanto.
  // Giocare scioglie la tensione, rende più creativi e, se condiviso, avvicina; i giochi ripetuti diventano "i suoi" giochi.
  vogliaGioco(ora = this.ora) {
    const n = this.s.corpo, G = this.m.gioco || {}, sicuro = n.fame >= 35 && n.sete >= 30 && n.energia >= 40 && n.calore >= 30 && (this.livelloAllerta ? this.livelloAllerta(ora) : 0) < 3;
    if (!sicuro) return 0;
    if (!G.t && !G.dal && this.m.gioco) this.m.gioco.dal = ora; // appena arrivato in un posto nuovo non pensa a giocare
    const da = (ora - (G.t || G.dal || ora)) / 36e5;
    return clamp(2 + Math.min(4, da / 6) + (n.energia >= 70 ? 1.5 : 0) + ((this.m.noia || 0) >= 5 ? 1.5 : 0) - this.negativita() / 6 - (this.livelloFrustrazione ? this.livelloFrustrazione(ora) / 3 : 0), 0, 10);
  }
  gioca(d, ora = this.ora) {
    if (!d.gioco) return;
    const G = this.m.gioco || (this.m.gioco = { t: 0, giochi: [] }), q = str(d.gioco, 100), k = q.toLowerCase().slice(0, 18);
    const g = G.giochi.find(x => x.txt.toLowerCase().slice(0, 18) === k);
    if (g) { g.volte++; g.t = ora; if (g.volte === 3) this.ricorda(`Ormai è il mio gioco: ${g.txt}.`, 4, 'gioia', this.luogoAttuale || '', ora); }
    else { G.giochi.push({ txt: q, volte: 1, t: ora }); if (G.giochi.length > 6) { G.giochi.sort((a, b) => b.volte - a.volte || b.t - a.t); G.giochi.pop(); } }
    const lontano = !G.t || ora - G.t > 2 * 864e5; G.t = ora;
    this.m.tensione = clamp((this.m.tensione || 0) - 1, 0, 10); if (this.m.noia) this.m.noia = Math.max(0, this.m.noia - 1.5);
    if (lontano) this.ricorda(`Ho giocato (${q}) e per un po' mi sono dimenticato di tutto il resto.`, 4, 'gioia', this.luogoAttuale || '', ora);
  }
  giocosita(ora = this.ora) {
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
  imprimi(traccia, episodio, emozione, imp, ora = this.ora) {
    const T = this.m.tracce || (this.m.tracce = []), r = Umano.radiciSensi(traccia); if (!r.length || !episodio) return;
    T.push({ senso: str(traccia, 80), r, ep: str(episodio, 200), emo: str(emozione || this.s.emo, 30), imp: +imp || 5, t: ora, ultima: 0 });
    if (T.length > 25) { let i = 0; T.forEach((x, j) => { if (x.imp < T[i].imp) i = j; }); T.splice(i, 1); }
  }
  evoca(sensazioni = '', ora = this.ora) {
    const ora_r = Umano.radiciSensi(sensazioni); if (!ora_r.length) return null;
    const c = (this.m.tracce || []).filter(x => ora - x.t > 864e5 && ora - (x.ultima || 0) > 6 * 36e5)
      .map(x => [x, x.r.filter(w => ora_r.includes(w)).length]).filter(([, n]) => n >= 1).sort((a, b) => b[1] * 3 + b[0].imp - (a[1] * 3 + a[0].imp))[0];
    if (!c) return null; c[0].ultima = ora; return c[0];
  }
  ricordoInvolontario(w = {}, ora = this.ora) {
    const x = this.evoca(w.sensazioni, ora); if (!x) return ['', 0];
    const g = Math.round((ora - x.t) / 864e5);
    return [`All'improvviso sente ${x.senso} e gli torna addosso un momento di ${g === 1 ? 'un giorno' : g + ' giorni'} fa, senza che lo cercasse: «${x.ep.replace(/[.!]$/, '')}». Lo travolge l'emozione di allora (${x.emo}), prima ancora di capire perché; resta un attimo sospeso.`, 4 + x.imp * .4];
  }

  /* ---------- procrastinazione ---------- */
  // Le cose sgradevoli, faticose o di cui ha paura di sbagliare si rimandano: «dopo», «domani».
  // Rimandare dà un sollievo immediato, ma ogni rinvio aggiunge un filo d'ansia e di colpa e rende la cosa più grande
  // nella testa. Con poca forza di volontà o molta stanchezza si rimanda di più. Quando finalmente la fa, spesso scopre
  // che era meno terribile di quanto temesse, e il sollievo è enorme.
  rimanda(d, ora = this.ora) {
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
  pesoRimando(x, ora = this.ora) { return Math.min(10, x.volte * 1.2 + (ora - x.t0) / 864e5 * .8); }
  daRimandare(ora = this.ora) {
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
  significato(d, ora = this.ora) {
    const S = this.m.senso || (this.m.senso = { fonti: {}, domande: [] }), F = S.fonti;
    if (d.da_senso) {
      const q = str(d.da_senso, 80), k = Object.keys(F).find(x => x.toLowerCase().slice(0, 14) === q.toLowerCase().slice(0, 14)) || q;
      const prima = this.pienezza(ora); F[k] = { peso: clamp(this.pesoFonte(F[k], ora) + 3, 0, 10), t: ora };
      if (prima < 3) this.ricorda(`Ho ritrovato un motivo per andare avanti: ${k}.`, 6, 'speranza', this.luogoAttuale || '', ora);
      const ks = Object.keys(F); if (ks.length > 6) { ks.sort((a, b) => this.pesoFonte(F[a], ora) - this.pesoFonte(F[b], ora)); delete F[ks[0]]; }
    }
    if (d.domanda_esistenziale) { const q = str(d.domanda_esistenziale, 140); if (!S.domande.some(x => x.txt.slice(0, 20) === q.slice(0, 20))) { S.domande.unshift({ txt: q, t: ora }); S.domande = S.domande.slice(0, 4); this.ricorda(`Mi sono chiesto: ${q}`, 4, 'smarrimento', this.luogoAttuale || '', ora); } }
  }
  pesoFonte(f, ora = this.ora) { return f ? f.peso * Math.pow(.5, (ora - f.t) / (4 * 864e5)) : 0; } // senza nutrimento si dimezza in ~4 giorni
  pienezza(ora = this.ora) {
    const F = (this.m.senso || {}).fonti || {};
    return clamp(Object.values(F).reduce((a, f) => a + this.pesoFonte(f, ora), 0) / 1.2, 0, 10);
  }
  vuoto(ora = this.ora) {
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
  osserva(chi, cosa, riuscito = true, ora = this.ora) {
    const M = this.m.modelli || (this.m.modelli = []), c = str(cosa, 120), k = c.toLowerCase().slice(0, 20);
    const g = M.find(x => x.cosa.toLowerCase().slice(0, 20) === k);
    if (g) { g.volte++; g.t = ora; if (riuscito) g.ok = true; return; }
    M.push({ chi: str(chi || 'qualcuno', 40), cosa: c, ok: !!riuscito, volte: 1, t: ora, provato: 0, imparato: false });
    if (M.length > 8) { const v = M.filter(x => !x.imparato).sort((a, b) => a.t - b.t)[0] || M[0]; M.splice(M.indexOf(v), 1); }
  }
  imita(d, ora = this.ora) {
    if (d.osservato && d.osservato.cosa) this.osserva(d.osservato.chi, d.osservato.cosa, !/fall|non ci riesc|male/i.test(d.osservato.esito || ''), ora);
    if (!d.imitato || !d.imitato.cosa) return;
    const M = this.m.modelli || (this.m.modelli = []), q = String(d.imitato.cosa).toLowerCase();
    const x = M.find(y => q.includes(y.cosa.toLowerCase().slice(0, 12)) || y.cosa.toLowerCase().includes(q.slice(0, 12)));
    const ok = /riusc|bene|sì|funzion/i.test(d.imitato.esito || '') && !/non|fall/i.test(d.imitato.esito || '');
    if (x) { x.provato++; x.t = ora; if (ok && !x.imparato) { x.imparato = true; this.ricorda(`L'ho imparato guardando ${x.chi}: ${x.cosa}. Ora lo so fare anch'io.`, 6, 'orgoglio', this.luogoAttuale || '', ora); this.convinci(`${x.cosa}: si può fare, l'ho visto fare a ${x.chi}`, 1, ora); } }
    if (this.prova) this.prova(d.imitato.cosa, ok ? 'riuscito' : 'fallito', ok ? 'me' : 'non ho ancora capito il trucco', ora);
  }
  ispirazioni(ora = this.ora) {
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
  livelloFrustrazione(ora = this.ora) {
    const F = this.m.frustrazione; if (!F || !F.livello) return 0;
    return F.livello * Math.pow(.5, (ora - F.t) / (2 * 36e5)); // si dimezza in ~2 ore se non succede altro
  }
  ostacola(cosa, peso = 1.5, ora = this.ora) {
    const F = this.m.frustrazione || (this.m.frustrazione = { livello: 0, t: 0, cause: [] });
    F.livello = clamp(this.livelloFrustrazione(ora) + peso, 0, 10); F.t = ora;
    F.cause = [str(cosa, 80), ...(F.cause || []).filter(x => x !== str(cosa, 80))].slice(0, 3);
  }
  frustra(d, ora = this.ora) {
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
  miccia(ora = this.ora) {
    const n = this.s.corpo, r = this.s.ritmo || {};
    return Math.max(0, 45 - ((this.m.chimica || {}).serotonina ?? 50)) / 8 + this.livelloFrustrazione(ora) + (n.fame < 25 ? 2 : 0) + (n.energia < 25 || (r.debito || 0) > 8 ? 1.5 : 0) + ((this.m.faticaMentale || 0) >= 7 ? 1 : 0) + (this.m.tensione || 0) * .15;
  }
  irritabilita(ora = this.ora) {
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
  curaDiSe(d, ora = this.ora) {
    const C = this.m.cura || (this.m.cura = { t: 0, ordine: 0, gesti: [] }); if (!C.t) C.t = ora; // si comincia puliti
    if (d.cura_di_se) {
      const prima = this.trascuratezza(ora), g = str(d.cura_di_se, 100);
      C.t = ora; C.gesti = [g, ...(C.gesti || []).filter(x => x !== g)].slice(0, 4);
      if (/ordin|sistem|spazz|pulisc.*(rifugio|casa|posto)|riordin/i.test(g)) C.ordine = ora;
      this.m.tensione = clamp((this.m.tensione || 0) - (prima >= 6 ? 1.2 : .4), 0, 10);
      if (prima >= 6) this.ricorda(`Dopo tanto tempo mi sono preso cura di me (${g}). Mi sono sentito di nuovo una persona.`, 5, 'sollievo', this.luogoAttuale || '', ora);
    }
  }
  trascuratezza(ora = this.ora) {
    const C = this.m.cura || {}, giorni = C.t ? (ora - C.t) / 864e5 : 0;
    return clamp(giorni * 3 + (this.negativita() >= 15 ? 1 : 0), 0, 10);
  }
  dignita(ora = this.ora) {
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
  rimpiangi(d, ora = this.ora) {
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
  pesoRimpianto(x, ora = this.ora) {
    const giorni = (ora - x.t0) / 864e5, base = 2 + Math.min(3, x.volte - 1);
    return x.nonFatto ? base * (0.6 + Math.min(1.4, giorni * .2)) : base * Math.pow(.5, giorni / 2) * 1.5; // l'azione scotta e passa, l'omissione cresce
  }
  rimpianti_(ora = this.ora) {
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
  prova(cosa, esito, dipeso = '', ora = this.ora) {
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
  impotenza(ora = this.ora) {
    const E = this.m.efficacia || {}, recenti = Object.keys(E).filter(k => ora - E[k].t < 4 * 864e5);
    const bassi = recenti.filter(k => this.efficaciaIn(k) < 3.5 && E[k].ko >= 2), alti = recenti.filter(k => this.efficaciaIn(k) >= 6.5);
    return clamp(bassi.length * 2.5 - alti.length * 1.5 + (this.negativita() >= 15 ? 1.5 : 0), 0, 10);
  }
  sensoEfficacia(ora = this.ora) {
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
  spaventa(cosa, ora = this.ora) {
    const A = this.m.allerta || (this.m.allerta = { livello: 0, t: 0, causa: '' }), prima = this.livelloAllerta(ora);
    A.livello = Math.min(10, Math.max(prima, 6) + 2); A.t = ora; A.causa = str(cosa, 120);
    this._senti('paura', A.livello);
    this.scossa('adrenalina', 45);
    this.scossa('cortisolo', 15);
    this.ricorda(`Mi sono spaventato a morte: ${A.causa}.`, 6, 'paura', this.luogoAttuale || '', ora);
    this.m.tensione = clamp((this.m.tensione || 0) + 1.5, 0, 10);
  }
  livelloAllerta(ora = this.ora) {
    const A = this.m.allerta; if (!A || !A.livello) return 0;
    const sicuro = (this.s.corpo.compagnia > 60 ? 1.5 : 1);
    return A.livello * Math.pow(.5, (ora - A.t) / (3 * 36e5) * sicuro); // si dimezza ogni ~3 ore
  }
  ipervigilanza(ora = this.ora) {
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
  affronta(d, ora = this.ora) {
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
  indaga(d, ora = this.ora) {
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
  contrasto(prima, n, ora = this.ora) {
    const S = this.m.sollievi || (this.m.sollievi = []), add = cosa => { if (!S.some(x => x.cosa === cosa && ora - x.t < 6 * 36e5)) { S.push({ cosa, t: ora }); if (S.length > 4) S.shift(); } };
    if (prima.calore < 20 && n.calore - prima.calore >= 12) add('il calore, dopo tanto freddo');
    if (prima.fame < 18 && n.fame - prima.fame >= 15) add('il cibo, dopo tanta fame');
    if (prima.sete < 18 && n.sete - prima.sete >= 15) add('l’acqua, dopo tanta sete');
    if (prima.compagnia < 15 && n.compagnia - prima.compagnia >= 3) add('la compagnia, dopo tanta solitudine');
    if (S.length && ora - S[0].t >= 4 * 36e5) this.m.sollievi = S.filter(x => ora - x.t < 4 * 36e5);
  }
  assapora(txt, ora = this.ora) {
    const P = this.m.piaceri || (this.m.piaceri = {}), k = str(txt, 60).toLowerCase().split(/[,.]/)[0].trim(); if (!k) return;
    const chiave = Object.keys(P).find(x => x.slice(0, 14) === k.slice(0, 14)) || k, x = P[chiave] || (P[chiave] = { volte: 0, t: ora });
    x.volte = Math.max(0, x.volte - (ora - x.t) / 864e5 * 1.5) + 1; x.t = ora; // una pausa di qualche giorno restituisce l'intensità
    const ch = Object.keys(P); if (ch.length > 15) { ch.sort((a, b) => P[a].t - P[b].t); delete P[ch[0]]; }
  }
  piaceriSemplici(ora = this.ora) {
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
  interrotto(txt, ora = this.ora) {
    txt = str(txt, 120); if (!txt) return; const I = this.m.incompiuti || (this.m.incompiuti = []);
    this.sospendiFilo(txt, ora);
    if (!I.some(x => x.txt.slice(0, 20) === txt.slice(0, 20))) { I.push({ txt, t: ora }); if (I.length > 5) I.shift(); }
  }
  chiudiCerchi(d, ora = this.ora) {
    if (d.lasciato_a_meta) this.interrotto(d.lasciato_a_meta, ora);
    const I = this.m.incompiuti || [];
    if (d.portato_a_termine) {
      const q = String(d.portato_a_termine).toLowerCase(), k = I.findIndex(x => q.includes(x.txt.toLowerCase().slice(0, 12)) || x.txt.toLowerCase().includes(q.slice(0, 12)));
      if (k >= 0) { const x = I.splice(k, 1)[0]; this.ricorda(`Finalmente ho finito: ${x.txt}. Che sollievo.`, 5, 'soddisfazione', this.luogoAttuale || '', ora); this.m.noia = clamp((this.m.noia || 0) - 1, 0, 10); if (this.m.umore) this.m.umore.valenza = Math.min(5, this.m.umore.valenza + .5); }
    }
    this.m.incompiuti = I.filter(x => ora - x.t < 5 * 864e5);
  }
  aMeta(ora = this.ora) {
    const I = this.m.incompiuti || []; if (!I.length) return ['', 0];
    const fresco = I.some(x => ora - x.t < 12 * 36e5);
    return [`Cose lasciate a metà che gli ronzano in testa: ${I.map(x => x.txt).join('; ')}. Gli tornano in mente nei momenti morti e gli danno un piccolo prurito; finirle gli darebbe un sollievo grande.`, fresco ? 3.5 : 2];
  }

  /* ---------- avversioni apprese (il cibo che ti ha fatto male) ---------- */
  // Basta una volta: se si sta male dopo aver mangiato qualcosa, quel cibo diventa disgustoso, anche se la colpa era d'altro.
  // L'avversione si estende alle cose simili e svanisce solo lentamente; con una fame tremenda però si supera.
  // Il mondo chiama mangiato(cibo) a ogni pasto e staMale() quando arriva un malessere.
  mangiato(cibo, ora = this.ora) { cibo = str(cibo, 40).toLowerCase(); if (!cibo) return; const P = this.m.pasti || (this.m.pasti = []); P.push({ cibo, t: ora }); if (P.length > 8) P.shift(); }
  attrattivaCibo(cibo, ora = this.ora) {
    const nome = cibo.toLowerCase();
    const gusto = this.m.gusti?.[nome]?.v || 0;
    const avversione = this.m.avversioni?.[nome] || 0;
    const ultimo = this.m.pasti?.at(-1);
    const intervallo = ora - ultimo?.t;
    const ripetizione = ultimo?.cibo === nome && intervallo >= 0
      ? Math.max(0, 1 - intervallo / (3 * 36e5)) : 0;
    return gusto * .25 - avversione - ripetizione;
  }
  staMale(ora = this.ora, forza = 6) {
    if (!Number.isFinite(forza) || forza <= 0) return;
    const A = this.m.avversioni || (this.m.avversioni = {}), sosp = (this.m.pasti || []).filter(p => p.t <= ora && ora - p.t < 8 * 36e5);
    if (!sosp.length) return;
    const ultimo = sosp.at(-1).cibo; // il più recente prende quasi tutta la colpa
    const considerati = new Set();
    for (let i = sosp.length - 1; i >= 0; i--) {
      const p = sosp[i];
      if (considerati.has(p.cibo)) continue;
      considerati.add(p.cibo);
      A[p.cibo] = Math.min(10, (A[p.cibo] || 0) + (p.cibo === ultimo ? forza : ora - p.t < 4 * 36e5 ? forza / 6 : 0));
    }
    this.ricorda(`Sono stato male dopo aver mangiato ${ultimo}. Solo a pensarci mi si chiude lo stomaco.`, 7, 'disgusto', this.luogoAttuale || '', ora);
  }
  disgusti(ora = this.ora) {
    const A = this.m.avversioni || {};
    const forti = Object.entries(A).filter(([, v]) => v >= 2).sort((a, b) => b[1] - a[1]);
    if (!forti.length) return ['', 0];
    const fame = this.s.corpo.fame < 15;
    return [`Il solo pensiero di mangiare ${forti.map(([k, v]) => `${k}${v >= 6 ? ' (lo disgusta profondamente, e diffida anche di cibi simili)' : ''}`).join(', ')} gli dà la nausea${fame ? ', ma ha così tanta fame che forse si costringerebbe' : ': lo evita anche se è a portata di mano, anche se forse non era colpa sua'}.`, fame ? 4 : 2.5];
  }

  /* ---------- viaggi nel tempo della mente: nostalgia e attesa ---------- */
  // Quando è giù, ha freddo o si sente solo, la mente torna da sola ai momenti belli: la nostalgia consola e punge insieme.
  // Pregustare qualcosa di bello per i giorni a venire tiene su, a volte più della cosa stessa.
  nostalgia(ora = this.ora) {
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
  parlaASe(d, ora = this.ora) {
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
  ricambia(chi, d, ora = this.ora) {
    if (!d.aiuto_ricevuto && !d.dono_fatto) return;
    const y = this._relazione(chi, true);
    if (!y) return;
    chi = y.chi;
    const X = this.m.scambi;
    if (!Object.hasOwn(X, chi)) this.m.scambi = { ...X, [chi]: { ricevuto: 0, dato: 0, ultimoRicevuto: '', ultimoDato: '' } };
    const x = this.m.scambi[chi], r = y.rapporto;
    if (d.aiuto_ricevuto) {
      x.ricevuto++; x.ultimoRicevuto = str(d.aiuto_ricevuto, 120);
      const calore = y.frattura ? .25 : .5 + r.fiducia / 10;
      if (d.fiducia == null && !y.frattura) r.fiducia = clamp(r.fiducia + .5, 0, 10);
      if (d.affetto == null) r.affetto = clamp(r.affetto + calore / 2, 0, 10);
      this.m.tensione = clamp(this.m.tensione - calore, 0, 10);
      this.s.corpo.compagnia = clamp(this.s.corpo.compagnia + 4 * calore);
      this.scossa('cortisolo', -5 * calore);
    }
    if (d.dono_fatto) { x.dato++; x.ultimoDato = str(d.dono_fatto, 120); if (x.ricevuto - x.dato >= 0) this.ricorda(`Ho fatto qualcosa per ${chi}: ${x.ultimoDato}. Mi ha fatto bene.`, 5, 'gratitudine', this.luogoAttuale || '', ora); }
    const tot = x.ricevuto + x.dato, eq = Math.abs(x.ricevuto - x.dato) <= 2;
    if (tot >= 6 && eq && tot % 3 === 0 && !y.frattura) r.fiducia = Math.min(10, r.fiducia + .5);
  }
  bilancio(chi) {
    chi = this._nomeCompagno(chi);
    if (!chi || !Object.hasOwn(this.m.scambi, chi)) return ['', 0];
    const x = this.m.scambi[chi];
    const saldo = x.ricevuto - x.dato;
    if (saldo >= 3) return [`Sente che ${chi} gli ha dato molto (l'ultima volta: ${x.ultimoRicevuto}) e di aver ricambiato poco: prova gratitudine e un filo di imbarazzo, ha voglia di fare qualcosa per ${chi}, di sdebitarsi, di fargli un dono.`, saldo >= 5 ? 4.5 : 3];
    if (saldo <= -3) return [`Ultimamente è sempre lui a dare (l'ultima volta: ${x.ultimoDato}) e ${chi} ricambia poco: un po' si sente dato per scontato, anche se non lo direbbe.`, 3];
    if (x.ricevuto + x.dato >= 6) return [`Con ${chi} c'è uno scambio alla pari, fatto di piccoli gesti reciproci: questo lo fa sentire meno solo.`, 1.5];
    return ['', 0];
  }

  /* ---------- attaccamento agli oggetti ---------- */
  // Le cose che usa nei momenti importanti, che ha fatto con le sue mani o che gli sono state date in momenti difficili
  // diventano care: le tiene vicino, a volte ci parla, non le cede volentieri e perderle fa male (effetto dotazione).
  affeziona(d, luogo = '', ora = this.ora) {
    const O = this.m.oggettiCari || (this.m.oggettiCari = {}), e = d.emozioni || {};
    const tocca = (nome, quanto, perche = '', nomignolo = '') => { nome = str(nome, 40).toLowerCase(); if (!nome) return; const o = O[nome] || (O[nome] = { affetto: 0, ricordo: '', nomignolo: '', t: ora }); o.affetto = Math.min(10, o.affetto + quanto); o.t = ora; if (perche) o.ricordo = str(perche, 140); if (nomignolo) o.nomignolo = str(nomignolo, 30); };
    if (d.oggetto_caro && d.oggetto_caro.oggetto) tocca(d.oggetto_caro.oggetto, 2, d.oggetto_caro.perche, d.oggetto_caro.nomignolo);
    if (d.creazione) tocca(d.creazione.split(/[,.]/)[0], 1.5, 'l’ho fatto con le mie mani');
    if (d.oggetto && !/bacch|noc|fung|pesc|acqua/i.test(d.oggetto)) { const pos = (e.gioia || 0) + (e.tenerezza || 0) + (e.speranza || 0) + (e.meraviglia || 0), neg = (e.paura || 0) + (e.solitudine || 0) + (e.tristezza || 0); tocca(d.oggetto, pos >= 6 || neg >= 8 ? 1 : .3); }
    for (const k in O) { if (ora - O[k].t > 7 * 864e5) O[k].affetto -= .5; if (O[k].affetto <= 0) delete O[k]; }
    const k = Object.keys(O); if (k.length > 12) { k.sort((a, b) => O[a].affetto - O[b].affetto); delete O[k[0]]; }
  }
  // Il mondo può chiamarla quando un oggetto viene perso, rotto o tolto.
  perdeOggetto(nome, ora = this.ora) {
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
  inspiegabile(txt, ora = this.ora) {
    txt = str(txt, 200); if (!txt) return; const M = this.m.misteri || (this.m.misteri = []);
    const ult = M.at(-1); if (ult && Math.abs(ora - ult.t) < 6e4) { ult.txt = str(ult.txt + ' ' + txt, 240); return; } // stesso evento
    M.push({ txt, ipotesi: '', t: ora }); if (M.length > 8) M.shift();
    this.m.presagi = Math.min(10, (this.m.presagi || 0) + 1.2);
  }
  interpreta(d, ora = this.ora) {
    const m = this.m, M = m.misteri || (m.misteri = []);
    if (d.spiegazione && d.spiegazione.ipotesi) {
      const k = String(d.spiegazione.mistero || '').toLowerCase().slice(0, 15), x = (k && M.find(z => z.txt.toLowerCase().includes(k))) || M.filter(z => !z.ipotesi).at(-1) || M.at(-1);
      if (x) x.ipotesi = str(d.spiegazione.ipotesi, 160);
      if (/qualcuno|qualcosa|spirit|dio|angel|magi|destino|segno|protegg|vegli|osserv/i.test(d.spiegazione.ipotesi)) m.presagi = Math.min(10, (m.presagi || 0) + .5);
    }
    if (d.rito) { const R = m.riti || (m.riti = []), g = R.find(z => z.txt.toLowerCase().slice(0, 18) === d.rito.toLowerCase().slice(0, 18)); if (g) { g.volte++; g.t = ora; } else { R.push({ txt: str(d.rito, 120), volte: 1, t: ora }); if (R.length > 5) R.shift(); } }
    m.presagi = Math.max(0, (m.presagi || 0) - .01); // senza nuove stranezze la sensazione si affievolisce
  }
  mistero(ora = this.ora) {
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
  ripromettiti(d, ora = this.ora) {
    const P = this.m.promemoria || (this.m.promemoria = []), simile = (a, b) => a.toLowerCase().slice(0, 20) === b.toLowerCase().slice(0, 20);
    if (d.promemoria && d.promemoria.cosa && !P.some(x => simile(x.cosa, d.promemoria.cosa))) { P.push({ cosa: str(d.promemoria.cosa, 140), quando: str(d.promemoria.quando || '', 80), t: ora }); if (P.length > 6) P.shift(); }
    if (d.promemoria_fatto) this.m.promemoria = P.filter(x => !simile(x.cosa, d.promemoria_fatto) && !String(d.promemoria_fatto).toLowerCase().includes(x.cosa.toLowerCase().slice(0, 15)));
    for (const x of this.m.promemoria.filter(x => ora - x.t > 2 * 864e5)) this.annota(`Si accorge all'improvviso di non aver mai fatto ciò che si era ripromesso: ${x.cosa}.`);
    this.m.promemoria = this.m.promemoria.filter(x => ora - x.t <= 2 * 864e5);
  }
  cosaDaFare(ora = this.ora, luogo = '', nomeLuogo = '') {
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
  sfoga(come, ora = this.ora) {
    const m = this.m, prima = m.tensione || 0; m.tensione = Math.max(0, prima - 5); m.ultimoSfogo = ora;
    if (m.frustrazione) { m.frustrazione.livello = this.livelloFrustrazione(ora) * .3; m.frustrazione.t = ora; }
    const e = this.s.emozioni; for (const k of ['rabbia', 'paura', 'tristezza', 'vergogna']) if (e[k]) e[k] = Math.max(0, e[k] - 2);
    this.s.corpo.energia = clamp(this.s.corpo.energia - 6);
    if (prima >= 5) this.ricorda(`Non ce l'ho più fatta e mi sono sfogato (${str(come, 120)}). Dopo mi sentivo svuotato, ma più leggero.`, 6, 'sollievo', this.luogoAttuale || '', ora);
  }
  somatizza(ora = this.ora) {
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
  materialeSogno(ora = this.ora) {
    const m = this.m, pe = this.s.pers || {}, giorno = (m.episodi || []).filter(e => ora - e.t < 864e5).sort((a, b) => b.imp - a.imp).slice(0, 5);
    const stress = this.negativita() + this.pesoPreoccupazioni() / 2 + (m.lutti || []).filter(x => ['stordimento', 'protesta', 'tristezza'].includes(this.faseLutto(x, ora))).length * 6;
    const ric = Object.entries(m.motivi || {}).filter(([, v]) => v >= 2).map(([k]) => k).slice(0, 3);
    return `Materiale per i sogni di stanotte: residui della giornata: ${giorno.map(e => e.txt.replace(/[.\s]+$/, '')).join(' / ') || 'pochi'}. Paure profonde: ${pe.paure || '—'}. Desideri: ${pe.desideri || '—'}.${(m.lutti || []).length ? ' Perdite: ' + m.lutti.map(x => x.txt).join(', ') + '.' : ''}${ric.length ? ` Immagini che tornano spesso nei suoi sogni: ${ric.join(', ')}.` : ''} ${stress >= 16 ? 'È molto provato: è probabile un incubo.' : stress <= 4 ? 'È sereno: il sogno può essere dolce o buffo.' : ''}`;
  }
  _sognoLocale(ciclo) {
    const m = this.m, s = this.s.sonno;
    let scena, altra, massimo = -Infinity;
    const stress = m.tensione + this.livelloAllerta() + this.pesoPreoccupazioni() * .5;
    for (const e of m.episodi) {
      const ore = (this.ora - e.t) / 36e5;
      if (ore < 0 || ore > 24 || e.origine === 'sogno' || /^Ho sognato/.test(e.txt)) continue;
      const paurosa = /paura|angoscia|tristezza|dolore/.test(e.emo);
      const punti = e.imp - ore / 8 + (paurosa ? Math.min(3, stress / 3) : 0)
        - (s.sognoInCorso?.fonte === e.txt ? 3 : 0);
      if (punti > massimo) {
        altra = scena || altra;
        scena = e;
        massimo = punti;
      } else if (!altra || e.t > altra.t) altra = e;
    }
    if (!scena) return;
    const luogo = scena.luogo || this.luogoAttuale;
    const incubo = stress > 10 || (stress > 5 && /paura|angoscia|dolore/.test(scena.emo));
    const simboli = incubo ? ['un corridoio senza fine','una porta bloccata','una scala che cede']
      : ['una finestra sul mare','una barca di carta','una scala fra le nuvole'];
    const simbolo = simboli[(ciclo + scena.imp) % simboli.length];
    const sfondo = luogo ? 'Mi ritrovo a ' + luogo : 'Sono in un posto che mi sembra familiare';
    const passaggio = altra?.luogo && altra.luogo !== luogo ? ' Il paesaggio cambia e sono a ' + altra.luogo + '.' : '';
    const ricordo = scena.txt.slice(0,120).replace(/[.!?]+$/, '');
    s.sognoInCorso = { fonte: scena.txt, t:this.ora, simbolo,
      racconto: sfondo + ' e vedo ' + simbolo + '. Riaffiora una scena. «' + ricordo + '».' + passaggio +
        (incubo ? ' Provo a chiamare ma la voce non esce.' : ' Per un istante riesco a volare.'),
      emozione: incubo ? 'paura' : /gioia|tenerezza|orgoglio/.test(scena.emo) ? 'serenità' : 'meraviglia',
      tipo: incubo ? 'incubo' : 'sogno' };
  }
  sogna(sg, ora = this.ora) {
    const s = this.s, m = this.m, o = typeof sg === 'string' ? { racconto: sg, ricorda: 'tutto' } : sg || {};
    const x = { txt: str(o.racconto || '', 360), tipo: str(o.tipo || 'sogno', 30), simbolo: str(o.simbolo || '', 40).toLowerCase(), emo: str(o.emozione || '', 60), ricorda: str(o.ricorda || 'frammenti', 20), t: ora };
    if (!x.txt) return;
    if (x.simbolo) { const M = m.motivi || (m.motivi = {}); M[x.simbolo] = (M[x.simbolo] || 0) + 1; const k = Object.keys(M); if (k.length > 20) { k.sort((a, b) => M[a] - M[b]); delete M[k[0]]; } if (M[x.simbolo] >= 2 && !/ricorr/.test(x.tipo)) x.tipo += ' (ricorrente)'; }
    const S = m.sogni || (m.sogni = []); S.push(x); if (S.length > 10) S.shift();
    s.sogno = /niente/i.test(x.ricorda) ? '' : /framm/i.test(x.ricorda) ? x.txt.split(/[.!?]/)[0] + '… (il resto è sfumato)' : x.txt;
    x.txt = s.sogno;
    if (!x.txt) x.simbolo = '';
    const incubo = /incub/i.test(x.tipo);
    if (incubo) { s.emozioni = Object.assign({}, s.emozioni, { paura: Math.max(s.emozioni.paura || 0, 5) }); if (m.umore) m.umore.valenza = Math.max(-5, m.umore.valenza - 1); }
    else if (/sere|gioi|dolc|pace|tenerez|felic/i.test(x.emo) && m.umore) m.umore.valenza = Math.min(5, m.umore.valenza + .5);
    if (s.sogno && (incubo || /ricorr/.test(x.tipo))) {
      const prima = m.episodi.at(-1);
      const motivo = (/ricorr/.test(x.tipo) ? 'di nuovo ' : '') + (x.simbolo || 'qualcosa');
      this.ricorda('Ho sognato ' + motivo + ' e continuo a pensarci.', incubo ? 6 : 4,
        incubo ? 'paura' : 'inquietudine', '', ora);
      if (prima !== m.episodi.at(-1)) m.episodi.at(-1).origine = 'sogno';
    }
  }
  sognoDaRaccontare(ora = this.ora) {
    const x = this.m.sogni.at(-1);
    if (!x?.txt || x.raccontato || ora < x.t || ora - x.t > 3 * 36e5) return null;
    return { frase: x.txt.split(/[.!?…]/)[0].slice(0,130), incubo: /incub/i.test(x.tipo) };
  }
  residuoSogno(ora = this.ora) {
    const x = (this.m.sogni || []).at(-1); if (!x || ora - x.t > 5 * 36e5) return ['', 0];
    const inc = /incub/i.test(x.tipo);
    return [`Si è svegliato da ${inc ? 'un incubo' : 'un sogno'}${/ricorr/.test(x.tipo) ? ' che torna spesso' : ''}${x.emo ? ` e gli è rimasta addosso ${x.emo}` : ''}${/niente/i.test(x.ricorda) ? ', anche se non ricorda nulla di cosa ha sognato' : ''}. Ci ripensa a tratti, cerca di capire cosa volesse dire.`, inc ? 6 : 3];
  }

  /* ---------- rapporti individuali ---------- */
  // Il mondo identifica una persona con un nome stabile. Si conserva la grafia del primo incontro.
  _nomeCompagno(chi) {
    const nome = typeof chi === 'string' ? str(chi.trim().replace(/\s+/g, ' '), 80) : '';
    return nome && (this._rapporti.get(nome.toLowerCase())?.chi || nome);
  }
  _relazione(chi, crea = false) {
    const m = this.m, nome = this._nomeCompagno(chi);
    if (!nome) return;
    let x = this._rapporti.get(nome.toLowerCase());
    if (!x && crea) {
      // I vecchi salvataggi avevano un solo legame anonimo. Lo eredita il primo nome incontrato.
      const prima = !m.relazioni.length;
      x = {
        chi: nome, legame: prima ? this.s.legame : '',
        rapporto: {
          fiducia: prima ? m.rapporto?.fiducia ?? 2 : 2,
          affetto: prima ? m.rapporto?.affetto ?? 1 : 1,
          storia: prima && Array.isArray(m.rapporto?.storia) ? m.rapporto.storia.slice(-12) : []
        },
        contatto: { ultimo: 0, inizio: 0, vicino: 0, ...(prima ? m.contatto : {}) },
        promesse: [], limite: '', frattura: 0
      };
      m.relazioni.push(x);
      this._rapporti.set(nome.toLowerCase(), x);
    }
    return x;
  }
  selezionaCompagno(chi) {
    const m = this.m, x = this._relazione(chi, true);
    // Riaggancia anche dopo un salvataggio JSON, che perde i riferimenti condivisi.
    this._comp = m.interlocutore = x?.chi || '';
    if (x || m.relazioni.length) {
      m.rapporto = x?.rapporto || { fiducia: 2, affetto: 1, storia: [] };
      m.contatto = x?.contatto || { ultimo: 0, inizio: 0, vicino: 0 };
      this.s.legame = x?.legame || '';
    }
    return this._comp;
  }
  _momento(r, testo) {
    const frase = str(testo, 180).trim();
    if (!frase || r.storia[r.storia.length - 1] === frase) return;
    r.storia.push(frase);
    if (r.storia.length > 12) r.storia.shift();
  }
  aggiornaRapporto(d, ora = this.ora) {
    const x = this._relazione(this._comp), r = this.m.rapporto;
    // Supporta anche il vecchio uso diretto di applicaDecisione senza prompt o nome.
    if (!x && this.m.relazioni.length) return;
    if (d.legame) {
      this.s.legame = str(d.legame, 160);
      if (x) x.legame = this.s.legame;
    }
    if (d.momento_compagno) this._momento(r, d.momento_compagno);
    for (const k of ['fiducia', 'affetto']) {
      const v = d[k];
      if ((typeof v === 'number' || (typeof v === 'string' && v.trim())) && Number.isFinite(+v))
        r[k] = clamp(+v, 0, 10);
    }
    if (x && d.promessa_a_compagno)
      this.interagisci(x.chi, { tipo: 'promessa', testo: d.promessa_a_compagno }, ora);
  }
  // Gli eventi arrivano dal mondo. L'interazione con una persona non cambia la selezione del dialogo.
  interagisci(chi, evento, ora = this.ora) {
    if (!this.cosciente || !Number.isFinite(ora)) return false;
    const tipo = evento?.tipo, nome = this._nomeCompagno(chi);
    if (!nome || !['sostegno', 'torto', 'scuse', 'riparazione', 'limite', 'promessa', 'mantenuta', 'infranta'].includes(tipo)) return false;
    const testo = typeof evento.testo === 'string' ? str(evento.testo.trim(), 140) : '';
    if (!testo && ['torto', 'promessa', 'riparazione'].includes(tipo)) return false;
    if (tipo === 'limite' && typeof evento.testo !== 'string') return false;
    const x = this._relazione(nome, ['sostegno', 'torto', 'promessa'].includes(tipo) || (tipo === 'limite' && !!testo));
    if (!x) return false;
    const r = x.rapporto;
    let frase, emozione;
    if (tipo === 'torto') {
      const d = { offesa: { chi: nome, cosa: testo } };
      this._reazione(d, ora);
      this.offendi(d, ora);
      this.scossa('cortisolo', 8);
      return true;
    }
    if (tipo === 'scuse') {
      if (!x.frattura || x.scuse) return false;
      this.offendi({ scuse_ricevute: nome }, ora);
      return true;
    }
    if (tipo === 'sostegno') {
      const d = { aiuto_ricevuto: testo || 'mi è stato vicino' };
      this._reazione(d, ora);
      this.ricambia(nome, d, ora);
      this.scossa('ossitocina', 12);
      frase = `Ho ricevuto sostegno da ${nome}${testo ? ' — ' + testo : ''}.`;
      emozione = 'gratitudine';
    } else if (tipo === 'riparazione') {
      if (!x.frattura) return false;
      // I fatti possono ricostruire parte della fiducia. Il perdono resta una scelta distinta.
      x.frattura--;
      r.fiducia = clamp(r.fiducia + (x.scuse ? 1.25 : .75), 0, 10);
      x.scuse = false;
      this.m.tensione = clamp(this.m.tensione - 1, 0, 10);
      frase = `${nome} ha cercato di rimediare — ${testo}.`;
      emozione = 'sollievo';
    } else if (tipo === 'limite') {
      if (x.limite === testo) return false;
      x.limite = testo;
      frase = testo ? `${nome} mi ha chiesto di rispettare questo limite — ${testo}.` : `${nome} ha ritirato il limite che mi aveva chiesto di rispettare.`;
    } else if (tipo === 'promessa') {
      if (x.promesse.includes(testo) || x.promesse.length >= 6) return false;
      x.promesse.push(testo);
      frase = `Ho promesso ${Umano.a(nome)} di ${testo}.`;
    } else {
      const indice = !testo && x.promesse.length === 1 ? 0 : x.promesse.indexOf(testo);
      if (indice < 0) return false;
      const [impegno] = x.promesse.splice(indice, 1);
      if (tipo === 'mantenuta') {
        frase = `Ho mantenuto la promessa fatta ${Umano.a(nome)} di ${impegno}.`;
        emozione = 'sollievo';
        this._reazione({ proposito_mantenuto: impegno }, ora);
        this.scossa('serotonina', 3);
      } else {
        frase = `Ho mancato alla promessa fatta ${Umano.a(nome)} di ${impegno}.`;
        const d = { contro_coscienza: frase };
        this._reazione(d, ora);
        this.coscienza(d, ora);
        this._momento(r, frase);
        return true;
      }
    }
    this._momento(r, frase);
    this.ricorda(frase, 6, emozione, this.luogoAttuale || '', ora);
    return true;
  }
  quadroSociale(w = {}, ora = this.ora) {
    const x = this._relazione(w.compagno), righe = [];
    if (x) {
      const r = x.rapporto;
      const fiducia = r.fiducia < 2 ? 'diffida' : r.fiducia < 5 ? 'è cauto' : r.fiducia < 8 ? 'si fida' : 'si fida profondamente';
      const affetto = r.affetto < 2 ? 'poco legato' : r.affetto < 5 ? 'affezionato' : r.affetto < 8 ? 'molto legato' : 'profondamente legato';
      const lontano = x.contatto.ultimo && ora - x.contatto.ultimo >= 2 * 864e5;
      const presenza = w.compagnoPresente === false ? (lontano ? ' (non si vedono da giorni)' : ' (assente)') : w.compagnoPresente ? ' (qui vicino)' : '';
      righe.push(`Con ${x.chi}${presenza} ${fiducia} e si sente ${affetto}. ${x.legame}`);
      if (r.storia.length) righe.push(`Tra loro ricorda soprattutto ${r.storia.slice(-4).join(' / ')}.`);
      if (x.frattura) righe.push('Fa ancora fatica a fidarsi. Per riavvicinarsi ha bisogno di gesti concreti.');
      if (x.limite) righe.push(`${x.chi} ha posto un limite da rispettare — ${x.limite}.`);
      if (x.promesse.length) righe.push(`Gli impegni presi con ${x.chi} attendono ancora un seguito — ${x.promesse.join(' / ')}.`);
      righe.push(this.menteAltrui(x.chi));
    }
    // Una promessa può tornare in mente anche in assenza della persona interessata.
    const altre = this.m.relazioni.filter(y => y !== x && y.promesse.length).slice(-2);
    for (const y of altre) righe.push(`Ricorda di aver promesso ${Umano.a(y.chi)} di ${y.promesse[0]}.`);
    return righe.join('\n');
  }

  /* ---------- attaccamento: vicinanza e distacco ---------- */
  // Ognuno vive i legami a modo suo: chi è sicuro sente la mancanza ma resta tranquillo; chi è ansioso teme
  // l'abbandono, si agita nelle assenze e al ritorno oscilla tra sollievo e rimprovero; chi è evitante minimizza
  // il bisogno degli altri e, dopo tanta vicinanza, sente il bisogno di spazio.
  stileAttaccamento() { const a = String((this.s.pers && this.s.pers.attaccamento) || '').toLowerCase(); return /ansi/.test(a) ? 'ansioso' : /evit/.test(a) ? 'evitante' : 'sicuro'; }
  _aggiornaCerchia(x) {
    const nomi = this.m.cerchia ??= [];
    const i = nomi.indexOf(x.chi);
    if (i >= 0) nomi.splice(i, 1);
    if (x.frattura || x.limite) return;
    nomi.unshift(x.chi);
    if (nomi.length > 6) {
      let debole = 0, minimo = Infinity;
      for (let j = 0; j < nomi.length; j++) {
        const relazione = this._relazione(nomi[j]);
        const valore = !relazione || relazione.frattura || relazione.limite ? -1 :
          relazione.rapporto.affetto + .5 * relazione.rapporto.fiducia;
        if (valore <= minimo) { debole = j; minimo = valore; }
      }
      nomi.splice(debole, 1);
    }
  }
  condividiTempo(chi, ora = this.ora) {
    const x = this._relazione(chi, true);
    if (!x || x.limite || x.frattura || !this.cosciente) return;
    x.contatto.invitoAccettato = ora;
  }
  contatta(insieme, minuti, ora = this.ora) {
    const x = this._relazione(this._comp), c = this.m.contatto;
    if (!insieme || !x || !this.cosciente || this.s.ritmo.dormiva) {
      c.vicino = Math.max(0, c.vicino - minuti * 1.5);
      return;
    }
    const inizio = ora - minuti * 6e4;
    const assenza = c.ultimo ? (inizio - c.ultimo) / 36e5 : 0;
    if (assenza >= 6 && x.rapporto.affetto >= 3)
      this.ricorda(`Ho rivisto ${x.chi} dopo ${assenza >= 48 ? 'giorni' : 'tante ore'}.`, 5, x.frattura ? 'incertezza' : this.stileAttaccamento() === 'ansioso' ? 'sollievo' : 'gioia', this.luogoAttuale || '', ora);
    if (!c.vicino || assenza > 0) c.inizio = inizio;
    c.vicino = Math.min(2000, (ora - c.inizio) / 6e4);
    c.ultimo = ora;
    if (c.invitoAccettato != null) {
      if (c.inizio > c.invitoAccettato || ora - c.invitoAccettato > 30 * 60000 || x.limite || x.frattura) {
        delete c.invitoAccettato;
      } else if (ora - c.invitoAccettato >= 5 * 60000) {
        delete c.invitoAccettato;
        if (c.ultimoIncontro == null || ora - c.ultimoIncontro >= 3 * 36e5) {
          const r = x.rapporto;
          r.affetto += (10 - r.affetto) * (.02 + .025 * this.s.temperamento.socialita);
          r.fiducia += (10 - r.fiducia) * .02;
          this._momento(r, 'Abbiamo scelto di passare del tempo insieme.');
          if (c.ultimoIncontro == null) this.ricorda('Ho passato un po’ di tempo con ' + x.chi + '.', 4, 'gioia', this.luogoAttuale, ora);
          c.ultimoIncontro = ora;
          this._aggiornaCerchia(x);
          this.scossa('ossitocina', 3);
        }
      }
    }
    // La vicinanza rassicura se ci si fida. Dopo un torto può invece tenere in tensione.
    const disagio = x.frattura ? Math.min(2, x.frattura) : this.stileAttaccamento() === 'evitante' && c.vicino > 240 ? .5 : 0;
    const sollievo = disagio ? 0 : Math.max(0, x.rapporto.fiducia - 3) / 5;
    this.m.tensione = clamp(this.m.tensione + (disagio - sollievo) * minuti / 60, 0, 10);
    if (disagio) this.s.corpo.compagnia = clamp(this.s.corpo.compagnia - 2 * minuti / 30);
  }
  legame_(ora = this.ora, compagnoPresente) {
    // In solitudine può mancare una persona conosciuta, mai un interlocutore inventato.
    const x = this._relazione(this._comp) || this.m.relazioni
      .filter(y => y.contatto.ultimo && ora - y.contatto.ultimo >= 3 * 36e5)
      .sort((a, b) => b.rapporto.affetto - a.rapporto.affetto)[0];
    if (!x || !x.contatto.ultimo) return ['', 0];
    const c = x.contatto, chi = x.chi, st = this.stileAttaccamento();
    const h = (ora - c.ultimo) / 36e5;
    const vicino = this._comp === chi && (compagnoPresente ?? h < .3);
    if (x.frattura && vicino) return [`Vicino a ${chi} gli torna in mente il torto subito e sente il bisogno di proteggersi.`, 4];
    if (x.rapporto.affetto < 3) return ['', 0];
    if (vicino) {
      if (h >= 6) return [`Rivedere ${chi} dopo ${h >= 48 ? 'giorni' : 'tante ore'} gli dà sollievo.`, 3];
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
  campoAttenzione(ora = this.ora) {
    const fm = this.m.faticaMentale, n = this.s.corpo;
    const urgenza = Math.min(n.fame, n.sete, n.energia, n.calore) < 15 || this.s.febbre > 50;
    const distrazioni = [fm >= 6, fm >= 8.5, this.vigilanza(ora) < 3, this.negativita() >= 20,
      this.livelloAllerta(ora) >= 5, this.dolorePercepito(ora) >= 6, urgenza];
    return Math.max(2, Math.round(5 * this.s.organi.cervello.lucidita) - distrazioni.filter(Boolean).length);
  }
  coscienza_(w = {}) {
    const ora = w.ora ?? this.ora, m = this.m, h = new Date(ora).getHours(), notte = h >= 21 || h < 6, neg = this.negativita();
    const fasi = (m.lutti || []).map(x => this.faseLutto(x, ora)), r = this.s.ritmo || {};
    const voci = [
      ['il legame', ...this.legame_(ora, w.compagnoPresente)],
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
      ['il rancore', ...this.risentimento(ora, w.compagnoPresente)],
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
      ['il dare e ricevere', ...this.bilancio(this._comp)],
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
  forzaVolonta(ora = this.ora) {
    const n = this.s.corpo, r = this.s.ritmo || {}, pe = this.s.pers, base = pe && !isNaN(+pe.autocontrollo) ? +pe.autocontrollo : 5;
    let f = base - (n.fame < 25 ? 1.5 : 0) - (n.energia < 25 ? 1.5 : 0) - Math.max(0, (r.debito || 0) - 4) * .2 - Math.max(0, (this.m.faticaMentale || 0) - 4) * .4 - this.negativita() / 12;
    const T = (this.m.tentazioni || []).filter(x => ora - x.t < 4 * 36e5 && !x.ceduto).length; f -= T * .6; // resistere di continuo logora
    return clamp(f, 0, 10);
  }
  tenta(txt, ceduto, ora = this.ora) {
    const T = this.m.tentazioni || (this.m.tentazioni = []); T.push({ txt: str(txt, 120), ceduto: !!ceduto, t: ora }); if (T.length > 10) T.shift();
    if (ceduto) { const p = (this.m.propositi || []).find(x => x.txt && txt && x.txt.toLowerCase().split(' ').some(w => w.length > 4 && txt.toLowerCase().includes(w))); if (p) p.infranti++; }
    else this.m.faticaMentale = clamp((this.m.faticaMentale || 0) + .6, 0, 10);
  }
  autocontrollo(ora = this.ora) {
    const f = this.forzaVolonta(ora), T = (this.m.tentazioni || []).slice(-6), ced = T.filter(x => x.ceduto).length, res = T.length - ced;
    const stato = f < 2.5 ? 'In questo momento ha pochissima forza di volontà: gli impulsi (mangiare tutto subito, mollare, rimandare, scattare) vincono facilmente.' : f < 4.5 ? 'La sua forza di volontà è un po’ fiacca: rimanda volentieri ciò che costa fatica e cede più facilmente agli impulsi.' : f > 7.5 ? 'Si sente padrone di sé: riesce a rinunciare a un piacere oggi per qualcosa di meglio domani.' : '';
    const storia = T.length >= 3 ? (ced >= 4 ? ` Di recente ha ceduto spesso (${[...new Set(T.filter(x => x.ceduto).map(x => x.txt))].slice(-3).join(', ')}): un po' si giustifica, un po' si sente debole.` : res >= 4 ? ' Di recente ha resistito spesso alle tentazioni e ne è fiero, anche se è stancante.' : '') : '';
    return stato + storia;
  }

  /* ---------- teoria della mente ---------- */
  // Si fa un'idea di cosa pensano e vogliono gli altri, attribuisce intenzioni (a volte sbagliando),
  // nota reticenze e stranezze e se le porta dietro finché non trovano una spiegazione.
  immagina(chi, d, ora = this.ora) {
    if (!d.idea_compagno && !d.sospetto && !d.sospetto_chiarito) return;
    chi = this._nomeCompagno(chi);
    if (!chi) return;
    const A = this.m.altri;
    if (!Object.hasOwn(A, chi)) this.m.altri = { ...A, [chi]: { idea: '', sospetti: [], t: ora } };
    const x = this.m.altri[chi];
    if (d.idea_compagno) x.idea = str(d.idea_compagno, 180);
    const simile = (a, b) => a.toLowerCase().slice(0, 20) === str(b, 20).toLowerCase();
    if (d.sospetto && !x.sospetti.some(z => simile(z, d.sospetto))) { x.sospetti.push(str(d.sospetto, 160)); if (x.sospetti.length > 4) x.sospetti.shift(); }
    if (d.sospetto_chiarito) x.sospetti = x.sospetti.filter(z => !simile(z, d.sospetto_chiarito));
    x.t = ora;
  }
  menteAltrui(chi) {
    chi = this._nomeCompagno(chi);
    if (!chi || !Object.hasOwn(this.m.altri, chi)) return '';
    const x = this.m.altri[chi];
    return [x.idea && `Pensa che ${chi} provi o voglia «${x.idea}», ma può sbagliarsi.`,
      x.sospetti.length && `Ha ancora dei dubbi su ${chi} — ${x.sospetti.join(' / ')}.`].filter(Boolean).join(' ');
  }

  /* ---------- flusso e tempo soggettivo ---------- */
  // Quando un'attività è alla sua portata ma lo impegna, ci si perde dentro: il tempo vola, fame e pensieri spariscono.
  // Quando si annoia, è triste o aspetta, il tempo non passa mai. Il conto dei giorni è suo, e può sbagliarlo.
  assorbi(abilita, livello, ora = this.ora) {
    const m = this.m, ok = livello >= 1.5 && livello <= 8.5 && (m.faticaMentale || 0) < 6.5 && this.negativita() < 16;
    if (ok) { m.flusso = { abilita: str(abilita, 40), t: ora }; m.noia = clamp((m.noia || 0) - 1, 0, 10); if (m.umore) m.umore.valenza = Math.min(5, m.umore.valenza + .3); }
  }
  scorriTempo(minuti, ora = this.ora, dorme = false) {
    const m = this.m;
    const inFlusso = m.flusso && ora - m.flusso.t < 3 * 36e5;
    const lento = m.noia >= 5 || this.negativita() >= 14;
    const fattore = dorme ? 1 : inFlusso ? .4 : lento ? 1.8 : 1;
    m.giorniPercepiti += minuti * fattore / 1440;
  }
  tempoSoggettivo(ora = this.ora) {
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
  perdi(txt, peso = 6, luogo = '', ora = this.ora) {
    txt = str(txt, 140); if (!txt) return; const L = this.m.lutti || (this.m.lutti = []);
    const g = L.find(x => x.txt.toLowerCase().slice(0, 20) === txt.toLowerCase().slice(0, 20)); if (g) { g.peso = Math.min(10, g.peso + 1); return; }
    L.push({ txt, peso: clamp(+peso || 6, 1, 10), t: ora, luogo }); if (L.length > 6) L.shift();
    this._senti('tristezza', +peso || 6);
    this.ricorda(`Ho perso ${txt}.`, Math.min(10, 5 + peso / 2), 'dolore', luogo, ora);
    if (luogo) this.sentiLuogo(luogo, -1.5, 0);
  }
  faseLutto(x, ora = this.ora) {
    const g = (ora - x.t) / 864e5 / Math.max(.3, x.peso / 4); // le perdite grandi durano di più
    return g < .15 ? 'stordimento' : g < 1 ? 'protesta' : g < 3.5 ? 'tristezza' : g < 10 ? 'accettazione' : '';
  }
  lutto(ora = this.ora, luogo = '') {
    const L = this.m.lutti || []; this.m.lutti = L.filter(x => this.faseLutto(x, ora));
    const F = { stordimento: 'non riesce ancora a crederci, si sente intorpidito, a tratti fa come se non fosse successo', protesta: 'oscilla tra rabbia, il bisogno di cercare ancora, i «se solo avessi...» e i patti con sé stesso', tristezza: 'sente adesso tutto il vuoto: malinconia, poca voglia di fare, momenti in cui crolla all’improvviso', accettazione: 'il dolore si è fatto ricordo: ci pensa con una tristezza più quieta, a volte con gratitudine' };
    return this.m.lutti.map(x => `Ha perso ${x.txt}: ${F[this.faseLutto(x, ora)]}.${luogo && x.luogo === luogo ? ' Questo posto glielo ricorda e riapre la ferita.' : ''}`).join(' ');
  }

  /* ---------- valori, propositi e senso di colpa ---------- */
  // Ha cose che per lui contano e fa promesse a sé stesso. Tradirle lascia un senso di colpa che pesa,
  // finché non rimedia, non si giustifica o il tempo non lo stempera; mantenerle gli dà rispetto di sé.
  coscienza(d, ora = this.ora) {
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
  confrontaAspettativa(d, ora = this.ora) {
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
  scherza(txt, ora = this.ora) {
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
  // Gli eventi hanno un effetto anche quando la risposta non suggerisce
  // intensità. Un'emozione riferita dal personaggio può coesistere con altre.
  _reazione(d, ora) {
    const s = this.s, m = this.m, t = s.temperamento;
    const intensita = .75 + .5 * t.sensibilita;
    if (d.offesa?.cosa) this._senti('rabbia', 4.5 * intensita);
    if (d.figuraccia || d.bugia_scoperta || d.contro_coscienza) this._senti('vergogna', 4 * intensita);
    if (d.stupore) this._senti('meraviglia', 5 * intensita);
    if (d.aiuto_ricevuto) this._senti('tenerezza', 3 + t.socialita * 2);
    if (d.piacere || d.gioco || d.completato || d.proposito_mantenuto) this._senti('gioia', 3.5 * intensita);
    if (d.ostacolo && this.livelloFrustrazione(ora) > 3) this._senti('rabbia', 3 * intensita);
    const u = m.umore;
    for (const k of ['valenza', 'attivazione']) {
      const v = d.umore?.[k];
      if (Number.isFinite(v)) {
        const obiettivo = k === 'valenza' ? clamp(v, -5, 5) : clamp(v, 0, 10);
        u[k] += (obiettivo - u[k]) * (k === 'valenza' ? .2 : .4);
      }
    }
    if (!d.emozione && this.emozioneDominante() !== 'neutro') s.emo = this.emozioneDominante();
    const tipo = d.regolazione;
    if (!['trattiene', 'rivaluta', 'accetta'].includes(tipo)) return;
    const k = this.emozioneDominante();
    if (!Umano.NEGATIVE.includes(k)) return;
    // Trattenersi modifica soprattutto l'espressione. Cambiare lettura
    // dell'evento è più impegnativo con poca lucidità.
    m.regolazione = { tipo, emozione: k, t: ora };
    if (tipo === 'trattiene') {
      m.tensione = clamp(m.tensione + .7, 0, 10);
      m.faticaMentale = clamp(m.faticaMentale + .3, 0, 10);
    } else if (tipo === 'rivaluta') {
      s.emozioni[k] *= .9 - .25 * (1 - m.faticaMentale / 10);
      m.faticaMentale = clamp(m.faticaMentale + .5, 0, 10);
    } else {
      m.tensione = clamp(m.tensione - .8, 0, 10);
      this.scossa('cortisolo', -3);
    }
  }

  // Bisogni simultanei, con intensità confrontabili. Le parole che li
  // descrivono sono separate dagli indici usati per ricordare gli esiti.
  bisogni() {
    const { corpo: n, fisiologia: f, temperamento: t, ritmo } = this.s;
    const m = this.m;
    const b = {
      bere: (55 - n.sete - f.acqua * .4) / 5 + this.s.organi.ipotalamo.sete,
      mangiare: (52 - n.fame - f.stomaco * .6) / 5 + this.s.organi.stomaco.grelina * 1.5
        - this.s.organi.tenue.cck + 3 * this.s.organi.ipotalamo.deficit,
      scaldarsi: (46 - n.calore) / 4,
      rinfrescarsi: (n.calore - 65) / 3,
      appartarsi: (Math.max(f.vescica, f.intestino) - 48) / 5,
      respirare: f.affanno / 9,
      riposare: Math.max((52 - n.energia) / 5, ritmo.debito * .8, m.faticaMentale * .75),
      proteggersi: Math.max(this.livelloAllerta(), this.dolorePercepito(), (52 - n.salute) / 5),
      compagnia: (48 - n.compagnia) / 5 * (.6 + .8 * t.socialita),
      esplorare: m.noia * (.5 + .55 * t.esplorazione) + (this.s.emozioni.curiosita || 0) * .35,
      proseguire: m.obiettivo ? 2 + t.perseveranza * 4 + (m.flusso && this.ora - m.flusso.t < 36e5 ? 2 : 0) : 0
    };
    for (const k in b) b[k] = clamp(b[k], 0, 10);
    return b;
  }

  _aggiornaMotivazioni(d, ora) {
    const m = this.m, prima = m.sceltaInCorso, adesso = this.bisogni();
    if (prima && ora > prima.t && ora - prima.t <= 12 * 36e5) {
      // È un'associazione soggettiva. Può anche attribuire a un'azione il
      // sollievo che dipendeva dal posto o dal semplice passare del tempo.
      for (const [bisogno, peso] of Object.entries(prima.bisogni)) {
        if (peso < 4 || bisogno === 'proseguire') continue;
        const i = m.esitiBisogni.findIndex(x => x.azione === prima.azione && x.bisogno === bisogno);
        const x = i < 0 ? { azione: prima.azione, bisogno, sollievo: 0, volte: 0 } : m.esitiBisogni.splice(i, 1)[0];
        x.sollievo += (peso - adesso[bisogno] - x.sollievo) / Math.min(5, ++x.volte);
        m.esitiBisogni.push(x);
      }
      m.esitiBisogni = m.esitiBisogni.slice(-48);
    }
    m.sceltaInCorso = d.azione ? { azione: str(d.azione, 80), bisogni: adesso, t: ora } : null;
  }

  priorita(w = {}) {
    const b = this.bisogni(), m = this.m;
    const spinte = Object.keys(b).filter(k => b[k] >= 4).sort((a, c) => b[c] - b[a]);
    if (!spinte.length) return '';
    const frasi = {
      bere: 'bere', mangiare: 'mangiare', scaldarsi: 'trovare calore', rinfrescarsi: 'rinfrescarsi',
      appartarsi: 'appartarsi per i suoi bisogni', respirare: 'riprendere fiato', riposare: 'riposare',
      proteggersi: 'mettersi al sicuro e prendersi cura del corpo', compagnia: 'sentire qualcuno vicino',
      esplorare: 'cambiare qualcosa o esplorare', proseguire: 'continuare a ' + m.obiettivo
    };
    const [prima, altra] = spinte;
    const conflitto = altra && b[prima] - b[altra] < 2;
    const appresa = m.esitiBisogni.filter(x => x.bisogno === prima && x.volte >= 2 && x.sollievo >= 1.5 &&
      Object.hasOwn(w.azioni || {}, x.azione)).sort((a, c) => c.sollievo - a.sollievo)[0];
    let testo = (b[prima] >= 8 ? 'Sente un bisogno urgente di ' : 'Gli viene voglia di ') + frasi[prima] + '.';
    if (conflitto) testo += ' Allo stesso tempo vorrebbe ' + frasi[altra] + '.';
    if (appresa) testo += ' In passato in momenti simili lo ha aiutato ' + w.azioni[appresa.azione] + '.';
    return testo;
  }

  // Le emozioni negative non spariscono di colpo: sfumano col tempo (inerzia emotiva).
  // Ciò che in passato lo ha calmato diventa il suo modo di consolarsi; ciò che lo ha peggiorato lo evita,
  // anche se a volte ricade in strategie che non funzionano.
  static NEGATIVE = ['paura', 'tristezza', 'rabbia', 'solitudine', 'vergogna'];
  _senti(nome, intensita) {
    if (!this.cosciente || !Number.isFinite(intensita) || intensita <= 0) return;
    const e = this.s.emozioni;
    e[nome] = clamp(Math.max(e[nome] || 0, intensita), 0, 10);
    if (e[nome] >= 5 && this.emozioneDominante() === nome) this.s.emo = nome;
  }
  inerziaEmotiva(nuove, ora = this.ora) {
    // Il tempo smorza già le emozioni in vivi. Una nuova valutazione può
    // ridurre un'emozione senza azzerare subito ciò che si provava.
    const e = { ...this.s.emozioni };
    for (const [k, v] of Object.entries(nuove)) {
      if (!Number.isFinite(+v) || !Object.hasOwn(Umano.CORPO_EMO, k)) continue;
      const prima = e[k] || 0;
      e[k] = clamp(Math.max(+v, prima * (Umano.NEGATIVE.includes(k) ? .8 : .55)), 0, 10);
      if (e[k] < .1) delete e[k];
    }
    return e;
  }

  _evolviEmozioni(dt, dorme, amb) {
    const { corpo: n, emozioni: e, temperamento: t } = this.s;
    const m = this.m, c = this.chim(), u = m.umore;
    const prima = this.emozioneDominante();
    const disagio = clamp((30 - Math.min(n.fame, n.sete, n.calore, 110 - n.calore, n.energia)) / 30, 0, 1);
    const accanto = amb.compagnia && m.rapporto.fiducia >= 5;
    const bersagli = dorme ? {} : {
      paura: this.livelloAllerta() * (.35 + t.sensibilita * .4),
      solitudine: clamp((38 - n.compagnia) / 5, 0, 8) * (.4 + t.socialita * .8),
      rabbia: this.livelloFrustrazione() * (.35 + .35 * disagio),
      tristezza: (m.lutti || []).reduce((v, x) => Math.max(v, x.peso * .65 * Math.exp(-(this.ora - x.t) / (3 * 864e5))), 0),
      curiosita: t.esplorazione * (1 - disagio) * m.noia * .55
    };
    const calma = (1 + m.resilienza.valore * .04 + (accanto ? .2 : 0)) * (dorme ? 1.8 : 1);
    // Aggiorna solo le emozioni in corso e gli stimoli che possono emergere.
    // Le voci già presenti mantengono l'ordine in caso di pari intensità.
    for (const k in bersagli) if (bersagli[k] > .1 && !Object.hasOwn(e, k)) e[k] = 0;
    for (const k in e) {
      const attuale = e[k] || 0, verso = bersagli[k] || 0;
      const minuti = verso > attuale ? 25 : k === 'tristezza' || k === 'solitudine' ? 140 : k === 'meraviglia' ? 15 : 65;
      const v = attuale + (verso - attuale) * (1 - Math.exp(-dt * (verso > attuale ? 1 : calma) / minuti));
      if (v >= .1 || verso > .1) e[k] = clamp(v, 0, 10);
      else delete e[k];
    }
    const piacevole = (e.gioia || 0) + (e.tenerezza || 0) + (e.speranza || 0);
    const penoso = Umano.NEGATIVE.reduce((somma, k) => somma + (e[k] || 0), 0);
    const valenza = clamp((piacevole - penoso) * .28 + (c.serotonina - 50) / 20 - disagio * 2 - this.dolorePercepito() * .15, -5, 5);
    const attivazione = dorme ? 1 : clamp(2 + n.energia / 30 + (c.adrenalina - 12) / 15 + (e.curiosita || 0) / 5 - (e.tristezza || 0) / 4, 0, 10);
    u.valenza += (valenza - u.valenza) * (1 - Math.exp(-dt / 150));
    u.attivazione += (attivazione - u.attivazione) * (1 - Math.exp(-dt / 25));
    const dopo = this.emozioneDominante();
    if (dopo !== prima || (dopo === 'neutro' && this.ora - (m.ultimoStato?.t ?? m.inizio) > 90 * 60000)) {
      this.s.emo = dopo === 'neutro' ? (u.valenza < -1 ? 'giù di morale' : u.valenza > 1 ? 'sereno' : 'neutro') : dopo;
    }
  }

  espressione() {
    const k = this.emozioneDominante();
    const segni = {
      gioia: 'gli si aprono gli occhi e sorride', rabbia: 'serra la mascella',
      paura: 'si irrigidisce e si guarda attorno', tristezza: 'abbassa lo sguardo e le spalle',
      vergogna: 'distoglie lo sguardo', curiosita: 'si sporge per vedere meglio',
      tenerezza: 'il viso si distende', meraviglia: 'si ferma a bocca socchiusa'
    };
    if (this.s.ritmo.dormiva) return 'dorme';
    const trattiene = this.m.regolazione.tipo === 'trattiene' && this.ora - this.m.regolazione.t < 20 * 60000;
    return this.s.emozioni[k] >= (trattiene ? 8 : 5) ? segni[k] || '' : '';
  }
  negativita(e = this.s.emozioni) { return Umano.NEGATIVE.reduce((a, k) => a + (e[k] || 0), 0) + Math.max(0, -(this.m.umore ? this.m.umore.valenza : 0)) * 2; }
  imparaConforto(azione, luogo = '', ora = this.ora) {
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
  // Cicli approssimativi. Il mondo dice quando dorme davvero, gli stimoli
  // esterni e il corpo determinano quanto di quel tempo lo ristora.
  valutaRisveglio() {
    const { sonno: s, fisiologia: f, corpo } = this.s;
    if (Math.max(f.vescica,f.intestino) >= (s.fase === 'profondo' ? 95 : 89))
      s.causa = f.vescica >= f.intestino ? 'la vescica piena' : 'lo stimolo intestinale';
    else if (corpo.sete < 20 && f.acqua < 5) s.causa = 'la sete';
    return s.causa;
  }
  _sonno(dt, dorme, amb) {
    const s = this.s.sonno;
    if (!dorme) {
      if (s.durata) {
        const fine = this.ora - dt * 60000;
        const sogno = s.sognoInCorso;
        if (sogno && this.cosciente && !(this.m.sogni.at(-1)?.t >= sogno.t)) {
          const ricorda = s.fase === 'REM' ? 'tutto' : fine - sogno.t < 45 * 60000 ? 'frammenti' : 'niente';
          this.sogna({ ...sogno, ricorda }, fine);
        }
        delete s.sognoInCorso;
        s.ultimaNotte = { durata: s.durata, riposo: s.riposo, fase: s.fase, fine,
          profondo: s.profondo, rem: s.rem, causa: s.causa };
        if (s.causa && this.cosciente) {
          s.risvegli.push({ ora: fine, causa: s.causa, fase: s.fase });
          s.risvegli = s.risvegli.filter(x => fine - x.ora < 864e5).slice(-12);
          this.annota('Si è svegliato per ' + s.causa + '.');
        }
        s.causa = '';
        s.disturbo = s.profondo = s.rem = 0;
        s.durata = s.riposo = s.qualita = 0;
      }
      s.fase = this.cosciente ? 'veglia' : 'incoscienza';
      return 0;
    }
    const inizio = this.ora - dt * 60000;
    if (!s.periodo || inizio - s.periodo.fine > 45 * 60000) {
      s.periodo = { inizio, fine:inizio, minuti:0, veglia:0, riposo:0, profondo:0, rem:0 };
    }
    const periodo = s.periodo;
    periodo.veglia += Math.max(0, inizio - periodo.fine) / 60000;
    periodo.minuti += dt;
    periodo.fine = this.ora;
    s.durata += dt;
    const ciclo = Math.floor(s.durata / 90), minuto = s.durata % 90;
    const profondo = minuto >= 15 && minuto < Math.max(15, 52 - ciclo * 9);
    const rem = minuto >= Math.max(55, 78 - ciclo * 6);
    if (rem && s.fase !== 'REM') this._sognoLocale(ciclo);
    s.fase = profondo ? 'profondo' : rem ? 'REM' : 'leggero';
    if (profondo) s.profondo += dt;
    if (rem) s.rem += dt;
    const rumore = Number.isFinite(amb.rumore) ? clamp(amb.rumore, 0, 1) : 0;
    const f = this.s.fisiologia;
    const stimolo = Math.max(0, f.vescica - 85, f.intestino - 85);
    const luce = Number.isFinite(amb.luce) ? clamp(amb.luce, 0, 1) : 0;
    const bagliore = Math.max(0, luce - .7) * this.s.sensibilita.vista;
    const suono = Math.max(0, rumore - .45) * this.s.sensibilita.udito;
    const stimolazione = (suono + bagliore) * (.8 + .4 * this.s.temperamento.sensibilita);
    s.disturbo += (stimolazione - s.disturbo) * (1 - Math.exp(-dt / 6));
    const soglia = (profondo ? .58 : rem ? .44 : .25) + Math.min(.12, this.s.ritmo.debito * .012);
    const ultimo = s.risvegli.at(-1);
    const adattato = ultimo && this.ora - ultimo.ora < 45 * 60000;
    s.causa = s.disturbo > soglia && !adattato ? (suono >= bagliore ? 'il rumore' : 'la luce intensa') : '';
    this.valutaRisveglio();
    const disagio = this.agitazioneNotturna(this.ora) * .045 + this.s.febbre / 300 + rumore * .45 + stimolo / 100 + bagliore * .6;
    const qualita = clamp(1 - disagio, .15, 1);
    periodo.riposo += dt * qualita;
    if (profondo) periodo.profondo += dt;
    if (rem) periodo.rem += dt;
    s.riposo += dt * qualita;
    s.qualita = s.riposo / s.durata;
    if (profondo) {
      const quota = 1 - Math.exp(-dt * qualita / 45);
      for (const x of this.m.nozioni) {
        if (x.daFissare < .001 || this.ora - x.t > 864e5) continue;
        const fissato = quota * x.daFissare;
        x.ore = Math.min(720, x.ore * (1 + fissato));
        x.daFissare -= fissato;
      }
    }
    if (profondo || rem) {
      for (const [k, p] of Object.entries(this.m.pratica || {})) {
        if (!p.daFissare || this.ora - p.t > 864e5) continue;
        const incremento = p.daFissare * (1 - Math.exp(-dt * qualita / 65));
        this.m.abilita[k] = clamp(this.m.abilita[k] + incremento, 0, 10);
        p.picco = Math.max(p.picco, this.m.abilita[k]);
        p.daFissare -= incremento;
      }
    }
    return qualita;
  }
  orologio(minuti, dorme, qualita = this.s.sonno.qualita) {
    const r = this.s.ritmo, h = minuti / 60;
    const c = this.s.organi.cervello;
    if (dorme) c.pressioneSonno *= Math.exp(-h * qualita / 4);
    else c.pressioneSonno += (1 - c.pressioneSonno) * (1 - Math.exp(-h / 16));
    if (dorme) {
      r.sveglio = 0;
      r.debito = Math.max(0, r.debito - h * qualita);
      r.dormiva = true;
      return;
    }
    if (r.dormiva) {
      const notte = this.s.sonno.ultimaNotte;
      r.inerzia = notte?.fase === 'profondo' ? 1 : notte?.durata < 20 ? .15 : .6;
      r.dormiva = false;
    }
    r.sveglio += minuti;
    r.debito = Math.min(30, r.debito + h * .5);
    r.inerzia = Math.max(0, r.inerzia - minuti / 40);
  }
  vigilanza(ora = this.ora) {
    const r = this.s.ritmo, d = new Date(ora), t = d.getHours() + d.getMinutes() / 60 - 2 * (r.cronotipo || 0);
    const P = [[0, 3], [3, 1.5], [5, 1.5], [7, 4.5], [9, 6.8], [12, 7], [14, 5.6], [15.5, 6.2], [17, 7.4], [20, 6.6], [22, 5], [24, 3]]; // calo prima dell'alba e dopo pranzo
    const x = ((t % 24) + 24) % 24; let i = 0; while (P[i + 1][0] < x) i++;
    const circ = P[i][1] + (P[i + 1][1] - P[i][1]) * (x - P[i][0]) / (P[i + 1][0] - P[i][0]);
    const pressione = Math.max(0, this.s.organi.cervello.pressioneSonno - .5);
    return clamp(circ - Math.max(0, r.debito - 2) * .35 - r.inerzia * 3.5 - pressione * 2
      - Math.max(0, r.sveglio / 60 - 16) * .4, 0, 10);
  }
  statoVeglia(ora = this.ora) {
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
  convinci(txt, quanto = 1, ora = this.ora) {
    txt = str(txt, 200).trim();
    const s = this.s, F = this.m.forzaCredenze, k = Umano.chiaveMemoria(txt);
    if (!k || !Number.isFinite(+quanto) || !+quanto) return;
    const nota = s.credenze.find(c => Umano.chiaveMemoria(c) === k);
    if (!nota && quanto < 0) return;
    const chiave = nota || txt;
    let f = nota ? (Number.isFinite(F[nota]) ? F[nota] : 3) : 0;
    if (quanto > 0) {
      f = Math.min(10, f + +quanto);
      if (!nota) s.credenze = s.credenze.concat(chiave).slice(-12);
    } else {
      f += quanto * 2 / (1 + f / 3); // più è radicata, meno una smentita la scalfisce
      if (f <= .5) {
        s.credenze = s.credenze.filter(c => c !== nota);
        this.ricorda(`Ho dovuto rimettere in dubbio «${nota}».`, 6, 'sorpresa', this.luogoAttuale || '', ora);
      }
    }
    this.m.forzaCredenze = Object.fromEntries(s.credenze.map(c =>
      [c, c === chiave ? Math.round(f * 10) / 10 : Number.isFinite(F[c]) ? F[c] : 3]));
  }
  riordinaCredenze(testi) {
    if (!Array.isArray(testi)) return;
    const chiave = Umano.chiaveMemoria;
    const originali = new Map(this.credenzeConForza().map((txt, i) => [chiave(txt), this.s.credenze[i]]));
    const vecchie = new Map(Object.entries(this.m.forzaCredenze).map(([k, f]) => [chiave(k), f]));
    const nuove = new Map();
    for (const testo of testi) {
      if (!chiave(testo)) continue;
      const txt = originali.get(chiave(testo)) || str(testo.trim(), 200);
      nuove.set(chiave(txt), txt);
      if (nuove.size === 10) break;
    }
    this.s.credenze = [...nuove.values()];
    this.m.forzaCredenze = Object.fromEntries([...nuove].map(([k, c]) => [c, vecchie.get(k) ?? 2]));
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
  preoccupa(txt, peso = 5, ora = this.ora) {
    const p = this.m.preoccupazioni || (this.m.preoccupazioni = []); txt = str(txt, 180); if (!txt) return;
    const g = p.find(x => x.txt === txt); if (g) { g.peso = clamp(g.peso + 1.5, 0, 10); g.t = ora; return; }
    p.push({ txt, peso: clamp(+peso || 5, 1, 10), t: ora }); if (p.length > 8) { p.sort((a, b) => b.peso - a.peso); p.length = 8; }
  }
  pesoPreoccupazioni() { return (this.m.preoccupazioni || []).reduce((a, x) => a + x.peso, 0); }
  ruminazione(ora = this.ora, fermo = false) {
    const p = (this.m.preoccupazioni || []).filter(x => x.peso >= 2); if (!p.length) return '';
    const h = new Date(ora).getHours(), notte = h >= 21 || h < 6, giu = (this.m.umore ? this.m.umore.valenza : 0) <= -2;
    const top = p.sort((a, b) => b.peso - a.peso).slice(0, notte || giu || fermo ? 3 : 1);
    return `Pensieri che continuano a tornargli in testa, anche se non vorrebbe: ${top.map(x => `«${x.txt}»`).join(', ')}.${notte || giu ? ' In questo momento lo assillano: è difficile pensare ad altro, e potrebbero tenerlo sveglio.' : ' Ogni tanto lo distraggono.'} Affrontarli, parlarne con qualcuno o distrarsi davvero li alleggerisce.`;
  }
  alleggerisci(ora = this.ora, risolte = []) {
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
  affaticaMente(d, routine = false) {
    const e = d.emozioni || {}, stress = ((e.paura || 0) + (e.rabbia || 0) + (e.tristezza || 0) + (e.vergogna || 0)) / 40, n = this.s.corpo;
    const corpo = (n.fame < 25 ? .15 : 0) + (n.energia < 25 ? .2 : 0) + (this.s.febbre > 40 ? .2 : 0);
    const f = (this.m.faticaMentale || 0) + (routine ? .04 : .3) + stress + corpo;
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
    return `Inventa l'indole di un essere umano adulto credibile e sfaccettato, con pregi, difetti e contraddizioni, che ${contesto}. Non sempre coraggioso o saggio: varia davvero. Rispondi SOLO con JSON in italiano: {"ritratto":"2 frasi sul suo temperamento","tratti":["4-5 tratti brevi"],"paure":"breve","desideri":"breve","parlare":"come si esprime","abitudini":"due o tre piccoli gesti o manie","gesti_nervosi":"uno o due gesti involontari che fa quando è teso o a disagio (es. si tormenta le unghie, si gratta la nuca, tamburella)","valori":["2-3 cose che per lui contano davvero, anche senza saperlo"],"umorismo":"il suo senso dell’umorismo: stile e quando gli viene (può anche essere scarso)","attaccamento":"come vive i legami: sicuro, ansioso o evitante","autocontrollo":"un numero da 0 (impulsivo) a 10 (molto disciplinato)","temperamento":{"sensibilita":"0-1, quanto intensamente reagisce","socialita":"0-1, quanto cerca gli altri","esplorazione":"0-1, quanto cerca novità","perseveranza":"0-1, quanto insiste davanti alle difficoltà"},"cronotipo":"un numero da -1 (mattiniero) a 1 (nottambulo)"}`;
  }
  impostaPersonalita(p) {
    this.s.pers = p;
    if (Array.isArray(p?.valori)) this.m.valori = p.valori.map(v => ({ txt: str(v, 80), forza: 5 })).slice(0, 4);
    this.s.ritmo.cronotipo = Number.isFinite(+p?.cronotipo) ? clamp(+p.cronotipo, -1, 1) : Math.random() * 2 - 1;
    for (const k of Object.keys(this.s.temperamento)) {
      if (Number.isFinite(+p?.temperamento?.[k])) this.s.temperamento[k] = clamp(+p.temperamento[k], 0, 1);
    }
  }

  // mondo: { ora, giorno, luogo, nomeLuogo, compagnoPresente (true se il compagno è lì con lui), sensazioni, luoghi:{chiave:nome}, azioni:{id:descrizione}, compagno:'lo scoiattolo', premessa }
  promptDecisione(w = {}) {
    if (!this.cosciente) return '';
    // Preparare o ritentare la richiesta non equivale a vivere la scena.
    const anteprima = new Umano(JSON.parse(JSON.stringify(this.s)));
    const ora = this._oraScena(w.ora);
    const scena = { ...w, ora, luogo: w.luogo ?? this.luogoAttuale };
    anteprima.s.ora = ora;
    anteprima.selezionaCompagno(scena.compagno);
    const percepiti = anteprima.rileva(w.stimoli, scena);
    anteprima._registraSensi(percepiti, ora);
    scena.sensazioni = [w.sensazioni, ...percepiti.map(x => x.senso + ' — ' + x.testo)].filter(Boolean).join('. ');
    const ctx = [scena.sensazioni, anteprima.sensazioniCorpo(), this.s.intenzione, ...this.s.recenti.slice(-2)].join(' ');
    const rich = anteprima.richiama(ctx, scena.luogo, ora, anteprima.campoAttenzione(ora), false);
    this._decisione = { luogo: scena.luogo, ora, compagno: scena.compagno ?? '', sensazioni: scena.sensazioni, rich, percepiti };
    return anteprima._descriviScena(scena, rich);
  }

  _oraScena(ora) {
    return Number.isFinite(ora) && Number.isFinite(new Date(ora).getTime()) ? Math.max(this.s.ora ?? -Infinity, ora) : this.ora;
  }

  _descriviScena(w, rich) {
    const s = this.s, m = this.m, pe = s.pers;
    const nomeL = k => w.luoghi?.[k] || k || 'un luogo sconosciuto';
    const campo = this.campoAttenzione(w.ora);
    return `Sei la mente di un essere umano adulto, vero, in carne e ossa. ${w.premessa || 'Si è svegliato in un luogo sconosciuto senza alcun ricordo: non sa chi è, come si chiama, da dove viene, né perché è lì.'} Sa parlare italiano e ha le capacità di base di un adulto, ma tutto ciò che sa di questo posto lo ha imparato qui. Per lui questa è la realtà. Non pensa mai, nemmeno per scherzo, di essere in un gioco, un sogno costruito o una simulazione, e non usa mai concetti simili.

Parti da ciò che percepisce e da quello che stava facendo. Una risposta abituale o un riflesso possono precedere le parole. Se è indeciso può cambiare idea, se nulla lo sollecita può semplicemente continuare. Lascia spazio al silenzio e alle emozioni contrastanti. Tieni distinti quello che mostra, quello che prova e ciò che sceglie di dire.
Descrivi un gesto possibile in queste condizioni. Non inventare ciò che gli altri pensano o faranno, risorse, né l’esito di un’azione appena scelta. Può formulare ipotesi e sbagliarsi.

La sua indole (lui non la conosce, ma agisce così): ${pe ? `${pe.ritratto} Tratti: ${(pe.tratti || []).join(', ')}. Paure: ${pe.paure}. Desideri: ${pe.desideri}. Modo di parlare: ${pe.parlare}. Piccole abitudini: ${pe.abitudini || '—'}.` : 'curioso e prudente.'}
${s.nome ? `Si fa chiamare ${s.nome}.` : 'Non ha un nome per sé; potrebbe sceglierne uno quando gli viene naturale.'}
${w.giorno && (this.m.giorniPercepiti || 0) < 1.5 ? `È il giorno ${w.giorno} da quando si è svegliato qui. ` : ''}${Umano.fascia(w.ora)}.
Dove si trova: ${w.nomeLuogo || nomeL(w.luogo)}. ${w.sensazioni || ''}
Il corpo: ${this.sensazioniCorpo()}.
${this.filoDelPensiero(w, w.ora)}
${this.priorita(w)}
${this.coscienza_(w)}
Stato d’animo: ${s.emo}. Emozioni di fondo (0-10): ${Object.entries(s.emozioni).map(([k, v]) => k + ' ' + Math.round(v)).join(', ') || 'nessuna intensa'}. Intenzione che aveva: ${s.intenzione || 'nessuna'}.
Chi crede di essere: ${s.identita || 'non lo sa'}. Ciò che crede: ${this.credenzeConForza().join(' / ') || 'ancora nulla'}.
Può essere influenzato da una prima impressione o faticare a ricredersi. Domande ancora aperte: ${s.domande.join(' / ') || 'nessuna'}.
${this.quadroSociale(w, w.ora)}
${s.sogno ? 'Ultimo sogno: ' + s.sogno : ''}
${w.inventario ? `Ha con sé: ${w.inventario}.` : ''}
--- LA SUA MENTE ---
Umore di fondo: valenza ${m.umore.valenza.toFixed(1)} (da -5 a +5), attivazione ${m.umore.attivazione.toFixed(1)}/10. L’umore cambia lentamente.
Obiettivo immediato: ${m.obiettivo || 'nessuno'}. Progetti: ${m.progetti.join(' / ') || 'nessuno, per ora sopravvive'}.
Cose imparate per esperienza: ${this.fattiAppresi().join(' / ') || 'quasi niente'}.
Abilità: ${Object.keys(m.abilita).map(a => `${a} ${this.livello(a)}`).join('; ') || 'nessuna messa alla prova'}.
Nomi che ha dato ai luoghi: ${Object.entries(m.luoghi).map(([k, v]) => `${nomeL(k)} = «${v}»`).join(', ') || 'nessuno'}.
Cosa prova per i luoghi, per ciò che vi ha vissuto: ${this.sentimentiLuoghi(nomeL).join(' / ') || 'nessun luogo gli dice ancora niente'}. Questi sentimenti influenzano dove va e come si sente quando ci arriva, a volte più della convenienza.
${this.modoDiParlare() ? 'Il suo modo di parlare, nato qui: ' + this.modoDiParlare() + '\n' : ''}Abitudini e routine che si sono formate senza che lui le abbia decise: ${this.abitudiniForti(nomeL).join(' / ') || 'nessuna ancora'}. Come chiunque, tende a ripeterle quasi in automatico e gli danno sicurezza; romperle gli dà un piccolo disagio, oppure un senso di libertà se è annoiato. A volte se ne accorge e ci riflette.
Cose che ha creato: ${m.creazioni.slice(-8).map(c => c.txt).join(' / ') || 'nessuna'}.
Come racconta a sé stesso la sua storia: ${m.storia || 'non ha ancora una storia'}.
Frammenti autobiografici: ${s.memoria.filter(t => !rich.some(x => x.txt === t)).slice(-campo).join(' / ') || 'nessuno'}
Ricordi che affiorano adesso: ${rich.length ? '\n' + rich.map(x => { const v = this.vividezza(x, w.ora); return `- (${x.emo}${v ? '; ' + v : ''}) ${x.txt}`; }).join('\n') + '\nI ricordi sbiaditi possono essere imprecisi: lui li completa senza accorgersene, come fanno tutti.' : 'nessuno'}
Ultime cose accadute e pensate: ${s.recenti.length ? '\n' + s.recenti.slice(-campo).map(x => '- ' + x).join('\n') : 'si è appena svegliato.'}

Luoghi raggiungibili: ${Object.entries(w.luoghi || {}).filter(([k]) => k !== w.luogo).map(([k, v]) => `${k} (${v})`).join(', ') || 'nessuno'}.
Cosa può fare ora: ${Object.entries(w.azioni || {}).map(([k, v]) => `${k} = ${v}`).join('; ')}.

Scegli una sola azione disponibile. Descrivi il prossimo tratto di tempo fino a quando qualcosa potrebbe cambiare, anche solo un minuto. Se deve spostarsi, indica una chiave fra i luoghi raggiungibili. Esprimi il pensiero spontaneo del personaggio in una frase. Può anche non pensare in parole.
Rispondi con un solo oggetto JSON in italiano. Usa sempre questi campi, con durata in minuti e intensità emotive da 0 a 10, indicando soltanto le emozioni presenti.
{"pensiero":"","scena":"ciò che si vede, in terza persona","azione":"chiave","durata":5,"parole":"","emozione":"","emozioni":{},"intenzione":""}
Emozioni possibili: ${Object.keys(Umano.CORPO_EMO).join(', ')}.
${this._campiFacoltativi(w)}`;
  }

  _campiFacoltativi(w) {
    const m = this.m, opzioni = [
      'Se rilevanti aggiungi pochi campi allo stesso oggetto. Ometti gli altri. I campi semplici sono testi brevi, quelli tra parentesi indicano le proprietà di un sotto-oggetto. Usa true o false per le opzioni sì/no.',
      'Azione e memoria: luogo, oggetto, nome (solo se lo sceglie), nome_luogo(luogo,nome), episodio(testo in prima persona,importanza 1-10), traccia_sensoriale, attenzione (dettaglio da ricordare per poco), riprende (filo sospeso esatto), fatto, fonte (osservazione, deduzione o nome della persona), fatto_smentito (testo esatto), credenza, credenza_confermata, credenza_smentita, domanda, indizio(domanda,cosa), risposta_trovata(domanda,risposta).',
      'Scelte: obiettivo, progetto, aspettativa, esito (meglio, come previsto o peggio rispetto alla scelta precedente, solo se è noto), scelta_difficile(scelto,scartato), ammette_errore, tentativo(cosa,esito,dipeso), problema, soluzione(problema,come), ostacolo, rischio(cosa,esito), inizia(cosa,stima_ore), completato, lasciato_a_meta, portato_a_termine, rimandato, fatto_finalmente, promemoria(cosa,quando), promemoria_fatto.',
      'Mondo interiore: umore(valenza da -5 a 5,attivazione da 0 a 10), regolazione (trattiene, rivaluta o accetta), capisce_cosa_prova, dialogo_interiore, gesto_nervoso, sfogo, scatto, battuta, canta, fantasia, preoccupazione, preoccupazione_sciolta, tentazione, ceduto, proposito, proposito_mantenuto, proposito_infranto, contro_coscienza, valore, da_senso, domanda_esistenziale, se_solo(cosa,tipo), poteva_andare_peggio, rimpianto_superato.',
      'Esperienza: spavento, paura_affrontata(cosa,esito), evitato, nuova_paura, perso, ritrovato, perdita, vicino_alla_fine, cosa_lasciare, gusto(cosa,giudizio), mangiato_per_consolarsi, messo_da_parte, cura_di_se, piacere, pregusta, gioco, stupore, creazione, oggetto_caro(oggetto,perche,nomignolo), parola_nuova(parola,significato), spiegazione(mistero,ipotesi), rito, festeggia, prima_impressione(chi,giudizio), su_qualcuno(chi,fatto), osservato(chi,cosa,esito), imitato(cosa,esito), sofferenza_altrui(chi,cosa), aiuta_chi_soffre, racconta, racconta_a.'
    ];
    if (w.compagno && w.compagnoPresente !== false) {
      opzioni.push(`Con ${w.compagno}: legame, momento_compagno, fiducia e affetto (numeri da 0 a 10 solo se cambiano), promessa_a_compagno (impegno preso da lui all’infinito), aiuto_ricevuto, dono_fatto, idea_compagno, sospetto, sospetto_chiarito, umore_altrui(chi,emozione), gelosia(verso,causa), rassicurato, figuraccia, consiglio_ricevuto(da,cosa,tono), consiglio_seguito, complimento, critica_ricevuta, bugia(a,cosa,perche), confessa, bugia_scoperta, offesa(chi,cosa), scuse_ricevute, perdono, rimugina_torto. Rispetta i limiti espressi e non attribuirgli intenzioni certe.`);
    } else if (m.offese.length) opzioni.push('Può ripensare ai torti passati con rimugina_torto o perdono, indicando il nome.');
    return opzioni.join('\n');
  }

  applicaDecisione(d, contesto = {}) {
    if (!this.cosciente || !d || typeof d !== 'object' || Array.isArray(d)) return null;
    const s = this.s, m = this.m, scena = this._decisione;
    this._decisione = null;
    const luogo = contesto.luogo ?? scena?.luogo ?? this.luogoAttuale;
    const ora = this._oraScena(contesto.ora ?? scena?.ora);
    s.ora = ora;
    const compagno = contesto.compagno !== undefined ? contesto.compagno : scena?.compagno;
    if (compagno !== undefined) this.selezionaCompagno(compagno);
    if (scena && scena.luogo === luogo) {
      this._registraSensi(scena.percepiti, ora);
      this.riconsolida(scena.rich, ora);
      this.abituazione(scena, ora);
    }
    this.orienta(this.luogoAttuale, luogo, d, ora);
    if (luogo) this.luogoAttuale = luogo;
    this.aggiornaRapporto(d, ora);
    if (d.nome && !s.nome) { s.nome = str(d.nome, 30); this.ricorda(`Ho deciso di chiamarmi ${s.nome}.`, 8, '', luogo, ora); }
    if (d.pensiero) this.annota('Pensava: ' + d.pensiero);
    if (d.deliberazione) this.annota('Aveva soppesato: ' + d.deliberazione);
    if (d.parole) this.annota(`Ha detto: "${d.parole}"`);
    if (d.emozione) s.emo = str(d.emozione, 60);
    if (d.intenzione) s.intenzione = str(d.intenzione, 160);
    if (d.sogno) s.sogno = str(d.sogno, 240);
    if (d.emozioni && typeof d.emozioni === 'object') s.emozioni = this.inerziaEmotiva(d.emozioni, ora);
    this._reazione(d, ora);
    this.notaEmozioni(d, ora);
    if (d.credenza) this.convinci(d.credenza, 2, ora);
    if (d.credenza_confermata) this.convinci(d.credenza_confermata, 1, ora);
    if (d.credenza_smentita) this.convinci(d.credenza_smentita, -1, ora);
    if (d.domanda) s.domande = s.domande.concat(str(d.domanda, 200)).slice(-8);
    if (d.episodio && d.episodio.testo) this.ricorda(d.episodio.testo, d.episodio.importanza, d.emozione, luogo, ora);
    if (d.traccia_sensoriale && d.episodio && d.episodio.testo && +d.episodio.importanza >= 5) this.imprimi(d.traccia_sensoriale, d.episodio.testo, d.emozione, d.episodio.importanza, ora);
    if (d.obiettivo) m.obiettivo = str(d.obiettivo, 160);
    if (d.progetto && !m.progetti.includes(d.progetto)) { m.progetti.push(str(d.progetto, 160)); if (m.progetti.length > 4) m.progetti.shift(); }
    if (d.nome_luogo && d.nome_luogo.luogo && d.nome_luogo.nome) m.luoghi[d.nome_luogo.luogo] = str(d.nome_luogo.nome, 40);
    if (d.creazione) { m.creazioni.push({ txt: str(d.creazione, 200), luogo, t: ora }); if (m.creazioni.length > 24) m.creazioni.shift(); this.ricorda('Ho creato: ' + d.creazione, 6, '', luogo, ora); }
    this.affaticaMente(d, contesto.routine === true);
    if (d.preoccupazione) this.preoccupa(d.preoccupazione, 5, ora);
    if (d.preoccupazione_sciolta) this.alleggerisci(ora, [d.preoccupazione_sciolta]);
    if (d.parole) this.registraParole(d.parole);
    if (d.parola_nuova && d.parola_nuova.parola && d.parola_nuova.significato) { const lx = this.m.lessico || (this.m.lessico = {}); lx[str(d.parola_nuova.parola, 30)] = str(d.parola_nuova.significato, 80); const k = Object.keys(lx); if (k.length > 30) delete lx[k[0]]; this.ricorda(`Ho cominciato a chiamare «${d.parola_nuova.parola}» ${d.parola_nuova.significato}.`, 5, '', luogo, ora); }
    if (d.tentazione) this.tenta(d.tentazione, d.ceduto === true || d.ceduto === 'true', ora);
    this.immagina(this._comp, d, ora);
    if (d.perdita) this.perdi(d.perdita, 6, luogo, ora);
    this.coscienza(d, ora);
    this.confrontaAspettativa(d, ora);
    if (d.spavento && !scena?.percepiti.some(x => x.pericolo)) this.spaventa(d.spavento, ora);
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
    this.ricambia(this._comp, d, ora);
    this.affeziona(d, luogo, ora);
    this.interpreta(d, ora);
    this.ripromettiti(d, ora);
    if (d.sfogo) this.sfoga(d.sfogo, ora);
    if (d.battuta) this.scherza(d.battuta, ora);
    this.imparaConforto(d.azione, luogo, ora);
    if (d.azione) { this.novita(d.azione, luogo); this.abitua(d.azione, luogo, ora); }
    if (d.creazione) this.m.noia = clamp((this.m.noia || 0) - 2, 0, 10);
    if (luogo) this.sentiLuogo(luogo, this.coloreEmotivo(d) + ((d.episodio && +d.episodio.importanza >= 7) ? Math.sign(this.coloreEmotivo(d)) * .8 : 0));
    this.elaboraEsperienza(d, luogo, ora);
    this._aggiornaMotivazioni(d, ora);
    return d;
  }

  // Da chiamare quando si addormenta: consolida i ricordi, aggiorna convinzioni, identità, storia e sogno.
  promptRiflessione(premessa = 'vive da solo in un luogo sconosciuto, senza ricordi di prima') {
    if (!this.cosciente) return '';
    const s = this.s, m = this.m, ora_ = this.ora;
    return `Sei la mente di un essere umano che ${premessa}. Non sa e non pensa di essere in una simulazione. Sta scivolando nel sonno e la mente rielabora la giornata, come fa il cervello umano.
Indole: ${s.pers ? s.pers.ritratto : '—'}. ${s.nome ? 'Si fa chiamare ' + s.nome + '.' : ''}
Ricordi: ${s.memoria.map(x => '- ' + x).join('\n') || 'nessuno'}
Momenti vissuti (con importanza): ${m.episodi.slice(-40).map(e => `- [${e.imp}] ${e.txt}`).join('\n')}
Cose imparate: ${this.fattiAppresi().join(' / ')}
Per i fatti conserva solo testi già appresi, copiati alla lettera senza le note sulla fonte. Le deduzioni possono restare incerte.
Progetti: ${m.progetti.join(' / ')}
La sua storia finora: ${m.storia || '—'}
Giornata recente: ${s.recenti.map(x => '- ' + x).join('\n')}
Convinzioni: ${this.credenzeConForza().join(' / ') || 'nessuna'} (quelle radicate cambiano solo davanti a prove ripetute)
Domande: ${s.domande.join(' / ') || 'nessuna'}
Chi crede di essere: ${s.identita || 'non lo sa'}
${this.materialeSogno(ora_)}
Preoccupazioni che si porta a letto: ${(m.preoccupazioni || []).map(x => x.txt).join(' / ') || 'nessuna'}
Consolida come fa davvero la memoria umana: tieni i ricordi importanti o carichi di emozione, fondi i doppioni, lascia sbiadire i dettagli banali; riscrivendoli, i ricordi possono cambiare un poco, semplificarsi, colorarsi dell'umore di oggi o mescolarsi tra loro, senza che lui se ne accorga (al massimo 30, in prima persona, brevi). Conserva il testo delle convinzioni ancora valide senza le note sulla certezza (massimo 10) e la sua idea di chi è. Rispondi SOLO con JSON: {"ricordi":["..."],"credenze":["..."],"identita":"1-2 frasi in prima persona","sogno":{"racconto":"il sogno di stanotte in prima persona, 2-4 frasi, con la logica strana dei sogni: luoghi che si fondono, persone che cambiano, frammenti della giornata trasformati","tipo":"sogno, incubo o sogno ricorrente","simbolo":"l’immagine centrale, una o due parole","emozione":"cosa gli lascia al risveglio","ricorda":"tutto, frammenti o niente"},"storia":"la sua storia finora, 3-5 frasi in prima persona","fatti":["al massimo 15"],"progetti":["1-3"],"preoccupazioni_risolte":["quelle che stanotte la mente ha lasciato andare, se ce ne sono"]}`;
  }
  applicaRiflessione(r, ora = this.ora) {
    if (!this.cosciente || !r || typeof r !== 'object') return;
    this.s.ora = ora = this._oraScena(ora);
    this.dormitoSopra();
    this.sbiadisci(ora);
    this.alleggerisci(ora, Array.isArray(r.preoccupazioni_risolte) ? r.preoccupazioni_risolte : []);
    const s = this.s, m = this.m;
    if (Array.isArray(r.ricordi) && r.ricordi.length > 3) s.memoria = r.ricordi.map(x => str(x, 220)).slice(0, 30);
    if (Array.isArray(r.credenze)) this.riordinaCredenze(r.credenze);
    if (r.identita) s.identita = str(r.identita, 300);
    if (r.sogno) this.sogna(r.sogno, ora);
    if (r.storia) m.storia = str(r.storia, 700);
    if (Array.isArray(r.fatti)) this.riordinaFatti(r.fatti, ora);
    if (Array.isArray(r.progetti) && r.progetti.length) m.progetti = r.progetti.map(x => str(x, 160)).slice(0, 3);
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = { Umano, statoIniziale };
if (typeof globalThis !== 'undefined') { globalThis.Umano = Umano; globalThis.statoIniziale = statoIniziale; }
