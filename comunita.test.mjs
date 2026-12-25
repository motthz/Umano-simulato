import test from 'node:test';
import assert from 'node:assert/strict';
import { Comunita, creaCasa, creaQuartiere, scegli } from './comunita.mjs';
import { Dialoghi } from './dialoghi.mjs';
import { Umano } from './umano.js';

const ora = new Date(2026, 11, 21, 10).getTime();
const fai = azione => () => ({ azione, durata: 10 });
const riprendi = mondo => new Comunita(JSON.parse(JSON.stringify(mondo)));

test('uno scontrino personalizzato conserva le cifre e il controllo separato', () => {
  const m = creaCasa(1,ora);
  const spese = [100000,22000,300,4,0];
  m.avanza(1,()=>({azione:'calcola',spese,durata:1}));
  spese[0] = 0;
  const copia = riprendi(m);
  for (let i=0;i<60&&!copia.persone.get('Ada').esiti.calcola;i++) copia.avanza(1,fai('calcola'));
  const c = copia.persone.get('Ada').esiti.calcola;
  assert.equal(c.primo,122304);
  assert.equal(c.controllo,c.primo);
  assert.equal(c.riuscito,true);
  assert.match(c.testo,/1223,04/);
});

test('un controllo indipendente può lasciare tre risultati discordanti', () => {
  const m = creaCasa(1,ora);
  const p = m.persone.get('Ada');
  p.progetto = { azione:'calcola', fase:2, luogo:'casa', lavoro:2.99, punteggi:[.4,.4,.4],
    primo:123, spese:[199,199] };
  m.avanza(1,fai('calcola'));
  assert.equal(p.progetto.fase,3);
  const copia = riprendi(m);
  const ada = copia.persone.get('Ada');
  for (let i=0;i<30&&!ada.esiti.calcola;i++) copia.avanza(1,fai('calcola'));
  const c = ada.esiti.calcola;
  assert.ok([298,398].includes(c.controllo));
  assert.equal(c.incerto,c.verifica !== c.controllo && c.verifica !== c.primo);
  assert.equal(c.riuscito,c.totale === 398);
  delete p.progetto.controllo;
  assert.throws(()=>riprendi(m),/Calcolo incompleto/);
  p.progetto.spese = [];
  assert.throws(()=>riprendi(m),/centesimi/);
});

test('importi non validi bloccano le scelte prima di avviare i lavori', () => {
  for (const spese of [[],[-1],[.5],[1000000],Array(33).fill(0),Array(2),['12']]) {
    const m = creaCasa(2,ora);
    assert.throws(()=>m.avanza(1,({id})=>({azione:'calcola',spese:id==='Ada'?[10]:spese})),RangeError);
    assert.ok(!m.persone.get('Ada').progetto);
  }
});

test('il riposo riduce la pressione del sonno e protegge la continuità del lavoro', () => {
  const u = new Umano({ora}), v = new Umano({ora});
  for (const x of [u,v]) {
    x.s.organi.cervello.pressioneSonno = .85;
    x.s.ritmo.debito = 9;
    x.vivi(240,{attivita:x === u ? 'dorme' : 'ferma', temperatura:20, economico:true});
    x.vivi(40,{concentrazione:1,temperatura:20});
  }
  const a = u.s.organi.cervello, b = v.s.organi.cervello;
  assert.ok(a.pressioneSonno < b.pressioneSonno);
  assert.ok(a.continuita > b.continuita);
  assert.ok(a.cali < b.cali);
});

test('una pausa riduce il tempo utile alla ripresa senza perdere il lavoro salvato', () => {
  const m = creaCasa(1,ora);
  m.avanza(2,()=>({azione:'leggi',durata:2}));
  const p = m.persone.get('Ada');
  const fatto = p.progetto.lavoro;
  p.progetto.cali = 2;
  p.u.s.organi.cervello.ultimoCalo = m.ora;
  m.avanza(10,scegli);
  assert.equal(p.azione,'pausa di concentrazione');
  const copia = riprendi(m);
  copia.avanza(1,scegli);
  const j = copia.persone.get('Ada').progetto;
  assert.equal(j.lavoro,fatto);
  assert.equal(j.riprese,1);
  assert.equal(j.minutiPersi,1);
  copia.avanza(3,scegli);
  assert.ok(j.lavoro > fatto);
});

test('il sogno locale attraversa il salvataggio senza diventare un fatto', () => {
  const u = new Umano({ora});
  u.ricorda('Ho trovato un sasso verde.',8,'gioia','parco');
  u.vivi(82,{attivita:'dorme'});
  assert.equal(u.s.sonno.fase,'REM');
  assert.equal(u.m.sogni.length,0);
  const copia = new Umano(JSON.parse(JSON.stringify(u.stato)));
  copia.vivi(1);
  assert.ok(copia.s.sogno.includes('sasso verde'));
  assert.equal(copia.m.sogni.length,1);
  assert.ok(!copia.m.episodi.some(x => x.txt.includes('volare')));
  assert.equal(copia.m.nozioni.length,0);
  copia.vivi(5);
  assert.equal(copia.m.sogni.length,1);
});

test('il ricordo del sogno sfuma con il tempo trascorso dalla fase REM', () => {
  for (const [minuti, ricorda] of [[85,'tutto'],[100,'frammenti'],[140,'niente']]) {
    const u = new Umano({ora});
    u.ricorda('Un merlo sulla ringhiera.',5,'curiosità','casa');
    u.vivi(minuti,{attivita:'dorme', economico:true});
    u.vivi(1);
    assert.equal(u.m.sogni.at(-1).ricorda,ricorda);
    assert.equal(!!u.s.sogno,ricorda !== 'niente');
  }
});

test('un incubo dimenticato lascia paura ma nessun episodio del suo contenuto', () => {
  const u = new Umano({ora});
  u.sogna({ tipo:'incubo', simbolo:'il ponte', racconto:'Cade un ponte.', ricorda:'niente' });
  assert.ok(u.s.emozioni.paura > 0);
  assert.equal(u.s.sogno,'');
  assert.equal(u.m.sogni.at(-1).txt,'');
  assert.equal(u.sognoDaRaccontare(),null);
  assert.ok(!u.m.episodi.some(e=>e.txt.includes('ponte')));
});

test('il racconto di un incubo resta locale e può ricevere conforto', async () => {
  const m = creaCasa(2, ora);
  const ada = m.persone.get('Ada'), elia = m.persone.get('Elia');
  const legame = ada.u._relazione('Elia',true);
  legame.rapporto.fiducia = 5;
  legame.rapporto.affetto = 4;
  ada.u.sogna({ tipo:'incubo', racconto:'Un ombrello rosso galleggia.', ricorda:'tutto' });
  elia.prossima = ora + 60000;
  m.avanza(1,scegli);
  assert.equal(ada.u.m.sogni.at(-1).raccontato,'Elia');
  assert.equal(ada.u.sognoDaRaccontare(),null);
  let prompt;
  const d = new Dialoghi(async testo => { prompt = testo; return { testo:'Se vuoi resto con te.' }; });
  await m.avanzaConDialoghi(1,scegli,d);
  assert.equal(elia.azione,'consola');
  assert.ok(!prompt.includes('ombrello'));
  assert.ok(legame.rapporto.fiducia > 5);
});

test('il bilancio del sonno separa veglia e riposo dopo il salvataggio', () => {
  const u = new Umano({ora});
  u.vivi(90,{attivita:'dorme'});
  u.vivi(8,{attivita:'ferma'});
  const v = new Umano(JSON.parse(JSON.stringify(u.stato)));
  v.vivi(30,{attivita:'dorme',rumore:.8});
  const periodo = v.s.sonno.periodo;
  assert.equal(periodo.minuti,120);
  assert.equal(periodo.veglia,8);
  assert.ok(periodo.riposo < 120 && periodo.rem > 0 && periodo.profondo > 0);
  v.vivi(60);
  v.vivi(5,{attivita:'dorme'});
  assert.equal(v.s.sonno.periodo.minuti,5);
});

test('la vescica piena interrompe il sonno e dopo il bagno si torna a dormire', () => {
  const m = creaCasa(1,new Date(2026,1,1,2).getTime());
  const p = m.persone.get('Ada');
  m.avanza(25,scegli);
  assert.equal(p.u.s.sonno.fase,'profondo');
  p.u.s.fisiologia.vescica = 98;
  m.avanza(2,scegli);
  assert.equal(p.azione,'bagno');
  assert.equal(p.u.s.sonno.ultimaNotte.causa,'la vescica piena');
  assert.ok(p.u.s.sonno.ultimaNotte.profondo > 0);
  m.avanza(6,scegli);
  assert.equal(p.azione,'dormi');
});

test('gli stimoli persistenti svegliano senza causare un ciclo continuo di risvegli', () => {
  for (const [luce,rumore,causa] of [[.1,1,'il rumore'],[1,0,'la luce intensa']]) {
    const m = creaCasa(1,new Date(2026,1,1,2).getTime());
    m.persone.get('Ada').u.s.temperamento.sensibilita = 1;
    Object.assign(m.ambienti.get('casa'),{luce,rumore});
    m.avanza(5,scegli);
    const copia = riprendi(m);
    copia.avanza(30,scegli);
    const s = copia.persone.get('Ada').u.s.sonno;
    assert.equal(s.risvegli.length,1);
    assert.equal(s.risvegli[0].causa,causa);
  }
});

