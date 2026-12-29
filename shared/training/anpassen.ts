import { AUSWAHL, GRUPPE, STANDARD, saetze } from './planer.ts'
import type { Training, Uebung } from './typen.ts'

/* ---------- Plan anpassen: Urlaub, Verletzung ----------
   Der Coach erfindet keine Übungen. Er wählt nur aus, was hier steht. */
// Bewegungen, die eine Stelle belasten, eher vorsichtig gewählt
export const SCHONT:Record<string,string[]>={
  'Schulter':['h','h2','v','d','tri','seit','pv','hin','trag'],
  'Ellbogen oder Hand':['h','h2','v','d','tri','seit','pv','ph','hin','arm','arm2','trag','huefte'],
  'Rücken':['knie','huefte','ph','v','hin','trag','po','core2'],
  'Knie':['knie','ein','po','beug','waden'],
  'Nacken':['v','trag','pv','hin','seit','knie','huefte','core2'],
  'Hüfte oder Leiste':['knie','huefte','ein','po','beug','core2'],
  'Fuß oder Wade':['waden','ein','po','knie','beug','huefte']};
const ERSATZ=['core','core2','ph','huefte','ein','beug','waden','po','knie','pv','h','arm','d','arm2','tri','hin','v','seit','h2'];
// stützen oder die Stange halten geht auf Schulter und Hände
const SANFT:Record<string,string>={'Plank':'Crunches','Kniebeugen':'Beinpresse'};
export const OHNE_STANGE:Record<string,string>={pv:'Rudern am Tisch',ph:'Handtuch-Rudern',d:'Dips am Stuhl',arm:'Rucksack-Curls',arm2:'Superman',trag:'Rucksack tragen',tri:'Enge Liegestütze',hin:'Schneeengel am Boden'};
export interface Umbau{cali?:boolean;stange?:boolean;wo?:string|null}
export type Wechsel=[alt:string,neu:string];
export function umbau(t:Training,{cali=false,stange=true,wo=null}:Umbau):{t:Training;liste:Wechsel[]}{
  const aus=wo?SCHONT[wo]||[]:[],sanft=wo==='Schulter'||wo==='Ellbogen oder Hand',liste:Wechsel[]=[],da=new Set<string>(),eigenes=new Set<string>([...Object.keys(AUSWAHL.cali),...Object.values(STANDARD.cali).flat()]);
  const name=(m:string):string=>{const v=(cali?STANDARD.cali:STANDARD.beides)[m],x=cali&&!stange&&OHNE_STANGE[m]||(Array.isArray(v)?v[1]:v);return sanft&&SANFT[x]||x};
  const bleibt=(z:Uebung)=>!aus.includes(z.m!)&&!(sanft&&SANFT[z.name])&&(!cali||eigenes.has(z.name)&&(stange||!OHNE_STANGE[z.m!]));
  if(t.art!=='kraft'){
    // Einheiten aus einem Event-Plan und eigener Sport: Beine schonen heißt schwimmen, Schulter schonen heißt Rad statt Wasser. Ein Spiel oder Vereinstraining schont keine Stelle
    const beine=wo==='Knie'||wo==='Fuß oder Wade'||wo==='Hüfte oder Leiste',spiel=!!t.fest||t.bau?.art==='spiel',statt=!t.bau&&!spiel?null:beine?t.namen.every(n=>n==='Schwimmen')?null:'Schwimmen':wo&&spiel||(wo==='Schulter'||wo==='Ellbogen oder Hand')&&t.namen.includes('Schwimmen')?'Radfahren':null;
    if(statt){const min=Math.min(t.min,45);return{t:{...t,name:statt,namen:[statt],bau:undefined,wochen:undefined,min,dauer:min,zeit:min,bloecke:[[{name:'Ganz locker',saetze:1,wdh:min+' Min.',g:'',tipp:''}]]},liste:[[t.name,statt]]}}
    const neu=wo==='Knie'||wo==='Fuß oder Wade'||wo==='Hüfte oder Leiste'?t.name.replace(/Laufen|Fußball|Seilspringen/g,'Schwimmen'):t.name;
    return{t:{...t,name:neu,bloecke:t.bloecke.map(b=>b.map(z=>({...z})))},liste:neu===t.name?[]:[[t.name,neu]]};
  }
  for(const z of t.bloecke.flat())if(z.g&&bleibt(z))da.add(z.name);
  const bloecke=t.bloecke.map(b=>b.map((z):Uebung|null=>{
    if(!z.g)return{...z,name:wo==='Knie'||wo==='Fuß oder Wade'||wo==='Hüfte oder Leiste'?z.name.replace('Locker laufen oder Rad fahren','Locker schwimmen'):z.name};
    if(bleibt(z))return{...z};
    const m=[z.m!,...ERSATZ].find(m=>!aus.includes(m)&&!da.has(name(m)));if(!m)return null;
    const n=name(m);da.add(n);liste.push([z.name,n]);return{m,name:n,saetze:z.saetze,wdh:saetze(n,m,false,'etwas',cali,z.saetze)[1],g:GRUPPE[m],tipp:''};
  }).filter((z):z is Uebung=>!!z)).filter(b=>b.length);
  return{t:{...t,bloecke,zahl:bloecke.flat().filter(z=>z.g).length},liste};
}

