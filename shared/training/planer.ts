import type { Art, Fest, Ort, PlanWunsch, Stufe, Training, Uebung, ZielArt } from './typen.ts'

/* ---------- Wochenplan ----------
   Grundlage (recherchiert am 25.12.2026):
   - jede große Muskelgruppe mindestens zweimal pro Woche, etwa 10 Sätze, mindestens 4 (ACSM 2026, Iversen 2021)
   - Übungen im Wechsel: Drücken mit Ziehen, Beine mit Oberkörper oder Bauch. Spart Zeit, der Muskel erholt sich (Recommended Routine)
   - große Übungen zuerst, kleine am Schluss; am Anfang 2 Sätze und höchstens 3 Krafttage; nie bis zum Umfallen
   - Ziel "stärker": die ersten beiden Übungen schwerer und mit längerer Pause, am Anfang noch nicht (erst die Technik)
   - Ziel "fitter": etwa die Hälfte der Tage Ausdauer (WHO: 150 Minuten Ausdauer und zweimal Kraft pro Woche)
   - eigener Sport an festen Tagen zählt als Ausdauer; schwere Einheiten für dieselben Muskeln liegen möglichst nicht direkt daneben */
export const GRUPPE:Record<string,string>={h:'push',h2:'push',v:'push',d:'push',tri:'push',seit:'push',pv:'pull',ph:'pull',hin:'pull',arm:'pull',arm2:'pull',trag:'pull',knie:'beine',huefte:'beine',ein:'beine',po:'beine',beug:'beine',waden:'beine',core:'core',core2:'core'};
export const AUSWAHL:Record<Ort,Record<string,string>>={
  studio:{'Bankdrücken':'h','Kniebeugen':'knie','Kreuzheben':'huefte','Klimmzüge':'pv','Schulterdrücken':'v','Latzug':'pv','Rudern':'ph','Beinpresse':'knie','Dips':'d','Bizepscurls':'arm'},
  cali:{'Klimmzüge':'pv','Liegestütze':'h','Dips':'d','Squats':'knie','Rudern an der Stange':'ph','Pike Push-ups':'v','Ausfallschritte':'ein','Pistol Squats':'knie','Beinheben':'core2','Plank':'core'},
  beides:{'Klimmzüge':'pv','Bankdrücken':'h','Kniebeugen':'knie','Dips':'d','Kreuzheben':'huefte','Liegestütze':'h2','Schulterdrücken':'v','Rudern':'ph','Pistol Squats':'ein','Beinheben':'core2'},
  ohne:{}};
// je Muster: ein Name für alle oder [neu, etwas, viel]
type Namen=Record<string,string|string[]>;
export const STANDARD:Record<string,Namen>={
  studio:{h:['Brustpresse','Bankdrücken','Bankdrücken'],h2:'Schrägbankdrücken',v:'Schulterdrücken',d:['Liegestütze','Dips','Dips'],tri:'Trizepsdrücken',seit:'Seitheben',
    pv:['Latzug','Latzug','Klimmzüge'],ph:'Rudern',hin:'Face Pulls',arm:'Bizepscurls',arm2:'Hammercurls',trag:'Hanteln tragen',
    knie:['Beinpresse','Kniebeugen','Kniebeugen'],huefte:'Rumänisches Kreuzheben',ein:['Ausfallschritte','Ausfallschritte','Bulgarische Kniebeugen'],po:'Hip Thrusts',beug:'Beinbeuger',waden:'Wadenheben',core:'Plank',core2:'Beinheben'},
  cali:{h:['Erhöhte Liegestütze','Liegestütze','Enge Liegestütze'],h2:'Breite Liegestütze',v:'Pike Push-ups',d:['Stütz halten','Dips','Dips'],tri:'Trizeps-Dips an der Bank',seit:'Schulter-Taps',
    pv:['Negative Klimmzüge','Klimmzüge','Klimmzüge'],ph:['Rudern mit gebeugten Knien','Rudern an der Stange','Rudern mit erhöhten Füßen'],hin:'Superman',arm:'Klimmzüge im Untergriff',arm2:'Rudern im Untergriff',trag:'An der Stange hängen',
    knie:['Squats','Squats mit Pause','Pistol Squats'],huefte:['Glute Bridges','Einbeinige Glute Bridges','Nordic Curls'],ein:['Ausfallschritte','Ausfallschritte','Bulgarische Kniebeugen'],po:'Step-ups',beug:'Fersenläufe im Brückenstand',waden:'Wadenheben',core:'Plank',core2:'Beinheben'}};