test('dopo la pioggia si torna a un riparo conosciuto e si usa un asciugamano', () => {
  const m = creaQuartiere(1,ora);
  m.avanza(12,x => x.luogo === 'parco' ? {azione:'riposa',durata:1} :
    {azione:'cammina',destinazione:x.luogo === 'casa' ? 'piazza' : 'parco'});
  const p = m.persone.get('Ada');
  m.ambienti.get('parco').pioggia = true;
  m.avanza(30,()=>({azione:'riposa',durata:1}));
  assert.ok(p.u.s.bagnato > 10);
  assert.equal(p.u.s.percezioni.tatto.testo,'Gocce sulla pelle');
  const senza = riprendi(m);
  senza.ambienti.get('casa').asciugamani = false;
  for (const mondo of [m,senza]) mondo.avanza(16,x => {
    const d = scegli(x);
    return x.luogo === 'casa' && d.azione !== 'asciugati' ? { azione:'riposa' } : d;
  });
  assert.equal(p.luogo,'casa');
  assert.ok(p.u.s.bagnato < senza.persone.get('Ada').u.s.bagnato);
});

test('umidità e vento cambiano la frazione di sudore che evapora', () => {
  const prova = (umidita,vento) => {
    const u = new Umano({ora});
    u.vivi(20,{temperatura:32,umidita,vento,attivita:'cammina'});
    return u.s;
  };
  const secco = prova(.1,0), umido = prova(.95,0), ventilato = prova(.95,1);
  assert.ok(umido.organi.pelle.evaporazione < secco.organi.pelle.evaporazione);
  assert.ok(umido.organi.pelle.sudoreResiduo > 0);
  assert.ok(umido.corpo.calore > ventilato.corpo.calore);
});

test('durante una passeggiata al caldo la sosta in ombra conserva la meta', () => {
  const m = creaQuartiere(1,ora);
  const p = m.persone.get('Ada');
  p.luogo = 'piazza';
  p.u.s.corpo.calore = 80;
  m.avanza(2,()=>({azione:'cammina',destinazione:'parco'}));
  assert.equal(p.azione,'riposa all’ombra');
  assert.equal(p.u.s.organi.pelle.esposizioneSolare,0);
  assert.equal(p.viaggio.restano,240);
  const copia = riprendi(m);
  copia.avanza(12,fai('riposa'));
  assert.equal(copia.persone.get('Ada').luogo,'parco');
  assert.equal(copia.persone.get('Ada').ultimoPercorso.sosteMinuti,5);
});

test('il sole tramonta negli ambienti esterni senza alterare la casa', () => {
  const m = creaQuartiere(1,new Date(2026,1,1,19,59).getTime());
  const p = m.persone.get('Ada');
  p.luogo = 'parco';
  assert.equal(m.ambienteDi(p).sole,true);
  m.avanza(1,fai('riposa'));
  assert.equal(m.ambienteDi(p).sole,false);
  assert.ok(m.ambienteDi(p).luce < .1);
  p.luogo = 'casa';
  assert.equal(m.ambienteDi(p).luce,.65);
});

test('l’acqua viene condivisa dopo una richiesta compresa e resta una riserva', () => {
  for (const rumore of [0,1]) {
    const m = creaQuartiere(2,ora);
    m.ambienti.get('parco').rumore = rumore;
    const a = m.persone.get('Ada'), b = m.persone.get('Elia');
    a.luogo = b.luogo = 'parco';
    a.u.s.corpo.sete = 12;
    a.borraccia.acqua = 0;
    b.borraccia.acqua = 25;
    b.prossima = ora + 60000;
    b.azione = 'riposa';
    m.avanza(2,scegli);
    assert.equal(a.borraccia.acqua,rumore ? 0 : 15);
    assert.equal(a.borraccia.acqua + b.borraccia.acqua,25);
    if (!rumore) {
      assert.ok(a.u._relazione('Elia').rapporto.fiducia > 2);
      m.avanza(1,scegli);
      assert.equal(a.borraccia.acqua,0);
      assert.ok(a.u.s.fisiologia.acqua > 0);
    }
  }
});

test('una sosta per bere conserva percorso e quantità dopo il caricamento', () => {
  const m = creaQuartiere(1,ora);
  const p = m.persone.get('Ada');
  p.u.s.corpo.sete = 33;
  const lungo = riprendi(m);
  lungo.avanza(5,()=>({azione:'cammina',destinazione:'piazza'}));
  assert.equal(lungo.persone.get('Ada').ultimoPercorso.sosteMinuti,1);
  m.avanza(1,()=>({azione:'cammina',destinazione:'piazza'}));
  assert.equal(p.viaggio.restano,180);
  assert.equal(p.borraccia.acqua,30);
  assert.equal(p.azione,'bevi dalla borraccia');
  const copia = riprendi(m);
  copia.avanza(10,fai('riposa'));
  const arrivo = riprendi(copia).persone.get('Ada');
  assert.equal(arrivo.luogo,'piazza');
  assert.equal(arrivo.ultimoPercorso.sorsi,1);
  assert.equal(arrivo.ultimoPercorso.sosteMinuti,1);
  assert.equal(arrivo.borraccia.acqua,30);
});

test('si può riempire la borraccia solo dove esiste una fonte', () => {
  const m = creaQuartiere(1,ora);
  const p = m.persone.get('Ada');
  p.luogo = 'parco';
  p.borraccia.acqua = 8;
  p.u.s.corpo.sete = 10;
  m.avanza(1,scegli);
  assert.equal(p.borraccia.acqua,0);
  assert.ok(p.u.s.fisiologia.acqua > 0);
  m.avanza(10,fai('riempi la borraccia'));
  assert.equal(p.borraccia.acqua,0);
  p.luogo = 'piazza';
  m.avanza(10,fai('riempi la borraccia'));
  assert.equal(p.borraccia.acqua,50);
});

test('turni sfalsati di mezzo minuto permettono di incontrarsi senza scuse premature', () => {
  const m = creaCasa(2, ora);
  m.appuntamento('Ada','Elia','casa',ora);
  const ada = m.persone.get('Ada'), elia = m.persone.get('Elia');
  ada.prossima = ora + 3 * 60000;
  elia.prossima = ora + 4.5 * 60000;
  ada.u.m.appuntamento.arrivo = ada.prossima;
  m.avanza(4,scegli);
  assert.equal(ada.u.s.organi.laringe.fonazioneSecondi,0);
  assert.equal(ada.azione,'attendi');
  m.avanza(2,scegli);
  assert.equal(ada.u.m.ultimoIncontro.ora, ora + 4.5 * 60000);
  assert.equal(elia.u.m.ultimoIncontro.ora, ada.u.m.ultimoIncontro.ora);
  assert.ok(ada.u.s.organi.laringe.fonazioneSecondi > 0);
});

test('il ritardo è personale e le scuse aiutano solo se comprese', () => {
  for (const inverti of [true,false]) {
    const m = creaQuartiere(2, ora);
    const prima = inverti ? 'Elia' : 'Ada', dopo = inverti ? 'Ada' : 'Elia';
    const ospite = m.persone.get(prima);
    ospite.luogo = ospite.u.luogoAttuale = 'piazza';
    m.appuntamento(prima,dopo,'piazza',ora);
    m.avanza(2,x => x.id === dopo ? {azione:'riposa',durata:5} : scegli(x));
    assert.equal(ospite.u.m.appuntamento.attesa,2);
    for (const rumore of [0,1]) {
      const copia = riprendi(m);
      copia.ambienti.get('piazza').rumore = rumore;
      copia.avanza(10,scegli);
      const a = copia.persone.get(prima).u.m.ultimoIncontro;
      const b = copia.persone.get(dopo).u.m.ultimoIncontro;
      assert.equal(a.ritardo,0);
      assert.ok(b.ritardo >= 5 && a.attesa >= 5);
      assert.equal(!!a.scuse,!rumore);
    }
  }
});

test('una proposta diventa appuntamento solo se la risposta arriva comprensibile', () => {
  for (const rumore of [0,1]) {
    const m = creaQuartiere(2,ora);
    m.avanza(1, x => x.id === 'Ada' ? { azione:'parla', a:'Elia', intento:'proponi incontro',
      parole:'Ci vediamo fra un’ora in piazza?', dove:'piazza', quando:ora + 36e5, durata:10 } :
      { azione:'riposa', durata:1 });
    const copia = riprendi(m);
    const ada = copia.persone.get('Ada');
    assert.equal(ada.u.m.appuntamento,undefined);
    ada.ambiente.rumore = rumore;
    copia.avanza(1,scegli);
    for (const p of copia.persone.values())
      assert.equal(p.u.m.appuntamento?.luogo,rumore ? undefined : 'piazza');
  }
});

test('due abitanti raggiungono un appuntamento ricordato dopo il salvataggio', () => {
  const m = creaQuartiere(2, ora);
  assert.ok(m.appuntamento('Ada','Elia','piazza',ora + 15 * 60000));
  assert.equal(m.appuntamento('Ada','Elia','parco',ora + 20 * 60000),false);
  m.avanza(5,scegli);
  const copia = riprendi(m);
  copia.avanza(19,scegli);
  for (const p of copia.persone.values()) {
    assert.equal(p.luogo,'piazza');
    assert.equal(p.u.m.appuntamento,undefined);
    assert.ok(p.u.m.episodi.some(x => x.txt.includes('Ho incontrato')));
    assert.ok(p.u.m.relazioni[0].rapporto.affetto > 1);
  }
});

test('un appuntamento al buio scade senza attribuire colpe', () => {
  const m = creaCasa(2,ora);
  m.ambienti.get('casa').luce = 0;
  assert.ok(m.appuntamento('Ada','Elia','casa',ora));
  m.avanza(21,scegli);
  for (const p of m.persone.values()) {
    assert.equal(p.u.m.appuntamento,undefined);
    assert.ok(p.u.m.episodi.some(x => x.txt.includes('Non sono riuscito a incontrare')));
    assert.equal(p.u.m.relazioni.length,0);
  }
});

test('due comunità con nomi identici condividono la quota ma non i turni dei parlanti', async () => {
  const d = new Dialoghi(async () => ({ testo:'Vieni con me?' }), { massimo:2 });
  const a = {}, b = {};
  const dialogo = [{ id:'Ada', a:'Elia', frase:'Vieni?' }];
  assert.equal((await d.formula(dialogo,a)).size,1);
  assert.equal((await d.formula(dialogo,a)).size,0);
  assert.equal((await d.formula(dialogo,b)).size,1);
  assert.equal((await d.formula(dialogo,{})).size,0);
  assert.equal(d.statistiche.richieste,2);
});

