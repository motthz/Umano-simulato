'use strict';
(function (root) {
// I programmi sono condivisi. Ogni persona conserva solo la posizione e
// i risultati intermedi del proprio lavoro.
const programmi = {
  disegna: { abilita: 'disegno', fasi: [
    { nome: 'studia le proporzioni', minuti: 4, concentrazione: .7, vicino: .6 },
    { nome: 'traccia i contorni', minuti: 9, concentrazione: .8, vicino: .8, presa: .65 },
    { nome: 'rifinisce i dettagli', minuti: 6, concentrazione: .9, vicino: 1, presa: .85 }
  ] },
  leggi: { abilita: 'lettura', fasi: [
    { nome: 'legge il testo', minuti: 7, concentrazione: .7, vicino: 1 },
    { nome: 'ricostruisce il senso', minuti: 4, concentrazione: .9 },
    { nome: 'controlla sul libro', minuti: 3, concentrazione: .6, vicino: .8 }
  ] },
  cucina: { abilita: 'cucina', fasi: [
    { nome: 'taglia le verdure', minuti: 6, concentrazione: .7, vicino: .6, presa: .8, intensita: .16 },
    { nome: 'mescola la zuppa', minuti: 9, concentrazione: .35, presa: .4, intensita: .1 },
    { nome: 'assaggia e regola il sale', minuti: 2, concentrazione: .65, presa: .15 }
  ] },
  calcola: { abilita: 'calcolo', fasi: [
    { nome: 'incolonna le spese', minuti: 2, concentrazione: .6, vicino: .8, presa: .4 },
    { nome: 'somma con i riporti', minuti: 4, concentrazione: 1, vicino: .9, presa: .4 },
    { nome: 'ricontrolla il totale', minuti: 3, concentrazione: .85, vicino: .8 }
  ] }
};
const brani = [
  'La luce entra dalla finestra e il vaso proietta un’ombra sul tavolo.',
  'La pioggia riempie la cisterna che alimenta l’orto.',
  'Il traghetto salpa prima che il ponte venga riaperto.',
  'Il vento gira la ruota del mulino e la macina frantuma il grano.',
  'La neve si scioglie e il torrente si ingrossa.',
  'La ruota della bicicletta slitta sulle foglie bagnate.'
];
const domande = [
  'Che cosa proietta l’ombra sul tavolo?',
  'Come arriva la pioggia all’orto?',
  'Quando salpa il traghetto?',
  'Che cosa muove la macina?',
  'Perché si ingrossa il torrente?',
  'Su cosa slitta la bicicletta?'
];
const modelli = [
  { nome: 'casa', linee: [[12,42,50,12,88,42,80,42,80,88,20,88,20,42,12,42], [40,88,40,58,60,58,60,88], [30,39,70,39]] },
  { nome: 'barca', linee: [[10,65,90,65,72,83,27,83,10,65], [48,65,48,10,14,57,48,57], [55,57,55,18,85,57,55,57]] }
];
const dettaglio = [{ senso: 'vista', intensita: .55, dettaglio: true, testo: 'i dettagli sul piano di lavoro' }];
const limita = v => Math.min(1, Math.max(0, v));
const programma = azione => Object.hasOwn(programmi, azione) ? programmi[azione] : null;
function fase(p) {
  const j = p.progetto;
  const f = j?.azione === 'calcola' && j.fase === 3 && j.controllo !== j.primo
    ? { nome: 'ripete la somma discordante', minuti: 3, concentrazione: .9, vicino: .8 }
    : programma(j?.azione)?.fasi[j.fase];
  if (!f || j.azione !== 'calcola' || j.spese.length <= 3) return f;
  return { ...f, minuti: f.minuti + Math.ceil((j.spese.length - 3) * .5) };
}
function visibile(u, ambiente) { return u.rileva(dettaglio, ambiente)[0]?.forza || 0; }
function validaSpese(spese) {
  if (!Array.isArray(spese) || !spese.length || spese.length > 32 ||
      !Array.from(spese).every(v => Number.isSafeInteger(v) && v >= 0 && v <= 999999))
    throw new RangeError('Servono da 1 a 32 importi in centesimi fra 0 e 999999');
}
function avvia(p, azione, ora, spese) {
  if (!programma(azione)) return;
  if (p.progetto) {
    if (p.progetto.azione !== azione || p.progetto.luogo !== p.luogo) return;
    return fase(p);
  }
  if (azione === 'calcola' && spese !== undefined) validaSpese(spese);
  const j = p.progetto = { azione, luogo: p.luogo, fase: 0, lavoro: 0, punteggi: [], inizio: ora };
  if (azione === 'disegna') j.modello = Math.floor(Math.random() * modelli.length);
  if (azione === 'leggi') {
    const precedente = p.esiti.leggi;
    const dimenticato = p.u.m.nozioni.find(x => domande.includes(x.domanda) &&
      ora - x.t > 6 * 36e5 && !p.u.rispondi(x.domanda, ora));
    j.brano = precedente && !precedente.riuscito && !precedente.ripetuto ? precedente.brano
      : dimenticato ? domande.indexOf(dimenticato.domanda) : ((precedente?.brano ?? -1) + 1) % brani.length;
    j.ripetuto = j.brano === precedente?.brano;
  }
  if (azione === 'calcola') j.spese = spese?.slice() ?? Array.from({ length: 3 }, () => Math.floor(100 + Math.random() * 1900));
  return fase(p);
}
function somma(spese, precisione) {
  let riporto = 0, totale = 0;
  const massimo = Math.min(999999, Math.max(...spese));
  let unita = 1;
  for (; unita <= massimo; unita *= 10) {
    let colonna = riporto;
    for (const cifra of spese) colonna += Math.floor(cifra / unita) % 10;
    totale += (colonna % 10) * unita;
    riporto = Math.random() < .6 + .4 * precisione ? Math.floor(colonna / 10) : 0;
  }
  return totale + riporto * unita;
}
function ricontrolla(spese, precisione) {
  // Secondo metodo: somma progressiva di euro e centesimi dal fondo dello scontrino.
  let euro = 0, centesimi = 0;
  for (let i=spese.length-1; i>=0; i--) {
    euro += Math.floor(spese[i] / 100);
    centesimi += spese[i] % 100;
    if (centesimi >= 100) {
      if (Math.random() < .75 + .25 * precisione) euro++;
      centesimi -= 100;
    }
  }
  return euro * 100 + centesimi;
}
function risultato(p, j, ora) {
  const u = p.u, q = j.punteggi.reduce((a,b) => a+b, 0) / j.punteggi.length;
  const r = { ora, qualita: q, riuscito: q >= .48 };
  switch (j.azione) {
    case 'disegna': {
      const modello = modelli[j.modello];
      const scarto = 12 * (1 - q);
      r.linee = modello.linee.map(linea => linea.map(v => Math.round(v + (Math.random() * 2 - 1) * scarto)));
      r.testo = 'Ho disegnato una ' + modello.nome + (q > .7 ? ' con un tratto sicuro.' : ' con qualche linea incerta.');
      break;
    }
    case 'leggi':
      r.brano = j.brano;
      r.ripetuto = j.ripetuto;
      r.testo = r.riuscito ? brani[r.brano] : 'Ho perso il filo e devo rileggere il testo.';
      if (r.riuscito) {
        const domanda = domande[j.brano];
        const nuova = !u.rispondi(domanda, ora);
        u.studia(domanda, r.testo, 'libro', q, ora);
        if (nuova) u.ricorda(r.testo, Math.round(3 + 3 * q), 'curiosità', p.luogo, ora);
      }
      break;
    case 'calcola': {
      r.spese = j.spese;
      r.primo = j.primo;
      r.controllo = j.controllo;
      r.totale = r.primo;
      if (r.primo !== r.controllo) {
        r.verifica = somma(j.spese,j.punteggi[3]);
        if (r.verifica === r.controllo) r.totale = r.controllo;
        r.incerto = r.verifica !== r.primo && r.verifica !== r.controllo;
      }
      const nota = r.incerto ? 'Le somme non coincidono. Stima provvisoria ' :
        r.primo !== r.totale ? 'Ho rivisto la somma. Totale ' : 'Totale ';
      r.testo = nota + (r.totale / 100).toFixed(2).replace('.',',') + ' euro.';
      // Solo l'osservatore confronta il calcolo con il riferimento.
      r.riuscito = r.totale === j.spese.reduce((a,b) => a+b, 0);
      break;
    }
    case 'cucina':
      r.sale = j.sale;
      r.testo = 'Ho preparato due porzioni di zuppa ' + (r.sale > .75 ? 'salata.' : r.sale < .35 ? 'insipida.' : 'saporita.');
      break;
  }
  return r;
}

// Un giudizio per fase e una sola seduta di pratica per fase, anche se
// l'orologio globale si ferma di frequente per le scelte di altre persone.
function esegui(p, dt, ambiente, ora, cali = 0) {
  const j = p.progetto, u = p.u;
  const f = fase(p);
  if (!f || p.azione !== j.azione || j.luogo !== p.luogo || !u.cosciente || ambiente.attivita === 'dorme') return;
  const vista = f.vicino ? visibile(u, ambiente) : 1;
  if (!vista) { p.prossima = ora; return; }
  const abilita = programma(j.azione).abilita, esperienza = u.m.abilita[abilita] || 0;
  const mente = u.s.organi.cervello;
  const intervallo = j.ultimoPasso == null ? 0 : (ora - j.ultimoPasso) / 60000 - dt;
  if (intervallo > 1 && j.lavoro > 0) {
    const costo = Math.min(3, Math.log1p(intervallo) * .5) * (1 - esperienza * .06);
    j.riorientamento = (j.riorientamento || 0) + costo;
    j.riprese = (j.riprese || 0) + 1;
    u.annota('Ha dovuto ritrovare il punto in cui si era fermato.');
  }
  j.ultimoPasso = ora;
  if (cali) {
    j.cali = (j.cali || 0) + cali;
    j.riorientamento = (j.riorientamento || 0) + cali * (.5 + .5 * f.concentrazione);
    u.annota('Per un momento ha perso il filo del lavoro.');
  }
  const perso = Math.min(dt, j.riorientamento || 0);
  j.riorientamento = (j.riorientamento || 0) - perso;
  j.minutiPersi = (j.minutiPersi || 0) + perso;
  const attenzione = limita(.2 + .4 * mente.concentrazione + .055 * u.vigilanza() - .025 * u.m.faticaMentale);
  const mano = f.presa ? u.capacitaFisiche().manualita : 1;
  const precisione = limita((.26 + .55 * attenzione + .024 * esperienza) * mente.lucidita *
    (.45 + .55 * mano) * Math.min(1, .6 + vista));
  const ritmo = (.55 + .5 * attenzione + .025 * esperienza) * mano;
  const lavoro = Math.min(f.minuti - j.lavoro, (dt - perso) * ritmo);
  j.lavoro += lavoro;
  j.punteggi[j.fase] = (j.punteggi[j.fase] || 0) + precisione * lavoro / f.minuti;
  if (j.lavoro + 1e-8 < f.minuti) return;
  const q = j.punteggi[j.fase];
  const dopo = u.esercita(abilita, f.minuti * .009 * q / (1 + esperienza / 4), ora);
  if (abilita === 'disegno' && esperienza < 3 && dopo >= 3)
    u.ricorda('Per la prima volta il disegno somiglia a quello che avevo in mente.', 6, 'gioia', p.luogo, ora);
  if (j.azione === 'calcola' && j.fase === 1) j.primo = somma(j.spese, q);
  if (j.azione === 'calcola' && j.fase === 2) j.controllo = ricontrolla(j.spese,q);
  if (j.azione === 'cucina' && j.fase === 1) j.sale = .15 + Math.random() * .75;
  if (j.azione === 'cucina' && j.fase === 2) {
    const [gusto] = u.senti([{ senso: 'gusto', testo: 'Il sale nel brodo', intensita: j.sale, inBocca: true }], ambiente);
    if (gusto) j.sale += (.55 - j.sale) * q;
  }
  j.lavoro = 0;
  j.fase++;
  p.prossima = ora;
  if (fase(p)) return;
  const r = risultato(p, j, ora);
  r.cali = j.cali || 0;
  r.riprese = j.riprese || 0;
  r.minutiPersi = j.minutiPersi;
  const prima = p.esiti[j.azione];
  p.esiti[j.azione] = r;
  p.progetto = null;
  const percepito = j.azione === 'calcola' ? !r.incerto : r.riuscito;
  u.prova(abilita, percepito ? 'riuscito' : r.incerto ? 'in parte' : 'fallito', 'me', ora);
  u.annota(r.testo);
  if (!prima && j.azione !== 'leggi') u.ricorda(r.testo, 5, percepito ? 'orgoglio' : 'delusione', p.luogo, ora);
  if (percepito && (!prima || (j.azione === 'calcola' ? prima.incerto : !prima.riuscito))) u.scossa('dopamina', 4);
  return r;
}
function argomento(p) {
  const lettura = p.esiti.leggi;
  if (!lettura?.riuscito) return;
  const domanda = domande[lettura.brano];
  return { domanda, testo: p.u.rispondi(domanda) };
}
function ascolta(p, frase, chi) {
  const i = brani.indexOf(frase);
  if (i < 0) return;
  const legame = p.u._relazione(chi);
  const fiducia = legame?.rapporto.fiducia ?? 2;
  const qualita = (.42 + .045 * fiducia) * (1 - .055 * p.u.m.faticaMentale) * p.u.s.organi.cervello.lucidita;
  if (legame?.frattura || qualita < .25) return;
  p.u.studia(domande[i], frase, chi, qualita);
}
const api = { programma, fase, visibile, avvia, esegui, argomento, ascolta, validaSpese };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.Attivita = api;
})(globalThis);