STANDARD.beides={...STANDARD.studio,h2:'Liegestütze',d:STANDARD.cali.d,pv:STANDARD.cali.pv,core2:'Beinheben'};
const LEICHTER:Record<string,string>={'Klimmzüge':'leichter: nur langsam ablassen','Dips':'leichter: oben im Stütz halten','Liegestütze':'leichter: Hände erhöht','Pike Push-ups':'leichter: kleinere Bewegung','Pistol Squats':'leichter: auf einen Stuhl setzen','Kniebeugen':'erst ohne Gewicht','Bankdrücken':'erst nur die Stange','Kreuzheben':'erst leicht, Rücken gerade','Beinheben':'leichter: Knie anziehen'};
const HALTEN=['Plank','Stütz halten','An der Stange hängen','Hanteln tragen','Superman'];
// Paare laufen im Wechsel, danach einzelne kleine Übungen
type Bau=(string|string[])[];
const EINHEIT:Record<string,Bau[]>={
  'Ganzkörper':[[['knie','pv'],['h','huefte'],['v','ph'],'core','arm'],[['huefte','v'],['ph','ein'],['h','pv'],'core2','waden'],[['knie','ph'],['h','core'],['pv','ein'],'tri','hin']],
  'Oberkörper':[[['h','ph'],['v','pv'],['d','hin'],'arm','tri'],[['pv','v'],['ph','h2'],['arm','tri'],'core','hin']],
  'Unterkörper':[[['knie','core'],['huefte','core2'],['ein','waden'],'po','beug'],[['huefte','core2'],['knie','core'],['ein','waden'],'beug','po']],
  'Push':[[['h','core'],['v','tri'],['d','seit'],'h2','core2'],[['v','core2'],['h','tri'],['h2','seit'],'d','core']],
  'Pull':[[['pv','core2'],['ph','arm'],['hin','trag'],'arm2','core'],[['ph','core'],['pv','arm2'],['hin','trag'],'arm','core2']]};
EINHEIT.Beine=EINHEIT['Unterkörper'];
// Was mit mehr Zeit dazukommt, der Reihe nach: erst Übungen, dann Pausen und Sätze, zuletzt Dehnen und Ausdauer.
// n Sätze, n1 Sätze im ersten Paar; Pausen und Blöcke in Minuten
type Umfang={paare:number;einzeln:number;n:number;n1:number;pause:number;pause1:number;warm:number;dehnen:number;ausdauer:number};
const MEHR:Record<Stufe,Partial<Umfang>[]>={
  neu:[{paare:3},{einzeln:1},{einzeln:2},{pause1:1.75},{pause:1.75},{warm:10},{dehnen:5},{dehnen:10},{ausdauer:10},{ausdauer:15},{ausdauer:20}],
  etwas:[{n:3},{paare:3},{einzeln:1},{einzeln:2},{pause1:1.75},{n1:4},{pause:1.75},{warm:10},{dehnen:5},{dehnen:10},{pause1:2.5},{ausdauer:10},{ausdauer:15},{ausdauer:20},{ausdauer:25},{ausdauer:30}],
  viel:[{n:3},{n1:4},{paare:3},{einzeln:1},{einzeln:2},{pause1:1.75},{pause:1.75},{warm:10},{dehnen:5},{pause1:2.5},{dehnen:10},{ausdauer:10},{ausdauer:15},{ausdauer:20},{ausdauer:25},{ausdauer:30}]};