test('la quota condivisa rispetta una pausa del servizio oltre il minuto', async () => {
  let t = 0;
  const d = new Dialoghi(async () => { throw { status:429, headers:{ 'retry-after':'120' } }; },
    { ora:()=>t, parallele:1 });
  await d.formula(scene);
  t = 90000;
  await d.formula(scene);
  assert.equal(d.statistiche.richieste,1);
  t = 120000;
  await d.formula(scene);
  assert.equal(d.statistiche.richieste,2);
});

test('nella folla i volti familiari restano riconoscibili entro il limite di attenzione', () => {
  const m = creaCasa(50,ora);
  const ada = m.persone.get('Ada');
  const amici = [...m.persone.keys()].slice(-8);
  for (const id of amici) {
    ada.u.selezionaCompagno(id);
    ada.u.condividiTempo(id,ora);
    ada.u.contatta(true,5,ora+300000);
  }
  assert.equal(ada.u.m.cerchia.length,6);
  for (const luce of [.8,0]) {
    const mondo = riprendi(m);
    mondo.ambienti.get('casa').luce = luce;
    mondo.avanza(1, x => {
      if (x.id === 'Ada') {
        assert.equal(x.presenti.length,luce ? 12 : 0);
        assert.equal(x.presenti.filter(y=>amici.includes(y.id)).length,luce ? 4 : 0);
      }
      return { azione:'riposa' };
    });
  }
});

test('un cenno di assenso richiede che il destinatario possa vederlo', () => {
  for (const occhiChiusi of [true,false]) {
    const m = creaCasa(2,ora);
    const ada = m.persone.get('Ada'), elia = m.persone.get('Elia');
    m.avanza(1, x => x.id === 'Ada' ? { azione:'parla', a:'Elia', intento:'invito',
      parole:'Stiamo insieme?', durata:20 } : { azione:'riposa', durata:1 });
    ada.ambiente.occhiChiusi = occhiChiusi;
    elia.u.s.organi.laringe.fatica = .8;
    m.avanza(6,scegli);
    assert.equal(elia.azione,'annuisci');
    assert.equal(elia.u.s.organi.laringe.fonazioneSecondi,0);
    assert.equal(ada.messaggi.length, occhiChiusi ? 0 : 1);
    assert.equal(ada.u._relazione('Elia').rapporto.affetto > 1, !occhiChiusi);
  }
});

test('un rifiuto visibile interrompe l’invito e sospende nuove proposte', () => {
  const m = creaCasa(2, ora);
  const ada = m.persone.get('Ada');
  m.avanza(1, x => x.id === 'Ada' ? { azione:'parla', a:'Elia', intento:'invito',
    parole:'Stiamo insieme?', durata:20 } : { azione:'riposa', durata:1 });
  m.avanza(1, () => ({ azione:'scuoti il capo', a:'Ada', durata:10 }));
  assert.equal(ada.ambiente.compagnia,false);
  assert.equal(ada.ultimaFrase.invito,false);
  ada.u.s.corpo.compagnia = 0;
  m.avanza(1,scegli);
  assert.ok(ada.u._relazione('Elia').pausaInviti > m.ora);
  assert.notEqual(ada.azione,'parla');
});

test('la consistenza cambia il lavoro della mandibola a parità di quantità', () => {
  const u = new Umano({ ora }), v = new Umano({ ora });
  u.mangia(45, 'crosta', { durezza: .9 });
  v.mangia(45, 'zuppa', { durezza: .1 });
  const a = u.s.organi.bocca, b = v.s.organi.bocca;
  assert.ok(a.masticazioni > b.masticazioni && a.deglutizioni > b.deglutizioni);
  assert.equal(u.s.fisiologia.stomaco,v.s.fisiologia.stomaco);
  const prima = a.faticaMandibola;
  u.vivi(20);
  assert.ok(prima > b.faticaMandibola && a.faticaMandibola < prima);
});

test('la bocca si inumidisce subito dopo un sorso', () => {
  const u = new Umano({ ora });
  u.s.corpo.sete = 10;
  u.vivi(20, { congestione:1 });
  assert.ok(u.s.organi.lingua.secchezza > .5);
  u.bevi(15);
  assert.equal(u.s.organi.lingua.secchezza,0);
  assert.equal(u.s.fisiologia.acqua,15);
});

test('la voce si affatica in funzione del volume e recupera col silenzio', () => {
  const u = new Umano({ ora }), v = new Umano({ ora });
  for (let i=0; i<10; i++) {
    u.pronuncia('Una frase lunga. '.repeat(10),1);
    v.pronuncia('Una frase lunga. '.repeat(10),.3);
  }
  assert.ok(u.s.organi.laringe.fatica > v.s.organi.laringe.fatica);
  const prima = u.pronuncia('Ciao').intensita;
  u.vivi(30);
  assert.ok(u.pronuncia('Ciao').intensita > prima);
});

test('dopo il recupero si può ripetere una frase sospesa solo alla persona giusta', () => {
  const m = creaCasa(3, ora);
  const parole = 'Prendi la strada in fondo alla piazza e vai sempre dritto fino alla casa dopo il ponte.';
  m.persone.get('Ada').u.s.fisiologia.affanno = 82;
  m.avanza(1, x => x.id === 'Ada' ? { azione:'parla', a:'Elia', intento:'indica strada',
    servizio:'bevi', via:'casa', parole, durata:15 } : { azione:'riposa', durata:20 });
  for (const assente of [false,true]) {
    const copia = riprendi(m);
    const ada = copia.persone.get('Ada'), elia = copia.persone.get('Elia');
    if (assente) elia.luogo = 'altrove';
    ada.u.s.fisiologia.affanno = 0;
    copia.avanza(4, scegli);
    assert.equal(elia.messaggi.at(-1).testo === parole, !assente);
    assert.ok(!copia.persone.get('Nora').messaggi.some(x => x.testo === parole));
    if (!assente) assert.equal(ada.u.m.fraseSospesa, undefined);
  }
});

test('la ventilazione utile esclude lo spazio morto e regola lo stimolo respiratorio', () => {
  const u = new Umano({ ora }), v = new Umano({ ora });
  u.vivi(10, { ostruzione:.9, temperatura:20 });
  v.vivi(10, { temperatura:20 });
  const a = u.s.organi, b = v.s.organi;
  assert.ok(a.polmoni.ventilazioneAlveolare < a.polmoni.ventilazioneLMin);
  assert.ok(a.polmoni.ventilazioneAlveolare < b.polmoni.ventilazioneAlveolare);
  assert.ok(a.sangue.co2Relativa > b.sangue.co2Relativa);
  assert.ok(a.troncoEncefalico.stimoloRespiratorio > .5);
  assert.ok(u.s.fisiologia.respiro > v.s.fisiologia.respiro);
  u.vivi(20, { temperatura:20 });
  assert.ok(a.troncoEncefalico.stimoloRespiratorio < .1 && a.sangue.ossigenazione > .95);
});

test('una frase interrotta per affanno non trasmette indicazioni complete', () => {
  const m = creaCasa(2, ora);
  const u = m.persone.get('Ada').u;
  const parole = 'Prendi la strada in fondo alla piazza e vai sempre dritto fino alla casa dopo il ponte.';
  u.s.fisiologia.affanno = 82;
  assert.ok(u.pronuncia(parole).interrotta);
  m.avanza(1, x => x.id === 'Ada' ? { azione:'parla', a:'Elia', intento:'indica strada',
    servizio:'bevi', via:'casa', parole } : { azione:'riposa' });
  const messaggio = m.persone.get('Elia').messaggi[0];
  assert.ok(messaggio.testo.endsWith('…'));
  assert.equal(messaggio.via, undefined);
  assert.equal(messaggio.intento, undefined);
});

test('la ridotta perfusione attiva la risposta renale e surrenale con ritardo', () => {
  const u = new Umano({ ora }), v = new Umano({ ora });
  u.s.corpo.sete = 10;
  v.s.corpo.sete = 80;
  const a = u.s.organi, b = v.s.organi;
  u.vivi(10,{ temperatura:20 });
  const primo = a.surreni.aldosterone;
  assert.ok(a.reni.renina > a.reni.angiotensina);
  u.vivi(50,{ temperatura:20 });
  v.vivi(60,{ temperatura:20 });
  assert.ok(a.reni.perfusione < b.reni.perfusione);
  assert.ok(a.surreni.aldosterone > primo && primo > b.surreni.aldosterone);
  assert.ok(a.reni.diuresi < b.reni.diuresi);
  assert.ok(a.reni.riassorbimento > b.reni.riassorbimento);
  u.bevi(65);
  u.vivi(120,{ temperatura:20 });
  assert.ok(a.reni.perfusione > .9 && a.reni.renina < .25);
});

test('il modello conserva più sale quando aumenta l’aldosterone', () => {
  const u = new Umano({ ora }), v = new Umano({ ora });
  u.s.organi.surreni.aldosterone = .95;
  for (const x of [u,v]) {
    x.s.organi.sangue.caricoSalino = .7;
    x.vivi(1);
    assert.ok(Math.abs(x.s.organi.sangue.caricoSalino + x.s.organi.reni.escrezioneSale - .7) < 1e-8);
  }
  assert.ok(u.s.organi.reni.escrezioneSale < v.s.organi.reni.escrezioneSale);
  assert.ok(u.s.corpo.sete > v.s.corpo.sete);
});

