'use strict';
(function (root) {
const Umano = typeof module !== 'undefined' && module.exports ? require('./umano.js').Umano : root.Umano;
const A = typeof module !== 'undefined' && module.exports ? require('./attivita.js') : root.Attivita;
const servizi = ['bevi','mangia','bagno','dormi'];
function richiedeRisposta(m) {
  return m && (m.confuso || m.testo?.trimEnd().endsWith('?') ||
    ['invito','domanda','lettura','racconta incubo','chiarimento','chiedi acqua','chiedi strada','proponi incontro'].includes(m.intento));
}
const domandeStrada = { bevi: 'Dove posso trovare acqua?', mangia: 'Dove posso mangiare?',
  bagno: 'Dov’è il bagno?', dormi: 'Dove posso dormire?' };

// Pianifica solo sui collegamenti osservati. Il costo in salita aumenta
// quando la resistenza diminuisce. Si decide una tappa per volta.
function orientati(p, ambiente, vede, obiettivo = p.u.m.appuntamento?.luogo) {
  if (!ambiente.uscite && !ambiente.servizi) return null;
  const mappa = p.u.m.atlante ??= [];
  let qui = mappa.find(x => x.luogo === p.luogo);
  if (vede) {
    if (qui) mappa.splice(mappa.indexOf(qui), 1);
    qui = { luogo: p.luogo, servizi: [...(ambiente.servizi ?? servizi)], riparo: !!ambiente.riparato,
      vie: (ambiente.uscite || []).map(x => ({ ...x })), ora: p.u.ora };
    mappa.push(qui);
    if (mappa.length > 32) mappa.shift();
  }
  if (!qui) return { qui: [], percorsi: {}, esplora: null };
  if (!obiettivo && qui.riparo && servizi.every(nome => qui.servizi.includes(nome)))
    return { qui: qui.servizi.slice(), percorsi: {}, esplora: null };
  const percorsi = {}, visitati = new Set(), coda = [{ nodo: qui, costo: 0 }];
  const {resistenza,mobilita} = p.u.capacitaFisiche();
  const passo = 60 * Math.max(.1,mobilita);
  const gambe = p.u.s.organi.muscoli.faticaFrenata || 0;
  const ricordi = p.u.m.tempiPercorsi;
  let esplora = null, costoEsplorazione = Infinity, tappa = null, distanza = Infinity, minutiViaggio;
  while (coda.length) {
    coda.sort((a,b) => b.costo - a.costo);
    const { nodo, costo, prima, metri = 0 } = coda.pop();
    if (visitati.has(nodo)) continue;
    visitati.add(nodo);
    if (prima && nodo.riparo) percorsi.riparo ??= prima;
    for (const nome of servizi)
      if (prima && nodo.servizi.includes(nome)) percorsi[nome] ??= prima;
    for (const via of nodo.vie) {
      const pendenza = via.pendenza || 0;
      const frenata = Math.max(0,-pendenza) * (.2 + 3*gambe);
      const esperienza = ricordi?.find(r=>r.da===nodo.luogo && r.a===via.destinazione &&
        r.metri===via.metri && r.pendenza===pendenza);
      const peso = esperienza ? Math.pow(.5,Math.max(0,p.u.ora-esperienza.ora)/86400000) : 0;
      const soste = esperienza ? esperienza.soste * peso : 0;
      const teorico = via.metri * (1 + Math.max(0, pendenza) * (4 - 3 * resistenza) + frenata) / passo;
      const correzione = Number.isFinite(esperienza?.cammino)
        ? .5 * peso * (esperienza.cammino - teorico) : 0;
      const totale = costo + teorico + correzione + soste;
      if (via.destinazione === obiettivo && totale < (minutiViaggio ?? Infinity)) {
        tappa = prima || via.destinazione;
        distanza = metri + via.metri;
        minutiViaggio = totale;
      }
      const meta = mappa.find(x => x.luogo === via.destinazione);
      if (!meta) {
        if (!esplora || (obiettivo && totale < costoEsplorazione)) {
          esplora = prima || via.destinazione;
          costoEsplorazione = totale;
        }
        continue;
      }
      if (!visitati.has(meta)) coda.push({ nodo: meta, prima: prima || via.destinazione,
        costo: totale, metri:metri+via.metri });
    }
  }
  return { qui: qui.servizi.slice(), percorsi, esplora, tappa, distanza, minutiViaggio };
}

// L'orologio appartiene al mondo. Le decisioni locali non richiedono un
// modello linguistico e vedono solo quanto è osservabile nello stesso luogo.
class Comunita {
  constructor({ ora = Date.now(), persone = [], economico = true, limitePresenti = 12, ambienti = {} } = {}) {
    this.ora = ora;
    this.economico = economico;
    this.limitePresenti = Number.isSafeInteger(limitePresenti) && limitePresenti > 0 ? limitePresenti : 12;
    this.persone = new Map();
    this.ambienti = new Map(Object.entries(ambienti));
    for (const p of persone) this.aggiungi(p.id, p.luogo, p);
  }

  aggiungi(id, luogo, { stato, ambiente = {}, prossima = this.ora, messaggi = [], azione = '', intensita, cursore = 0, ultimaFrase = null,
    progetto = null, esiti = {}, viaggio = null, borraccia = null, ultimoPercorso = null, piatto = null } = {}) {
    if (typeof id !== 'string' || !id.trim() || !luogo || this.persone.has(id)) throw new Error('Servono nome univoco e luogo');
    if (!Number.isSafeInteger(cursore) || cursore < 0) cursore = 0;
    const u = new Umano(stato ? structuredClone(stato) : { nome: id, ora: this.ora });
    if (borraccia && (!Number.isFinite(borraccia.capacita) || borraccia.capacita <= 0 ||
      !Number.isFinite(borraccia.acqua) || borraccia.acqua < 0 || borraccia.acqua > borraccia.capacita))
      throw new Error('Borraccia non valida');
    if (viaggio && (!Number.isFinite(viaggio.restano) || viaggio.restano <= 0 ||
      !this.ambienti.has(viaggio.destinazione))) throw new Error('Percorso non valido');
    u.luogoAttuale = viaggio ? 'verso ' + viaggio.destinazione : luogo;
    const p = { id, luogo, u, ambiente: { ...ambiente }, prossima, messaggi: messaggi.slice(-6), azione, intensita, cursore, ultimaFrase,
      progetto: structuredClone(progetto), esiti: structuredClone(esiti), viaggio: structuredClone(viaggio),
      borraccia: borraccia ? { ...borraccia } : null, ultimoPercorso: structuredClone(ultimoPercorso) };
    if (progetto?.azione === 'calcola') {
      A.validaSpese(progetto.spese);
      const valido = n => Number.isSafeInteger(n) && n >= 0 && n <= progetto.spese.length * 999999;
      if (!Number.isInteger(progetto.fase) || (progetto.fase >= 2 && !valido(progetto.primo)) ||
          (progetto.fase === 3 && !valido(progetto.controllo)))
        throw new Error('Calcolo incompleto nel salvataggio');
    }
    if (progetto && !A.fase(p)) throw new Error('Fase di attività sconosciuta');
    if (piatto) {
      const a = piatto.piano;
      if (!a || !Number.isSafeInteger(a.bocconi) || a.bocconi < 1 || a.bocconi > 100 ||
          !Number.isSafeInteger(piatto.ingeriti) || piatto.ingeriti < 0 || piatto.ingeriti >= a.bocconi ||
          !Number.isFinite(a.quantita) || a.quantita <= 0 || a.quantita > 100 ||
          !Number.isFinite(piatto.minuti) || piatto.minuti < 0 || !Number.isSafeInteger(a.minutiPrevisti) ||
          a.minutiPrevisti <= 0 || !Number.isSafeInteger(a.cicli) || a.cicli < 0 ||
          !Number.isFinite(a.durezza) || a.durezza < 0 || a.durezza > 1)
        throw new Error('Porzione non valida');
      p.piatto = structuredClone(piatto);
      const originale = this.ambienti.get(piatto.luogo)?.porzioni?.find(x =>
        x.autore === piatto.autore && x.ora === piatto.preparato);
      const quota = originale?.commensali?.find(x=>x.id===p.id);
      if (quota) p.piatto.quota = quota;
    }
    this.persone.set(id, p);
    return u;
  }

  toJSON() {
    const persone = Array.from(this.persone.values(), ({ u, posizione, ...p }) => ({ ...p, stato: u.stato }));
    return { ora: this.ora, economico: this.economico, limitePresenti: this.limitePresenti, persone,
      ambienti: Object.fromEntries(this.ambienti) };
  }

  // Registra un accordo già preso, senza comunicare posizioni future.
  appuntamento(a, b, luogo, ora) {
    const coppia = [this.persone.get(a), this.persone.get(b)];
    if (a === b || !this.ambienti.has(luogo) || !Number.isSafeInteger(ora) || ora < this.ora ||
        coppia.some(p => !p?.u.vivo || p.u.m.appuntamento)) return false;
    for (const p of coppia) {
      const chi = p.id === a ? b : a;
      p.u.m.appuntamento = { chi, luogo, ora, attesa: 0,
        arrivo: !p.viaggio && p.luogo === luogo ? this.ora : null };
      p.u.annota('Appuntamento con ' + chi + ' a ' + luogo + '.');
      if (p.ambiente.attivita !== 'dorme') p.prossima = Math.min(p.prossima, this.ora);
    }
    return true;
  }

  collega(da, a, metri, pendenza = 0) {
    if (da === a || !this.ambienti.has(da) || !this.ambienti.has(a) ||
        !Number.isFinite(metri) || metri <= 0 || !Number.isFinite(pendenza) || Math.abs(pendenza) > .5)
      throw new Error('Collegamento non valido');
    for (const [origine, destinazione, inclinazione] of [[da,a,pendenza],[a,da,-pendenza]]) {
      const stanza = this.ambienti.get(origine);
      stanza.uscite = (stanza.uscite || []).filter(x => x.destinazione !== destinazione);
      stanza.uscite.push({ destinazione, metri, pendenza: inclinazione });
    }
  }

  _luceEsterna(ambiente) {
    if (ambiente.pioggia && !ambiente.riparato) {
      ambiente.stimoli = [...(ambiente.stimoli || []),
        { senso:'tatto', testo:'Gocce sulla pelle', contatto:true, intensita:.8 },
        { senso:'udito', testo:'Il rumore della pioggia', intensita:.75 }];
      ambiente.rumore = Math.min(1, (ambiente.rumore ?? 0) + .25);
    }
    if (ambiente.esterno) {
      if (this.istanteLuce !== this.ora) {
        this.istanteLuce = this.ora;
        const ora = new Date(this.ora).getHours();
        this.notte = ora < 7 || ora >= 20;
      }
      if (this.notte) {
        ambiente.sole = false;
        ambiente.luce = Math.min(ambiente.luce ?? 1, ambiente.luceNotturna ?? .08);
      }
    }
    return ambiente;
  }
  ambienteDi(p) {
    if (p.viaggio) {
      const meta = this.ambienti.get(p.viaggio.destinazione);
      const fuori = meta?.esterno ? meta : this.ambienti.get(p.luogo);
      const strada = { ...p.ambiente, pendenza: p.viaggio.pendenza, compagnia: false };
      if (fuori?.esterno) {
        for (const k of ['esterno','temperatura','vento','umidita','sole','pioggia','neve','ombra','luce','luceNotturna'])
          if (fuori[k] !== undefined) strada[k] = fuori[k];
        strada.riparato = false;
      }
      return this._luceEsterna(strada);
    }
    const comune = this.ambienti.get(p.luogo) || {};
    const ambiente = { ...comune, ...p.ambiente };
    if (comune.stimoli && p.ambiente.stimoli) ambiente.stimoli = [...comune.stimoli, ...p.ambiente.stimoli];
    if (ambiente.stimoli?.some(x => x?.fino <= this.ora))
      ambiente.stimoli = ambiente.stimoli.filter(x => !(x?.fino <= this.ora));
    const eta = this.ora - ambiente.porzioni?.[0]?.ora;
    if (eta >= 0 && eta < 4 * 36e5) {
      ambiente.stimoli = [...(ambiente.stimoli || []), {
        senso:'olfatto', testo:'Profumo di zuppa di verdure', alimento:'zuppa di verdure',
        intensita:.85 * Math.exp(-eta / 36e5)
      }];
    }
    return this._luceEsterna(ambiente);
  }

  emetti(luogo, stimolo, minuti) {
    if (!luogo || !Umano.SENSI.includes(stimolo?.senso) || typeof stimolo.testo !== 'string' ||
        !stimolo.testo.trim() || !Number.isSafeInteger(minuti) || minuti < 1)
      throw new TypeError('Servono luogo, stimolo e durata in minuti');
    if (!this.ambienti.has(luogo)) this.ambienti.set(luogo, {});
    const ambiente = this.ambienti.get(luogo);
    ambiente.stimoli = [...(ambiente.stimoli || []), { ...stimolo, fino: this.ora + minuti * 60000 }];
  }

  _sorso(p, dose) {
    if (!p.borraccia?.acqua || !p.u.cosciente || !Number.isFinite(dose) || dose <= 0) return 0;
    const f = p.u.s.fisiologia;
    const quantita = Math.min(dose, p.borraccia.acqua, 100 - f.acqua);
    if (quantita <= 0) return 0;
    p.u.bevi(quantita, 'acqua della borraccia');
    p.borraccia.acqua -= quantita;
    return quantita;
  }

  _pasto(p, d) {
    if (p.piatto && d.ritmoPasto) {
      if (p.piatto.luogo === p.luogo) return;
      // In un altro luogo si lascia il piatto precedente se si ordina di nuovo.
      delete p.piatto;
    }
    const porzioni = this.ambienti.get(p.luogo)?.porzioni;
    const pentola = d.zuppa && porzioni?.[0];
    const richiesta = Number.isFinite(d.quantita) ? d.quantita : 45;
    const q = Math.min(richiesta, pentola ? Math.min(45,pentola.quantita) : 100, 100-p.u.s.fisiologia.stomaco);
    if (!(q > 0) || !p.u.cosciente) return;
    const cibo = pentola ? 'zuppa di verdure' : d.oggetto;
    const profilo = pentola ? { durezza:.12, sapori:{salato:pentola.sale,umami:.6},
      composizione:{acqua:.38,fibre:.12,proteine:.12,grassi:.08,sale:pentola.sale},
      aroma:'Profumo di verdure',consistenza:'Verdure morbide nel brodo' } : d.profilo;
    let quota;
    if (pentola) {
      pentola.quantita -= q;
      if (pentola.quantita < 1e-6) porzioni.shift();
      if (pentola.autore !== p.id && !pentola.ringraziato) {
        const commensali = pentola.commensali ??= [];
        quota = commensali.find(x=>x.id===p.id);
        if (!quota) commensali.push(quota={id:p.id,consumato:0});
      }
    }
    if (!d.ritmoPasto) {
      p.u.mangia(q,cibo,profilo);
      if (quota) this._gratitudine(p,pentola.autore,quota,q);
      return;
    }
    const piano = p.u.stimaPasto(q,cibo,profilo);
    const passo = this.economico ? 5 : 1;
    piano.minutiPrevisti = passo * Math.ceil((piano.secondi + 45*piano.bocconi)/(60*passo));
    p.piatto = { piano, profilo, luogo:p.luogo, autore:pentola?.autore, preparato:pentola?.ora,
      quota, minuti:0, ingeriti:0 };
    this._bocconi(p,0);
  }

  _gratitudine(p,autore,quota,q) {
    const prima = quota.consumato;
    quota.consumato += q;
    if (prima < 20 && quota.consumato >= 20)
      p.u.interagisci(autore,{tipo:'sostegno',testo:'Ha cucinato anche per me.'});
  }

  _bocconi(p,dt) {
    const r = p.piatto;
    if (!r || r.luogo !== p.luogo || !p.u.cosciente || p.viaggio) return;
    const a = r.piano;
    r.minuti += dt;
    const fine = Math.min(a.bocconi,1+Math.floor(r.minuti*(a.bocconi-1)/a.minutiPrevisti + 1e-9));
    if (fine <= r.ingeriti) return;
    const cicli = n => Math.round(a.cicli*n/a.bocconi);
    const n = fine-r.ingeriti, q = a.quantita*n/a.bocconi;
    if (q > 100-p.u.s.fisiologia.stomaco+1e-8) {
      r.minuti -= dt;
      return;
    }
    p.u.mangia(q,r.ingeriti ? '' : a.cibo,r.profilo,
      {bocconi:n,cicli:cicli(fine)-cicli(r.ingeriti),durezza:a.durezza});
    if (r.quota) this._gratitudine(p,r.autore,r.quota,q);
    r.ingeriti = fine;
    p.u.s.organi.bocca.ultimoPasto = {...a,ingeriti:fine};
    if (fine === a.bocconi) delete p.piatto;
  }

  // In una folla l'attenzione cambia a ogni turno. Prima vengono gli
  // interlocutori appena sentiti, poi chi entra nel campo di attenzione.
  _vicini(p, stanza, messaggi) {
    const n = stanza.length;
    if (!this.economico || n <= this.limitePresenti + 1) return stanza.filter(x => x !== p);
    const visti = new Set();
    const atteso = p.u.m.appuntamento;
    if (atteso?.luogo === p.luogo && Math.abs(atteso.ora - this.ora) <= 15 * 60000) {
      const x = this.persone.get(atteso.chi);
      if (x && !x.viaggio && x.luogo === p.luogo && x.u.cosciente) visti.add(x);
    }
    for (let i = messaggi.length - 1; i >= 0 && visti.size < this.limitePresenti; i--) {
      const x = this.persone.get(messaggi[i].da);
      if (x && !x.viaggio && x !== p && x.luogo === p.luogo && x.u.cosciente) visti.add(x);
    }
    // Una parte dell'attenzione resta disponibile per persone sconosciute.
    const cerchia = p.u.m.cerchia;
    if (cerchia?.length) {
      const limite = Math.min(this.limitePresenti - 1, visti.size + Math.floor(this.limitePresenti / 3));
      for (let i=0; i<cerchia.length && visti.size < limite; i++) {
        const nome = cerchia[i], x = this.persone.get(nome);
        if (!x || x === p || x.viaggio || x.luogo !== p.luogo || !x.u.cosciente || x.ambiente.attivita === 'dorme') continue;
        const rapporto = p.u._relazione(nome);
        if (rapporto && !rapporto.limite && !rapporto.frattura && !(rapporto.pausaInviti > this.ora)) visti.add(x);
      }
    }
    let indice = (p.posizione + 1 + p.cursore) % n;
    while (visti.size < this.limitePresenti) {
      const x = stanza[indice];
      if (x !== p) visti.add(x);
      indice = (indice + 1) % n;
    }
    return [...visti];
  }

  avanza(minuti, scegli) {
    if (this.inCorso) throw new Error('Simulazione già in corso');
    this.inCorso = true;
    try { this._turni(minuti, scegli, false).next(); }
    finally { this.inCorso = false; }
  }

  // Solo le battute già decise possono essere riformulate. Il mondo
  // trattiene l'orologio sullo stesso istante per tutti i partecipanti.
  async avanzaConDialoghi(minuti, scegli, dialoghi) {
    if (this.inCorso) throw new Error('Simulazione già in corso');
    this.inCorso = true;
    try {
      for (const richieste of this._turni(minuti, scegli, true)) {
        this.identitaDialoghi ??= {};
        const testi = await dialoghi.formula(richieste.map(x => x.scena), this.identitaDialoghi);
        for (const { d, scena } of richieste) {
          const testo = testi.get(scena.id);
          if (typeof testo === 'string' && testo.trim()) d.parole = testo.trim().slice(0, 220);
        }
      }
    } finally { this.inCorso = false; }
  }

  *_turni(minuti, scegli, conDialoghi) {
    if (!Number.isSafeInteger(minuti) || minuti < 0) throw new RangeError('Minuti interi richiesti');
    const fine = this.ora + minuti * 60000;
    while (this.ora < fine) {
      const attivi = [], stanze = new Map(), scelte = [], aspetti = new Map(), richieste = [];
      for (const p of this.persone.values()) {
        if (!p.u.vivo) continue;
        attivi.push(p);
        if (!p.u.cosciente || p.viaggio) continue;
        if (!stanze.has(p.luogo)) stanze.set(p.luogo, []);
        const stanza = stanze.get(p.luogo);
        p.posizione = stanza.length;
        stanza.push(p);
      }
      if (!attivi.length) { this.ora = fine; break; }
      let cambioScena = fine;
      const allarmi = new Set();
      for (const [luogo, ambiente] of this.ambienti) {
        const coda = ambiente.porzioni;
        while (coda?.length && this.ora - coda[0].ora >= 4 * 36e5) coda.shift();
        if (ambiente.stimoli?.some(x => x?.fino <= this.ora))
          ambiente.stimoli = ambiente.stimoli.filter(x => !(x?.fino <= this.ora));
        for (const x of ambiente.stimoli || []) {
          if (x?.pericolo) allarmi.add(luogo);
          if (Number.isFinite(x?.fino)) cambioScena = Math.min(cambioScena, x.fino);
        }
      }
      // Le scelte sono simultanee: nessuno legge in anticipo la risposta altrui.
      for (const p of attivi) {
        if (p.piatto && this.ora - (p.piatto.preparato ?? p.piatto.piano.ora) >= 4*36e5) delete p.piatto;
        if (!p.u.cosciente || p.viaggio) continue;
        const s = p.u.s;
        const urgenza = p.ambiente.attivita === 'dorme' && (s.fisiologia.vescica >= 89 ||
          s.fisiologia.intestino >= 89 || s.corpo.sete < 20);
        if (urgenza) p.u.valutaRisveglio();
        const scadenza = p.prossima <= this.ora || (urgenza && s.sonno.causa);
        if (!scadenza && !allarmi.has(p.luogo) && !p.ambiente.stimoli?.some(x => x?.pericolo)) continue;
        const ambiente = this.ambienteDi(p);
        if (!scadenza) {
          if (p.azione === 'ritrai la mano' || p.azione === 'cerca riparo') continue;
          if (!p.u.avvertiPericolo(ambiente)) continue;
        }
        if (ambiente.attivita === 'dorme') ambiente.attivita = 'ferma';
        const stanza = stanze.get(p.luogo);
        const messaggi = p.messaggi.filter(m => this.ora - m.ora < (m.intento === 'domanda' ? 12 : 30) * 60000)
          .map(m => ({ ...m }));
        const impegno = p.u.m.appuntamento;
        if (impegno && p.luogo === impegno.luogo) impegno.arrivo ??= this.ora;
        if (impegno && this.ora > impegno.ora + 15 * 60000) {
          const attesa = Math.floor(impegno.attesa || 0);
          p.u.ricorda('Non sono riuscito a incontrare ' + impegno.chi + ' a ' + impegno.luogo + '.' +
            (attesa ? ' Ho aspettato ' + attesa + ' minuti.' : ''), 5,
            'delusione', p.luogo, this.ora);
          delete p.u.m.appuntamento;
        }
        const vicini = this._vicini(p, stanza, messaggi);
        const piatto = ambiente.porzioni?.[0];
        const percezioni = p.u.rileva(ambiente.stimoli, ambiente);
        const vede = p.u.percepisci([{ senso: 'vista', testo: 'una figura', intensita: .85 }], ambiente).length > 0;
        const percepiti = vede ? vicini : vicini.filter(x => messaggi.some(m => m.da === x.id));
        const presenti = percepiti.map(x => {
          if (!aspetti.has(x)) aspetti.set(x, x.u.aspetto());
          const legame = p.u._relazione(x.id);
          return { id: x.id, aspetto: vede ? aspetti.get(x) : '', dorme: vede && x.ambiente.attivita === 'dorme',
            fiducia: legame?.rapporto.fiducia ?? 2, affetto: legame?.rapporto.affetto ?? 1,
            pausaInviti: legame?.pausaInviti > this.ora,
            limite: legame?.limite || '', frattura: legame?.frattura || 0 };
        });
        const ultimaFrase = p.ultimaFrase && this.ora - p.ultimaFrase.ora < 30 * 60000 ? { ...p.ultimaFrase } : null;
        const sospesa = p.u.m.fraseSospesa;
        const ripetibile = sospesa && sospesa.luogo === p.luogo && this.ora - sospesa.ora < 12 * 60000 &&
          presenti.some(x => x.id === sospesa.a && !x.dorme && !x.limite && !x.frattura);
        const fase = A.fase(p);
        const lettura = A.argomento(p);
        // Fra più domande udite, riprende la prima ancora pertinente.
        // Un invito o una richiesta urgente appena arrivati conservano il turno.
        if (messaggi.length > 1 && (!richiedeRisposta(messaggi.at(-1)) || messaggi.at(-1).intento === 'domanda')) {
          const indice = messaggi.findIndex(m=>m.intento === 'domanda' &&
            presenti.some(x=>x.id===m.da && !x.dorme && !x.limite));
          if (indice >= 0) messaggi.push(...messaggi.splice(indice,1));
        }
        const domanda = messaggi.at(-1)?.intento === 'domanda' ? messaggi.at(-1).testo : '';
        const orientamento = orientati(p, ambiente, vede);
        const richiestaVia = messaggi.at(-1);
        const viaSuggerita = richiestaVia?.intento === 'chiedi percorso' && richiestaVia.luogo === p.luogo &&
          richiestaVia.meta ? orientati(p,ambiente,false,richiestaVia.meta)?.tappa : undefined;
        const accordo = p.u.m.appuntamento;
        if (accordo && accordo.luogo !== p.luogo && Number.isFinite(orientamento?.minutiViaggio)) {
          accordo.viaggioMinuti = Math.ceil(orientamento.minutiViaggio);
          accordo.margine = 5 + (p.u.m.anticipoExtra || 0);
          accordo.partenza = accordo.ora - (accordo.margine+accordo.viaggioMinuti)*60000;
          if (this.ora + accordo.viaggioMinuti*60000 > accordo.ora && !accordo.temeRitardo) {
            accordo.temeRitardo = true;
            p.u.m.tensione = Math.min(10,p.u.m.tensione + .5);
            p.u.annota('Teme di arrivare in ritardo all’incontro con '+accordo.chi+'.');
          }
        } else if (accordo) {
          delete accordo.partenza;
          delete accordo.viaggioMinuti;
        }
        let d = scegli({ id: p.id, luogo: p.luogo, ora: this.ora, presenti, messaggi, ultimaFrase,
          orientamento, viaSuggerita,
          borraccia: p.borraccia ? { ...p.borraccia } : null,
          appuntamento: p.u.m.appuntamento ? { ...p.u.m.appuntamento } : null,
          fraseSospesa: ripetibile ? { ...sospesa } : null,
          voceStanca: p.u.s.organi.laringe.fatica > .4 || p.u.s.organi.lingua.secchezza > .65,
          sforzoAscolto:p.u.s.organi.udito.sforzoAscolto || 0,
          risveglio: p.u.s.sonno.causa,
          caliRecenti: p.progetto && this.ora - p.u.s.organi.cervello.ultimoCalo < 10 * 60000
            ? (p.progetto.cali || 0) - (p.progetto.caliAllaPausa || 0) : 0,
          sogno: p.u.sognoDaRaccontare(this.ora),
          ombra: vede && ambiente.ombra && ambiente.sole,
          riparato: !!ambiente.riparato, bagnato: p.u.s.bagnato, asciugamani: !!ambiente.asciugamani,
          economico: this.economico,
          uscite: vede && ambiente.uscite ? ambiente.uscite.map(x => ({ ...x })) : [],
          progetto: fase ? { azione: p.progetto.azione, nome: fase.nome, vicino: fase.vicino, qui: p.progetto.luogo === p.luogo } : null,
          dettagli: vede && !!A.visibile(p.u, ambiente), attivitaDisponibili: ambiente.attivitaDisponibili?.slice() || ['disegna','leggi'],
          zuppa: vede && !!ambiente.porzioni?.length, faticaVista: p.u.s.organi.occhi.faticaVicino,
          preferenzaZuppa: vede && piatto ? p.u.attrattivaCibo('zuppa di verdure',this.ora)
            - p.u.attrattivaCibo('pane e formaggio',this.ora) : 0,
          faticaMandibola:p.u.s.organi.bocca.faticaMandibola, secchezza:p.u.s.organi.lingua.secchezza,
          pastoSospeso:p.piatto?.luogo === p.luogo,
          lettura: lettura?.testo, dubbio: lettura && !lettura.testo ? lettura.domanda : '',
          risposta: domanda ? p.u.rispondi(domanda) : '',
          percezioni, vede, personeNellaStanza: vede ? stanza.length : undefined, emozioni: { ...p.u.s.emozioni },
          oraInterna: ((new Date(this.ora).getHours() - 2 * p.u.s.ritmo.cronotipo) + 24) % 24,
          vigilanza: p.u.vigilanza(), capacita: p.u.capacitaFisiche(),
          rigidita: p.u.s.organi.articolazioni.rigidita, capogiro: p.u.s.organi.vasi.capogiro, precedente: p.azione,
          indole: { ...p.u.s.temperamento }, pratica: p.u.m.abilita.disegno || 0,
          bisogni: p.u.bisogni(), corpo: p.u.sensazioniCorpo() });
        if (!d || typeof d.then === 'function') throw new TypeError('Serve una scelta sincrona');
        if (d.azione === 'calcola' && d.spese !== undefined) A.validaSpese(d.spese);
        if (ambiente.servizi && ['bevi','mangia','bagno'].includes(d.azione) && !ambiente.servizi.includes(d.azione))
          d = { azione: 'cerca ' + d.azione, durata: 2 };
        if (d.guida && !messaggi.some(x => x.da === d.guida && x.intento === 'indica strada' &&
            x.servizio === d.servizio && x.via === d.destinazione && x.luogo === p.luogo && !x.confuso))
          d = { ...d, guida: undefined };
        const altro = percepiti.find(x => x.id === d.a);
        if (d.azione === 'versa acqua' && !messaggi.some(x => x.da === d.a &&
            x.intento === 'chiedi acqua' && !x.confuso && this.ora - x.ora < 10 * 60000))
          d = { azione:'attendi', durata:1 };
        if (conDialoghi && altro && d.parole && !d.privato && !d.ripetizione && (d.azione === 'consola' || d.intento === 'lettura' || d.intento === 'invito')) {
          const battuta = { ...d };
          richieste.push({ d: battuta, scena: { id: p.id, a: altro.id, frase: d.parole,
            emozione: p.u.s.emo, socialita: p.u.s.temperamento.socialita,
            fiducia: presenti.find(x => x.id === altro.id).fiducia,
            sentito: messaggi.findLast(x => x.da === altro.id && !x.confuso && !x.gesto && !x.privato &&
              x.intento !== 'racconta sogno' && x.intento !== 'racconta incubo')?.testo } });
          scelte.push({ p, d: battuta, altro });
        } else scelte.push({ p, d, altro });
        if (domanda) scelte.at(-1).domanda = messaggi.at(-1);
        if (d.intento === 'turni') {
          const istante = messaggi.at(-1)?.ora;
          const gruppo = messaggi.filter(m=>m.confuso && m.ora===istante).map(m=>m.da);
          scelte.at(-1).gruppo = percepiti.filter(x=>gruppo.includes(x.id) && !p.u._relazione(x.id)?.limite);
        }
      }
      if (richieste.length) yield richieste;
      let incontri;
      for (const { p, d, altro, domanda } of scelte) {
        const risposta = domanda && altro?.id === domanda.da && d.parole && !d.ripetizione;
        if (p.messaggi.length) p.messaggi = p.messaggi.filter(m => m.intento === 'domanda' && !m.confuso &&
          this.ora - m.ora < 12*60000 && this.persone.get(m.da)?.luogo === p.luogo &&
          !(risposta && m.da === domanda.da && m.ora === domanda.ora && m.testo === domanda.testo));
        if (d.azione === 'incontra' && altro && p.u.m.appuntamento?.chi === altro.id &&
            p.u.m.appuntamento.luogo === p.luogo && this.ora >= p.u.m.appuntamento.ora)
          (incontri ??= new Map()).set(p, altro);
      }
      // L'intenzione diventa un incontro solo se il riconoscimento è reciproco.
      // In caso contrario si aspetta senza parlare né consumare fiato.
      if (incontri) for (const scelta of scelte) {
        const { p, d, altro } = scelta;
        if (d.azione !== 'incontra' || !p.u.m.appuntamento) continue;
        if (incontri.get(p) === altro && incontri.get(altro) === p) scelta.incontro = true;
        else {
          scelta.d = { azione:'attendi', durata:1 };
          scelta.altro = undefined;
          scelta.sincronizza = altro;
        }
      }
      for (const scelta of scelte) {
        const { p, d, altro } = scelta;
        p.cursore = (p.cursore + this.limitePresenti) % stanze.get(p.luogo).length;
        p.prossima = this.ora + 60000 * (Number.isSafeInteger(d.durata) && d.durata > 0 ? d.durata : 5);
        const incontro = p.u.m.appuntamento;
        const promemoria = incontro?.partenza ?? (incontro?.ora - 15*60000);
        if (d.attivita !== 'dorme' && this.ora < promemoria)
          p.prossima = Math.min(p.prossima, promemoria);
        const routine = d.azione === p.azione || ['bevi','mangia','bagno','riposa','dormi','ascolta'].includes(d.azione);
        const fase = A.avvia(p, d.azione, this.ora, d.spese);
        p.azione = !fase && A.programma(d.azione) ? 'attendi' : d.azione;
        if (p.progetto && d.azione === 'pausa di concentrazione')
          p.progetto.caliAllaPausa = p.progetto.cali || 0;
        p.ambiente.attivita = d.attivita || 'ferma';
        p.intensita = d.intensita;
        p.ambiente.compagnia = altro?.id || false;
        if (d.azione === 'cammina' && d.destinazione) {
          const via = this.ambienti.get(p.luogo)?.uscite?.find(x => x.destinazione === d.destinazione);
          if (via) {
            if (incontro) incontro.arrivo = null;
            if (incontro?.consiglio?.luogo === p.luogo) {
              const nota = incontro.consiglio;
              if (nota.via === via.destinazione && this.ora-nota.ora < 15*60000) {
                incontro.guida = nota.da;
                incontro.bivio = p.luogo;
              }
              delete incontro.consiglio;
            }
            p.viaggio = { ...via, restano: via.metri, partenza: this.ora,
              passiIniziali:p.u.s.organi.locomozione.passi };
            const fonte = this.persone.get(d.guida);
            if (fonte && fonte !== p && servizi.includes(d.servizio))
              p.u.m.aiutoStrada = { chi: d.guida, servizio: d.servizio, ora: this.ora, meta: via.destinazione };
            else delete p.u.m.aiutoStrada;
            p.ambiente.attivita = 'cammina';
            p.ambiente.compagnia = false;
          }
        }
        if (d.parole) scelta.voce = p.u.pronuncia(String(d.parole), d.volume);
        const sospesa = p.u.m.fraseSospesa;
        if (sospesa && (this.ora - sospesa.ora >= 12 * 60000 || p.viaggio || d.parole || d.attivita === 'dorme'))
          delete p.u.m.fraseSospesa;
        if (altro && d.parole && !d.ripetizione && (!scelta.voce || scelta.voce.interrotta)) {
          p.u.m.fraseSospesa = { ora: this.ora, luogo: p.luogo, a: altro.id, azione: d.azione,
            parole: String(d.parole).slice(0, 220), intento: d.intento, servizio: d.servizio, via: d.via,
            privato: !!d.privato, dove:d.dove, quando:d.quando, meta:d.meta };
          p.prossima = Math.min(p.prossima, this.ora + 3 * 60000);
        }
        const eseguita = d.parole ? { ...d, parole: scelta.voce?.testo || '' } : d;
        p.u.applicaDecisione(eseguita, { luogo: p.luogo, ora: this.ora, compagno: altro?.id || '', routine });
        if (p.viaggio) p.u.luogoAttuale = 'verso ' + p.viaggio.destinazione;
        const aiuto = p.u.m.aiutoStrada;
        const f = p.u.s.fisiologia;
        const prima = aiuto && [f.stomaco, f.acqua, f.vescica + f.intestino];
        if (d.azione === 'mangia') {
          this._pasto(p, d);
          if (d.ritmoPasto && p.piatto?.luogo === p.luogo) {
            const minuti = Math.max(1, p.piatto.piano.minutiPrevisti - p.piatto.minuti);
            p.prossima = this.ora + minuti * 60000;
            if (this.ora < promemoria) p.prossima = Math.min(p.prossima,promemoria);
          }
        }
        if (d.azione === 'bevi') p.u.bevi(d.quantita, d.oggetto, d.profilo);
        if (d.azione === 'bevi dalla borraccia') this._sorso(p, d.quantita);
        if (d.azione === 'riempi la borraccia' && p.borraccia &&
            (this.ambienteDi(p).servizi ?? servizi).includes('bevi')) {
          p.borraccia.acqua = p.borraccia.capacita;
          if (d.destinazione) p.borraccia.meta = d.destinazione;
          p.u.annota('Ha riempito la borraccia a ' + p.luogo + '.');
        }
        if (d.azione === 'bagno') p.u.elimina();
        if (aiuto) {
          if (this.ora - aiuto.ora > 30 * 60000) delete p.u.m.aiutoStrada;
          else if (p.luogo === aiuto.meta && d.azione === aiuto.servizio &&
            (f.stomaco > prima[0] || f.acqua > prima[1] || f.vescica + f.intestino < prima[2] ||
             (d.attivita === 'dorme' && (this.ambienti.get(p.luogo)?.servizi ?? servizi).includes('dormi')))) {
            p.u.interagisci(aiuto.chi, { tipo: 'sostegno', testo: 'Mi ha indicato la strada per ' + p.luogo + '.' });
            delete p.u.m.aiutoStrada;
          }
        }
      }
      // Congela gli incontri prima della consegna delle parole. Una scusa
      // deve avere lo stesso effetto a prescindere dall'ordine dei nomi.
      for (const scelta of scelte) {
        const { p, d, altro } = scelta;
        if (scelta.incontro) {
          const impegno = p.u.m.appuntamento;
          const ritardo = Math.max(0, Math.floor((impegno.arrivo - impegno.ora) / 60000));
          const attesa = Math.floor(impegno.attesa || 0);
          p.u.m.ultimoIncontro = { chi: altro.id, ora: this.ora, ritardo, attesa };
          const anticipo = p.u.m.anticipoExtra || 0;
          if (ritardo > 2) p.u.m.anticipoExtra = Math.min(15,anticipo+Math.ceil(ritardo/2));
          else if (impegno.arrivo < impegno.ora-5*60000 && anticipo)
            p.u.m.anticipoExtra = anticipo-1;
          if (impegno.temeRitardo && impegno.arrivo <= impegno.ora) {
            p.u.m.tensione = Math.max(0,p.u.m.tensione-.5);
            p.u.ricorda('Temevo di arrivare tardi, ma sono arrivato in tempo per vedere '+altro.id+'.',
              4,'sollievo',p.luogo,this.ora);
          }
          p.u.ricorda('Ho incontrato ' + altro.id + '.' + (ritardo ? ' Sono arrivato con ' + ritardo +
            ' minuti di ritardo.' : ' Sono arrivato in orario.') + (attesa ? ' Ho aspettato ' + attesa + ' minuti.' : ''),
            5, 'gioia', p.luogo, this.ora);
          p.u.condividiTempo(altro.id);
          delete p.u.m.appuntamento;
        } else if (scelta.sincronizza?.prossima > this.ora) {
          p.prossima = Math.min(scelta.sincronizza.prossima, this.ora + 5 * 60000,
            p.u.m.appuntamento.ora + 16 * 60000);
        }
      }
      // Congela l'ascolto prima che una battuta modifichi l'attenzione.
      const voci = new Map();
      const consegne = scelte.some(x=>x.gruppo) ? scelte.flatMap(x=>x.gruppo
        ? x.gruppo.map((altro,i)=>({...x,altro,turno:i+1})) : x) : scelte;
      for (const { p,d,altro,voce,incontro } of consegne) {
        if (!voce || !altro || altro.viaggio || p.viaggio || altro.ambiente.attivita === 'dorme' ||
            (d.azione === 'incontra' && !incontro)) continue;
        if (!voci.has(altro)) voci.set(altro,[]);
        voci.get(altro).push({da:p.id,voce});
      }
      const selezione = new Map();
      for (const [persona,gruppo] of voci) {
        if (gruppo.length < 2) continue;
        const ambiente = this.ambienteDi(persona), udibili = [];
        for (const {da,voce} of gruppo) {
          const [segnale] = persona.u.rileva([voce],ambiente);
          if (segnale) udibili.push({da,forza:segnale.forza});
        }
        if (udibili.length > 1) selezione.set(persona,persona.u.selezionaVoce(udibili,this.ora));
      }
      for (const { p, d, altro, voce, incontro, turno } of consegne) {
        if (d.azione === 'incontra' && !incontro) continue;
        if (!altro || altro.viaggio || p.viaggio || altro.ambiente.attivita === 'dorme') continue;
        if (d.azione === 'versa acqua') {
          if (!p.borraccia || !altro.borraccia || p.u.capacitaFisiche().manualita < .35) continue;
          const dose = Math.min(20, p.borraccia.acqua - 10, altro.borraccia.capacita - altro.borraccia.acqua);
          if (dose <= 0) continue;
          p.borraccia.acqua -= dose;
          altro.borraccia.acqua += dose;
          altro.u.senti([{ senso:'tatto', testo:'La borraccia diventa più pesante', contatto:true, zona:'mano' }]);
          altro.u.interagisci(p.id,{ tipo:'sostegno', testo:'Mi ha dato parte della sua acqua.' });
          p.u.ricambia(altro.id,{ dono_fatto:'acqua della borraccia' },this.ora);
          altro.prossima = Math.min(altro.prossima, this.ora + 60000);
          continue;
        }
        if (d.azione === 'annuisci' || d.azione === 'scuoti il capo') {
          const si = d.azione === 'annuisci';
          const segnale = { senso:'vista', intensita:.58, dettaglio:true,
            testo: p.id + (si ? ' annuisce.' : ' scuote il capo.') };
          if (!altro.u.senti([segnale], this.ambienteDi(altro)).length) continue;
          altro.u.annota(segnale.testo);
          altro.messaggi.push({ da:p.id, gesto:true, testo:segnale.testo, ora:this.ora,
            intento:si ? 'accetta' : 'rifiuta' });
          altro.messaggi = altro.messaggi.slice(-6);
          if (si) this._accettaInvito(p, altro);
          else this._rifiutaInvito(p, altro);
          continue;
        }
        if (!voce) continue;
        const ambiente = this.ambienteDi(altro);
        const coperta = selezione.has(altro) && selezione.get(altro) !== p.id;
        const testo = coperta ? undefined : altro.u.senti([voce], ambiente)[0]?.testo;
        const intento = voce.interrotta ? undefined : d.intento;
        const indicazione = !voce.interrotta && servizi.includes(d.servizio) ? { servizio: d.servizio, via: d.via, luogo: p.luogo } : {};
        if (['chiedi percorso','indica percorso'].includes(intento) && typeof d.meta==='string') {
          Object.assign(indicazione,{meta:d.meta,luogo:p.luogo,via:d.via});
          if (intento==='chiedi percorso' && p.u.m.appuntamento?.luogo===d.meta)
            p.u.m.appuntamento.richiesta = {a:altro.id,luogo:p.luogo,ora:this.ora};
        }
        if (intento === 'proponi incontro' && Number.isSafeInteger(d.quando) && d.quando > this.ora &&
            this.ambienti.has(d.dove) && !p.u.m.appuntamento) {
          indicazione.quando = d.quando;
          indicazione.dove = d.dove;
          p.u.m.propostaIncontro = { a: altro.id, dove: d.dove, quando: d.quando, inviata: this.ora };
        }
        p.ultimaFrase = { a: turno ? null : altro.id, testo: voce.testo, ora: this.ora, invito: intento === 'invito',
          intento, ...indicazione };
        const privato = d.privato || d.intento === 'racconta sogno' || d.intento === 'racconta incubo';
        if (privato) p.ultimaFrase.privato = true;
        if (!testo) {
          const indistinta = [{ ...voce, testo:'una voce indistinta', intensita:Math.min(1,voce.intensita*1.5) }];
          const suono = selezione.get(altro) ? altro.u.rileva(indistinta,ambiente) : altro.u.senti(indistinta,ambiente);
          if (!suono.length) continue;
        }
        if (turno && intento === 'turni' && testo) {
          indicazione.intento = 'chiarimento';
          if (altro.azione === 'parla' || altro.azione === 'ascolta')
            altro.prossima = this.ora + turno*60000;
        }
        const messaggio = { da: p.id, testo: testo || '', confuso: !testo, ora: this.ora, privato: !!privato,
          ...(testo ? { intento, ...indicazione } : {}) };
        const precedente = altro.messaggi.at(-1);
        if (!testo && precedente?.ora === this.ora && !precedente.confuso)
          altro.messaggi.splice(-1,0,messaggio);
        else altro.messaggi.push(messaggio);
        altro.messaggi = altro.messaggi.slice(-6);
        if (altro.piatto && altro.azione === 'mangia' && !voce.interrotta && richiedeRisposta(altro.messaggi.at(-1)))
          altro.prossima = Math.min(altro.prossima, this.ora + 60000);
        if (!testo) {
          altro.u.annota('Ha sentito la voce di ' + p.id + ' senza capire le parole.');
          continue;
        }
        altro.u.s.organi.udito.interlocutore = p.id;
        altro.u.s.organi.udito.ultimoAscolto = this.ora;
        if (!altro.ambiente.compagnia) altro.ambiente.compagnia = p.id;
        altro.u.annota(p.id + ' ha detto: ' + testo);
        if (voce.interrotta) continue;
        if (intento==='indica percorso') {
          const accordo = altro.u.m.appuntamento, richiesta = accordo?.richiesta;
          if (richiesta?.a===p.id && richiesta.luogo===p.luogo && accordo.luogo===d.meta &&
              this.ora-richiesta.ora<10*60000 && typeof d.via==='string') {
            accordo.consiglio={da:p.id,via:d.via,luogo:p.luogo,ora:this.ora};
            altro.prossima=Math.min(altro.prossima,this.ora+60000);
          }
        }
        if (intento === 'racconta sogno' || intento === 'racconta incubo') {
          const sogno = p.u.m.sogni.at(-1);
          if (sogno?.txt) sogno.raccontato = altro.id;
          if (intento === 'racconta incubo') altro.u.annota('Ha ascoltato il racconto di un incubo di ' + p.id + '.');
        }
        if (intento === 'scuse ritardo' && incontro) {
          const ricordo = altro.u.m.ultimoIncontro;
          if (ricordo?.chi === p.id && ricordo.ora === this.ora && ricordo.attesa > 0) {
            ricordo.scuse = true;
            altro.u.m.tensione = Math.max(0, altro.u.m.tensione - Math.min(1, ricordo.attesa / 10));
            altro.u.ricorda(p.id + ' si è scusato per il ritardo.', 4, 'sollievo', p.luogo, this.ora);
          }
        }
        if (intento === 'conferma incontro') {
          const proposta = altro.u.m.propostaIncontro;
          if (proposta?.a === p.id && proposta.dove === d.dove && proposta.quando === d.quando &&
              this.ora - proposta.inviata < 30 * 60000) {
            this.appuntamento(p.id, altro.id, proposta.dove, proposta.quando);
            delete altro.u.m.propostaIncontro;
          }
        }
        if (['chiedi strada','chiedi acqua','chiedi percorso'].includes(d.intento) && ['riposa','ascolta','parla'].includes(altro.azione))
          altro.prossima = Math.min(altro.prossima, this.ora + 60000);
        if (d.intento === 'spiega') A.ascolta(altro, testo, p.id);
        if (d.azione === 'consola') {
          altro.u.interagisci(p.id, { tipo: 'sostegno', testo });
          if (d.rispostaIncubo && altro.u.m.sogni.at(-1)?.raccontato === p.id)
            altro.u.s.emozioni.paura = Math.max(0, (altro.u.s.emozioni.paura || 0) - 1);
        }
        if (d.intento === 'accetta') this._accettaInvito(p, altro);
        if (d.intento === 'rifiuta') this._rifiutaInvito(p, altro);
      }
      let prossimo = Math.min(cambioScena, this.ora + 5 * 60000);
      for (const p of attivi) {
        if (p.prossima > this.ora) prossimo = Math.min(prossimo, p.prossima);
        if (p.viaggio && p.u.cosciente) {
          if (p.viaggio.fineSorso > this.ora) prossimo = Math.min(prossimo, p.viaggio.fineSorso);
          if (p.viaggio.ombraFino > this.ora) prossimo = Math.min(prossimo, p.viaggio.ombraFino);
          if (p.borraccia?.acqua && p.u.s.corpo.sete < 38 && p.u.s.fisiologia.acqua < 10)
            prossimo = Math.min(prossimo, this.ora + 60000);
          if (p.u.s.organi.vasi.postura !== 'in piedi' && p.u.s.corpo.sete < 30)
            prossimo = Math.min(prossimo, this.ora + 60000);
          const metriMinuto = p.u.s.organi.locomozione.velocitaMS * 60 || 70;
          const minuti = p.viaggio.restano / Math.max(1, metriMinuto);
          if (minuti < 5) {
            const arrivo = this.ora + Math.round(Math.max(.1, minuti) * 60000);
            prossimo = Math.min(prossimo, this.economico ? Math.ceil(arrivo / 60000) * 60000 : arrivo);
          }
        }
      }
      // Congela la presenza all'inizio dell'intervallo anche se qualcuno
      // perde i sensi durante il passo di simulazione.
      const svegli = new Set(attivi.filter(p => !p.viaggio && p.u.cosciente && p.ambiente.attivita !== 'dorme'));
      const dt = (prossimo - this.ora) / 60000;
      for (const p of attivi) {
        const altro = this.persone.get(p.ambiente.compagnia);
        const compagnia = svegli.has(altro) && altro.luogo === p.luogo ? altro.id : false;
        const ambiente = this.ambienteDi(p);
        const fase = p.progetto?.azione === p.azione && p.progetto.luogo === p.luogo && svegli.has(p) ? A.fase(p) : null;
        ambiente.pausa = p.azione === 'riposa' || p.azione === 'riposa gli occhi' ||
          p.azione === 'pausa di concentrazione' || p.azione === 'pausa di ascolto';
        if (p.azione === 'asciugati' && ambiente.riparato && ambiente.asciugamani)
          ambiente.asciugatura = p.u.capacitaFisiche().manualita;
        if (p.azione === 'riposa all’ombra' && ambiente.ombra) {
          ambiente.allOmbra = true;
          ambiente.pausa = true;
        }
        if (p.azione === 'cucina') ambiente.postura = 'in piedi';
        if (p.azione === 'siediti') ambiente.postura = 'seduto';
        ambiente.intensita = p.intensita ?? fase?.intensita ?? ambiente.intensita;
        ambiente.compagnia = compagnia;
        ambiente.economico = this.economico;
        if (fase) {
          ambiente.vicino = fase.vicino;
          ambiente.presa = fase.presa;
          ambiente.concentrazione = fase.concentrazione;
        }
        const prima = p.u.s.organi.locomozione.metri;
        const caliPrima = p.u.s.organi.cervello.cali;
        if (p.viaggio) {
          const v = p.viaggio;
          ambiente.metriRestanti = v.restano;
          const affanno = p.u.s.fisiologia.affanno;
          const instabile = p.u.s.organi.vasi.capogiro > .45;
          const fiato = affanno > 55 || (p.azione === 'riprendi fiato' && affanno > 20);
          const fatica = p.u.s.organi.muscoli.faticaFrenata || 0;
          const gambe = fatica > .72 || (p.azione === 'riposa le gambe' && fatica > .5);
          const sete = !instabile && !fiato && !gambe && p.borraccia?.acqua && p.u.s.corpo.sete < 38 &&
            p.u.s.fisiologia.acqua < 10 && this._sorso(p, 20) > 0;
          if (sete) v.fineSorso = this.ora + 60000;
          const beve = v.fineSorso > this.ora;
          const caldo = p.u.s.corpo.calore > 75;
          if (caldo && ambiente.ombra && ambiente.sole && (!v.prossimaOmbra || this.ora >= v.prossimaOmbra) &&
              p.u.rileva([{ senso:'vista', testo:'Un tratto in ombra' }], ambiente).length) {
            v.ombraFino = this.ora + 5 * 60000;
            v.prossimaOmbra = this.ora + 20 * 60000;
          }
          ambiente.allOmbra = ambiente.ombra && v.ombraFino > this.ora;
          const pausa = instabile || fiato || gambe || beve || ambiente.allOmbra;
          p.azione = instabile ? 'siediti' : fiato ? 'riprendi fiato' : gambe ? 'riposa le gambe' : beve ? 'bevi dalla borraccia'
            : ambiente.allOmbra ? 'riposa all’ombra' : 'cammina';
          if (pausa && p.u.cosciente) v.sosteMinuti = (v.sosteMinuti || 0) + dt;
          if (sete) v.sorsi = (v.sorsi || 0) + 1;
          ambiente.pausa = !!pausa;
          if (p.borraccia) ambiente.caricoKg = (ambiente.caricoKg || 0) + .1 + p.borraccia.acqua * .01;
          if (pausa) ambiente.postura = 'seduto';
          ambiente.attivita = pausa ? 'ferma' : 'cammina';
          if (pausa) ambiente.intensita = 0;
          else if (caldo) ambiente.intensita = Math.min(.17, ambiente.intensita ?? .38);
        }
        if (p.piatto && p.azione === 'mangia' && svegli.has(p)) this._bocconi(p,dt);
        p.u.vivi(dt, ambiente);
        if (ambiente.attivita === 'dorme' && p.u.s.sonno.causa && p.u.cosciente)
          p.prossima = prossimo;
        const atteso = p.u.m.appuntamento;
        if (atteso && p.azione === 'attendi' && p.luogo === atteso.luogo && p.u.cosciente) {
          const attesa = Math.max(0, Math.min(prossimo, atteso.ora + 15 * 60000) - Math.max(this.ora, atteso.ora)) / 60000;
          atteso.attesa = (atteso.attesa || 0) + attesa;
          p.u.m.tensione = Math.min(10, p.u.m.tensione + attesa * (.04 + .08 * p.u.s.temperamento.sensibilita));
        }
        if (p.viaggio) {
          p.viaggio.restano -= p.u.s.organi.locomozione.metri - prima;
          if (p.viaggio.restano <= 1e-7) {
            const v = p.viaggio;
            p.ultimoPercorso = { da:p.luogo, a:p.viaggio.destinazione, metri:p.viaggio.metri,
              passi: Number.isSafeInteger(v.passiIniziali) ? p.u.s.organi.locomozione.passi-v.passiIniziali : undefined,
              dislivello:v.metri*v.pendenza/Math.hypot(1,v.pendenza),
              minuti:(prossimo - p.viaggio.partenza) / 60000, sosteMinuti:p.viaggio.sosteMinuti || 0,
              sorsi:p.viaggio.sorsi || 0 };
            const tempi = p.u.m.tempiPercorsi ??= [];
            const indice = tempi.findIndex(r=>r.da===p.luogo && r.a===v.destinazione);
            const vecchio = indice>=0 ? tempi.splice(indice,1)[0] : null;
            const stesso = vecchio && vecchio.metri===v.metri && vecchio.pendenza===v.pendenza;
            const soste = p.ultimoPercorso.sosteMinuti;
            tempi.push({da:p.luogo,a:v.destinazione,metri:v.metri,pendenza:v.pendenza,ora:prossimo,
              cammino:Math.max(0,p.ultimoPercorso.minuti-soste),
              soste:stesso ? .6*soste + .4*vecchio.soste*Math.pow(.5,(prossimo-vecchio.ora)/86400000) : soste});
            if (tempi.length>32) tempi.shift();
            p.luogo = p.u.luogoAttuale = p.viaggio.destinazione;
            if (atteso?.bivio === p.luogo) {
              delete atteso.guida;
              delete atteso.bivio;
              p.u.annota('È tornato al punto di partenza e riconsidera le indicazioni ricevute.');
            }
            if (atteso?.luogo === p.luogo) {
              atteso.arrivo = prossimo;
              if (atteso.guida) {
                p.u.interagisci(atteso.guida,{tipo:'sostegno',testo:'Mi ha aiutato a trovare '+p.luogo+'.'});
                delete atteso.guida;
              }
            }
            p.u.annota('Ha raggiunto ' + p.luogo + ' a piedi.');
            p.viaggio = null;
            p.prossima = prossimo;
            p.azione = 'arrivo';
            p.ambiente.attivita = 'ferma';
            p.intensita = undefined;
          }
        }
        if (fase) {
          const esito = A.esegui(p, dt, ambiente, prossimo, p.u.s.organi.cervello.cali - caliPrima);
          if (esito && p.azione === 'cucina') {
            if (!this.ambienti.has(p.luogo)) this.ambienti.set(p.luogo, {});
            const porzioni = this.ambienti.get(p.luogo).porzioni ??= [];
            porzioni.push({ autore: p.id, ora: prossimo, quantita: 90, sale: esito.sale });
            if (porzioni.length > this.persone.size * 2) porzioni.shift();
          }
        }
      }
      this.ora = prossimo;
    }
  }
  _accettaInvito(p, altro) {
    if (altro.ambiente.compagnia !== p.id || altro.ultimaFrase?.a !== p.id ||
        this.ora - altro.ultimaFrase.ora >= 30 * 60000 || !altro.ultimaFrase.invito) return;
    altro.ultimaFrase.invito = false;
    p.u.condividiTempo(altro.id);
    altro.u.condividiTempo(p.id);
  }
  _rifiutaInvito(p, altro) {
    if (!altro.ultimaFrase?.invito || altro.ultimaFrase.a !== p.id ||
        this.ora - altro.ultimaFrase.ora >= 30 * 60000) return;
    altro.ultimaFrase.invito = false;
    if (altro.ambiente.compagnia === p.id) altro.ambiente.compagnia = false;
    if (p.ambiente.compagnia === altro.id) p.ambiente.compagnia = false;
    altro.prossima = Math.min(altro.prossima, this.ora + 60000);
    const relazione = altro.u._relazione(p.id, true);
    if (relazione) relazione.pausaInviti = this.ora + 60 * 60000;
  }
}

function creaCasa(numero = 4, ora = Date.now()) {
  if (!Number.isSafeInteger(numero) || numero < 1) throw new RangeError('Numero di persone non valido');
  const mondo = new Comunita({ ora });
  mondo.ambienti.set('casa', { temperatura:19, riparato:true, asciugamani:true, luce: .65, rumore: .1, attivitaDisponibili: ['leggi','disegna','calcola','cucina'], stimoli: [
    { senso: 'vista', testo: 'Libri e matite sul tavolo', intensita: .85 },
    { senso: 'udito', testo: 'Il ticchettio di un orologio', intensita: .45 },
    { senso: 'olfatto', testo: 'Profumo di pane tostato', alimento:'pane e formaggio', intensita: .7 },
    { senso: 'tatto', testo: 'Il tessuto della maglia sulla pelle', contatto: true, intensita: .4 }
  ] });
  const nomi = ['Ada', 'Elia', 'Nora', 'Luca', 'Alba', 'Ivo', 'Lea', 'Leo', 'Sveva', 'Carlo', 'Zoe', 'Paolo'];
  for (let i = 0; i < numero; i++) {
    const id = nomi[i % nomi.length] + (i >= nomi.length ? ' ' + (1 + Math.floor(i / nomi.length)) : '');
    const u = mondo.aggiungi(id, 'casa');
    u.impostaPersonalita({ temperamento: { socialita: Math.random(), esplorazione: Math.random(),
      sensibilita: Math.random(), perseveranza: Math.random() } });
    u.s.corpo.energia = 55 + Math.random() * 40;
  }
  return mondo;
}

function creaQuartiere(numero = 4, ora = Date.now()) {
  const mondo = creaCasa(numero, ora);
  for (const p of mondo.persone.values()) p.borraccia = { capacita:50, acqua:50 };
  mondo.ambienti.set('piazza', { esterno:true, temperatura:18, sole:true, luce: .8, rumore: .35, servizi: ['bevi'], attivitaDisponibili: [],
    stimoli: [{ senso: 'udito', testo: 'Acqua che scorre nella fontana' },
      { senso: 'vista', testo: 'Una fontana tra le panchine' }] });
  mondo.ambienti.set('parco', { esterno:true, temperatura:18, sole:true, ombra:true, luce: .7, rumore: .12, servizi: [], attivitaDisponibili: [],
    stimoli: [{ senso: 'olfatto', testo: 'Erba appena tagliata' }, { senso: 'udito', testo: 'Cinguettii tra i rami' }] });
  mondo.collega('casa','piazza',180,.02);
  mondo.collega('piazza','parco',240,.04);
  return mondo;
}

function scegli(scena) {
  let d = sceltaLocale(scena);
  const m = scena.orientamento;
  if (d.azione === 'bevi' && scena.borraccia?.acqua && m && !m.qui.includes('bevi'))
    d = { azione:'bevi dalla borraccia', quantita: Math.min(30, scena.borraccia.acqua), durata:3 };
  if (d.azione === 'cammina' && d.destinazione && !scena.appuntamento &&
      scena.borraccia && scena.borraccia.acqua < scena.borraccia.capacita * .4 && m?.qui.includes('bevi'))
    d = { azione:'riempi la borraccia', durata:2, destinazione:d.destinazione };
  if (m && servizi.includes(d.azione) && !m.qui.includes(d.azione)) {
    const disponibili = scena.presenti.filter(x => !x.dorme && !x.limite && !x.frattura && x.fiducia >= 2);
    const guida = disponibili.sort((a,b) => b.fiducia - a.fiducia)[0];
    if (d.azione === 'bevi' && scena.borraccia && guida && scena.vede &&
        scena.ultimaFrase?.intento !== 'chiedi acqua' && scena.ultimaFrase?.intento !== 'chiedi strada')
      return { azione:'parla', a:guida.id, intento:'chiedi acqua',
        parole:'Mi puoi versare un po’ d’acqua nella borraccia?', durata:5 };
    const chiesto = scena.ultimaFrase?.intento === 'chiedi strada' &&
      scena.ultimaFrase.servizio === d.azione && scena.ultimaFrase.luogo === scena.luogo;
    const consiglio = chiesto && scena.messaggi.findLast(x => x.intento === 'indica strada' &&
      x.da === scena.ultimaFrase.a && x.luogo === scena.luogo && x.servizio === d.azione &&
      disponibili.some(y => y.id === x.da) && scena.uscite.some(v => v.destinazione === x.via));
    const destinazione = m.percorsi[d.azione] || consiglio?.via || m.esplora;
    if (!m.percorsi[d.azione] && !chiesto && guida)
      return { azione: 'parla', a: guida.id, intento: 'chiedi strada', servizio: d.azione,
        parole: domandeStrada[d.azione], durata: 5 };
    if (destinazione && scena.capacita.mobilita > .2 && scena.bisogni.respirare < 6)
      d = { azione: 'cammina', attivita: 'cammina', destinazione, durata: 5, attenzione: 'raggiungere ' + destinazione,
        guida: consiglio?.via === destinazione ? consiglio.da : undefined, servizio: d.azione };
    else if (d.azione !== 'dormi') d = { azione: 'riposa', durata: 5 };
  }
  // Allinea le routine domestiche per evitare che la pausa di un solo
  // abitante frammenti il calcolo di tutta la casa. Allarmi sempre immediati.
  if (scena.economico && !scena.percezioni?.some(x => x.pericolo) && d.durata % 5)
    d.durata = Math.max(5, Math.round(d.durata / 5) * 5);
  return d;
}

function sceltaLocale({ bisogni: b, presenti, messaggi, oraInterna, ultimaFrase, emozioni, percezioni = [], vede = true, viaSuggerita,
  orientamento, luogo, ora, appuntamento, capogiro, fraseSospesa, voceStanca, borraccia, ombra, riparato, bagnato = 0, asciugamani, risveglio,
  progetto, uscite = [], dettagli = vede, attivitaDisponibili = ['disegna','leggi'], zuppa, faticaVista = 0, lettura, dubbio, risposta, sogno,
  vigilanza, capacita, rigidita, precedente, indole, pratica, caliRecenti = 0, preferenzaZuppa = 0,
  faticaMandibola = 0, secchezza = 0, pastoSospeso = false, sforzoAscolto = 0 }) {
  const allarme = percezioni.find(x => x.pericolo);
  if (allarme) return { azione: allarme.senso === 'tatto' ? 'ritrai la mano' : 'cerca riparo', durata: 2 };
  if (capogiro > .45) return { azione: 'siediti', durata: 3 };
  if (b.appartarsi > 6) return { azione: 'bagno', durata: 5 };
  if (b.bere > 5) return { azione: 'bevi', quantita: 40, durata: 3 };
  const partenza = appuntamento?.partenza <= ora && luogo !== appuntamento.luogo && orientamento?.tappa;
  if (partenza && capacita.mobilita > .2 && capacita.resistenza >= .45 &&
      !(b.respirare > 5 || b.riposare > 8 || b.mangiare > 8 || b.scaldarsi > 5 || b.rinfrescarsi > 5))
    return {azione:'cammina',attivita:'cammina',destinazione:orientamento.tappa,durata:5};
  const turnoATavola = pastoSospeso && (fraseSospesa || (richiedeRisposta(messaggi?.at(-1)) &&
    presenti?.some(x=>x.id===messaggi.at(-1).da && !x.dorme && !x.limite)));
  if (pastoSospeso && !turnoATavola) return {azione:'mangia',ritmoPasto:true,durata:5};
  if (risveglio === 'il rumore' || risveglio === 'la luce intensa')
    return { azione:'si sveglia', durata:5, attenzione:risveglio };
  if (!riparato && orientamento?.percorsi.riparo && (b.scaldarsi > 3 || bagnato > 10 || b.rinfrescarsi > 6) &&
      capacita.mobilita > .2 && b.respirare < 5)
    return { azione:'cammina', attivita:'cammina', destinazione:orientamento.percorsi.riparo,
      attenzione:'tornare al riparo', durata:5 };
  if (riparato && asciugamani && bagnato > 10 && precedente !== 'asciugati')
    return { azione:'asciugati', durata:5 };
  if (ombra && b.rinfrescarsi > 3 && precedente !== 'riposa all’ombra')
    return { azione:'riposa all’ombra', durata:10 };
  const profumo = percezioni.some(x => x.senso === 'olfatto' && x.testo.includes('pane tostato'));
  const vuoleZuppa = !!zuppa && preferenzaZuppa + .9 * faticaMandibola + .6 * secchezza >= -.25;
  const senteZuppa = percezioni.some(x => x.senso === 'olfatto' && x.testo === 'Profumo di zuppa di verdure');
  if (!turnoATavola && b.mangiare > (vuoleZuppa ? (senteZuppa ? 3.5 : 4) : profumo ? 4 : 5))
    return { azione: 'mangia', zuppa: vuoleZuppa, oggetto: 'pane e formaggio', quantita: 45, durata: 25, ritmoPasto:true,
    profilo: { durezza: .75, sapori: { salato: .85, umami: .55 }, composizione: { grassi: .22, proteine: .18, fibre: .05, sale: .4 },
      aroma: 'Profumo di pane tostato', consistenza: 'Crosta croccante tra i denti' } };
  if (oraInterna >= 23 || oraInterna < 7 || b.riposare > 8)
    return { azione: 'dormi', attivita: 'dorme', durata: 90 };
  if (b.respirare > 5 || capacita.resistenza < .45)
    return { azione: 'riprendi fiato', durata: 5 };
  if (appuntamento) {
    const minuti = (appuntamento.ora - ora) / 60000;
    if (luogo === appuntamento.luogo && minuti <= 15) {
      const atteso = presenti.find(x => x.id === appuntamento.chi && !x.dorme && !x.limite);
      if (atteso && minuti <= 0) {
        const tardi = appuntamento.arrivo > appuntamento.ora + 2 * 60000;
        return { azione:'incontra', a:atteso.id, durata:10, intento:tardi ? 'scuse ritardo' : undefined,
          parole:tardi ? 'Scusa per il ritardo, sono arrivato solo adesso.' : undefined };
      }
      return { azione:'attendi', durata: Math.min(5, Math.max(1, Math.ceil(minuti))) };
    }
    if (luogo !== appuntamento.luogo && orientamento?.tappa && capacita.mobilita > .2 &&
        minuti <= (appuntamento.margine ?? 5) + (appuntamento.viaggioMinuti ?? orientamento.distanza / (60 * capacita.mobilita)))
      return { azione:'cammina', attivita:'cammina', destinazione:orientamento.tappa, durata:5 };
    if (luogo !== appuntamento.luogo && !orientamento?.tappa && orientamento?.esplora &&
        vede && minuti <= 15 && capacita.mobilita > .2) {
      const nota=appuntamento.consiglio, richiesta=appuntamento.richiesta;
      if (nota?.luogo===luogo && ora-nota.ora<15*60000 && uscite.some(x=>x.destinazione===nota.via))
        return {azione:'cammina',attivita:'cammina',destinazione:nota.via,durata:5};
      const guida=presenti.find(x=>x.id!==appuntamento.chi && !x.limite && !x.frattura && !x.dorme && x.fiducia>=2);
      if (guida && (richiesta?.luogo!==luogo || ora-richiesta.ora>=10*60000))
        return {azione:'parla',a:guida.id,intento:'chiedi percorso',meta:appuntamento.luogo,
          parole:'Sai come arrivare a '+appuntamento.luogo+'?',privato:true,durata:5};
      return {azione:'cammina',attivita:'cammina',destinazione:orientamento.esplora,
        attenzione:'cercare la strada per '+appuntamento.luogo,durata:5};
    }
    if (minuti <= 15 && minuti > 0) return { azione:'preparati', durata: 3 };
  }
  if (rigidita > .4 && capacita.mobilita > .5)
    return { azione: 'sgranchisciti', attivita: 'cammina', intensita: .15, durata: 6 };
  if (precedente === 'riempi la borraccia' && borraccia?.meta && uscite.some(x => x.destinazione === borraccia.meta))
    return { azione:'cammina', attivita:'cammina', destinazione:borraccia.meta, durata:5 };
  const svegli = presenti.filter(x => !x.dorme && !x.limite);
  const ultimo = messaggi.at(-1);
  const interlocutore = svegli.find(x => x.id === ultimo?.da);
  if (ultimo?.intento === 'racconta incubo' && interlocutore && !interlocutore.frattura && b.riposare < 6)
    return { azione:'consola', a:ultimo.da, parole:'Che spavento. Se vuoi resto qui con te.', durata:8, rispostaIncubo:true };
  if (fraseSospesa && (!ultimo || ultimo.da === fraseSospesa.a))
    return { ...fraseSospesa, ripetizione: true, volume: .9, durata: 3 };
  if (ultimo?.confuso && sforzoAscolto > .6 && ['turni','chiarimento'].includes(ultimaFrase?.intento))
    return {azione:'pausa di ascolto',durata:3};
  if (ultimo?.confuso && ultimaFrase?.intento !== 'turni') {
    const gruppo = svegli.filter(x=>messaggi.some(m=>m.confuso && m.ora===ultimo.ora && m.da===x.id));
    if (gruppo.length>1) return {azione:'parla',intento:'turni',parole:'Potete ripetere uno alla volta?',durata:gruppo.length+1};
  }
  if (ultimo?.confuso && ultimaFrase?.a === ultimo.da && ultimaFrase.intento === 'chiarimento')
    return { azione: 'ascolta', durata: 5 };
  if (ultimo?.confuso && svegli.some(x => x.id === ultimo.da))
    return { azione: 'parla', a: ultimo.da, intento: 'chiarimento', parole: 'Non ho capito, puoi ripetere?', durata: 1 };
  if ((ultimo?.intento === 'chiarimento' || ultimo?.testo === 'Non ho capito, puoi ripetere?') && interlocutore)
    return ultimaFrase?.a === ultimo.da
      ? { azione: 'parla', a: ultimo.da, parole: ultimaFrase.testo, volume: 1, durata: 3, ripetizione: true,
          intento: ultimaFrase.intento, servizio: ultimaFrase.servizio, via: ultimaFrase.via,
          dove: ultimaFrase.dove, quando: ultimaFrase.quando, meta:ultimaFrase.meta, privato: ultimaFrase.privato }
      : { azione: 'parla', a: ultimo.da, parole: 'Ho perso il filo.', durata: 2 };
  if (richiedeRisposta(ultimo) && interlocutore) {
    if (ultimo.intento === 'invito' && (voceStanca || pastoSospeso) && vede) {
      const no = interlocutore.frattura || emozioni.rabbia > 6;
      return { azione: no ? 'scuoti il capo' : 'annuisci', a: ultimo.da, durata: no ? 2 : 10 };
    }
    if (interlocutore.frattura || emozioni.rabbia > 6)
      return { azione: 'parla', a: ultimo.da, intento: 'rifiuta', parole: 'Ho bisogno di stare un po’ per conto mio.', durata: 2 };
    if (ultimo.intento === 'chiedi acqua') {
      if (vede && borraccia?.acqua > 10 && b.bere < 4 && capacita.manualita >= .35)
        return { azione:'versa acqua', a:ultimo.da, durata:2 };
      return { azione:'parla', a:ultimo.da, parole:'Mi dispiace, ora non posso.', durata:2 };
    }
    if (ultimo.intento === 'proponi incontro') {
      if (appuntamento || ultimo.quando <= ora || !ultimo.dove || b.riposare > 6)
        return { azione:'parla', a:ultimo.da, parole:'Stavolta non riesco.', durata:3 };
      return { azione:'parla', a:ultimo.da, parole:'Va bene, ci vediamo lì.', durata:5,
        intento:'conferma incontro', quando:ultimo.quando, dove:ultimo.dove };
    }
    if (ultimo.intento==='chiedi percorso' && ultimo.luogo===luogo)
      return {azione:'parla',a:ultimo.da,intento:viaSuggerita?'indica percorso':'incerto',
        via:viaSuggerita,meta:ultimo.meta,privato:true,durata:3,
        parole:viaSuggerita?'Vai verso '+viaSuggerita+'.':'Non so come arrivarci.'};
    if (ultimo.intento === 'chiedi strada' && ultimo.luogo === luogo && servizi.includes(ultimo.servizio)) {
      const via = orientamento?.percorsi[ultimo.servizio];
      return { azione: 'parla', a: ultimo.da, intento: via ? 'indica strada' : 'incerto',
        servizio: ultimo.servizio, via, parole: via ? 'Prendi la strada verso ' + via + '.' : 'Non conosco la strada.', durata: 5 };
    }
    if (ultimo.intento === 'domanda')
      return { azione: 'parla', a: ultimo.da, intento: risposta ? 'spiega' : 'incerto',
        parole: risposta || 'Non me lo ricordo.', durata: 4 };
    if (ultimo.intento === 'lettura')
      return { azione: 'parla', a: ultimo.da, parole: 'Mi incuriosisce, raccontami ancora.', durata: 6 };
    if (ultimo.intento === 'invito')
      return { azione: 'parla', a: ultimo.da, intento: 'accetta', parole: 'Sì, mi fa piacere.', durata: 10 };
    return { azione:'parla', a:ultimo.da, intento:'incerto', parole:'Non saprei.', durata:2 };
  }
  if (sogno?.frase && !ultimaFrase && !progetto) {
    const confidente = svegli.find(x => !x.frattura && !x.pausaInviti && x.fiducia >= 4 && x.affetto >= 2);
    if (confidente) return { azione:'parla', a:confidente.id, durata:5,
      intento:sogno.incubo ? 'racconta incubo' : 'racconta sogno',
      parole:(sogno.incubo ? 'Ho avuto un incubo. ' : 'Ho fatto un sogno. ') + sogno.frase + '…' };
  }
  const fragile = svegli.find(x => x.fiducia >= 2 && !x.frattura && /abbassa lo sguardo|si irrigidisce/.test(x.aspetto));
  if (fragile && b.riposare < 5 && ultimaFrase?.a !== fragile.id)
    return { azione: 'consola', a: fragile.id, parole: 'Se vuoi parlarne, ti ascolto.', durata: 8 };
  const invitabili = svegli.filter(x => !x.pausaInviti);
  if (invitabili.length && (b.compagnia > 4 || (!ultimaFrase && !progetto && Math.random() < .18 * indole.socialita))) {
    const punteggio = x => x.affetto + x.fiducia - 3 * x.frattura + Math.random() * 4;
    const a = invitabili.map(x => ({ id: x.id, punti: punteggio(x) })).sort((x, y) => y.punti - x.punti)[0].id;
    if (dubbio && precedente !== 'parla')
      return { azione: 'parla', a, intento: 'domanda', parole: dubbio, durata: 8 };
    if (!appuntamento && !ultimaFrase && oraInterna < 21 && uscite.length &&
        invitabili.some(x => x.id === a && !x.frattura && x.fiducia >= 2.5) && Math.random() < .25) {
      const dove = uscite[Math.floor(Math.random() * uscite.length)].destinazione;
      return { azione:'parla', a, parole:'Ci vediamo tra un’ora a ' + dove + '?',
        intento:'proponi incontro', quando:ora + 36e5, dove, durata:10 };
    }
    if (lettura && Math.random() < .5)
      return { azione: 'parla', a, intento: 'lettura', parole: 'Ho letto questo. ' + lettura + ' Che ne pensi?', durata: 10 };
    return { azione: 'parla', a, intento: 'invito', parole: 'Ti va di stare un po’ insieme?', durata: 25 };
  }
  if (caliRecenti >= 2) return { azione:'pausa di concentrazione', durata:10 };
  if (b.riposare > 6) return { azione: 'riposa', durata: 20 };
  if (faticaVista > .67) return { azione: 'riposa gli occhi', durata: 8 };
  if (progetto?.qui && (!progetto.vicino || dettagli) && attivitaDisponibili.includes(progetto.azione))
    return { azione: progetto.azione, attenzione: progetto.nome, durata: 15 };
  if (!dettagli) return { azione: 'ascolta', durata: 5 };
  const possibile = azione => !progetto && attivitaDisponibili.includes(azione);
  if (possibile('cucina') && !zuppa && b.mangiare > 1 && capacita.manualita > .55 && Math.random() < .55)
    return { azione: 'cucina', durata: 15 };
  const interesse = precedente === 'disegna' ? .6 * indole.perseveranza : b.esplorare / 12 + pratica / 50;
  if (possibile('disegna') && capacita.manualita > .6 && vigilanza > 3 && Math.random() < .15 + interesse)
    return { azione: 'disegna', durata: 10 + Math.round(20 * indole.perseveranza), attenzione: 'le proporzioni del disegno' };
  if (capacita.mobilita > .45 && Math.random() < .25 + indole.esplorazione * .35)
    return { azione: 'cammina', attivita: 'cammina', intensita: .38 * capacita.mobilita, durata: 10,
      destinazione: !progetto && uscite.length ? uscite[Math.floor(Math.random() * uscite.length)].destinazione : undefined };
  if (possibile('calcola') && vigilanza >= 5 && Math.random() < .35) return { azione: 'calcola', durata: 12 };
  return possibile('leggi') ? { azione: 'leggi', durata: vigilanza < 4 ? 8 : 30 } : { azione: 'riposa', durata: 8 };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { Comunita, creaCasa, creaQuartiere, scegli };
else root.Homunculus = { Comunita, creaCasa, creaQuartiere, scegli };
})(globalThis);