/* ---------- Geräte: belegt, kaputt oder gar nicht da ---------- */
export const BRAUCHT:Record<string,string[]>={'Bankdrücken':['bank','lang'],'Schrägbankdrücken':['bank','kurz'],'Kurzhantel-Bankdrücken':['bank','kurz'],'Bodendrücken':['kurz'],'Brustpresse':['maschine'],'Schulterdrücken':['kurz'],'Dips':['barren'],'Stütz halten':['barren'],'Trizepsdrücken':['kabel'],'Trizepsdrücken über Kopf':['kurz'],'Trizeps-Dips an der Bank':['bank'],'Seitheben':['kurz'],
  'Klimmzüge':['stange'],'Negative Klimmzüge':['stange'],'Klimmzüge im Untergriff':['stange'],'Latzug':['kabel'],'Überzüge':['kurz'],'Rudern':['kabel'],'Einarmiges Rudern':['kurz'],'Rudern an der Stange':['stange'],'Rudern mit gebeugten Knien':['stange'],'Rudern mit erhöhten Füßen':['stange'],'Rudern im Untergriff':['stange'],'Face Pulls':['kabel'],'Vorgebeugtes Seitheben':['kurz'],'Bizepscurls':['kurz'],'Hammercurls':['kurz'],'Hanteln tragen':['kurz'],'An der Stange hängen':['stange'],
  'Kniebeugen':['rack','lang'],'Beinpresse':['beinpresse'],'Goblet Squats':['kurz'],'Kreuzheben':['lang'],'Rumänisches Kreuzheben':['lang'],'Kreuzheben mit Kurzhanteln':['kurz'],'Hip Thrusts':['bank','lang'],'Beinbeuger':['maschine']};
export const STATT:Record<string,string[]>={h:['Bankdrücken','Kurzhantel-Bankdrücken','Brustpresse','Bodendrücken','Liegestütze','Enge Liegestütze'],h2:['Schrägbankdrücken','Liegestütze','Breite Liegestütze'],v:['Schulterdrücken','Pike Push-ups'],d:['Dips','Dips am Stuhl','Enge Liegestütze'],tri:['Trizepsdrücken','Trizepsdrücken über Kopf','Dips am Stuhl','Enge Liegestütze'],seit:['Seitheben','Schulter-Taps'],
  pv:['Klimmzüge','Latzug','Überzüge','Rudern am Tisch'],ph:['Rudern','Einarmiges Rudern','Rudern an der Stange','Handtuch-Rudern'],hin:['Face Pulls','Vorgebeugtes Seitheben','Superman','Schneeengel am Boden'],arm:['Bizepscurls','Klimmzüge im Untergriff','Rucksack-Curls'],arm2:['Hammercurls','Rudern im Untergriff','Rucksack-Curls'],trag:['Hanteln tragen','An der Stange hängen','Rucksack tragen'],
  knie:['Kniebeugen','Beinpresse','Goblet Squats','Squats'],huefte:['Rumänisches Kreuzheben','Kreuzheben','Kreuzheben mit Kurzhanteln','Glute Bridges'],ein:['Ausfallschritte','Bulgarische Kniebeugen'],po:['Hip Thrusts','Step-ups','Glute Bridges'],beug:['Beinbeuger','Fersenläufe im Brückenstand'],waden:['Wadenheben'],core:['Plank','Crunches'],core2:['Beinheben','Crunches','Plank']};