test('alzarsi con poche riserve idriche provoca un capogiro transitorio', () => {
  const u = new Umano({ ora }), v = new Umano({ ora });
  for (const x of [u,v]) x.vivi(20, { postura:'sdraiato', economico:true });
  u.s.corpo.sete = 5;
  for (const x of [u,v]) x.vivi(1, { postura:'in piedi' });
  const a = u.s.organi.vasi, b = v.s.organi.vasi;
  assert.ok(a.ritorno < b.ritorno && a.riflesso > b.riflesso);
  assert.ok(a.capogiro > .45 && b.capogiro < .45);
  assert.equal(scegli({ capogiro: a.capogiro }).azione, 'siediti');
  const mobilita = u.capacitaFisiche().mobilita;
  u.vivi(5, { postura:'seduto' });
  assert.ok(a.capogiro < .1 && u.capacitaFisiche().mobilita > mobilita);
});

test('il cammino riduce la stasi rispetto alla posizione eretta immobile', () => {
  const u = new Umano({ ora }), v = new Umano({ ora });
  u.vivi(8, { attivita:'cammina' });
  v.vivi(8, { postura:'in piedi' });
  assert.ok(u.s.organi.vasi.stasi < v.s.organi.vasi.stasi);
  assert.equal(u.s.organi.vasi.postura, 'in piedi');
  u.vivi(1,{attivita:'dorme'});
  assert.equal(u.s.organi.vasi.postura, 'sdraiato');
});

test('chi ha fame può chiedere la strada a chi ha visitato la casa', () => {
  for (const rumore of [0,1]) {
    let m = creaQuartiere(1, ora);
    m.avanza(5, x => x.luogo === 'casa' ? { azione:'cammina', destinazione:'piazza' } : { azione:'riposa', durata:1 });
    const piazza = m.ambienti.get('piazza');
    piazza.uscite.reverse();
    piazza.rumore = rumore;
    m.aggiungi('Elia','piazza').s.corpo.fame = 8;
    const ada = m.persone.get('Ada');
    ada.azione = 'riposa';
    ada.prossima = m.ora + 15 * 60000;
    m.avanza(1, scegli);
    assert.equal(m.persone.get('Elia').ultimaFrase.intento,'chiedi strada');
    m = riprendi(m);
    m.avanza(5, scegli);
    const elia = m.persone.get('Elia');
    assert.equal(elia.viaggio.destinazione, rumore ? 'parco' : 'casa');
    assert.equal(elia.u.m.atlante.length,1);
    if (!rumore) {
      const prima = elia.u._relazione('Ada').rapporto.fiducia;
      m.avanza(6, scegli);
      assert.ok(elia.u.s.fisiologia.stomaco > 0);
      assert.ok(elia.u._relazione('Ada').rapporto.fiducia > prima);
      assert.equal(elia.u.m.aiutoStrada, undefined);
    }
  }
});

test('dal parco torna a casa passando dalla piazza per mangiare', () => {
  let m = creaQuartiere(1, ora);
  m.avanza(12, x => x.luogo === 'parco' ? { azione:'riposa', durata:1 } :
    { azione:'cammina', destinazione:x.luogo === 'casa' ? 'piazza' : 'parco' });
  m = riprendi(m);
  const p = m.persone.get('Ada');
  assert.equal(p.luogo,'parco');
  p.u.s.corpo.fame = 10;
  m.avanza(1, () => ({ azione:'mangia', quantita:50, durata:1 }));
  assert.equal(p.u.s.fisiologia.stomaco,0);
  m.avanza(15, scegli);
  assert.equal(p.luogo,'casa');
  assert.ok(p.u.s.fisiologia.stomaco > 0);
  assert.equal(p.u.m.atlante.length,3);
});

test('il tragitto separa dai presenti e riprende dalla distanza salvata', () => {
  let m = creaCasa(2, ora);
  m.ambienti.set('parco', { luce: .8 });
  m.collega('casa','parco',300,.05);
  assert.equal(m.ambienti.get('parco').uscite[0].pendenza,-.05);
  m.avanza(1, x => x.id === 'Ada' ? { azione:'cammina', destinazione:'parco' } : { azione:'riposa', durata:1 });
  const residuo = m.persone.get('Ada').viaggio.restano;
  assert.ok(residuo > 0 && residuo < 300);
  m = riprendi(m);
  const p = m.persone.get('Ada');
  assert.equal(p.viaggio.restano,residuo);
  m.avanza(1, x => {
    assert.equal(x.id,'Elia');
    assert.deepEqual(x.presenti,[]);
    return { azione:'riposa' };
  });
  m.avanza(15, fai('riposa'));
  assert.equal(p.luogo,'parco');
  assert.equal(p.u.luogoAttuale,'parco');
  assert.equal(p.viaggio,null);
});

test('andatura, dislivello, carico e recupero dipendono dalla situazione', () => {
  const piano = new Umano({ ora }), salita = new Umano({ ora }), ghiaccio = new Umano({ ora });
  piano.vivi(10, { attivita: 'cammina' });
  salita.vivi(10, { attivita: 'cammina', pendenza: .1, caricoKg: 12 });
  ghiaccio.vivi(10, { attivita: 'cammina', pendenza: -.1, aderenza: .1 });
  const l = piano.s.organi.locomozione, s = salita.s.organi.locomozione, g = ghiaccio.s.organi.locomozione;
  assert.ok(l.passi > 0 && l.metri > s.metri && s.metri > g.metri);
  assert.ok(s.salitaM > 0 && s.discesaM === 0 && g.discesaM > 0);
  assert.ok(salita.s.fisiologia.battito > piano.s.fisiologia.battito);
  const prima = ghiaccio.s.organi.vestibolo.stabilita, metri = g.metri;
  ghiaccio.vivi(5);
  assert.ok(ghiaccio.s.organi.vestibolo.stabilita > prima);
  assert.equal(g.metri, metri);
  assert.equal(g.velocitaMS, 0);
});

test('attraversare la mezzanotte conserva i totali e azzera i conteggi giornalieri', () => {
  const u = new Umano({ ora: new Date(2026, 11, 21, 23, 55).getTime() });
  u.vivi(4, { attivita: 'cammina' });
  const v = new Umano(JSON.parse(JSON.stringify(u.stato)));
  v.vivi(1, { attivita: 'cammina' });
  const l = v.s.organi.locomozione;
  assert.equal(l.passiOggi, 0);
  assert.equal(l.metriOggi, 0);
  v.vivi(1, { attivita: 'cammina' });
  assert.ok(l.passiOggi > 0 && l.passiOggi < l.passi);
  assert.ok(l.metriOggi > 0 && l.metriOggi < l.metri);
});

test('una ferita alla gamba riduce la distanza corsa', () => {
  const u = new Umano({ ora }), v = new Umano({ ora });
  u.ferisci('ginocchio dolorante', 8);
  u.vivi(5, { attivita: 'corre' });
  v.vivi(5, { attivita: 'corre' });
  assert.ok(u.s.organi.locomozione.metri < v.s.organi.locomozione.metri);
});

test('grassi e proteine rallentano il transito e attivano la risposta digestiva', () => {
  const u = new Umano({ ora }), v = new Umano({ ora });
  u.mangia(45, 'pasto misto', { composizione: { grassi: .4, proteine: .3 } });
  v.mangia(45);
  u.vivi(60); v.vivi(60);
  const o = u.s.organi;
  assert.ok(o.tenue.cck > 0 && o.pancreas.enzimi > .2 && o.colecisti.riserva < .8);
  assert.ok(o.linfa.lipidi > 0 && o.sangue.aminoacidi > v.s.organi.sangue.aminoacidi);
  assert.ok(u.s.fisiologia.stomaco > v.s.fisiologia.stomaco);
  assert.ok(o.sangue.nutrienti < v.s.organi.sangue.nutrienti);
  assert.ok(o.stomaco.grelina < .25);
});

test('acqua, fibre e sale del pasto seguono vie diverse', () => {
  const u = new Umano({ ora }), v = new Umano({ ora });
  u.mangia(50, 'brodo', { composizione: { acqua: .7, fibre: .3, sale: .9 } });
  v.mangia(50, 'brodo', { composizione: { acqua: .7, fibre: .3 } });
  u.vivi(25); v.vivi(25);
  assert.ok(u.s.fisiologia.acqua > 0 && u.s.fisiologia.transito > 0);
  assert.ok(u.s.organi.ipotalamo.sete > v.s.organi.ipotalamo.sete);
  assert.ok(u.s.organi.tenue.contenuto < 1e-10);
});

test('la sazietà data da acqua senza nutrienti si esaurisce', () => {
  const u = new Umano({ ora }), v = new Umano({ ora });
  u.mangia(45, 'acqua', { composizione: { acqua: 1 } });
  assert.ok(u.s.corpo.fame > v.s.corpo.fame);
  u.vivi(360); v.vivi(360);
  assert.ok(Math.abs(u.s.corpo.fame - v.s.corpo.fame) < .1);
});

test('la riserva lenta compensa solo parte del digiuno e reagisce al surplus', () => {
  const u = new Umano({ ora }), v = new Umano({ ora });
  const a = u.s.organi, b = v.s.organi;
  a.sangue.nutrienti = 6; a.fegato.glicogeno = 0;
  b.sangue.nutrienti = 45; b.fegato.glicogeno = 80;
  u.vivi(40); v.vivi(40);
  assert.ok(a.tessutoAdiposo.riserva < 400 && a.sangue.nutrienti < 6);
  assert.ok(b.tessutoAdiposo.riserva > 400 && b.sangue.nutrienti < 45);
  assert.ok(a.tessutoAdiposo.leptina < b.tessutoAdiposo.leptina);
  assert.ok(a.ipotalamo.deficit > b.ipotalamo.deficit);
});

test('un pasto misto conserva le quantità lungo il transito anche dopo il ripristino', () => {
  let u = new Umano({ ora });
  u.mangia(80, 'misto', { composizione: { grassi: 1, proteine: 1 } });
  let passato = 0;
  for (let i=0; i<400; i+=5) {
    if (i === 40) u = new Umano(JSON.parse(JSON.stringify(u.stato)));
    const o = u.s.organi, f = u.s.fisiologia;
    const bolo = f.stomaco * .08;
    passato += u._assorbi(5, bolo);
    f.stomaco -= bolo;
    assert.ok(o.tenue.contenuto >= 0);
    assert.ok(Math.abs(80 - passato - o.tenue.contenuto - o.linfa.lipidi - f.stomaco) < 1e-8);
  }
});

