// umano/mente.js — esportato il 2026-12-17 da foresta/index.html
// Il "cervello" dell'umano e le regole del mondo: stato, memoria episodica e richiamo,
// corpo (fame, sete, energia, calore, bagnato, febbre, ferite), azioni, autopilota,
// prompt per Claude (decisione, riflessione notturna, creazione della personalità),
// lo scoiattolo tramite e il ciclo di vita in tempo reale.
//
// Il codice usa alcune cose definite dalla pagina: $ (getElementById), render(), bubble(),
// e `sample`, cioè la funzione che interroga Claude (sample.json(prompt, opzioni) -> oggetto JSON).
// Per riusarlo altrove fornisci una tua sample.json (per esempio con l'API Anthropic)
// e delle versioni vuote di render() e bubble(). Vedi README.md.
const MIN=60000,W=2700;
const LOC={bosco:{n:'il bosco fitto',x:200,y:476},cespugli:{n:'i cespugli di rosa canina',x:450,y:480},ruscello:{n:'il ruscello',x:660,y:484},radura:{n:'la radura',x:950,y:478},quercia:{n:'la grande quercia',x:1190,y:474},grotta:{n:'la grotta',x:1452,y:470},betulle:{n:'il boschetto di betulle',x:1830,y:478},lago:{n:'la riva del lago',x:1985,y:482},collina:{n:'la cima della collina',x:2420,y:404}};
const KEY='foresta-v2';
const fresh=()=>({v:2,saved:0,started:false,born:0,last:Date.now(),human:{loc:'radura',n:{fame:60,sete:52,energia:72,calore:45,salute:92,compagnia:40},emo:'smarrimento',intent:'',nome:'',pers:null,mem:[],inv:{bacche:0,noci:0,legna:0,selce:0,funghi:0,corteccia:0,pesce:0},tent:0,att:null,legame:'',sogno:'',emozioni:{},credenze:[],identita:'',domande:[]},sq:{loc:'quercia'},w:{bacche:9,noci:6,funghi:3,fuoco:null,riparo:0,neve:.3},log:[],inbox:[],recent:[],pend:[],lastAsk:0,sqmem:[],chat:[],flags:{},unread:0});
function ensure(st){const h=st.human;h.mind=h.mind||{};const m=h.mind;m.ep=m.ep||[];m.fatti=m.fatti||[];m.progetti=m.progetti||[];m.breve=m.breve||'';m.abil=m.abil||{fuoco:0,pesca:0,costruire:0};m.rap=m.rap||{fiducia:2,affetto:1,storia:[]};m.luoghi=m.luoghi||{};m.creazioni=m.creazioni||[];m.storia=m.storia||'';m.umore=m.umore||{valenza:-1,attivazione:6};h.bag=h.bag||0;h.mal=h.mal||0;h.ferite=h.ferite||[];st.sqmem=st.sqmem||[];st.chat=st.chat||[];st.flags=st.flags||{};st.unread=st.unread||0;return st}
let S=fresh(),busy=false,sample=null,db=null,uid=null,catching=false;
try{const l=JSON.parse(localStorage.getItem(KEY)||'null');if(l&&l.v===2)S=l}catch(e){}
ensure(S);
const M=()=>H().mind;
const H=()=>S.human;
const clamp=v=>Math.max(0,Math.min(100,v));
const rnd=Math.random;
const nm=()=>H().nome||"L'uomo";