export const stufeVon=({seit,monate,jahre}:{seit:string;monate:number;jahre:number}):Stufe=>seit==='neu'||seit==='monate'&&monate<3?'neu':seit==='jahre'&&jahre>1?'viel':'etwas';
export const dauerText=(m:number)=>[m>59&&Math.floor(m/60)+' Std.',m%60&&m%60+' Min.'].filter(Boolean).join(' ');
function umfang(min:number,stufe:Stufe,ausdauer:number,schwer:boolean){
  let u:Umfang={paare:2,einzeln:0,n:2,n1:0,pause:1.25,pause1:schwer?2.5:0,warm:5,dehnen:0,ausdauer};
  const fertig=(u:Umfang)=>({...u,n1:Math.max(u.n,u.n1),pause1:Math.max(u.pause,u.pause1)});
  const dauer=(v:Umfang)=>{const u=fertig(v);return u.warm+u.dehnen+u.ausdauer+u.n1*2*(.7+u.pause1)+1+(u.paare-1)*(u.n*2*(.7+u.pause)+1)+u.einzeln*(u.n*(.7+u.pause)+1)};
  for(const m of MEHR[stufe]){const v={...u,...m,pause1:Math.max(u.pause1,m.pause1??0)};if(dauer(v)<=min+1)u=v}
  return{...fertig(u),dauer:dauer(u)};
}
const HOECHSTENS={neu:3,etwas:4,viel:6};
export const MUSKELN:Record<string,string[]>={'Ganzkörper':['push','pull','beine'],'Oberkörper':['push','pull'],'Unterkörper':['beine'],'Beine':['beine'],'Push':['push'],'Pull':['pull'],
  'Laufen':['beine'],'Radfahren':['beine'],'Fußball':['beine'],'Seilspringen':['beine'],'Schwimmen':['pull'],'Boxen':['push'],
  'Tennis':['beine','push'],'Kampfsport':['beine','push'],'Basketball':['beine'],'Handball':['beine','push'],'Volleyball':['beine','push'],'Tanzen':['beine'],'Klettern':['pull']};
export const EXTRAS=['Laufen','Schwimmen','Radfahren','Fußball','Boxen','Yoga','Seilspringen'];
/** Auswahl für "Das mache ich schon jede Woche" */
export const FESTER_SPORT=['Fußball','Tennis','Boxen','Kampfsport','Basketball','Handball','Volleyball','Schwimmen','Tanzen','Klettern'];
export const festeVon=(plan:Training[]):Fest[]=>plan.filter(t=>t.fest).map(({name,d,min})=>({name,d,min}));