test('la presa si stanca e recupera, il rumore interferisce con la concentrazione', () => {
  const u = new Umano({ ora }), v = new Umano({ ora });
  u.vivi(40, { presa: 1, vicino: 1, concentrazione: 1, rumore: 1 });
  v.vivi(40, { concentrazione: 1 });
  assert.ok(u.s.organi.cervello.concentrazione < v.s.organi.cervello.concentrazione);
  const prima = u.capacitaFisiche().manualita;
  assert.ok(prima < v.capacitaFisiche().manualita);
  u.vivi(20, { pausa: true });
  assert.ok(u.capacitaFisiche().manualita > prima);
});

test('il buio interrompe il disegno, che riprende dopo il salvataggio', () => {
  let m = creaCasa(1, ora);
  m.avanza(2, fai('disegna'));
  const fase = structuredClone(m.persone.get('Ada').progetto);
  assert.ok(fase.lavoro > 0);
  m.ambienti.get('casa').luce = 0;
  m.avanza(10, fai('disegna'));
  m = riprendi(m);
  assert.deepEqual(m.persone.get('Ada').progetto, fase);
  m.ambienti.get('casa').luce = .8;
  m.avanza(40, fai('disegna'));
  const p = m.persone.get('Ada');
  assert.ok(p.esiti.disegna.linee.every(linea => linea.every(Number.isFinite)));
  assert.ok(p.u.m.abilita.disegno > 0);
});

test('un allarme a metà lavoro interrompe la fase, scade e permette di riprendere', () => {
  let m = creaCasa(1, ora);
  m.avanza(1, fai('disegna'));
  m.emetti('casa', { senso: 'udito', testo: 'sirena', intensita: 1, pericolo: true }, 1);
  m = riprendi(m);
  const p = m.persone.get('Ada'), lavoro = p.progetto.lavoro;
  m.avanza(1, scegli);
  assert.equal(p.azione, 'cerca riparo');
  assert.equal(p.progetto.lavoro, lavoro);
  assert.equal(p.u.m.allerta.causa, 'sirena');
  assert.equal(m.ambienteDi(p).stimoli.some(x => x.testo === 'sirena'), false);
  m.avanza(2, scegli);
  assert.equal(p.azione, 'disegna');
  assert.ok(p.progetto.lavoro > lavoro);
});
test('il sonno profondo filtra i pericoli visivi e i rumori deboli', () => {
  for (const [senso, intensita, sveglia] of [['vista',1,false],['udito',.5,false],['udito',1,true],['tatto',1,true]]) {
    const m = creaCasa(1, ora);
    m.avanza(25, () => ({ azione: 'dormi', attivita: 'dorme', durata: 90 }));
    const p = m.persone.get('Ada');
    assert.equal(p.u.s.sonno.fase, 'profondo');
    m.emetti('casa', { senso, testo: 'stimolo', intensita, pericolo: true, contatto: true }, 1);
    m.avanza(1, scegli);
    assert.equal(p.u.s.ritmo.dormiva, !sveglia);
  }
});

test('lettura e calcolo producono contenuti e totali verificabili', () => {
  const m = creaCasa(2, ora);
  m.avanza(40, x => ({ azione: x.id === 'Ada' ? 'leggi' : 'calcola', durata: 10 }));
  const a = m.persone.get('Ada'), c = m.persone.get('Elia').esiti.calcola;
  assert.ok(a.u.m.episodi.some(e => e.txt === a.esiti.leggi.testo));
  assert.equal(c.riuscito, c.totale === c.spese.reduce((a,b) => a+b, 0));
});

test('ripasso distanziato e sonno profondo prolungano il ricordo', () => {
  const u = new Umano({ ora }), v = new Umano({ ora });
  for (const persona of [u,v]) persona.studia('Dove?', 'Sul tavolo', 'libro', .75);
  u.vivi(50, { attivita: 'dorme' });
  v.vivi(50, { attivita: 'ferma' });
  assert.ok(u.m.nozioni[0].ore > v.m.nozioni[0].ore);
  const prima = v.m.nozioni[0].ore;
  assert.equal(v.rispondi('Dove?', ora + 30 * 864e5), '');
  v.studia('Dove?', 'Sul tavolo', 'libro', .75, ora + 8 * 36e5);
  assert.ok(v.m.nozioni[0].ore > prima);
  assert.equal(v.rispondi('Dove?', ora + 8 * 36e5), 'Sul tavolo');
  assert.equal(v.studia('Dove?', 'Altrove', 'voce', .1, ora + 8 * 36e5), false);
  assert.equal(v.m.nozioni[0].risposta, 'Sul tavolo');
});

test('una spiegazione insegna solo se compresa e conserva la fonte', () => {
  const domanda = 'Perché si ingrossa il torrente?';
  const risposta = 'La neve si scioglie e il torrente si ingrossa.';
  for (const rumore of [0,1]) {
    const m = creaCasa(2, ora);
    m.ambienti.get('casa').rumore = rumore;
    const a = m.persone.get('Ada'), e = m.persone.get('Elia');
    a.u.studia(domanda, risposta, 'libro', .9);
    a.messaggi.push({ da: 'Elia', intento: 'domanda', testo: domanda, ora });
    m.avanza(1, x => x.id === 'Ada' ? scegli(x) : { azione: 'riposa' });
    assert.equal(e.u.rispondi(domanda), rumore ? '' : risposta);
    if (!rumore) assert.equal(e.u.m.nozioni[0].fonte, 'Ada');
  }
});

test('la stessa zuppa non viene consumata tre volte e lascia un ricordo di aiuto', () => {
  const m = creaCasa(4, ora);
  const casa = m.ambienti.get('casa');
  for (let i=0; i<60 && !casa.porzioni?.length; i++)
    m.avanza(1, x => ({ azione: x.id === 'Ada' ? 'cucina' : 'riposa', durata: 1 }));
  assert.equal(casa.porzioni[0].quantita, 90);
  m.avanza(1, x => x.id === 'Ada' ? { azione: 'riposa' } :
    { azione: 'mangia', zuppa: true, oggetto: 'pane', quantita: 45 });
  assert.equal(casa.porzioni.length, 0);
  assert.ok(m.persone.get('Elia').u._relazione('Ada').rapporto.fiducia > 2);
  assert.equal(m.persone.get('Luca').u.m.pasti.at(-1).cibo, 'pane');
  const secondo = [...m.persone.values()][2];
  assert.ok(secondo.u._relazione('Ada').rapporto.fiducia > 2);
});

test('due assaggi si sommano dopo il salvataggio e il bis non duplica la gratitudine', () => {
  let m = creaCasa(2,ora);
  m.ambienti.get('casa').porzioni = [{autore:'Ada',quantita:90,sale:.4,ora}];
  const assaggia = quantita => m._pasto(m.persone.get('Elia'),{zuppa:true,quantita});
  assaggia(12);
  assert.equal(m.ambienti.get('casa').porzioni[0].quantita,78);
  m = riprendi(m);
  const fiducia = () => m.persone.get('Elia').u._relazione('Ada')?.rapporto.fiducia;
  assert.equal(fiducia(),undefined);
  assaggia(10);
  const dopo = fiducia();
  assert.ok(dopo > 2);
  assaggia(25);
  assert.equal(fiducia(),dopo);
});

test('un invito ricambiato richiede cinque minuti insieme per rafforzare il legame', () => {
  const m = creaCasa(2, ora);
  const invito = x => x.id === 'Ada'
    ? { azione: 'parla', a: 'Elia', intento: 'invito', parole: 'Stiamo insieme?', durata: 20 }
    : x.messaggi.length ? scegli(x) : { azione: 'riposa', durata: 1 };
  m.avanza(5, invito);
  assert.equal(m.persone.get('Ada').u._relazione('Elia').rapporto.affetto, 1);
  const copia = riprendi(m);
  copia.avanza(1, invito);
  for (const p of copia.persone.values()) assert.ok(p.u.m.relazioni[0].rapporto.affetto > 1);
});