// weg: was fehlt; nur: was es überhaupt gibt (null = alles); uebung: genau diese tauschen
export interface GeraetWunsch{weg?:string[];nur?:string[]|null;uebung?:string|null}
export function tauschGeraet(t:Training,{weg=[],nur=null,uebung=null}:GeraetWunsch):{t:Training;liste:Wechsel[]}{
  const geht=(n:string)=>(BRAUCHT[n]||[]).every(g=>!weg.includes(g)&&(!nur||nur.includes(g))),liste:Wechsel[]=[],da=new Set(t.bloecke.flat().map(z=>z.name));
  if(t.art!=='kraft')return{t:{...t},liste};
  const bloecke=t.bloecke.map(b=>b.map(z=>{
    if(!z.g)return{...z};const teile=z.name.split(' oder '),dran=uebung?teile.includes(uebung):!teile.every(geht);if(!dran)return{...z};
    const rest=teile.filter(n=>n!==uebung&&geht(n)),n:string|[string,string]|undefined=rest[0]||[z.m!,...Object.keys(GRUPPE).filter(m=>GRUPPE[m]===z.g&&m!==z.m),'core','core2'].flatMap(m=>(STATT[m]||[]).map((n):[string,string]=>[n,m])).find(([n])=>n!==uebung&&!da.has(n)&&geht(n));
    if(!n)return{...z};const[name,m]=Array.isArray(n)?n:[n,z.m!];da.delete(z.name);da.add(name);liste.push([z.name,name]);return{...z,m,name,g:GRUPPE[m],wdh:saetze(name,m,false,'etwas',!BRAUCHT[name],z.saetze)[1],tipp:''};
  }));
  return{t:{...t,bloecke,zahl:bloecke.flat().filter(z=>z.g).length},liste};
}
/* ---------- Leichter oder schwerer: erst die Übung, sonst die Sätze ---------- */
export const LEITER=[['Erhöhte Liegestütze','Liegestütze','Enge Liegestütze'],['Negative Klimmzüge','Klimmzüge'],['Stütz halten','Dips'],['Squats','Squats mit Pause','Pistol Squats'],['Rudern mit gebeugten Knien','Rudern an der Stange','Rudern mit erhöhten Füßen'],['Glute Bridges','Einbeinige Glute Bridges','Nordic Curls'],['Ausfallschritte','Bulgarische Kniebeugen'],['Crunches','Beinheben']];
export function stufeAendern(t:Training,hoch:boolean,uebung:string|null=null):{t:Training;liste:Wechsel[]}{
  const liste:Wechsel[]=[],da=new Set(t.bloecke.flat().map(z=>z.name));if(t.art!=='kraft')return{t:{...t},liste};
  const bloecke=t.bloecke.map(b=>b.map(z=>{
    if(!z.g||uebung&&!z.name.split(' oder ').includes(uebung))return{...z};
    const l=uebung?LEITER.find(l=>l.includes(uebung)):undefined,n=l?.[l.indexOf(uebung!)+(hoch?1:-1)];
    if(n&&!da.has(n)){liste.push([z.name,n]);return{...z,name:n,wdh:saetze(n,z.m!,false,'etwas',true,z.saetze)[1],tipp:''}}
    const s=Math.max(2,Math.min(5,z.saetze+(hoch?1:-1)));if(s!==z.saetze)liste.push([`${z.name}, ${z.saetze} Sätze`,`${s} Sätze`]);return{...z,saetze:s};
  }));
  return{t:{...t,bloecke},liste};
}
