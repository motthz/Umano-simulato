'use strict';
(function (root) {
const Umano = typeof module !== 'undefined' && module.exports ? require('./umano.js').Umano : root.Umano;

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

  aggiungi(id, luogo, { stato, ambiente = {}, prossima = this.ora, messaggi = [], azione = '', intensita, cursore = 0, ultimaFrase = null } = {}) {
    if (typeof id !== 'string' || !id.trim() || !luogo || this.persone.has(id)) throw new Error('Servono nome univoco e luogo');
    if (!Number.isSafeInteger(cursore) || cursore < 0) cursore = 0;
    const u = new Umano(stato ? structuredClone(stato) : { nome: id, ora: this.ora });
    u.luogoAttuale = luogo;
    this.persone.set(id, { id, luogo, u, ambiente: { ...ambiente }, prossima, messaggi: messaggi.slice(-6), azione, intensita, cursore, ultimaFrase });
    return u;
  }

  toJSON() {
    const persone = Array.from(this.persone.values(), ({ u, posizione, ...p }) => ({ ...p, stato: u.stato }));
    return { ora: this.ora, economico: this.economico, limitePresenti: this.limitePresenti, persone,
      ambienti: Object.fromEntries(this.ambienti) };
  }

  ambienteDi(p) {
    const comune = this.ambienti.get(p.luogo) || {};
    const ambiente = { ...comune, ...p.ambiente };
    if (comune.stimoli && p.ambiente.stimoli) ambiente.stimoli = [...comune.stimoli, ...p.ambiente.stimoli];
    return ambiente;
  }

  // In una folla l'attenzione cambia a ogni turno. Prima vengono gli
  // interlocutori appena sentiti, poi chi entra nel campo di attenzione.
  _vicini(p, stanza, messaggi) {
    const n = stanza.length;
    if (!this.economico || n <= this.limitePresenti + 1) return stanza.filter(x => x !== p);
    const visti = new Set();
    for (let i = messaggi.length - 1; i >= 0 && visti.size < this.limitePresenti; i--) {
      const x = this.persone.get(messaggi[i].da);
      if (x && x !== p && x.luogo === p.luogo && x.u.cosciente) visti.add(x);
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
    if (!Number.isSafeInteger(minuti) || minuti < 0) throw new RangeError('Minuti interi richiesti');
    const fine = this.ora + minuti * 60000;
    while (this.ora < fine) {
      const attivi = [], stanze = new Map(), scelte = [], aspetti = new Map();
      for (const p of this.persone.values()) {
        if (!p.u.vivo) continue;
        attivi.push(p);
        if (!p.u.cosciente) continue;
        if (!stanze.has(p.luogo)) stanze.set(p.luogo, []);
        const stanza = stanze.get(p.luogo);
        p.posizione = stanza.length;
        stanza.push(p);
      }
      if (!attivi.length) { this.ora = fine; break; }
      // Le scelte sono simultanee: nessuno legge in anticipo la risposta altrui.
      for (const p of attivi) {
        if (!p.u.cosciente || p.prossima > this.ora) continue;
        const stanza = stanze.get(p.luogo);
        const messaggi = p.messaggi.filter(m => this.ora - m.ora < 30 * 60000).map(m => ({ ...m }));
        const vicini = this._vicini(p, stanza, messaggi);
        const ambiente = this.ambienteDi(p);
        const percezioni = p.u.rileva(ambiente.stimoli, ambiente);
        const vede = p.u.percepisci([{ senso: 'vista', testo: 'una figura', intensita: .85 }], ambiente).length > 0;
        const percepiti = vede ? vicini : vicini.filter(x => messaggi.some(m => m.da === x.id));
        const presenti = percepiti.map(x => {
          if (!aspetti.has(x)) aspetti.set(x, x.u.aspetto());
          const legame = p.u._relazione(x.id);
          return { id: x.id, aspetto: vede ? aspetti.get(x) : '', dorme: vede && x.ambiente.attivita === 'dorme',
            fiducia: legame?.rapporto.fiducia ?? 2, affetto: legame?.rapporto.affetto ?? 1,
            limite: legame?.limite || '', frattura: legame?.frattura || 0 };
        });
        const ultimaFrase = p.ultimaFrase && this.ora - p.ultimaFrase.ora < 30 * 60000 ? { ...p.ultimaFrase } : null;
        const d = scegli({ id: p.id, luogo: p.luogo, ora: this.ora, presenti, messaggi, ultimaFrase,
          percezioni, vede, personeNellaStanza: vede ? stanza.length : undefined, emozioni: { ...p.u.s.emozioni },
          oraInterna: ((new Date(this.ora).getHours() - 2 * p.u.s.ritmo.cronotipo) + 24) % 24,
          vigilanza: p.u.vigilanza(), capacita: p.u.capacitaFisiche(),
          rigidita: p.u.s.organi.articolazioni.rigidita, precedente: p.azione,
          indole: { ...p.u.s.temperamento }, pratica: p.u.m.abilita.disegno || 0,
          bisogni: p.u.bisogni(), corpo: p.u.sensazioniCorpo() });
        if (!d || typeof d.then === 'function') throw new TypeError('Serve una scelta sincrona');
        scelte.push({ p, d, altro: percepiti.find(x => x.id === d.a) });
      }
      for (const { p } of scelte) p.messaggi = [];
      for (const { p, d, altro } of scelte) {
        p.cursore = (p.cursore + this.limitePresenti) % stanze.get(p.luogo).length;
        p.prossima = this.ora + 60000 * (Number.isSafeInteger(d.durata) && d.durata > 0 ? d.durata : 5);
        p.azione = d.azione;
        p.ambiente.attivita = d.attivita || 'ferma';
        p.intensita = d.intensita;
        p.ambiente.compagnia = altro?.id || false;
        p.u.applicaDecisione(d, { luogo: p.luogo, ora: this.ora, compagno: altro?.id || '' });
        if (d.azione === 'mangia') p.u.mangia(d.quantita, d.oggetto, d.profilo);
        if (d.azione === 'bevi') p.u.bevi(d.quantita, d.oggetto, d.profilo);
        if (d.azione === 'bagno') p.u.elimina();
      }
      for (const { p, d, altro } of scelte) {
        if (!altro || altro.ambiente.attivita === 'dorme' || !d.parole) continue;
        const voce = { testo: String(d.parole), senso: 'udito', intensita: d.volume ?? .7 };
        const ambiente = this.ambienteDi(altro);
        const [testo] = altro.u.senti([voce], ambiente).map(x => x.testo);
        p.ultimaFrase = { a: altro.id, testo: voce.testo.slice(0, 220), ora: this.ora };
        const suono = testo || altro.u.senti([{ ...voce, testo: 'una voce indistinta', intensita: Math.min(1, voce.intensita * 1.5) }], ambiente)[0];
        if (!suono && !testo) continue;
        altro.messaggi.push({ da: p.id, testo: testo || '', confuso: !testo, ora: this.ora });
        altro.messaggi = altro.messaggi.slice(-6);
        if (!testo) {
          altro.u.annota('Ha sentito la voce di ' + p.id + ' senza capire le parole.');
          continue;
        }
        if (!altro.ambiente.compagnia) altro.ambiente.compagnia = p.id;
        altro.u.annota(p.id + ' ha detto: ' + testo);
        if (d.azione === 'consola') altro.u.interagisci(p.id, { tipo: 'sostegno', testo });
      }
      let prossimo = Math.min(fine, this.ora + 5 * 60000);
      for (const p of attivi) if (p.prossima > this.ora) prossimo = Math.min(prossimo, p.prossima);
      // Congela la presenza all'inizio dell'intervallo anche se qualcuno
      // perde i sensi durante il passo di simulazione.
      const svegli = new Set(attivi.filter(p => p.u.cosciente && p.ambiente.attivita !== 'dorme'));
      for (const p of attivi) {
        const altro = this.persone.get(p.ambiente.compagnia);
        const compagnia = svegli.has(altro) && altro.luogo === p.luogo ? altro.id : false;
        const dt = (prossimo - this.ora) / 60000;
        const prima = p.u.m.abilita.disegno || 0;
        const ambiente = this.ambienteDi(p);
        p.u.vivi(dt, { ...ambiente, intensita: p.intensita ?? ambiente.intensita, compagnia, economico: this.economico });
        if (p.azione === 'disegna' && p.u.cosciente) {
          const qualita = p.u.capacitaFisiche().manualita * (.4 + .06 * p.u.vigilanza());
          const dopo = p.u.esercita('disegno', dt * .008 * qualita / (1 + prima / 4));
          if (prima < 3 && dopo >= 3)
            p.u.ricorda('Per la prima volta il disegno somiglia a quello che avevo in mente.', 6, 'gioia', p.luogo);
        }
      }
      this.ora = prossimo;
    }
  }
}

function creaCasa(numero = 4, ora = Date.now()) {
  if (!Number.isSafeInteger(numero) || numero < 1) throw new RangeError('Numero di persone non valido');
  const mondo = new Comunita({ ora });
  mondo.ambienti.set('casa', { luce: .65, rumore: .1, stimoli: [
    { senso: 'vista', testo: 'Libri e matite sul tavolo', intensita: .85 },
    { senso: 'udito', testo: 'Il ticchettio di un orologio', intensita: .45 },
    { senso: 'olfatto', testo: 'Profumo di pane tostato', intensita: .7 },
    { senso: 'tatto', testo: 'Il tessuto della maglia sulla pelle', contatto: true, intensita: .4 }
  ] });
  const nomi = ['Ada', 'Elia', 'Nora', 'Luca', 'Alba', 'Ivo', 'Lea', 'Leo', 'Sveva', 'Carlo', 'Zoe', 'Paolo'];
  for (let i = 0; i < numero; i++) {
    const id = nomi[i % nomi.length] + (i >= nomi.length ? ' ' + (1 + Math.floor(i / nomi.length)) : '');
    const u = mondo.aggiungi(id, 'casa', { ambiente: { temperatura: 19, riparato: true } });
    u.impostaPersonalita({ temperamento: { socialita: Math.random(), esplorazione: Math.random(),
      sensibilita: Math.random(), perseveranza: Math.random() } });
    u.s.corpo.energia = 55 + Math.random() * 40;
  }
  return mondo;
}

// Scenario domestico con dispensa, acqua, bagno e letti sempre disponibili.
function scegli({ bisogni: b, presenti, messaggi, oraInterna, ultimaFrase, emozioni, percezioni = [], vede = true,
  vigilanza, capacita, rigidita, precedente, indole, pratica }) {
  const allarme = percezioni.find(x => x.pericolo);
  if (allarme) return { azione: allarme.senso === 'tatto' ? 'ritrai la mano' : 'cerca riparo', durata: 2 };
  if (b.appartarsi > 6) return { azione: 'bagno', durata: 5 };
  if (b.bere > 5) return { azione: 'bevi', quantita: 40, durata: 3 };
  const profumo = percezioni.some(x => x.senso === 'olfatto' && x.testo.includes('pane tostato'));
  if (b.mangiare > (profumo ? 4 : 5)) return { azione: 'mangia', oggetto: 'pane e formaggio', quantita: 45, durata: 25,
    profilo: { sapori: { salato: .85, umami: .55 }, aroma: 'Profumo di pane tostato', consistenza: 'Crosta croccante tra i denti' } };
  if (oraInterna >= 23 || oraInterna < 7 || b.riposare > 8)
    return { azione: 'dormi', attivita: 'dorme', durata: 90 };
  if (b.respirare > 5 || capacita.resistenza < .45)
    return { azione: 'riprendi fiato', durata: 5 };
  if (rigidita > .4 && capacita.mobilita > .5)
    return { azione: 'sgranchisciti', attivita: 'cammina', intensita: .15, durata: 6 };
  const svegli = presenti.filter(x => !x.dorme && !x.limite);
  const ultimo = messaggi.at(-1);
  const interlocutore = svegli.find(x => x.id === ultimo?.da);
  if (ultimo?.confuso && svegli.some(x => x.id === ultimo.da))
    return { azione: 'parla', a: ultimo.da, parole: 'Non ho capito, puoi ripetere?', durata: 1 };
  if (ultimo?.testo === 'Non ho capito, puoi ripetere?' && interlocutore)
    return ultimaFrase?.a === ultimo.da
      ? { azione: 'parla', a: ultimo.da, parole: ultimaFrase.testo, volume: 1, durata: 3 }
      : { azione: 'parla', a: ultimo.da, parole: 'Ho perso il filo.', durata: 2 };
  if (ultimo?.testo.endsWith('?') && interlocutore) {
    if (interlocutore.frattura || emozioni.rabbia > 6)
      return { azione: 'parla', a: ultimo.da, parole: 'Ho bisogno di stare un po’ per conto mio.', durata: 2 };
    return { azione: 'parla', a: ultimo.da, parole: 'Sì, mi fa piacere.', durata: 10 };
  }
  const fragile = svegli.find(x => x.fiducia >= 2 && !x.frattura && /abbassa lo sguardo|si irrigidisce/.test(x.aspetto));
  if (fragile && b.riposare < 5 && ultimaFrase?.a !== fragile.id)
    return { azione: 'consola', a: fragile.id, parole: 'Se vuoi parlarne, ti ascolto.', durata: 8 };
  if (svegli.length && b.compagnia > 4) {
    const punteggio = x => x.affetto + x.fiducia - 3 * x.frattura + Math.random() * 4;
    const a = svegli.map(x => ({ id: x.id, punti: punteggio(x) })).sort((x, y) => y.punti - x.punti)[0].id;
    return { azione: 'parla', a, parole: 'Ti va di stare un po’ insieme?', durata: 25 };
  }
  if (b.riposare > 6) return { azione: 'riposa', durata: 20 };
  if (!vede) return { azione: 'ascolta', durata: 5 };
  const interesse = precedente === 'disegna' ? .6 * indole.perseveranza : b.esplorare / 12 + pratica / 50;
  if (capacita.manualita > .6 && vigilanza > 3 && Math.random() < interesse)
    return { azione: 'disegna', durata: 10 + Math.round(20 * indole.perseveranza), attenzione: 'le proporzioni del disegno' };
  if (capacita.mobilita > .45 && Math.random() < .25 + indole.esplorazione * .35)
    return { azione: 'cammina', attivita: 'cammina', intensita: .38 * capacita.mobilita, durata: 10 };
  return { azione: 'leggi', durata: vigilanza < 4 ? 8 : 30 };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { Comunita, creaCasa, scegli };
else root.Homunculus = { Comunita, creaCasa, scegli };
})(globalThis);