const scene = Array.from({ length: 500 }, (_, i) => ({ id: 'p' + i, a: 'Z', frase: 'Vieni?' }));
test('una quota comune limita anche gruppi simultanei e alterna i parlanti', async () => {
  let t = 0, picco = 0, attive = 0;
  const d = new Dialoghi(async () => {
    picco = Math.max(picco, ++attive);
    await Promise.resolve();
    attive--;
    return { testo: 'Ci sei?', token: 60 };
  }, { ora: () => t, alMinuto: 3, massimo: 4 });
  const [a,b] = await Promise.all([d.formula(scene), d.formula(scene)]);
  assert.equal(picco, 2);
  assert.equal(a.size + b.size, 2);
  assert.deepEqual([...(await d.formula(scene)).keys()], ['p2']);
  t += 60000;
  assert.deepEqual([...(await d.formula(scene)).keys()], ['p3']);
  assert.equal(d.statistiche.tokenRiferiti, 240);
  t += 120000;
  assert.equal((await d.formula(scene)).size, 0);
});
test('un budget troppo piccolo impedisce la trasmissione', async () => {
  const d = new Dialoghi(() => assert.fail(), { tokenAlMinuto: 50 });
  assert.equal((await d.formula(scene)).size, 0);
  assert.equal(d.statistiche.richieste, 0);
});
test('429 attiva una pausa globale, il timeout annulla il segnale', async () => {
  let t = 0, annullato = false;
  const d = new Dialoghi(async (_, __, signal) => {
    if (!t) throw { status: 429 };
    signal.addEventListener('abort', () => { annullato = true; });
    return new Promise(() => {});
  }, { ora: () => t, attesaMs: 20, parallele: 1 });
  await d.formula(scene);
  t = 59999;
  await d.formula(scene);
  assert.equal(d.statistiche.richieste, 1);
  t++;
  await d.formula(scene);
  assert.equal(annullato, true);
  assert.equal(d.attive, 0);
});
test('il servizio può cambiare solo le parole, senza accesso ai ricordi privati', async () => {
  const m = creaCasa(2, ora);
  m.persone.get('Ada').u.ricorda('privato', 9);
  let inviato;
  const d = new Dialoghi(async testo => { inviato = testo; return { testo: 'Facciamo due passi?' }; });
  const turno = m.avanzaConDialoghi(1, x => x.id === 'Ada'
    ? { azione: 'parla', a: 'Elia', intento: 'invito', parole: 'Vieni?' }
    : { azione: 'riposa' }, d);
  assert.throws(() => m.avanza(1, scegli), /in corso/);
  await turno;
  assert.ok(!inviato.includes('privato'));
  assert.equal(m.persone.get('Elia').messaggi[0].testo, 'Facciamo due passi?');
  assert.equal(m.ora, ora + 60000);
  assert.ok(!JSON.stringify(m).includes('tokenRiferiti'));
});
test('assaggi ripetuti non moltiplicano la nausea e la scelta cambia dopo il ripristino', () => {
  const m = creaCasa(1,ora);
  const u = m.persone.get('Ada').u;
  const nome = 'zuppa di verdure';
  u.mangiato(nome,ora);
  u.mangiato(nome,ora);
  assert.ok(u.attrattivaCibo(nome,ora) < u.attrattivaCibo(nome,ora+4*36e5));
  u.staMale(ora,3);
  assert.equal(u.m.avversioni[nome],3);
  m.ambienti.get('casa').porzioni = [{autore:'Ada',ora,quantita:90,sale:.5}];
  const copia = riprendi(m);
  copia.avanza(1, x => scegli({...x,bisogni:{mangiare:7}}));
  assert.equal(copia.persone.get('Ada').u.m.pasti.at(-1).cibo,'pane e formaggio');
  assert.equal(copia.ambienti.get('casa').porzioni[0].quantita,90);
});

test('il profumo della zuppa diminuisce col tempo senza alterare gli stimoli della stanza', () => {
  function misura(eta) {
    const m = creaCasa(1,ora);
    const casa = m.ambienti.get('casa');
    casa.porzioni = [{autore:'Ada',ora:ora-eta,quantita:90,sale:.5}];
    let forza = 0;
    m.avanza(1,x=>{
      forza = x.percezioni.find(p=>p.senso==='olfatto' && p.testo.includes('zuppa'))?.forza || 0;
      return {azione:'riposa',durata:1};
    });
    assert.ok(!casa.stimoli?.some(p=>p.testo.includes('zuppa')));
    return forza;
  }
  assert.ok(misura(0)>misura(3*36e5));
});
test('consultare i disgusti non li attenua e il tempo economico conserva il decadimento', () => {
  const m = creaCasa(1,ora);
  const u = m.persone.get('Ada').u;
  u.mangiato('pane',ora);
  u.staMale(ora-1);
  u.staMale(ora,NaN);
  assert.equal(u.m.avversioni.pane,undefined);
  u.staMale(ora,6);
  for(let i=0;i<100;i++) u.disgusti();
  assert.equal(u.m.avversioni.pane,6);
  const copia = riprendi(m);
  u.vivi(60);
  copia.avanza(30,fai('riposa'));
  const altra = riprendi(copia);
  altra.avanza(30,fai('riposa'));
  assert.ok(Math.abs(u.m.avversioni.pane - 6 * .5 ** (60/10080)) < 1e-10);
  assert.ok(Math.abs(u.m.avversioni.pane - altra.persone.get('Ada').u.m.avversioni.pane) < 1e-10);
});

test('il profumo in cucina stimola la salivazione e il naso si abitua', () => {
  const m = creaCasa(1,ora);
  const u = m.persone.get('Ada').u;
  const casa = m.ambienti.get('casa');
  casa.stimoli = casa.stimoli.filter(x=>x.senso!=='olfatto');
  casa.porzioni = [{autore:'Ada',ora,quantita:90,sale:.5}];
  const bloccato = riprendi(m), sgradito = riprendi(m);
  bloccato.ambienti.get('casa').congestione = 1;
  sgradito.persone.get('Ada').u.m.avversioni['zuppa di verdure'] = 5;
  for(const mondo of [m,bloccato,sgradito]) mondo.avanza(1,fai('riposa'));
  const bocca = u.s.organi.bocca, iniziale = bocca.anticipazione;
  assert.ok(iniziale>0);
  for(const mondo of [bloccato,sgradito]) {
    const altra = mondo.persone.get('Ada').u.s.organi.bocca;
    assert.equal(altra.anticipazione,0);
    assert.ok(bocca.secrezione > altra.secrezione);
  }
  m.avanza(12,fai('riposa'));
  assert.ok(bocca.anticipazione < iniziale);
  const abitudine = u.s.organi.naso.odori.find(o=>o.nome.includes('zuppa')).livello;
  casa.porzioni.length = 0;
  m.avanza(4,fai('riposa'));
  assert.equal(bocca.anticipazione,0);
  assert.ok(u.s.organi.naso.odori.find(o=>o.nome.includes('zuppa')).livello < abitudine);
});

test('il pane tostato stimola la bocca da svegli ma non durante il sonno', () => {
  const m = creaCasa(1,ora);
  const p = m.persone.get('Ada');
  const ambiente = m.ambienteDi(p);
  p.u.vivi(1,ambiente);
  assert.ok(p.u.s.organi.bocca.anticipazione > 0);
  p.u.vivi(1,{...ambiente,attivita:'dorme'});
  assert.equal(p.u.s.organi.bocca.anticipazione,0);
});
test('mandibola stanca e bocca asciutta riducono i bocconi e rallentano il pasto', () => {
  function misura(fatica, secchezza) {
    const m = creaCasa(1,ora);
    m.economico = false;
    const p = m.persone.get('Ada');
    p.u.s.organi.bocca.faticaMandibola = fatica;
    p.u.s.organi.lingua.secchezza = secchezza;
    m.avanza(1,x=>scegli({...x,bisogni:{mangiare:8}}));
    const pasto = p.u.s.organi.bocca.ultimoPasto;
    assert.equal(p.prossima,ora+pasto.minutiPrevisti*60000);
    assert.deepEqual(riprendi(m).persone.get('Ada').u.s.organi.bocca.ultimoPasto,pasto);
    return pasto;
  }
  const base = misura(0,0);
  for (const altro of [misura(1,0),misura(0,1)]) {
    assert.equal(altro.quantita,base.quantita);
    assert.ok(altro.bocconi>base.bocconi && altro.secondi>base.secondi);
    assert.ok(altro.minutiPrevisti>base.minutiPrevisti);
  }
});

test('il costo della masticazione favorisce la zuppa ma non cancella una forte avversione', () => {
  const scena = {bisogni:{mangiare:7},zuppa:true,preferenzaZuppa:-.8};
  assert.equal(scegli(scena).zuppa,false);
  assert.equal(scegli({...scena,faticaMandibola:1}).zuppa,true);
  assert.equal(scegli({...scena,secchezza:1}).zuppa,true);
  assert.equal(scegli({...scena,faticaMandibola:1,secchezza:1,preferenzaZuppa:-5}).zuppa,false);
});
test('la zuppa interrotta riparte dal piatto servito senza duplicare porzione, gusti o gratitudine', () => {
  const m = creaCasa(1,ora);
  m.ambienti.get('casa').porzioni = [{autore:'Elia',ora,quantita:90,sale:.5}];
  const pasto = x=>scegli({...x,bisogni:{mangiare:8}});
  m.avanza(1,pasto);
  const p = m.persone.get('Ada');
  const {piano,ingeriti} = p.piatto;
  assert.ok(ingeriti>0 && ingeriti<piano.bocconi/2);
  assert.equal(p.u._relazione('Elia'),undefined);
  p.prossima = m.ora;
  m.avanza(3,fai('riposa'));
  assert.equal(p.piatto.ingeriti,ingeriti);
  const copia = riprendi(m);
  const ada = copia.persone.get('Ada');
  ada.prossima = copia.ora;
  copia.avanza(piano.minutiPrevisti-1,x=>scegli({...x,bisogni:{mangiare:0}}));
  assert.ok(!ada.piatto);
  const pentola = copia.ambienti.get('casa').porzioni[0];
  assert.equal(pentola.quantita,45);
  assert.equal(pentola.commensali[0].consumato,45);
  assert.equal(ada.u.s.organi.bocca.masticazioni,piano.cicli);
  assert.equal(ada.u.s.organi.bocca.deglutizioni,piano.bocconi);
  assert.equal(ada.u.m.pasti.length,1);
  assert.ok(ada.u._relazione('Elia').rapporto.fiducia>2);
  p.piatto.ingeriti = -1;
  assert.throws(()=>riprendi(m),/Porzione/);
});
test('una domanda a tavola sospende i bocconi e poi si riprende la stessa porzione', () => {
  const m = creaCasa(2,ora);
  m.economico = false;
  const domanda = 'Perché si ingrossa il torrente?';
  const risposta = 'La neve si scioglie.';
  m.persone.get('Ada').u.studia(domanda,risposta,'libro',1);
  m.avanza(1,x=>x.id==='Ada' ? scegli({...x,bisogni:{mangiare:7}}) :
    {azione:'parla',a:'Ada',intento:'domanda',parole:domanda,durata:30});
  const copia = riprendi(m);
  const ada = copia.persone.get('Ada');
  const n = ada.piatto.ingeriti;
  assert.equal(ada.prossima,copia.ora);
  copia.avanza(4,scegli);
  assert.equal(copia.persone.get('Elia').messaggi.at(-1).testo,risposta);
  assert.equal(ada.piatto.ingeriti,n);
  copia.avanza(2,scegli);
  assert.ok(ada.piatto.ingeriti>n);
  assert.equal(ada.u.m.pasti.length,1);
});