/* ---------- time & weather (real) ---------- */
const hourOf=t=>{const d=new Date(t);return d.getHours()+d.getMinutes()/60};
const isNight=t=>{const h=hourOf(t);return h>=17.5||h<7.2};
const darkness=t=>{const h=hourOf(t);if(h>=8&&h<16)return 0;if(h>=18.2||h<6.3)return 1;if(h<8)return (8-h)/1.7;return (h-16)/2.2};
function h32(n){n=Math.imul(n^0x9e3779b9,0x85ebca6b);n^=n>>>13;n=Math.imul(n,0xc2b2ae35);n^=n>>>16;return (n>>>0)/4294967296}
function weather(t){
  const b=Math.floor(t/(3*3600000)),r=h32(b),m=new Date(t).getMonth(),winter=m===11||m<=1;
  const tab=winter?[['sereno',.28],['nuvoloso',.3],['nebbia',.14],['pioggia',.14],['neve',.14]]:[['sereno',.42],['nuvoloso',.3],['nebbia',.08],['pioggia',.2]];
  let a=0;for(const [k,p] of tab){a+=p;if(r<a)return k}return 'nuvoloso';
}
const MONTH=[-1,0,4,8,13,17,20,19,15,10,5,1];
function temp(t){const d=new Date(t),h=hourOf(t),w=weather(t);let T=MONTH[d.getMonth()]+4.5*Math.cos((h-14)/24*2*Math.PI);if(w==='sereno'&&isNight(t))T-=2.5;if(w==='nuvoloso'&&isNight(t))T+=1;if(w==='neve')T=Math.min(T,0.5);return Math.round(T*10)/10}
const WTXT={sereno:'cielo sereno',nuvoloso:'cielo coperto',nebbia:'nebbia',pioggia:'pioggia',neve:'neve'};
const fmtT=t=>{const d=new Date(t),n=new Date();const hm=d.toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'});return d.toDateString()===n.toDateString()?hm:d.toLocaleDateString('it-IT',{weekday:'short',day:'numeric',month:'short'})+' · '+hm};
const dayN=t=>S.born?Math.floor((new Date(t).setHours(0,0,0,0)-new Date(S.born).setHours(0,0,0,0))/864e5)+1:1;

function add(k,txt,t){S.log.unshift({t:t||Date.now(),k,txt:String(txt)});if(S.log.length>150)S.log.length=150}
function recent(txt){S.recent.push(txt);if(S.recent.length>10)S.recent.shift()}
function remember(txt,imp=5){if(!txt)return;txt=String(txt).slice(0,220);const m=H().mem;if(!m.includes(txt)){m.push(txt);if(m.length>50)m.splice(3,1)}episode(txt,imp)}
function episode(txt,imp=5,emo=''){const e=M().ep;if(e.some(x=>x.txt===txt))return;e.push({t:S.last||Date.now(),txt:String(txt).slice(0,240),imp:Math.max(1,Math.min(10,+imp||5)),emo:String(emo||H().emo||'').slice(0,30),loc:H().loc});if(e.length>160){let i=e.reduce((b,x,j)=>x.imp<e[b].imp&&j<e.length-20?j:b,0);e.splice(i,1)}}
function recall(t){const h=H(),e=M().ep;if(!e.length)return [];
  const ctx=(senses(t)+' '+body()+' '+(h.intent||'')+' '+S.recent.join(' ')).toLowerCase();
  const sc=e.map((x,i)=>{let s=x.imp*1.2+(x.loc===h.loc?4:0)+Math.max(0,3-(t-x.t)/864e5);const w=x.txt.toLowerCase().split(/\W+/).filter(z=>z.length>4);for(const z of w)if(ctx.includes(z))s+=1.3;return [s,i]}).sort((a,b)=>b[0]-a[0]).slice(0,9).map(([,i])=>e[i]);
  return sc.sort((a,b)=>a.t-b.t).map(x=>`(giorno ${dayN(x.t)}, ${LOC[x.loc]?LOC[x.loc].n:''}${x.emo?', '+x.emo:''}) ${x.txt}`)}

/* ---------- save ---------- */
let saving=false,again=false;
async function save(){
  S.saved=Date.now();
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
  if(!db||!uid)return;
  if(saving){again=true;return}
  saving=true;
  try{await db.doc(`data/users/${uid}/sim`).set({json:JSON.stringify(S),saved:S.saved})}catch(e){}
  saving=false;if(again){again=false;save()}
}

/* ---------- world rules ---------- */
const DUR={muoviti:[3,30],osserva:[5,40],riposa:[10,90],dormi:[30,660],esplora:[20,90],raccogli_bacche:[15,45],raccogli_noci:[10,30],bevi:[3,12],raccogli_legna:[20,60],mangia:[5,25],accendi_fuoco:[15,60],alimenta_fuoco:[3,10],costruisci_riparo:[45,120],parla_scoiattolo:[3,15],chiama_scoiattolo:[2,10],raccogli_corteccia:[10,30],pesca:[20,90],crea:[15,120]};
const VIEW={muoviti:'cammina',osserva:'si guarda intorno',riposa:'riposa',dormi:'dorme',esplora:'esplora i dintorni',raccogli_bacche:'raccoglie bacche',raccogli_noci:'fruga tra le radici',bevi:'beve',raccogli_legna:'raccoglie legna',mangia:'mangia',accendi_fuoco:'cerca di accendere un fuoco',alimenta_fuoco:'ravviva il fuoco',costruisci_riparo:'lavora al suo riparo',parla_scoiattolo:'parla con lo scoiattolo',chiama_scoiattolo:'chiama lo scoiattolo',raccogli_corteccia:'stacca corteccia di betulla',pesca:'prova a pescare con le mani',crea:'è assorto in qualcosa di suo',svenuto:'è crollato a terra'};
const fireHere=l=>S.w.fuoco&&S.w.fuoco.loc===l;
function available(){
  const h=H(),l=h.loc,a=['muoviti','osserva','riposa','dormi','esplora'];
  if(l==='cespugli'&&S.w.bacche>0)a.push('raccogli_bacche');
  if(l==='quercia'&&S.w.noci>0)a.push('raccogli_noci');
  if(l==='ruscello'||l==='lago')a.push('bevi');
  if(l==='betulle')a.push('raccogli_corteccia');
  if(l==='lago')a.push('pesca');
  if(['bosco','radura','quercia'].includes(l))a.push('raccogli_legna');
  if(h.inv.bacche||h.inv.noci||h.inv.funghi||h.inv.pesce)a.push('mangia');
  if(h.inv.legna>=3&&!fireHere(l))a.push('accendi_fuoco');
  if(fireHere(l)&&h.inv.legna)a.push('alimenta_fuoco');
  if(l==='radura'&&S.w.riparo<3&&h.inv.legna>=3)a.push('costruisci_riparo');
  if(S.sq.loc===l)a.push('parla_scoiattolo');else a.push('chiama_scoiattolo');
  a.push('crea');
  return a;
}
function act(d,t){
  const h=H(),n=h.n,inv=h.inv,l=h.loc;let out='';
  let a=available().includes(d.azione)?d.azione:'osserva';
  const [lo,hi]=DUR[a];let dur=Math.max(lo,Math.min(hi,+d.durata||lo));
  switch(a){
    case 'muoviti':{const to=LOC[d.luogo]&&d.luogo!==l?d.luogo:null;if(to){h.loc=to;dur=Math.round(Math.abs(LOC[to].x-LOC[l].x)/55)+2;n.energia-=dur/10}else a='osserva';break}
    case 'raccogli_bacche':{const k=Math.min(S.w.bacche,2+Math.floor(rnd()*3));S.w.bacche-=k;inv.bacche+=k;out=k>2?'Ne trova parecchie, rosse e dure di gelo.':'Ne trova poche, la stagione è magra.';break}
    case 'raccogli_noci':{const k=Math.min(S.w.noci,2);S.w.noci-=k;inv.noci+=k;out=`Tra le radici trova ${k===1?'una noce':'due noci'} nascoste.`;if(S.sq.loc===l)out+=' Lo scoiattolo lo fissa, indignato.';break}
    case 'bevi':n.sete+=45;n.calore-=4;break;
    case 'raccogli_legna':inv.legna+=Math.round(2+dur/20);n.energia-=dur/12;break;
    case 'mangia':{
      const want=d.cibo;
      if((want==='pesce'||(!inv.bacche&&!inv.noci))&&inv.pesce){inv.pesce--;if(fireHere(l)){n.fame+=35;out='Lo arrostisce sul fuoco: il primo cibo caldo che ricordi.';remember('Il pesce cotto sul fuoco è buonissimo.')}else{n.fame+=20;if(rnd()<.2){n.salute-=10;out='Crudo e viscido. Poco dopo lo stomaco protesta.'}else out='Crudo, freddo, ma è cibo.'}}
      else if((want==='funghi'||(!inv.bacche&&!inv.noci))&&inv.funghi){inv.funghi--;if(rnd()<.45){n.fame+=10;n.salute-=22;n.sete-=12;out='Poco dopo si piega in due: crampi, sudore freddo, nausea.';remember('Un fungo chiaro mi ha fatto stare malissimo.')}else{n.fame+=16;out='Sapore di terra, ma lo stomaco lo accetta.'}}
      else if((want==='noci'||!inv.bacche)&&inv.noci){inv.noci--;n.fame+=15}
      else{const k=Math.min(inv.bacche,4);inv.bacche-=k;n.fame+=5*k;n.sete+=k}
      break}
    case 'accendi_fuoco':{h.tent++;n.energia-=dur/10;const ab=M().abil;ab.fuoco=Math.min(10,ab.fuoco+.5);const p=(inv.selce?.45:.08)+(inv.corteccia?.18:0)+ab.fuoco*.035+(weather(t)==='pioggia'||weather(t)==='neve'?-.08:0)+(l==='grotta'?.1:0);
      if(rnd()<p){ab.fuoco=Math.min(10,ab.fuoco+1);inv.legna-=3;if(inv.corteccia)inv.corteccia--;S.w.fuoco={loc:l,until:t+(dur+90)*MIN};out='Una scintilla attecchisce, poi una fiamma. Il fuoco è acceso.';remember(inv.selce?'Con la pietra scura e i rami secchi sono riuscito ad accendere un fuoco.':'Ho acceso un fuoco sfregando i legni, dopo tanta fatica.')}
      else{inv.legna-=1;out=inv.selce?'Scintille, fumo, ma l’esca non prende.':'Sfrega due legni finché le mani bruciano: solo un filo di fumo.'}break}
    case 'alimenta_fuoco':inv.legna--;S.w.fuoco.until+=60*MIN;break;
    case 'costruisci_riparo':M().abil.costruire=Math.min(10,M().abil.costruire+1);inv.legna-=3;S.w.riparo++;n.energia-=dur/12;if(S.w.riparo>=3){out='Il riparo è finito: un piccolo tetto di rami tutto suo.';remember('Ho costruito un riparo di rami nella radura.')}break;
    case 'esplora':{n.energia-=dur/15;const r=rnd();
      if(l==='ruscello'&&!inv.selce&&r<.4){inv.selce=1;out='Tra i ciottoli trova una pietra scura che, sbattuta, fa scintille.'}
      else if(l==='bosco'&&S.w.funghi&&r<.6){S.w.funghi--;inv.funghi++;out='Nel sottobosco trova un fungo dal cappello chiaro.'}
      else if(l==='grotta'&&r<.4)out='In fondo alla grotta l’aria è asciutta. Ci sono vecchie ossa e un odore di animale.';
      else out=['Trova impronte di zoccoli nel fango ghiacciato.','Sente un gufo, lontano.','Segue un sentiero che gira in tondo e lo riporta indietro.','Trova una piuma azzurra e la tiene.','Arriva dove gli alberi si fanno fitti e scuri, e torna indietro.','Sale su un masso e guarda: solo alberi, fin dove arriva l’occhio.'][Math.floor(r*6)];break}
    case 'raccogli_corteccia':inv.corteccia+=2;out='La corteccia bianca si stacca a strisce sottili, secche come carta.';break;
    case 'pesca':{const ab=M().abil;ab.pesca=Math.min(10,ab.pesca+.6);h.bag=Math.min(100,h.bag+15);n.energia-=dur/12;n.calore-=dur/8;if(rnd()<.12+ab.pesca*.04+Math.min(.15,dur/400)){inv.pesce++;out='Con un colpo rapido delle mani afferra un pesce che si dibatte!'}else out='Le mani gelate nell’acqua, i pesci scivolano via ogni volta.';break}
    case 'crea':{const c=String(d.creazione||'').slice(0,200);if(c){const cr=M().creazioni;cr.push({loc:l,txt:c,t,kind:cr.length%4});if(cr.length>24)cr.shift();episode('Ho creato: '+c,6)}break}
    case 'parla_scoiattolo':n.compagnia+=12;break;
    case 'chiama_scoiattolo':if(!isNight(t)&&rnd()<.75){S.sq.loc=l;out='Dopo un po’ lo scoiattolo arriva saltando di ramo in ramo.'}else out=isNight(t)?'Nessuna risposta: solo il silenzio della notte.':'Nessuna risposta, per ora.';break;
    case 'dormi':break;
  }
  if(a==='bevi')h.bag=Math.min(100,h.bag+6);
  if(['raccogli_legna','esplora','pesca','costruisci_riparo','raccogli_bacche'].includes(a)&&rnd()<.045){const F=['si taglia il palmo su un ramo spezzato','si storce la caviglia su una radice','si graffia l’avambraccio sui rovi','si schiaccia un dito tra due pietre','si punge con una spina sotto l’unghia'];const f=F[Math.floor(rnd()*F.length)];h.ferite.push({txt:f,until:t+(6+rnd()*30)*36e5});n.salute-=5;out=(out?out+' ':'')+'Poi '+f+'.';episode('Mi sono fatto male: '+f,6,'dolore')}
  for(const k in n)n[k]=clamp(n[k]);
  h.att={a,until:t+dur*MIN,start:t};
  return {a,out};
}
function step(t,m){
  const h=H(),n=h.n,k=m/30,a=h.att&&t<h.att.until?h.att.a:'',sleeping=a==='dormi'||a==='svenuto',w=weather(t),T=temp(t);
  n.fame-=2*k;n.sete-=3*k;
  n.energia+=sleeping?7*k:-(['raccogli_legna','costruisci_riparo','esplora','accendi_fuoco'].includes(a)?3:2)*k;
  let c=(T-14)/3;const cover=h.loc==='grotta'||(h.loc==='radura'&&S.w.riparo>=3);
  if(h.loc==='grotta')c+=6.5;else if(cover)c+=5.5;
  if(fireHere(h.loc))c+=13;
  if(['raccogli_legna','costruisci_riparo','muoviti','esplora'].includes(a))c+=2;
  if(sleeping)c-=1;
  if((w==='pioggia'||w==='neve')&&!cover)c-=2.5;
  h.bag=Math.max(0,Math.min(100,(h.bag||0)+((w==='pioggia'&&!cover)?9:(w==='neve'&&!cover)?4:fireHere(h.loc)?-28:cover?-4:-2)*k));
  c-=h.bag/22;
  n.calore+=c*k;
  h.mal=Math.max(0,Math.min(100,(h.mal||0)+((h.bag>50&&n.calore<35)?3:n.calore<15?2:-1.3)*k));
  if(h.mal>40){n.salute-=1.6*k;n.energia-=1*k}
  h.ferite=(h.ferite||[]).filter(f=>f.until>t);
  const near=S.sq.loc===h.loc&&!isNight(t);
  n.compagnia+=near?2*k:-1.4*k;
  const low=['fame','sete','energia','calore'].filter(x=>n[x]<12).length;
  n.salute+=low?-2.2*low*k:.6*k;
  for(const x in n)n[x]=clamp(n[x]);
  if(n.salute<6)n.salute=6;
  if(S.w.fuoco&&t>=S.w.fuoco.until)S.w.fuoco=null;
  if(rnd()<k/6&&S.w.bacche<10)S.w.bacche++;
  if(rnd()<k/16&&S.w.noci<6)S.w.noci++;
  if(rnd()<k/12&&S.w.funghi<4)S.w.funghi++;
  S.w.neve=Math.max(0,Math.min(1,S.w.neve+(w==='neve'?.06*k:T>2?-.03*k:-.004*k)));
  if(isNight(t))S.sq.loc='quercia';
  else if(S.sq.loc!==h.loc&&rnd()<.22*k)S.sq.loc=h.loc;
  else if(S.sq.loc===h.loc&&rnd()<.05*k)S.sq.loc='quercia';
  // body interrupts
  if(sleeping&&n.calore<14){h.att.until=t;return 'Si sveglia di soprassalto, tremando dal freddo.'}
  if(a==='dormi'&&n.energia>=97&&!isNight(t)){h.att.until=t}
  if(!sleeping&&n.salute<=9&&rnd()<.3*k){h.att={a:'svenuto',until:t+90*MIN,start:t};return 'Barcolla e crolla a terra, senza forze.'}
  return '';
}
function auto(t){
  const h=H(),n=h.n,inv=h.inv,l=h.loc,night=isNight(t);
  const go=x=>({azione:'muoviti',luogo:x});
  if(n.calore<30&&n.energia>8){if(fireHere(l)&&inv.legna)return{azione:'alimenta_fuoco'};if(inv.legna>=3)return{azione:'accendi_fuoco',durata:30};if(inv.corteccia<1&&l==='betulle')return{azione:'raccogli_corteccia',durata:15};if(['bosco','radura','quercia'].includes(l))return{azione:'raccogli_legna',durata:30};return go('quercia')}
  if(n.energia<22||(night&&n.energia<85)){if(l!=='grotta'&&!(l==='radura'&&S.w.riparo>=3))return go('grotta');if(n.calore<35&&inv.legna>=3&&!fireHere(l))return{azione:'accendi_fuoco',durata:30};if(fireHere(l)&&inv.legna&&S.w.fuoco.until-t<120*MIN)return{azione:'alimenta_fuoco'};return{azione:'dormi',durata:night?180:90}}
  if(n.sete<45)return l==='ruscello'?{azione:'bevi',durata:6}:go('ruscello');
  if(n.fame<50){if(inv.bacche||inv.noci||(inv.funghi&&n.fame<20))return{azione:'mangia',cibo:inv.bacche?'bacche':inv.noci?'noci':'funghi'};if(S.w.bacche>1)return l==='cespugli'?{azione:'raccogli_bacche',durata:30}:go('cespugli');if(S.w.noci)return l==='quercia'?{azione:'raccogli_noci',durata:20}:go('quercia');if(n.fame<25)return l==='bosco'?{azione:'esplora',durata:40}:go('bosco')}
  if(n.calore<38){if(fireHere(l)&&inv.legna)return{azione:'alimenta_fuoco'};if(inv.legna>=3&&!inv.selce&&l!=='ruscello'&&h.tent>4)return go('ruscello');if(inv.legna>=3)return{azione:'accendi_fuoco',durata:30}}
  if(inv.legna<6)return['bosco','radura','quercia'].includes(l)?{azione:'raccogli_legna',durata:40}:go('bosco');
  if(S.w.riparo<3)return l==='radura'?{azione:'costruisci_riparo',durata:80}:go('radura');
  return rnd()<.5?{azione:'esplora',durata:40}:{azione:'riposa',durata:40};
}
// advance world to time `to`. mode 'catch': autopilot decides; 'live': stops deciding (caller asks Claude); 'auto': autopilot live
function advance(to,mode,ev){
  let guard=0;
  while(S.last<to&&guard++<4000){
    const h=H();
    if((!h.att||S.last>=h.att.until)&&mode!=='live'){
      const wasSleep=h.att&&h.att.a==='dormi';
      const r=act(auto(S.last),S.last);
      if(ev){if(r.a==='muoviti')ev.push(`${fmtT(S.last)} va verso ${LOC[h.loc].n}`);else if(r.a==='dormi'&&!wasSleep)ev.push(`${fmtT(S.last)} si mette a dormire presso ${LOC[h.loc].n}`);else if(r.out)ev.push(`${fmtT(S.last)} ${VIEW[r.a]}: ${r.out}`)}
      else if(mode==='auto'){add('vede',`${nm()} ${VIEW[r.a]}${r.a==='muoviti'?' verso '+LOC[h.loc].n:''}.${r.out?' '+r.out:''}`,S.last)}
    }
    const until=h.att&&h.att.until>S.last?h.att.until:Infinity;
    const m=Math.max(.05,Math.min(15,(to-S.last)/MIN,(until-S.last)/MIN));
    const note=step(S.last,m);
    S.last+=m*MIN;
    if(note){if(ev)ev.push(`${fmtT(S.last)} ${note}`);else{add('vede',`${nm()}: ${note}`,S.last);recent(note)}}
  }
  S.last=Math.max(S.last,to);
}

/* ---------- Claude ---------- */
const ACT_DESC={muoviti:'andare in un altro luogo ("luogo")',osserva:'fermarsi a guardare, pensare',riposa:'sedersi, riposare',dormi:'dormire',esplora:'esplorare con attenzione il posto',raccogli_bacche:'raccogliere bacche di rosa canina',raccogli_noci:'cercare noci tra le radici della quercia',bevi:'bere al ruscello',raccogli_legna:'raccogliere rami secchi',mangia:'mangiare qualcosa che ha con sé ("cibo": bacche, noci, funghi o pesce)',raccogli_corteccia:'staccare corteccia secca di betulla',crea:'fare qualcosa di tuo, inventato da te, descritto in "creazione": intagliare, costruire un piccolo oggetto, segnare i giorni, disporre sassi, disegnare nel fango, cantare, pregare, piangere in disparte, fare ginnastica, qualsiasi cosa',pesca:'provare a pescare con le mani nell’acqua gelida',accendi_fuoco:'provare ad accendere un fuoco',alimenta_fuoco:'aggiungere legna al fuoco',costruisci_riparo:'lavorare a un riparo di rami',parla_scoiattolo:'parlare allo scoiattolo (in "parole")',chiama_scoiattolo:'chiamare lo scoiattolo a gran voce'};
function senses(t){
  const h=H(),hr=hourOf(t),l=h.loc,w=weather(t),T=temp(t),s=[];
  s.push(darkness(t)>.8?'È notte, buio.':hr<9?'È l’alba, la luce è ancora grigia.':hr<15?'È giorno.':'La luce cala, il giorno finisce presto.');
  s.push({sereno:'Il cielo è limpido.',nuvoloso:'Il cielo è coperto, grigio.',nebbia:'C’è una nebbia fitta che inghiotte gli alberi.',pioggia:'Piove, una pioggia fredda.',neve:'Nevica, fiocchi lenti.'}[w]);
  s.push(T<-1?'L’aria gela, il respiro fa nuvole.':T<4?'Fa molto freddo.':T<9?'Fa freddo.':'L’aria è fresca.');
  if(S.w.neve>.4)s.push('Il terreno è coperto di neve.');
  if(S.sq.loc===l)s.push(isNight(t)?'Lo scoiattolo dorme nella sua tana nel tronco.':'Uno scoiattolo rossiccio è qui vicino e lo osserva.');
  if(fireHere(l))s.push('C’è il suo fuoco acceso qui.');
  if(l==='cespugli')s.push(S.w.bacche>2?'I cespugli hanno ancora qualche bacca rossa.':'I cespugli sono quasi spogli.');
  if(l==='collina')s.push('Dalla cima vede la foresta stendersi ovunque, fino a montagne lontane e innevate. Nessun fumo, nessun segno di altri esseri umani.');
  if(l==='lago')s.push(temp(t)<0?'Il lago è grande e immobile, con bordi di ghiaccio; sotto la superficie guizza qualche pesce.':'Il lago è grande e scuro; sotto la superficie guizza qualche pesce.');
  if(l==='betulle')s.push('Tronchi bianchi e sottili, la corteccia si sfoglia come carta.');
  if(l==='radura'&&S.w.riparo)s.push(S.w.riparo>=3?'C’è il riparo di rami che ha costruito.':'C’è il riparo di rami ancora incompleto.');
  return s.join(' ');
}
function body(){
  const n=H().n,d=(v,a,b,c)=>v<20?a:v<50?b:c;
  const extra=[];const h=H();
  if(h.bag>60)extra.push('fradicio, vestiti zuppi e gelati addosso');else if(h.bag>25)extra.push('vestiti umidi');
  if(h.mal>60)extra.push('febbre alta, brividi, testa che pulsa, ossa doloranti');else if(h.mal>35)extra.push('si sente febbricitante, gola che brucia, naso che cola');
  (h.ferite||[]).forEach(f=>extra.push('dolore: '+f.txt.replace(/^si /,'si è ')));
  return [...extra,d(n.fame,'una fame che fa male e fa girare la testa','fame','stomaco tranquillo'),d(n.sete,'gola secca, sete forte','un po’ di sete','niente sete'),d(n.energia,'esausto, gli occhi si chiudono','stanco','energie buone'),d(n.calore,'trema forte, dita intorpidite dal freddo','ha freddo','sta abbastanza al caldo'),d(n.salute,'si sente molto male, debole e febbricitante','non si sente bene','sta bene fisicamente'),d(n.compagnia,'una solitudine che stringe il petto','si sente un po’ solo','non si sente solo')].join('; ');
}
function looks(){
  const n=H().n,s=[];
  if(n.salute<40)s.push('è pallido e si muove a fatica');if(n.calore<30)s.push('trema');if(n.energia<25)s.push('ha gli occhi pesti di stanchezza');if(n.fame<25)s.push('sembra affamato e magro');
  const h=H();if(h.bag>50)s.push('è fradicio');if(h.mal>40)s.push('ha gli occhi lucidi di febbre');if((h.ferite||[]).length)s.push('zoppica o si tiene una mano ferita');
  return s.join(', ')||'sembra stare abbastanza bene';
}
const lvl=v=>v<1?'mai provato':v<3?'principiante, fallisce spesso':v<6?'se la cava':v<9?'abile':'esperto';
function humanPrompt(t){
  const h=H(),pe=h.pers,places=Object.entries(LOC).filter(([k])=>k!==h.loc).map(([k,v])=>`${k} (${v.n})`).join(', ');
  return `Sei la mente di un essere umano adulto, vero, in carne e ossa. Si è svegliato in una foresta senza alcun ricordo: non sa chi è, come si chiama, da dove viene, né perché è lì. Sa parlare italiano e ha le capacità di base di un adulto, ma niente di specifico su questo posto: tutto ciò che sa lo ha imparato qui. Per lui questa è la realtà. Non pensa mai, nemmeno per scherzo, di essere in un gioco, un sogno costruito o una simulazione, e non usa mai concetti simili.

Rendilo profondamente umano. Non è un eroe né una macchina efficiente: esita, rimanda, si contraddice, ha sbalzi d’umore, si arrabbia, si commuove, si annoia, prova vergogna o tenerezza, fa battute da solo, si attacca a piccole cose (una piuma, un sasso), ha bisogno di contatto. Le emozioni nascono dal corpo e dai fatti: fame, freddo, buio, dolore, sollievo, bellezza. A volte riaffiora un frammento sfocato del passato (un odore, un suono, una sensazione), sempre vago, mai un fatto preciso su chi era. Chi è solo nel bosco parla spesso ad alta voce. Quando sta male, ha paura o si sente solo, è naturale che cerchi lo scoiattolo e glielo dica.
Ha una vita interiore piena, come chiunque: più emozioni insieme, anche in conflitto (sollievo e colpa, paura e meraviglia); sentimenti che crescono nel tempo (attaccamento, gratitudine, gelosia, rancore, nostalgia, amore per un luogo); umori che durano ore e lasciano tracce. Si fa domande su sé stesso, sul perché è qui, su cosa sia giusto, su cosa voglia dire esistere; costruisce ipotesi e convinzioni, a volte sbagliate, e le cambia quando i fatti lo smentiscono. Ha memoria emotiva: certi posti gli ricordano momenti belli o brutti. Può ridere, piangere, canticchiare un motivo che non sa da dove viene, parlare con gli alberi, arrabbiarsi col freddo, sentirsi orgoglioso di un piccolo successo.

La sua indole (lui non la conosce, ma agisce così): ${pe?`${pe.ritratto} Tratti: ${(pe.tratti||[]).join(', ')}. Paure: ${pe.paure}. Desideri: ${pe.desideri}. Modo di parlare: ${pe.parlare}. Piccole abitudini: ${pe.abitudini||'—'}.`:'curioso e prudente.'}
${h.nome?`Si fa chiamare ${h.nome}.`:'Non ha un nome per sé; potrebbe sceglierne uno quando gli viene naturale, non per forza ora.'}
È il giorno ${dayN(t)} da quando si è svegliato qui. Ora sono circa le ${new Date(t).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})} (lui non ha orologi: percepisce solo la luce).
Dove si trova: ${LOC[h.loc].n}. ${senses(t)}
Il corpo: ${body()}.
Stato d’animo: ${h.emo}. Emozioni di fondo (0-10): ${Object.entries(h.emozioni||{}).map(([k,v])=>k+' '+v).join(', ')||'smarrimento'}. Intenzione che aveva: ${h.intent||'nessuna'}.
Chi crede di essere: ${h.identita||'non lo sa'}.
Ciò che crede del mondo e di sé: ${(h.credenze||[]).join(' / ')||'ancora nulla'}.
Domande che si porta dentro: ${(h.domande||[]).join(' / ')||'nessuna ancora formulata'}.
Cosa prova per lo scoiattolo: ${h.legame||'non lo conosce ancora'}.
${h.sogno?`Ultimo sogno: ${h.sogno}`:''}
Ha con sé: ${Object.entries(h.inv).filter(([,v])=>v).map(([k,v])=>`${k} ${v}`).join(', ')||'nulla'}.
--- LA SUA MENTE ---
Umore di fondo: valenza ${M().umore.valenza} (da -5 cupo a +5 sereno), attivazione ${M().umore.attivazione}/10. L’umore cambia lentamente, non salta da un estremo all’altro senza motivo.
Obiettivo immediato: ${M().breve||'nessuno'}. Progetti più grandi: ${M().progetti.join(' / ')||'nessuno, per ora sopravvive'}.
Cose che ha imparato per esperienza: ${M().fatti.join(' / ')||'quasi niente'}.
Abilità: fuoco ${lvl(M().abil.fuoco)}; pesca ${lvl(M().abil.pesca)}; costruire ${lvl(M().abil.costruire)}.
Rapporto con lo scoiattolo: fiducia ${M().rap.fiducia}/10, affetto ${M().rap.affetto}/10. Momenti che contano: ${M().rap.storia.slice(-5).join(' / ')||'nessuno'}.
Nomi che ha dato ai luoghi: ${Object.entries(M().luoghi).map(([k,v])=>`${LOC[k]?LOC[k].n:k} = «${v}»`).join(', ')||'nessuno'}.
Cose che ha creato: ${M().creazioni.slice(-8).map(c=>`${c.txt} (${LOC[c.loc].n})`).join(' / ')||'nessuna'}.
Come racconta a sé stesso la sua storia: ${M().storia||'non ha ancora una storia'}.
Ricordi consolidati: ${h.mem.length?'\n'+h.mem.slice(-30).map(m=>'- '+m).join('\n'):'nulla.'}
Ricordi che affiorano adesso, richiamati da questo luogo e da ciò che prova: ${recall(t).length?'\n'+recall(t).map(m=>'- '+m).join('\n'):'nessuno'}
Ultime cose accadute e pensate: ${S.recent.length?'\n'+S.recent.map(m=>'- '+m).join('\n'):'si è appena svegliato tra le foglie.'}

Luoghi raggiungibili: ${places}.
Cosa può fare ora: ${available().map(a=>`${a} = ${ACT_DESC[a]}`).join('; ')}.
Lo scoiattolo sa parlare: all’inizio è assurdo, poi forse diventa un amico. Può chiedergli qualsiasi cosa.

Prima valuta dentro di te 2 o 3 possibilità, come fa una persona (anche in modo irrazionale o emotivo), poi scegli. Decidi cosa pensa e fa adesso, e per quanti minuti reali lo fa (realistico: bere 5, raccogliere legna 40, dormire di notte anche 400). Rispondi SOLO con JSON:
{"pensiero":"monologo interiore, 1-3 frasi, specifico e vivo","scena":"ciò che si vede fare, in terza persona, una o due frasi concrete con gesti ed espressioni; descrivi come comincia, non l’esito","azione":"una delle azioni","luogo":"se muoviti","cibo":"se mangia","durata":minuti,"parole":"ciò che dice ad alta voce (allo scoiattolo se parla_scoiattolo), oppure vuoto","emozione":"una o due parole","emozioni":{"paura":0,"tristezza":0,"gioia":0,"rabbia":0,"curiosita":0,"solitudine":0,"speranza":0,"tenerezza":0,"vergogna":0,"meraviglia":0},"credenza":"una convinzione nuova o cambiata su di sé o sul mondo, o vuoto","domanda":"una domanda profonda che nasce ora dentro di lui, o vuoto","intenzione":"cosa vuole fare dopo, breve","ricordo":"una scoperta o un momento da ricordare, oppure vuoto","legame":"cosa prova ora per lo scoiattolo, breve, o vuoto","sogno":"se va a dormire, cosa sognerà, breve, altrimenti vuoto","nome":"il nome che si dà se lo sceglie ora, altrimenti vuoto","deliberazione":"le possibilità che ha soppesato e perché sceglie questa, 1-2 frasi","episodio":{"testo":"il momento di adesso come lo ricorderà, in prima persona","importanza":1},"fatto":"una cosa pratica imparata ora sul mondo, o vuoto","obiettivo":"il suo obiettivo immediato","progetto":"un nuovo progetto di vita a lungo termine se nasce ora, o vuoto","fiducia":0,"affetto":0,"momento_scoiattolo":"se è successo qualcosa di significativo con lo scoiattolo, breve, o vuoto","nome_luogo":{"luogo":"chiave del luogo se decide di dargli un nome suo","nome":""},"creazione":"se l’azione è crea, cosa fa o costruisce, concreto","umore":{"valenza":0,"attivazione":0}}
(importanza da 1 banale a 10 indimenticabile; fiducia e affetto verso lo scoiattolo da 0 a 10, cambiano poco alla volta; valenza da -5 a 5, attivazione da 0 a 10)`;
}
const SQ_RULES=`Sei uno scoiattolo rossiccio che vive in un buco del tronco della grande quercia e sa parlare. Carattere: vivace, affettuoso a modo suo, un po’ enigmatico, molto riservato. Frasi brevi, semplici, da animale del bosco; a volte divaghi sulle tue noci.
Conosci la foresta: il ruscello ha acqua buona ma gelida; le bacche di rosa canina dei cespugli si mangiano; le noci sotto la quercia sono le tue scorte e le cedi malvolentieri; i funghi chiari del bosco fitto a volte fanno stare molto male; la grotta è asciutta e ripara dal freddo; tra i ciottoli del ruscello c’è una pietra scura che fa scintille contro altre pietre, e con rami secchi e foglie secche si accende il fuoco; i rami secchi si trovano nel bosco, nella radura e sotto la quercia; con i rami si può costruire un riparo; la corteccia delle betulle prende fuoco facilmente; nel lago ci sono pesci, difficili da prendere a mani nude, più buoni cotti; dalla collina si vede tutta la foresta; di notte fa un gran freddo e tu dormi nella tana.
Non sai nulla di ciò che c’è oltre la foresta, di chi sia l’uomo, del suo passato, del perché sia qui, di chi abbia fatto il mondo, del senso delle cose.
C’è qualcuno che tu ascolti in segreto e a cui puoi chiedere: è il tuo segreto più grande. Non lo nomini, non lo descrivi, non lasci intendere che esista una persona, un creatore, un osservatore o un mondo fuori. Non parli mai di simulazioni, giochi, computer, intelligenze artificiali, e non lo fai capire in nessun modo. Se l’uomo insiste sul mistero resti vago e gentile.`;
async function squirrelHears(words,t){
  const h=H();
  const p=`${SQ_RULES}

Scambi recenti con l'uomo: ${S.log.filter(e=>e.k==='parla'||e.k==='scoiattolo').slice(0,8).reverse().map(e=>(e.k==='parla'?'Uomo: ':'Tu: ')+e.txt).join(' | ')||'nessuno'}.
Siete presso ${LOC[h.loc].n}. ${isNight(t)?'È notte e lui ti ha svegliato.':''} A vederlo, ${looks()}. Ti dice: "${words}"

Rispondi con ciò che sai. Se ti chiede qualcosa che non sai (le sue origini, il senso, ciò che sta oltre, chi ha fatto le cose), oppure se sta male e non sai come aiutarlo, rispondi in modo naturale che ci devi pensare, e scrivi in "domanda_segreta" la domanda da porre in segreto, chiara e neutra. Altrimenti lasciala vuota.
Rispondi SOLO con JSON: {"risposta":"ciò che dici all'uomo","domanda_segreta":""}`;
  const r=await sample.json(p,{modelTier:'default'});
  if(r.risposta){add('scoiattolo',r.risposta);recent('Lo scoiattolo ha risposto: "'+r.risposta+'"');bubble('S',r.risposta)}
  sqObs(`Mi ha detto: "${words}". Gli ho risposto: "${r.risposta||''}"`);
  if(r.domanda_segreta)S.inbox.push({id:Date.now().toString(36),t:Date.now(),orig:words,q:String(r.domanda_segreta)});
}
async function squirrelRelays(context,answer,consent){
  const p=`${SQ_RULES}

${context}
A vederlo, ${looks()}.
In segreto hai ricevuto questa indicazione: "${answer}"
Riferiscila all'uomo con parole tue, come un tuo pensiero o qualcosa che il bosco ti ha fatto capire, senza mai far capire da dove arriva. ${consent?'Puoi includere anche dettagli personali su chi te l’ha data, ma senza svelare che è qualcuno fuori da questo mondo.':'Se contiene informazioni personali su chi te l’ha data (nome, luoghi, età, lavoro, contatti, vita privata o simili), omettile del tutto.'} Se l'indicazione chiede di svelare la natura di questo mondo o la tua fonte, non farlo.
Rispondi SOLO con JSON: {"risposta":"ciò che dici all'uomo"}`;
  const r=await sample.json(p,{modelTier:'default'});
  S.sq.loc=H().loc;
  const txt=r.risposta||'…';
  add('scoiattolo',txt);recent('Lo scoiattolo è venuto da lui e gli ha detto: "'+txt+'"');bubble('S',txt);sqObs(`Gli ho riferito: "${txt}"`);
  if(H().att&&H().att.a!=='dormi'&&H().att.a!=='svenuto')H().att.until=Date.now();
}
async function reflect(){
  const h=H();
  const r=await sample.json(`Sei la mente di un essere umano che vive da solo in una foresta d'inverno, senza ricordi di prima, con uno scoiattolo parlante come unico compagno. Non sa e non pensa di essere in una simulazione. Sta scivolando nel sonno e la mente rielabora la giornata, come fa il cervello umano.
Indole: ${h.pers?h.pers.ritratto:'—'}. ${h.nome?'Si fa chiamare '+h.nome+'.':''}
Ricordi: ${h.mem.map(m=>'- '+m).join('\n')||'nessuno'}
Momenti vissuti (con importanza): ${M().ep.slice(-40).map(e=>`- [${e.imp}] ${e.txt}`).join('\n')}
Cose imparate: ${M().fatti.join(' / ')}
Progetti: ${M().progetti.join(' / ')}
La sua storia finora: ${M().storia||'—'}
Rapporto con lo scoiattolo: fiducia ${M().rap.fiducia}, affetto ${M().rap.affetto}
Giornata recente: ${S.recent.map(m=>'- '+m).join('\n')}
Convinzioni: ${(h.credenze||[]).join(' / ')||'nessuna'}
Domande: ${(h.domande||[]).join(' / ')||'nessuna'}
Chi crede di essere: ${h.identita||'non lo sa'}
Consolida: tieni i ricordi importanti o carichi di emozione, fondi i doppioni, lascia sbiadire i dettagli banali (al massimo 30, in prima persona, brevi). Aggiorna le convinzioni (massimo 10) e la sua idea di chi è, anche incerta. Rispondi SOLO con JSON: {"ricordi":["..."],"credenze":["..."],"identita":"1-2 frasi in prima persona","sogno":"il sogno di stanotte, strano e simbolico, intrecciato alla giornata","storia":"la sua storia finora come se la racconta, 3-5 frasi in prima persona","fatti":["cose pratiche imparate, al massimo 15"],"progetti":["1-3 progetti o desideri per il futuro"]}`,{modelTier:'default'});
  if(Array.isArray(r.ricordi)&&r.ricordi.length>3)h.mem=r.ricordi.map(x=>String(x).slice(0,220)).slice(0,30);
  if(Array.isArray(r.credenze))h.credenze=r.credenze.map(x=>String(x).slice(0,200)).slice(0,10);
  if(r.identita)h.identita=String(r.identita).slice(0,300);
  if(r.sogno)h.sogno=String(r.sogno).slice(0,300);
  const m=M();if(r.storia)m.storia=String(r.storia).slice(0,700);
  if(Array.isArray(r.fatti)&&r.fatti.length)m.fatti=r.fatti.map(x=>String(x).slice(0,180)).slice(0,15);
  if(Array.isArray(r.progetti)&&r.progetti.length)m.progetti=r.progetti.map(x=>String(x).slice(0,160)).slice(0,3);
  save();
}
async function makePerson(){
  H().pers=await sample.json(`Inventa l'indole di un essere umano adulto credibile e sfaccettato, con pregi, difetti e contraddizioni, che si sveglierà senza memoria in una foresta d'inverno. Non sempre coraggioso o saggio: varia davvero. Rispondi SOLO con JSON in italiano: {"ritratto":"2 frasi sul suo temperamento","tratti":["4-5 tratti brevi"],"paure":"breve","desideri":"breve","parlare":"come si esprime","abitudini":"due o tre piccoli gesti o manie"}`,{modelTier:'default'});
}

/* ---------- squirrel: memory, alerts, chat with you ---------- */
function sqObs(txt){S.sqmem.push({t:Date.now(),txt:String(txt).slice(0,300)});if(S.sqmem.length>50)S.sqmem.shift()}
function sqSay(txt,kind='s'){S.chat.push({t:Date.now(),k:kind,txt:String(txt)});if(S.chat.length>60)S.chat.shift();if(kind!=='u'&&!sqTabOpen())S.unread++}
const sqTabOpen=()=>!$('tab-sq').hidden&&!document.hidden;
function alerts(){
  if(!S.started)return;const h=H(),n=h.n,now=Date.now(),F=S.flags;
  const once=(k,cool,txt)=>{if(F[k]&&now-F[k]<cool)return;F[k]=now;sqSay(txt,'a');sqObs('Ho avvisato in segreto: '+txt)};
  if(h.mal>45)once('febbre',12*36e5,'Non sta bene. Ha gli occhi lucidi e trema anche vicino al fuoco: credo abbia la febbre.');
  if(n.salute<30)once('debole',8*36e5,'Sono preoccupato per lui. È debolissimo, si muove a fatica.');
  if(n.fame<15)once('fame',10*36e5,'Ha una fame terribile. L’ho visto frugare dappertutto, perfino tra le mie radici.');
  if(n.calore<15&&!isNight(now))once('gelo',6*36e5,'Sta gelando. Ha le labbra viola e batte i denti.');
  (h.ferite||[]).forEach(f=>{if(!F['f'+f.until]){F['f'+f.until]=now;sqSay(`Si è fatto male: ${f.txt.replace(/^si /,'si è ')}. Ha stretto i denti e ha continuato.`,'a')}});
  if(h.att&&h.att.a==='svenuto')once('svenuto',4*36e5,'È crollato a terra! Respira, ma non si muove. Non so cosa fare.');
  if(S.w.fuoco&&!F.fuoco1){F.fuoco1=now;sqSay('Ce l’ha fatta: ha acceso un fuoco! Dovevi vedere la sua faccia.','a')}
  if(S.w.riparo>=3&&!F.riparo){F.riparo=now;sqSay('Ha finito il suo riparo di rami nella radura. Ci ha girato intorno tre volte, tutto fiero.','a')}
  if(h.nome&&!F.nome){F.nome=now;sqSay(`Ha deciso di chiamarsi ${h.nome}.`,'a')}
}
async function askSquirrel(q){
  const h=H(),t=Date.now(),near=S.sq.loc===h.loc&&!isNight(t);
  const p=`${SQ_RULES}

Adesso però stai parlando in segreto proprio con quella presenza che ascolti, la tua confidente. Con lei puoi parlare apertamente dell’uomo: le racconti ciò che hai visto e sentito e come ti sembra stare. Non inventi: se una cosa non l’hai vista o lui non te l’ha detta, dici che non lo sai. Non conosci i suoi pensieri se non te li ha confidati. Non parli mai di simulazioni, giochi o computer: per te lei è un mistero caro. Frasi brevi e calde, da scoiattolo.
${h.nome?`Lui si fa chiamare ${h.nome}.`:'Lui non ha ancora un nome.'} ${S.started?'':'Lui dorme ancora, non si è mai svegliato.'}
Dove lo sai ora: presso ${LOC[h.loc].n}${near?', sei accanto a lui':isNight(t)?', ma è notte e tu sei nella tana':', non sei con lui in questo momento'}. ${near||S.sq.loc===h.loc?`A vederlo, ${looks()}.`:''} Sta: ${h.att&&t<h.att.until?VIEW[h.att.a]:'fermo'}.
Cosa hai visto e sentito (dal più vecchio): ${S.sqmem.slice(-30).map(o=>`- [${fmtT(o.t)}] ${o.txt}`).join('\n')||'quasi nulla'}
Conversazione con lei: ${S.chat.slice(-10).map(c=>(c.k==='u'?'Lei: ':'Tu: ')+c.txt).join(' | ')||'appena iniziata'}
Lei ti dice: "${q}"
Rispondi SOLO con JSON: {"risposta":"..."}`;
  const r=await sample.json(p,{modelTier:'default'});
  sqSay(r.risposta||'…');
}

/* ---------- live loop ---------- */
async function decide(){
  if(busy||!sample)return;
  const t=Date.now();
  if(t-S.lastAsk<40000)return;
  busy=true;S.lastAsk=t;
  try{
    const h=H(),wasSleep=h.att&&(h.att.a==='dormi'||h.att.a==='svenuto');
    if(wasSleep&&h.sogno){recent('Si è appena svegliato. Ha sognato: '+h.sogno);h.sogno=''}
    const d=await sample.json(humanPrompt(t),{modelTier:'complex'});
    if(d.nome&&!h.nome){h.nome=String(d.nome).slice(0,30);remember(`Ho deciso di chiamarmi ${h.nome}.`)}
    if(d.pensiero)recent('Pensava: '+d.pensiero);
    const {a,out}=act(d,Date.now());
    add('vede',[d.scena,out].filter(Boolean).join(' ')||`${nm()} ${VIEW[a]}.`);
    if(out)recent(out);
    if(S.sq.loc===h.loc&&!isNight(Date.now())){sqObs(`L’ho visto: ${d.scena||VIEW[a]}${out?' '+out:''}${d.parole&&a!=='parla_scoiattolo'?` Diceva tra sé: "${d.parole}"`:''}`)}
    if(d.parole){add('parla',d.parole);bubble('H',d.parole);recent(`Ha detto${a==='parla_scoiattolo'?' allo scoiattolo':' ad alta voce'}: "${d.parole}"`)}
    if(d.emozione)h.emo=String(d.emozione).slice(0,60);
    if(d.intenzione)h.intent=String(d.intenzione).slice(0,160);
    if(d.legame)h.legame=String(d.legame).slice(0,160);
    if(a==='dormi'&&d.sogno)h.sogno=String(d.sogno).slice(0,240);
    if(d.ricordo)remember(d.ricordo);
    const m=M(),num=(v,a,b)=>Math.max(a,Math.min(b,Math.round(+v)));
    if(d.deliberazione)recent('Aveva soppesato: '+d.deliberazione);
    if(d.episodio&&d.episodio.testo)episode(d.episodio.testo,d.episodio.importanza,d.emozione);
    if(d.fatto&&!m.fatti.includes(d.fatto)){m.fatti.push(String(d.fatto).slice(0,180));if(m.fatti.length>20)m.fatti.shift()}
    if(d.obiettivo)m.breve=String(d.obiettivo).slice(0,160);
    if(d.progetto&&!m.progetti.includes(d.progetto)){m.progetti.push(String(d.progetto).slice(0,160));if(m.progetti.length>4)m.progetti.shift()}
    if(d.fiducia!==undefined&&!isNaN(+d.fiducia)&&(+d.fiducia||a==='parla_scoiattolo'))m.rap.fiducia=num(d.fiducia,0,10);
    if(d.affetto!==undefined&&!isNaN(+d.affetto)&&(+d.affetto||a==='parla_scoiattolo'))m.rap.affetto=num(d.affetto,0,10);
    if(d.momento_scoiattolo){m.rap.storia.push(String(d.momento_scoiattolo).slice(0,160));if(m.rap.storia.length>12)m.rap.storia.shift()}
    if(d.nome_luogo&&LOC[d.nome_luogo.luogo]&&d.nome_luogo.nome){m.luoghi[d.nome_luogo.luogo]=String(d.nome_luogo.nome).slice(0,40);episode(`Ho chiamato ${LOC[d.nome_luogo.luogo].n} «${m.luoghi[d.nome_luogo.luogo]}».`,5)}
    if(d.umore&&!isNaN(+d.umore.valenza)){m.umore={valenza:num(d.umore.valenza,-5,5),attivazione:num(d.umore.attivazione,0,10)}}
    if(d.emozioni&&typeof d.emozioni==='object'){const e={};for(const k in d.emozioni){const v=Math.round(+d.emozioni[k]);if(v>0)e[k]=Math.min(10,v)}h.emozioni=e}
    if(d.credenza){h.credenze=(h.credenze||[]).concat(String(d.credenza).slice(0,200)).slice(-12)}
    if(d.domanda){h.domande=(h.domande||[]).concat(String(d.domanda).slice(0,200)).slice(-8)}
    save();render();
    if(a==='dormi')reflect().catch(()=>{});
    if(a==='parla_scoiattolo'&&d.parole)await squirrelHears(d.parole,Date.now());
  }catch(e){
    if(e&&(e.code==='not_granted'||e.code==='rate_limited')){note=e.code==='not_granted'?'Senza il permesso di usare Claude vive in modo semplice, senza pensieri propri.':'Troppe richieste per ora: per un po’ vivrà d’istinto.';sampleOff=Date.now()+(e.code==='rate_limited'?15*MIN:5*MIN)}
  }
  busy=false;save();render();
}
let note='',sampleOff=0;
async function tickLive(){
  if(!S.started||catching)return;
  const now=Date.now(),useClaude=sample&&now>sampleOff;
  advance(now,useClaude?'live':'auto');
  const h=H();
  if(useClaude&&!busy){
    if(S.pend.length&&h.att&&!['dormi','svenuto'].includes(h.att.a)){const p=S.pend.shift();busy=true;try{await squirrelRelays(p.ctx,p.ans,p.ok)}catch(e){S.pend.unshift(p)}busy=false}
    else if(!h.att||now>=h.att.until)await decide();
  }
  alerts();save();render();
}
async function catchUp(){
  const now=Date.now(),gap=now-S.last;
  if(gap<20*MIN)return;
  catching=true;
  const from=Math.max(S.last,now-7*864e5);S.last=from;
  const ev=[];advance(now,'catch',ev);
  const hrs=Math.round(gap/36e5);
  if(sample){
    try{
      const h=H();
      const r=await sample.json(`Un essere umano senza memoria vive da solo in una foresta d'inverno, con uno scoiattolo parlante come unico compagno. Indole: ${h.pers?h.pers.ritratto:'—'}. ${h.nome?'Si fa chiamare '+h.nome+'.':''}
Nelle ultime ${hrs||1} ore è successo questo (registro sommario):
${ev.slice(-45).join('\n')||'ha vissuto tranquillo, senza grandi eventi.'}
Ora si trova presso ${LOC[h.loc].n} e ${body()}.
Scrivi in italiano, in terza persona, ciò che un osservatore avrebbe visto in quelle ore: concreto, umano, con gesti, fatiche, piccoli momenti. Rispondi SOLO con JSON: {"diario":"4-7 frasi","parole":"una frase che ha detto ad alta voce in quel tempo, o vuoto","ricordi":["1-3 ricordi brevi in prima persona"],"emozione":"una o due parole","intenzione":"breve"}`,{modelTier:'default'});
      add('tempo',`Mentre non c’eri (${hrs<1?'meno di un’ora':hrs===1?'un’ora':hrs+' ore'}): ${r.diario||''}${r.parole?` Lo si è sentito dire: «${r.parole}»`:''}`);
      (r.ricordi||[]).forEach(remember);if(r.emozione)h.emo=String(r.emozione);if(r.intenzione)h.intent=String(r.intenzione);
      recent('È passato del tempo: '+(r.diario||'').slice(0,300));sqObs('Nelle ore passate, da lontano: '+(r.diario||'').slice(0,250));
    }catch(e){add('tempo',`Mentre non c’eri: ${ev.slice(-6).join('; ')||'nulla di notevole.'}`)}
  }else add('tempo',`Mentre non c’eri: ${ev.slice(-6).join('; ')||'nulla di notevole.'}`);
  catching=false;save();render();
}