// mögliche Aufteilungen je Zahl der Krafttage; genommen wird die mit der besten Erholung
const GK='Ganzkörper',OK='Oberkörper',UK='Unterkörper';
function splits(s:number,stufe:Stufe):string[][]{
  if(s<2)return[s?[GK]:[]];
  if(s===2)return[[GK,GK],[OK,UK]];
  if(s===3)return stufe==='viel'?[[OK,UK,GK]]:[[GK,GK,GK],[OK,UK,GK]];
  return[[[OK,UK,OK,UK],[OK,UK,'Push','Pull','Beine'],['Push','Pull','Beine','Push','Pull','Beine']][s-4]];
}
interface Teil{name:string;namen:string[];art:Art;bau?:Bau}
type Teil2=Teil&{nr:number;mus:string[]};
function verteile(items:Teil[],tage:number[],fest:Fest[]):[Teil2[]|null,number]{
  // alle Reihenfolgen prüfen (höchstens 5040) und die mit der besten Erholung nehmen
  const nah:[number,number][]=[];tage.forEach((a,i)=>tage.forEach((b,j)=>{if(i<j&&(b-a===1||b-a===6))nah.push([i,j])}));
  // beim eigenen Sport zählt, was er am meisten fordert (steht vorn); selbst getippte gehen fast immer auf die Beine.
  // Halb gewertet: zweimal pro Woche jeder Muskel geht vor, erst zwischen zwei Sporttagen wird aufgeteilt
  const neben=tage.map(d=>fest.filter(f=>[1,6].includes(Math.abs(f.d-d))).map(f=>({name:f.name,mus:(MUSKELN[f.name]??['beine']).slice(0,1)})));
  const strafe=(a:Pick<Teil2,'name'|'mus'>,b:Teil2)=>(a.name===b.name?3:0)+2*a.mus.filter(m=>b.mus.includes(m)).length;
  let best:Teil2[]|null=null,wert=1e9;
  const lauf=(rest:Teil2[],weg:Teil2[],teil:number):void=>{
    if(teil>=wert)return;
    if(!rest.length){wert=teil;best=weg;return}
    const k=weg.length;
    rest.forEach((x,i)=>{let w=teil+Math.abs(x.nr-k)*.01;for(const[a,b]of nah)if(b===k)w+=strafe(weg[a],x);for(const f of neben[k])w+=strafe(f,x)/2;lauf(rest.filter((_,q)=>q!==i),[...weg,x],w)})};
  lauf(items.map((x,nr)=>({...x,nr,mus:x.namen.flatMap(n=>MUSKELN[n]||[])})),[],0);
  return[best,wert];
}
export function saetze(x:string,m:string,haupt:boolean,stufe:Stufe,cali:boolean,n:number,ziel?:ZielArt):[number,string]{
  if(HALTEN.includes(x))return[n,stufe==='neu'?'20 Sek.':'30 Sek.'];
  if(['waden','arm','arm2','tri','seit','hin','core2','beug','po'].includes(m))return[n,'10–15'];
  if(ziel==='kraft'&&haupt&&stufe!=='neu')return[n,stufe==='viel'?'3–5':'5–8'];
  if(stufe==='viel'&&haupt)return[n,'5–8'];
  if(cali&&stufe!=='neu'&&/Klimmzüge|Dips|Pistol|Pike|Nordic/.test(x))return[n,'5–8'];
  if(/Negative/.test(x))return[n,'3–5'];
  return[n,'8–12'];
}
interface Platz{m:string;x:string|null;oder?:string}
interface Roh extends Teil2{d:number;min:number;plaetze?:Platz[][]}
/** Die eigenen Tage; die festen Trainings fügt planFuer dazu. */
export function buildPlan({mode,fav,extra,days,min,stufe='etwas',ziel,fest=[]}:PlanWunsch):Training[]{
  const f=fest.length,fit=ziel?.art==='fit'&&days.length+f>1,ausdauer=Math.max(0,Math.floor((days.length+f)/2)-f);if((fit&&ausdauer||mode==='ohne')&&!extra.length)extra=['Laufen','Radfahren'];
  const tage=[...days].sort((a,b)=>a-b),n=tage.length,e=extra.length,ohne=mode==='ohne',u=umfang(min,stufe,n===1&&e?10:0,ziel?.art==='kraft'&&stufe!=='neu'),nr={neu:0,etwas:1,viel:2}[stufe];
  let locker=n+f===7?1:0,x=ohne?n-locker:e===0||n===1?0:fit?Math.min(n-locker,Math.max(ausdauer,1)):Math.min(e,n<4?1:2),s=n-locker-x;
  if(s>HOECHSTENS[stufe]){let rest=s-HOECHSTENS[stufe];s-=rest;if(e){x++;rest--}locker+=rest}
  const items:Teil[]=[];
  for(let i=0;i<x;i++){const n2=e<=x?[extra[i%e]]:extra.filter((_,k)=>k%x===i);items.push({name:n2.join(' oder '),namen:n2,art:'extra'})}
  for(let i=0;i<locker;i++)items.push({name:'Lockerer Tag',namen:[],art:'locker'});
  let bester:[Teil2[]|null,number]=[null,1e9];
  for(const teile of splits(s,stufe)){
    const folge:Record<string,number>={},kraft=teile.map((name):Teil=>{const v=folge[name]=(folge[name]??-1)+1,l=EINHEIT[name];return{name,namen:[name],art:'kraft',bau:l[v%l.length]}});
    const neu=verteile([...kraft,...items],tage,fest);if(neu[1]<bester[1]-1)bester=neu;
  }
  const plan:Roh[]=bester[0]!.map((t,i)=>({...t,d:tage[i],min:t.art==='locker'?20:t.art==='extra'?Math.min(min,{neu:30,etwas:45,viel:90}[stufe]):min}));
  const std=(m:string)=>{const v=STANDARD[mode][m];return Array.isArray(v)?v[nr]:v}, muster=(f:string)=>AUSWAHL[mode][f], oft:Record<string,number>=Object.fromEntries(fav.map(f=>[f,0]));
  const kraft=plan.filter(t=>t.art==='kraft');
  for(const t of kraft){
    const da=new Set<string>(),nimm=(z:Platz,m:string,f:string)=>{da.add(f);z.m=m;z.x=f;if(f in oft)oft[f]++},wenig=(l:string[])=>l.filter(f=>!da.has(f)).sort((a,b)=>oft[a]-oft[b])[0];
    t.plaetze=[...t.bau!.filter(b=>Array.isArray(b)).slice(0,u.paare),...t.bau!.filter(b=>!Array.isArray(b)).slice(0,u.einzeln).map(b=>[b as string])].map(b=>b.map(m=>({m,x:null})));
    const alle=t.plaetze.flat();
    for(const z of alle){const f=wenig(fav.filter(f=>muster(f)===z.m));if(f)nimm(z,z.m,f)}
    // weitere Lieblingsübungen derselben Gruppe ersetzen die unwichtigste Übung
    for(const f of fav)if(!da.has(f)&&muster(f)){const z=alle.findLast(z=>!z.x&&GRUPPE[z.m]===GRUPPE[muster(f)]);if(z)nimm(z,muster(f),f)}
    for(const z of alle)if(!z.x)nimm(z,z.m,[std(z.m),...Object.keys(GRUPPE).filter(m=>GRUPPE[m]===GRUPPE[z.m]).map(std)].find(f=>!da.has(f))!);
  }
  // keine Lieblingsübung darf fehlen
  for(const f of fav)if(!oft[f]&&kraft.length){
    const g=GRUPPE[muster(f)],t=kraft.find(t=>t.plaetze!.flat().some(z=>GRUPPE[z.m]===g&&!z.oder)),z=t?.plaetze!.flat().findLast(z=>GRUPPE[z.m]===g&&!z.oder);
    if(z)z.oder=f;else{const alle=kraft[0].plaetze!.flat(),y=alle.findLast(z=>!z.oder&&!(z.x! in oft))||alle.at(-1)!;y.x=f;y.m='ein'}
    oft[f]++;
  }
  return plan.map((t):Training=>{
    const kopf={d:t.d,name:t.name,namen:t.namen,art:t.art};
    if(t.art!=='kraft')return{...kopf,min:Math.round(t.min/5)*5,dauer:t.min,bloecke:[[{name:t.art==='extra'?'Locker anfangen, dann steigern':'Spazieren oder dehnen',saetze:1,wdh:t.min+' Min.',g:'',tipp:''}]]};
    const bloecke:Uebung[][]=t.plaetze!.map((b,i)=>b.map(z=>{const x=z.x!,[a,w]=saetze(x,z.m,i===0,stufe,mode!=='studio',i?u.n:u.n1,ziel?.art);return{m:z.m,name:z.oder?x+' oder '+z.oder:x,saetze:a,wdh:w,g:GRUPPE[z.m],tipp:stufe==='neu'&&x in oft?LEICHTER[x]||'':''}}));
    const zahl=bloecke.flat().length,block=(name:string,m:number)=>{if(m)bloecke.push([{name,saetze:1,wdh:m+' Min.',g:'',tipp:''}])};
    block(n===1&&e?extra.join(' oder '):'Locker laufen oder Rad fahren',u.ausdauer);block('Dehnen',u.dehnen);
    return{...kopf,min:Math.round(u.dauer/5)*5,dauer:u.dauer,warm:u.warm,zahl,bloecke};
  });
}
export function bilanz(plan:Training[]){
  const r:Record<string,[number,number]>={push:[0,0],pull:[0,0],beine:[0,0]};
  for(const t of plan)for(const g in r){const z=t.bloecke.flat().filter(z=>z.g===g).reduce((a,z)=>a+z.saetze,0);if(z){r[g][0]++;r[g][1]+=z}}
  return r;
}
/** So viele Minuten reichen, obwohl mehr Zeit da ist; 0 = die Zeit passt */
export function genugZeit(o:PlanWunsch,plan:Training[]):number{
  const l=Math.max(...plan.filter(t=>!t.fest).map(t=>t.min));
  return o.min-l<15?0:l;
}
/** Welcher Rat zum Plan passt; die Sätze stehen in de.plan.rat */
export function hinweis(o:PlanWunsch,plan:Training[]):'ohne'|'anfang'|'einTag'|'gut'|'abstand'{
  const kraft=plan.filter(t=>t.art==='kraft').length;
  if(!kraft)return'ohne';
  if(o.stufe==='neu'&&plan.filter(t=>!t.fest).length>3+Math.min(o.extra.length,2))return'anfang';
  if(kraft===1)return'einTag';
  return Object.values(bilanz(plan)).every(b=>b[0]>1)?'gut':'abstand';
}