test('a tavola si può annuire a un invito senza scambiare ogni domanda per un invito', () => {
  const scena = {bisogni:{mangiare:8},presenti:[{id:'Elia'}],pastoSospeso:true,
    emozioni:{rabbia:0},capacita:{resistenza:1},oraInterna:12,vede:true};
  const turno = m=>scegli({...scena,messaggi:[{da:'Elia',...m}]});
  assert.equal(turno({intento:'invito',testo:'Ti va'}).azione,'annuisci');
  assert.equal(turno({testo:'Che ore sono?'}).intento,'incerto');
  assert.equal(turno({testo:'Buon appetito.'}).azione,'mangia');
});

test('un invito privato resta locale anche dopo affanno e ripristino',async()=>{
  const m = creaCasa(2,ora);
  const parole = 'Ti va di venire con me domani a fare una passeggiata in fondo al parco vicino alla scuola?';
  let richieste = 0;
  const dialoghi = new Dialoghi(async()=>{richieste++;return {testo:'Ciao'};});
  m.persone.get('Ada').u.s.fisiologia.affanno=82;
  await m.avanzaConDialoghi(1,x=>x.id==='Ada' ?
    {azione:'parla',a:'Elia',intento:'invito',parole,privato:true,durata:12} :
    {azione:'riposa',durata:20},dialoghi);
  const copia = riprendi(m);
  const ada = copia.persone.get('Ada');
  assert.equal(ada.u.m.fraseSospesa.privato,true);
  ada.u.s.fisiologia.affanno=0;
  await copia.avanzaConDialoghi(4,scegli,dialoghi);
  assert.equal(richieste,0);
  const msg = copia.persone.get('Elia').messaggi.at(-1);
  assert.equal(msg.testo,parole);
  assert.equal(msg.privato,true);
});
test('due domande restano distinte dopo una pausa e raggiungono ciascun interlocutore una sola volta',()=>{
  const m = creaCasa(3,ora);
  m.economico = false;
  const ada = m.persone.get('Ada');
  for (const [da,testo,risposta] of [['Elia','Che colore ha la neve?','Bianca.'],['Nora','Dove si trova il libro?','Sul tavolo.']]) {
    ada.u.studia(testo,risposta,'libro',1);
    ada.messaggi.push({da,testo,intento:'domanda',ora});
    m.persone.get(da).prossima=ora+30*60000;
  }
  m.avanza(1,()=>({azione:'bevi',quantita:10,durata:1}));
  const copia = riprendi(m);
  copia.avanza(5,scegli);
  assert.deepEqual(copia.persone.get('Elia').messaggi.map(x=>x.testo),['Bianca.']);
  assert.deepEqual(copia.persone.get('Nora').messaggi.map(x=>x.testo),['Sul tavolo.']);
  assert.equal(copia.persone.get('Ada').messaggi.length,0);
});

test('una domanda dimenticata non ricompare quando si torna disponibili',()=>{
  const m = creaCasa(2,ora);
  m.persone.get('Ada').messaggi.push({da:'Elia',testo:'Ti ricordi?',intento:'domanda',ora:ora-12*60000});
  m.avanza(1,x=>{
    assert.equal(x.messaggi.length,0);
    return {azione:'riposa'};
  });
});
test('due voci sovrapposte di pari forza non rivelano testo o intenzioni',()=>{
  const m = creaCasa(3,ora);
  m.avanza(1,x=> x.id==='Ada'? {azione:'ascolta'} :
    {azione:'parla',a:'Ada',intento:'invito',parole:'Vieni con me?',volume:.8});
  const ada = m.persone.get('Ada');
  assert.equal(ada.messaggi.length,2);
  assert.ok(ada.messaggi.every(x=>x.confuso && !x.testo && !x.intento));
  assert.equal(ada.u.s.organi.udito.ultimoIncrocio.distinta,false);
});

test('la voce più forte prevale indipendentemente dall’ordine dei parlanti',()=>{
  for (const forte of ['Elia','Nora']) {
    const m = creaCasa(3,ora);
    m.avanza(1,x=>x.id==='Ada'? {azione:'ascolta'} :
      {azione:'parla',a:'Ada',parole:'Sono '+x.id,volume:x.id===forte?1:.45});
    const messaggi = m.persone.get('Ada').messaggi;
    assert.equal(messaggi.at(-1).testo,'Sono '+forte);
    assert.equal(messaggi.filter(x=>x.testo).length,1);
  }
});

test('la continuità di ascolto supera una sovrapposizione breve e svanisce dopo una pausa',()=>{
  const m = creaCasa(3,ora);
  m.avanza(1,x=>x.id==='Elia'?{azione:'parla',a:'Ada',parole:'Eccomi',durata:1}:{azione:'ascolta',durata:1});
  const u = riprendi(m).persone.get('Ada').u;
  const pari = [{da:'Nora',forza:.6},{da:'Elia',forza:.6}];
  assert.equal(u.selezionaVoce(pari,ora+60000),'Elia');
  assert.equal(u.selezionaVoce(pari,ora+180000),undefined);
  u.s.organi.udito.affaticamento=1;
  assert.equal(u.selezionaVoce(pari,ora+60000),undefined);
});
test('dopo una sovrapposizione i parlanti ripetono a turno senza coinvolgere i passanti',()=>{
  const m = creaCasa(4,ora);
  m.economico = false;
  m.avanza(1,x=> ['Elia','Nora'].includes(x.id) ?
    {azione:'parla',a:'Ada',parole:'Sono '+x.id,durata:15,privato:true} :
    {azione:'ascolta',durata:x.id==='Ada'?1:20});
  m.avanza(1,scegli);
  const copia = riprendi(m);
  assert.equal(copia.persone.get('Luca').messaggi.length,0);
  assert.notEqual(copia.persone.get('Elia').prossima,copia.persone.get('Nora').prossima);
  copia.avanza(2,scegli);
  const ricevuti = copia.persone.get('Ada').messaggi;
  assert.deepEqual(ricevuti.map(x=>x.testo).sort(),['Sono Elia','Sono Nora']);
  assert.ok(ricevuti.every(x=>x.privato));
  assert.notEqual(ricevuti[0].ora,ricevuti[1].ora);
});
test('lo sforzo di ascolto sottrae attenzione alla lettura e si attenua durante una pausa tranquilla',()=>{
  const m = creaCasa(1,ora);
  const u = m.persone.get('Ada').u;
  const voci = [{da:'Nora',forza:.6},{da:'Elia',forza:.6}];
  const base = riprendi(m).persone.get('Ada').u;
  for(let i=0;i<4;i++) u.selezionaVoce(voci);
  assert.match(u.sensazioniCorpo(),/persone che parlano/);
  const attivo = riprendi(m).persone.get('Ada').u;
  const pausa = riprendi(m).persone.get('Ada').u;
  for(const persona of [base,attivo]) persona.vivi(5,{concentrazione:1});
  pausa.vivi(5,{pausa:true,rumore:.1});
  u.vivi(5,{pausa:true,rumore:.8});
  assert.ok(attivo.s.organi.cervello.concentrazione<base.s.organi.cervello.concentrazione);
  assert.ok(pausa.s.organi.udito.sforzoAscolto<u.s.organi.udito.sforzoAscolto);
  assert.equal(base.s.organi.udito.sforzoAscolto,0);
});

test('dopo ripetuti chiarimenti falliti si interrompe lo scambio, salvo pericolo',()=>{
  const scena = {bisogni:{},presenti:[{id:'Elia'}],messaggi:[{da:'Elia',confuso:true,testo:''}],
    ultimaFrase:{a:'Elia',intento:'chiarimento'},oraInterna:12,capacita:{resistenza:1},sforzoAscolto:.8};
  assert.equal(scegli(scena).azione,'pausa di ascolto');
  assert.equal(scegli({...scena,percezioni:[{senso:'udito',pericolo:true}]}).azione,'cerca riparo');
});
test('lo sforzo di ascolto residuo è indipendente dal raggruppamento dei minuti',()=>{
  const m = creaCasa(1,ora);
  const u = m.persone.get('Ada').u;
  u.selezionaVoce([{da:'Elia',forza:.7},{da:'Nora',forza:.65}]);
  const iniziale = u.s.organi.udito.sforzoAscolto;
  const copia = riprendi(m).persone.get('Ada').u;
  copia.vivi(15,{economico:true});
  for(let i=0;i<15;i++) u.vivi(1);
  assert.ok(Math.abs(iniziale*Math.exp(-15/6)-copia.s.organi.udito.sforzoAscolto)<1e-10);
  assert.ok(Math.abs(u.s.organi.udito.sforzoAscolto-copia.s.organi.udito.sforzoAscolto)<1e-10);
});
test('anche una strada di pochi metri termina alla distanza e alla quota previste',()=>{
  for (const economico of [true,false]) {
    const m = creaQuartiere(1,ora);
    m.economico = economico;
    m.collega('casa','piazza',3,-.25);
    const p = m.persone.get('Ada');
    m.avanza(2,x=>x.luogo==='casa'?{azione:'cammina',destinazione:'piazza'}:{azione:'riposa'});
    const l = p.u.s.organi.locomozione;
    assert.equal(p.luogo,'piazza');
    assert.ok(Math.abs(l.metri-3)<1e-8);
    assert.equal(l.passi,p.ultimoPercorso.passi);
    assert.ok(Math.abs(l.discesaM + p.ultimoPercorso.dislivello)<1e-8);
    assert.ok(p.u.s.organi.muscoli.faticaFrenata>0);
  }
});

test('la fatica delle gambe interrompe la discesa e il viaggio riprende dopo il ripristino',()=>{
  const m = creaQuartiere(1,ora);
  m.collega('casa','piazza',400,-.25);
  const p = m.persone.get('Ada');
  p.u.s.organi.muscoli.faticaFrenata=.8;
  m.avanza(2,()=>({azione:'cammina',destinazione:'piazza'}));
  assert.equal(p.azione,'riposa le gambe');
  assert.equal(p.viaggio.restano,400);
  assert.match(p.u.sensazioniCorpo(),/cosce/);
  const copia = riprendi(m);
  const ada = copia.persone.get('Ada');
  copia.avanza(14,fai('riposa'));
  assert.ok(ada.u.s.organi.locomozione.metri>0);
  assert.ok((ada.viaggio || ada.ultimoPercorso).sosteMinuti>=2);
  copia.avanza(20,fai('riposa'));
  const memoria = riprendi(copia).persone.get('Ada').u.m.tempiPercorsi;
  assert.equal(memoria.length,1);
  assert.equal(memoria[0].soste,ada.ultimoPercorso.sosteMinuti);
  assert.equal(memoria[0].da,'casa');
  assert.equal(memoria[0].a,'piazza');
});
test('gambe affaticate e memoria delle soste cambiano la strada scelta per il riparo',()=>{
  const m = creaQuartiere(1,ora);
  const p = m.persone.get('Ada');
  p.luogo='parco';
  m.collega('parco','casa',100,-.3);
  m.collega('parco','piazza',60,0);
  p.u.m.atlante = [
    {luogo:'piazza',servizi:[],vie:[{destinazione:'casa',metri:65,pendenza:0}]},
    {luogo:'casa',servizi:['mangia'],riparo:true,vie:[]}
  ];
  function strada(fatica,ricordo) {
    const copia = riprendi(m);
    const u = copia.persone.get('Ada').u;
    u.s.organi.muscoli.faticaFrenata=fatica;
    if (ricordo) u.m.tempiPercorsi=[{da:'parco',a:'casa',metri:100,pendenza:-.3,ora,soste:2,...ricordo}];
    let scelta;
    copia.avanza(1,x=>{scelta=x.orientamento.percorsi.riparo;return {azione:'riposa'};});
    return scelta;
  }
  assert.equal(strada(0),'casa');
  assert.equal(strada(.7),'piazza');
  assert.equal(strada(0,{}),'piazza');
  assert.equal(strada(0,{ora:ora-7*86400000}),'casa');
  assert.equal(strada(0,{metri:300}),'casa');
});
test('il promemoria anticipa una tratta lunga e separa le soste dai metri percorsi',()=>{
  const m = creaQuartiere(2,ora);
  m.collega('casa','piazza',1200,0);
  m.appuntamento('Ada','Elia','piazza',ora+60*60000);
  function stima(soste) {
    const copia = riprendi(m);
    const ada = copia.persone.get('Ada');
    ada.u.m.tempiPercorsi=[{da:'casa',a:'piazza',metri:1200,pendenza:0,ora,cammino:30,soste}];
    let scena;
    copia.avanza(1,x=>{
      if(x.id==='Ada') scena=x;
      return {azione:'riposa',durata:90};
    });
    assert.equal(scena.orientamento.distanza,1200);
    assert.equal(ada.prossima,scena.appuntamento.partenza);
    assert.ok(ada.prossima<ora+45*60000);
    return scena;
  }
  const prima=stima(0), dopo=stima(7);
  assert.equal(dopo.orientamento.minutiViaggio-prima.orientamento.minutiViaggio,7);
  assert.equal(prima.appuntamento.partenza-dopo.appuntamento.partenza,7*60000);
  const scena = {...dopo,ora:dopo.appuntamento.partenza,pastoSospeso:true,bisogni:{}};
  assert.equal(scegli(scena).destinazione,'piazza');
  assert.equal(scegli({...scena,bisogni:{bere:9}}).azione,'bevi');
});

test('il timore di arrivare tardi non si ripete a ogni decisione dopo il salvataggio',()=>{
  const m = creaQuartiere(2,ora);
  m.appuntamento('Ada','Elia','piazza',ora+60000);
  m.avanza(1,()=>({azione:'riposa',durata:1}));
  const copia=riprendi(m);
  const u=copia.persone.get('Ada').u;
  assert.equal(u.m.appuntamento.temeRitardo,true);
  const note=[];
  u.annota = testo=>note.push(testo);
  copia.avanza(3,()=>({azione:'riposa',durata:1}));
  assert.ok(!note.some(t=>t.includes('Teme di arrivare')));
});
test('il ritardo aumenta il margine personale, senza modificare quello di chi aspettava',()=>{
  const m=creaQuartiere(2,ora);
  m.appuntamento('Ada','Elia','casa',ora);
  const ada=m.persone.get('Ada');
  ada.u.m.appuntamento.arrivo=ora+6*60000;
  for(const p of m.persone.values()) p.prossima=ora+6*60000;
  m.avanza(7,scegli);
  const copia=riprendi(m);
  assert.ok(copia.appuntamento('Ada','Elia','piazza',copia.ora+60*60000));
  copia.avanza(1,fai('riposa'));
  assert.equal(copia.persone.get('Ada').u.m.appuntamento.margine,8);
  assert.equal(copia.persone.get('Elia').u.m.appuntamento.margine,5);
});

test('arrivare in tempo dopo aver temuto un ritardo lascia un ricordo di sollievo',()=>{
  const m=creaCasa(2,ora);
  m.appuntamento('Ada','Elia','casa',ora);
  const u=m.persone.get('Ada').u;
  u.m.appuntamento.temeRitardo=true;
  m.avanza(1,scegli);
  assert.ok(u.m.episodi.some(x=>x.txt.includes('Temevo di arrivare tardi')));
});
test('una destinazione sconosciuta si scopre per tappe e la stima cambia se cambia la strada',()=>{
  const m=creaQuartiere(2,ora);
  m.appuntamento('Ada','Elia','parco',ora+15*60000);
  const ada=m.persone.get('Ada');
  m.avanza(1,scegli);
  assert.equal(ada.viaggio.destinazione,'piazza');
  assert.equal(ada.u.m.appuntamento.viaggioMinuti,undefined);
  for(let i=0;i<10 && ada.viaggio;i++) m.avanza(1,scegli);
  assert.equal(ada.luogo,'piazza');
  const copia=riprendi(m);
  copia.collega('piazza','parco',800,.04);
  const tempi=[];
  for(const mondo of [m,copia]) mondo.avanza(1,x=>{
    if(x.id==='Ada') tempi.push(x.orientamento.minutiViaggio);
    return {azione:'riposa'};
  });
  assert.ok(tempi[1]>tempi[0]);
});
function bivioIncontro() {
  const m=creaQuartiere(3,ora);
  m.economico=false;
  m.ambienti.set('vicolo',{luce:1,servizi:[]});
  m.collega('casa','vicolo',40);
  m.persone.get('Elia').luogo='parco';
  const guida=m.persone.get('Nora');
  guida.u.m.atlante=[{luogo:'piazza',servizi:[],vie:[{destinazione:'parco',metri:240,pendenza:.04}]}];
  m.appuntamento('Ada','Elia','parco',ora+15*60000);
  m.avanza(1,x=>x.id==='Ada'?scegli(x):{azione:'ascolta',durata:20});
  assert.equal(guida.messaggi.at(-1)?.intento,'chiedi percorso');
  assert.equal(guida.messaggi.at(-1)?.privato,true);
  return m;
}

test('il consiglio udito al bivio sopravvive al salvataggio e la guida viene ringraziata solo alla meta',()=>{
  const m=bivioIncontro();
  m.avanza(1,scegli);
  const copia=riprendi(m);
  const ada=copia.persone.get('Ada');
  assert.equal(ada.u.m.appuntamento.consiglio.via,'piazza');
  copia.avanza(1,scegli);
  assert.equal(ada.viaggio.destinazione,'piazza');
  assert.ok((ada.u._relazione('Nora')?.rapporto.fiducia??2)<=2);
  for(let i=0;i<24 && ada.luogo!=='parco';i++) copia.avanza(1,scegli);
  assert.equal(ada.luogo,'parco');
  assert.ok(ada.u._relazione('Nora').rapporto.fiducia>2);
});

test('rumore, strada rimossa e ignoranza della guida non producono una scorciatoia immaginaria',()=>{
  for(const motivo of ['rumore','rimossa','ignota']) {
    const m=bivioIncontro(), casa=m.ambienti.get('casa');
    if(motivo==='rumore') casa.rumore=1;
    if(motivo==='ignota') m.persone.get('Nora').u.m.atlante=[];
    m.avanza(1,scegli);
    const ada=m.persone.get('Ada');
    if(motivo==='rimossa') casa.uscite=casa.uscite.filter(x=>x.destinazione!=='piazza');
    else assert.equal(ada.u.m.appuntamento.consiglio,undefined);
    for(let i=0;i<6 && !ada.viaggio && ada.luogo==='casa';i++) m.avanza(1,scegli);
    assert.equal(ada.ultimoPercorso?.a??ada.viaggio?.destinazione,'vicolo',motivo+' '+ada.azione);
    assert.equal(ada.u.m.appuntamento.guida,undefined);
  }
});

test('tornare al bivio dopo un suggerimento errato annulla il merito della guida',()=>{
  const m=bivioIncontro();
  m.avanza(1,x=>x.id==='Nora'?{azione:'parla',a:'Ada',intento:'indica percorso',
    via:'vicolo',meta:'parco',parole:'Prova il vicolo.',privato:true}:scegli(x));
  const ada=m.persone.get('Ada');
  m.avanza(1,scegli);
  assert.equal(ada.u.m.appuntamento.guida,'Nora');
  for(let i=0;i<6 && ada.u.m.appuntamento.guida;i++) m.avanza(1,scegli);
  assert.equal(ada.u.m.appuntamento.guida,undefined);
  assert.ok((ada.u._relazione('Nora')?.rapporto.fiducia??2)<=2);
});
