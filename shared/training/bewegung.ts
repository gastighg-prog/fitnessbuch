/* ---------- Übungsfigur: selbst gezeichnet, macht jede Übung vor ----------
   Jede Bewegung besteht aus zwei oder drei Haltungen. Angegeben sind nur Hüfte h, Schulter s, Hand H und Fuß F,
   Ellbogen und Knie rechnet gelenk() aus, damit Arme und Beine immer gleich lang bleiben. Boden liegt bei y = 170. */
type Punkt=[number,number];
interface Haltung{h:Punkt;s:Punkt;H:Punkt;F:Punkt;e:number;n:number;H2?:Punkt;F2?:Punkt;e2?:number;n2?:number;z?:Punkt;z2?:Punkt}
type Extra=Partial<Haltung>;
interface Vorn{o:number;H:Punkt}
export interface Bewegung{a:Haltung;b:Haltung;m?:Haltung;g?:string[];halt?:number;vorn?:Vorn[]}
const ARM=24,BEIN=31,rund=(x:number)=>Math.round(x*10)/10;
function gelenk([ax,ay]:Punkt,[bx,by]:Punkt,l:number,seite:number):[Punkt,Punkt]{let dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||.01;const m=Math.min(d,2*l-.2);const k=Math.sqrt(l*l-m*m/4);const ex=ax+dx/d*m,ey=ay+dy/d*m;return[[(ax+ex)/2-dy/d*k*seite,(ay+ey)/2+dx/d*k*seite],[ex,ey]]}
// Körper gerade wie ein Brett: Hüfte liegt zwischen Fuß und Schulter
const brett=(F:Punkt,s:Punkt):Punkt=>[F[0]+(s[0]-F[0])*.555,F[1]+(s[1]-F[1])*.555];
// Haltung: h, s, H, F und dazu e (Ellbogen), n (Knie), H2, F2, e2, n2, z (Fußspitze: [dx,dy])
const P=(h:Punkt,s:Punkt,H:Punkt,F:Punkt,x:Extra={}):Haltung=>({h,s,H,F,e:1,n:-1,...x});
const STEH=(x:Extra={})=>P([118,104],[120,54],[123,101],[118,166],x);
const LIEGE=(sy:number,H:Punkt,x:Extra={})=>{const F:Punkt=[44,161],s:Punkt=[150,sy];return P(brett(F,s),s,H,F,{z:[2,8],...x})};
const HANG=(sx:number,sy:number,x:Extra={})=>P([sx+(sx<118?4:-2),sy+50],[sx,sy],[120,-9],[sx-14,sy+109],{e:1,z:[8,7],...x});
const REIHE=(F:Punkt,s:Punkt,H:Punkt,x:Extra={})=>P(brett(F,s),s,H,F,{z:[4,-10],e:1,n:-1,...x});
const RUECKEN=(h:Punkt,s:Punkt,H:Punkt,F:Punkt,x:Extra={})=>P(h,s,H,F,{n:-1,...x});
export const BEWEGUNG:Record<string,Bewegung>={
  kniebeuge:{a:P([118,104],[121,54],[127,58],[120,166],{e:1}),b:P([90,137],[122,99],[130,100],[120,166],{e:1}),g:['nacken']},
  goblet:{a:P([118,104],[121,54],[134,66],[120,166]),b:P([90,138],[118,97],[134,106],[120,166]),g:['kurzhoch']},
  squat:{a:P([118,104],[120,54],[126,100],[120,166]),b:P([88,137],[121,99],[167,92],[120,166])},
  pistol:{a:P([118,104],[120,54],[160,66],[116,166],{F2:[140,158],n2:-1}),b:P([88,141],[122,104],[168,98],[114,166],{F2:[148,150],n2:-1})},
  beinpresse:{a:P([66,142],[32,105],[62,134],[104,116],{n:-1,z:[-8,-9]}),b:P([66,142],[32,105],[62,134],[113,103],{n:-1,z:[-8,-9]}),g:['presse']},
  ausfall:{a:P([116,104],[118,54],[120,101],[124,166],{F2:[108,166],n2:-1}),b:P([112,131],[114,81],[116,128],[144,166],{F2:[70,160],n2:-1,z2:[7,8]})},
  bulgarisch:{a:P([118,108],[120,58],[122,105],[132,166],{F2:[70,132],n2:-1,z2:[-6,6]}),b:P([110,134],[118,85],[120,132],[134,166],{F2:[68,133],n2:-1,z2:[-6,6]}),g:['kleinebank']},
  kreuzheben:{a:P([88,126],[128,96],[124,143],[114,166]),b:P([114,104],[116,54],[122,101],[114,166]),g:['lang']},
  rumaenisch:{a:P([114,104],[116,54],[122,101],[114,166]),b:P([92,108],[139,92],[128,138],[114,166]),g:['lang']},
  rumaenischkurz:{a:P([114,104],[116,54],[122,101],[114,166]),b:P([92,108],[139,92],[128,138],[114,166]),g:['kurz']},
  bruecke:{a:RUECKEN([114,160],[64,161],[100,166],[150,166]),b:RUECKEN([112,136],[66,159],[102,166],[150,166])},
  brueckeeins:{a:RUECKEN([114,160],[64,161],[100,166],[150,166],{F2:[172,138],n2:-1}),b:RUECKEN([112,136],[66,159],[102,166],[150,166],{F2:[166,108],n2:-1})},
  hipthrust:{a:RUECKEN([110,154],[76,117],[106,142],[152,166]),b:RUECKEN([124,123],[74,120],[118,113],[152,166]),g:['huefthantel','lehnbank']},
  nordic:{a:P([100,132],[100,82],[120,102],[69,165],{n:-1,z:[-7,3]}),b:P([125,144],[163,112],[176,140],[69,165],{n:-1,z:[-7,3]}),g:['fuss']},
  brueckenlauf:{a:RUECKEN([110,143],[62,160],[98,166],[140,166]),b:RUECKEN([110,146],[62,160],[98,166],[168,163],{z:[4,-10]})},
  beinbeuger:{a:P([100,112],[150,112],[166,138],[40,116],{n:-1,z:[-3,10]}),b:P([100,112],[150,112],[166,138],[82,72],{n:-1,z:[-10,-2]}),g:['liege','polster']},
  stepup:{a:P([108,104],[112,54],[116,101],[150,132],{F2:[104,166],n2:-1}),b:P([148,71],[150,21],[154,68],[150,132],{F2:[132,130],n2:-1,z2:[6,8]}),g:['kasten']},
  waden:{a:STEH(),b:P([120,94],[122,44],[125,91],[119,156],{z:[9,11]})},
  bankdruecken:{a:RUECKEN([126,128],[76,128],[80,81],[160,166],{e:1}),b:RUECKEN([126,128],[76,128],[92,112],[160,166],{e:1}),g:['bank','lang']},
  bankkurz:{a:RUECKEN([126,128],[76,128],[80,81],[160,166],{e:1}),b:RUECKEN([126,128],[76,128],[92,112],[160,166],{e:1}),g:['bank','kurzquer']},
  boden:{a:RUECKEN([124,160],[74,160],[78,113],[158,166],{e:1}),b:RUECKEN([124,160],[74,160],[94,138],[158,166],{e:1}),g:['kurzquer']},
  schraegbank:{a:RUECKEN([112,136],[78,100],[92,55],[148,166],{e:1}),b:RUECKEN([112,136],[78,100],[100,88],[148,166],{e:1}),g:['schraeg','kurzquer']},
  brustpresse:{a:P([92,130],[90,80],[106,92],[126,166],{e:1}),b:P([92,130],[90,80],[136,88],[126,166],{e:1}),g:['sitz','griff']},
  liegestuetz:{a:LIEGE(118,[152,166],{e:1}),b:LIEGE(150,[152,166],{e:1})},
  liegehoch:{a:P(brett([54,163],[144,96]),[144,96],[156,141],[54,163],{z:[3,7]}),b:P(brett([54,163],[153,122]),[153,122],[156,141],[54,163],{z:[3,7]}),g:['kasten2']},
  pike:{a:P([104,110],[144,139],[182,166],[74,164],{z:[4,6],e:-1}),b:P([119,114],[162,140],[182,166],[74,164],{z:[4,6],e:-1})},
  tap:{a:LIEGE(118,[154,166],{H2:[150,166]}),b:LIEGE(118,[152,130],{H2:[150,166]})},
  plank:{a:LIEGE(134,[174,165],{e:1}),b:LIEGE(136,[174,165],{e:1}),halt:1},
  dips:{a:P([114,111],[120,62],[122,108],[92,150],{z:[-7,8],e:1}),b:P([112,139],[128,92],[122,108],[80,158],{z:[-8,4],e:1}),g:['barren']},
  stuetz:{a:P([114,111],[120,62],[122,108],[100,162],{z:[4,9]}),b:P([114,113],[120,64],[122,108],[100,164],{z:[4,9]}),g:['barren'],halt:1},
  stuhldips:{a:P([110,130],[98,81],[92,127],[162,166],{e:1,n:-1,z:[4,-10]}),b:P([114,153],[101,105],[92,127],[162,166],{e:1,n:-1,z:[4,-10]}),g:['stuhl']},
  schulterdruecken:{a:P([118,104],[119,54],[135,48],[118,166],{e:1}),b:P([118,104],[119,54],[123,8],[118,166],{e:1}),g:['kurzquer']},
  seitheben:{a:STEH(),b:STEH(),vorn:[{o:0,H:[27,48]},{o:0,H:[60,4]}],g:['kurzvorn']},
  bizeps:{a:P([118,104],[119,54],[124,100],[118,166],{e:1}),b:P([118,104],[119,54],[139,64],[118,166],{e:1}),g:['kurzquer']},
  hammer:{a:P([118,104],[119,54],[124,100],[118,166],{e:1}),b:P([118,104],[119,54],[139,64],[118,166],{e:1}),g:['kurzhoch']},
  rucksackcurl:{a:P([118,104],[119,54],[124,100],[118,166],{e:1}),b:P([118,104],[119,54],[139,64],[118,166],{e:1}),g:['rucksackhand']},
  trizepskabel:{a:P([116,104],[120,55],[142,70],[116,166],{e:1}),b:P([116,104],[120,55],[128,101],[116,166],{e:1}),g:['kabel:172,-14']},
  trizepsueber:{a:P([118,104],[119,54],[101,36],[118,166],{e:1}),b:P([118,104],[119,54],[118,7],[118,166],{e:1}),g:['kurzhoch']},
  klimmzug:{a:HANG(120,38),b:HANG(114,9),g:['stange:120,-10']},
  haengen:{a:HANG(119,38),b:HANG(122,38),g:['stange:120,-10'],halt:1},
  latzug:{a:P([104,128],[102,78],[119,33],[136,166],{e:1}),b:P([104,128],[98,79],[118,70],[136,166],{e:1}),g:['sitz','kabel:128,-18','stab']},
  ueberzug:{a:RUECKEN([126,160],[76,160],[34,140],[160,166],{e:-1}),m:RUECKEN([126,160],[76,160],[50,122],[160,166],{e:-1}),b:RUECKEN([126,160],[76,160],[82,114],[160,166],{e:-1}),g:['kurzhoch']},
  rudern:{a:P([88,140],[98,91],[142,110],[146,150],{z:[4,-10]}),b:P([88,140],[84,90],[108,112],[146,150],{z:[4,-10]}),g:['flachsitz','kabel:222,116','fussplatte']},
  einarm:{a:P([90,106],[136,86],[138,133],[92,166],{H2:[160,124],e2:1}),b:P([90,106],[136,84],[116,104],[92,166],{H2:[160,124],e2:1}),g:['stuetzbank','kurz']},
  stangenrudern:{a:REIHE([196,163],[88,148],[107,102]),b:REIHE([196,163],[90,116],[107,102]),g:['stange2:107,101']},
  stangenrudernknie:{a:P([124,150],[76,138],[95,92],[160,166],{n:-1}),b:P([128,132],[80,118],[95,92],[160,166],{n:-1}),g:['stange2:95,91']},
  stangenrudernhoch:{a:REIHE([200,130],[90,148],[109,102]),b:REIHE([200,130],[92,116],[109,102]),g:['stange2:109,101','kasten3']},
  tischrudern:{a:REIHE([196,163],[88,150],[107,106]),b:REIHE([196,163],[90,122],[107,106]),g:['tisch']},
  handtuch:{a:P([98,110],[78,64],[124,78],[134,166],{z:[8,-8]}),b:P([112,106],[100,57],[118,78],[134,166],{z:[8,-8]}),g:['tuer']},
  facepull:{a:P([112,104],[114,54],[158,46],[112,166],{e:-1}),b:P([112,104],[112,54],[130,38],[112,166],{e:-1}),g:['kabel:214,34']},
  vorgebeugt:{a:P([92,108],[139,92],[138,138],[112,166]),b:P([92,108],[139,91],[108,74],[112,166],{e:1}),g:['kurz']},
  superman:{a:P([108,160],[158,160],[204,164],[48,164],{z:[-9,2],e:-1}),b:P([108,160],[156,147],[200,128],[48,142],{z:[-10,-2],e:-1}),halt:1},
  engel:{a:P([108,160],[157,152],[203,146],[48,163],{z:[-9,2],e:-1}),m:P([108,160],[157,150],[164,112],[48,163],{z:[-9,2],e:-1}),b:P([108,160],[157,152],[114,140],[48,163],{z:[-9,2],e:-1})},
  tragen:{a:P([118,104],[120,54],[124,101],[138,164],{F2:[98,162],n2:-1,z2:[8,7]}),b:P([118,104],[120,54],[124,101],[98,162],{F2:[138,164],n2:-1,z:[8,7]}),g:['kurz']},
  rucksacktragen:{a:P([118,104],[122,54],[138,78],[138,164],{F2:[98,162],n2:-1,z2:[8,7]}),b:P([118,104],[122,54],[138,78],[98,162],{F2:[138,164],n2:-1,z:[8,7]}),g:['rucksackarm']},
  crunch:{a:RUECKEN([122,160],[72,160],[62,146],[158,166],{e:1}),b:RUECKEN([122,160],[82,132],[76,116],[158,166],{e:1})},
  beinheben:{a:RUECKEN([106,160],[56,161],[98,166],[167,158],{z:[3,-10]}),b:RUECKEN([106,160],[56,161],[98,166],[112,99],{z:[10,-3]})}
};
// je Übung: Bewegung, Muskeln (die ersten leuchten am stärksten), drei Schritte, häufiger Fehler
export interface Anleitung{b:string;m:string[];s:string[];f:string}
const U=(b:string,m:string,s:string,f:string):Anleitung=>({b,m:m.split(' '),s:s.split('|'),f}),
  T={kb:'Füße schulterbreit, Zehen leicht nach außen|Setz dich nach hinten unten, die Knie zeigen zu den Zehen|Drück dich über den ganzen Fuß wieder hoch',ls:'Hände unter den Schultern, Körper gerade wie ein Brett|Senk dich ab, die Ellbogen zeigen schräg nach hinten|Drück dich hoch, der Bauch bleibt fest',
    kz:'Greif etwas breiter als schulterbreit und häng dich aus|Zieh die Schultern nach unten und dann die Ellbogen zur Hüfte|Kinn über die Stange, dann langsam ablassen',ru:'Häng dich mit geradem Körper unter die Stange|Zieh die Brust zur Stange und die Schulterblätter zusammen|Langsam ablassen, der Po bleibt oben',gb:'Leg dich auf den Rücken, Füße nah am Po|Drück den Po hoch, bis der Körper eine Linie ist|Oben kurz anspannen, langsam senken'};
export const UEBUNG:Record<string,Anleitung>={
  'Kniebeugen':U('kniebeuge','quads po',T.kb,'Die Knie fallen nach innen. Drück sie aktiv nach außen.'),'Goblet Squats':U('goblet','quads po','Halt die Hantel dicht vor der Brust|Setz dich zwischen deine Knie, der Rücken bleibt gerade|Drück dich über den ganzen Fuß hoch','Die Fersen heben ab. Geh nur so tief, wie sie stehen bleiben.'),'Squats':U('squat','quads po',T.kb,'Der Rücken wird rund. Brust raus und nach vorn schauen.'),'Squats mit Pause':U('squat','quads po','Geh in die Hocke, die Arme nach vorn|Bleib unten zwei Sekunden, ohne zusammenzusacken|Drück dich ohne Schwung hoch','Unten einknicken. Bleib angespannt.'),
  'Pistol Squats':U('pistol','quads po','Streck ein Bein nach vorn|Senk dich langsam auf dem anderen Bein ab|Drück dich über die Ferse hoch','Unten reinplumpsen. Nimm am Anfang einen Stuhl unter den Po.'),'Beinpresse':U('beinpresse','quads po','Füße schulterbreit auf die Platte, Rücken fest an die Lehne|Lass die Platte kontrolliert kommen|Drück sie weg, ohne die Knie ganz durchzustrecken','Der Po hebt ab. Geh dann nicht so tief.'),
  'Ausfallschritte':U('ausfall','quads po','Mach einen großen Schritt nach vorn|Senk dich, bis das hintere Knie fast den Boden berührt|Drück dich über den vorderen Fuß zurück','Der Schritt ist zu kurz, dann drückt es im Knie.'),'Bulgarische Kniebeugen':U('bulgarisch','quads po','Leg den hinteren Fuß auf eine Bank oder einen Stuhl|Senk dich gerade nach unten|Drück dich über die vordere Ferse hoch','Zu nah an der Bank stehen. Mach einen Schritt weiter nach vorn.'),
  'Kreuzheben':U('kreuzheben','beinbizeps po rueckenunten','Die Stange liegt über der Fußmitte, der Rücken ist gerade|Drück den Boden weg, die Stange bleibt nah am Bein|Oben ganz aufrichten, dann kontrolliert absetzen','Der Rücken wird rund. Dann ist es zu schwer.'),'Rumänisches Kreuzheben':U('rumaenisch','beinbizeps po','Steh aufrecht, die Knie sind leicht gebeugt|Schieb den Po nach hinten, die Stange gleitet am Bein|Zieht es hinten im Bein, richte dich wieder auf','In die Knie gehen statt den Po nach hinten zu schieben.'),'Kreuzheben mit Kurzhanteln':U('rumaenischkurz','beinbizeps po','Halt die Hanteln vor den Oberschenkeln|Schieb den Po nach hinten, der Rücken bleibt gerade|Zieht es hinten im Bein, richte dich wieder auf','Die Hanteln wandern nach vorn. Halt sie nah am Bein.'),
  'Glute Bridges':U('bruecke','po beinbizeps',T.gb,'Ins Hohlkreuz drücken. Spann den Bauch mit an.'),'Einbeinige Glute Bridges':U('brueckeeins','po beinbizeps','Leg dich auf den Rücken und streck ein Bein aus|Drück den Po nur mit dem anderen Bein hoch|Oben kurz halten, die Hüfte bleibt gerade','Die Hüfte kippt zur Seite.'),'Hip Thrusts':U('hipthrust','po beinbizeps','Schulterblätter an die Bank, die Stange auf die Hüfte|Drück die Hüfte hoch, bis der Körper gerade ist|Oben den Po fest anspannen','Ins Hohlkreuz gehen. Das Kinn bleibt an der Brust.'),
  'Nordic Curls':U('nordic','beinbizeps','Knie dich hin und fixiere die Füße|Lass dich langsam und gerade nach vorn sinken|Fang dich mit den Händen ab und drück dich zurück','In der Hüfte abknicken.'),'Fersenläufe im Brückenstand':U('brueckenlauf','beinbizeps po','Geh in die Brücke, der Po ist oben|Lauf mit den Fersen in kleinen Schritten nach vorn|Und genauso wieder zurück','Der Po sinkt ab.'),'Beinbeuger':U('beinbeuger','beinbizeps','Das Polster liegt knapp über der Ferse|Zieh die Fersen Richtung Po|Langsam zurück, nicht fallen lassen','Mit Schwung arbeiten und die Hüfte abheben.'),
  'Step-ups':U('stepup','quads po','Stell einen Fuß ganz auf die Kiste|Drück dich nur mit diesem Bein hoch|Langsam wieder absteigen','Mit dem unteren Fuß abstoßen.'),'Wadenheben':U('waden','waden','Steh aufrecht, gern auf einer Stufe|Drück dich ganz hoch auf die Zehenspitzen|Oben kurz halten, langsam senken','Zu schnell wippen.'),
  'Bankdrücken':U('bankdruecken','brust trizeps schulter','Schulterblätter zusammen, Füße fest auf den Boden|Senk die Stange kontrolliert zur Brust|Drück sie gerade nach oben','Die Ellbogen stehen ganz weit ab. Trainier schwer nie ohne Hilfe.'),'Kurzhantel-Bankdrücken':U('bankkurz','brust trizeps schulter','Schulterblätter zusammen, Hanteln über der Brust|Senk sie seitlich neben die Brust|Drück sie nach oben zusammen','Unten die Spannung verlieren.'),'Bodendrücken':U('boden','brust trizeps','Leg dich auf den Boden, die Knie sind angewinkelt|Senk die Hanteln, bis die Oberarme den Boden berühren|Kurz warten, dann hochdrücken','Die Arme auf den Boden fallen lassen.'),'Schrägbankdrücken':U('schraegbank','brust schulter trizeps','Stell die Lehne auf etwa 30 Grad|Senk die Hanteln neben die obere Brust|Drück sie senkrecht nach oben','Die Lehne steht zu steil, dann arbeitet nur die Schulter.'),'Brustpresse':U('brustpresse','brust trizeps','Die Griffe sind auf Brusthöhe, der Rücken an der Lehne|Drück die Griffe nach vorn|Langsam zurück, bis es in der Brust zieht','Die Schultern nach vorn ziehen.'),
  'Liegestütze':U('liegestuetz','brust trizeps schulter',T.ls,'Der Po hängt durch oder steht hoch.'),'Enge Liegestütze':U('liegestuetz','trizeps brust','Hände enger als schulterbreit|Senk dich ab, die Ellbogen bleiben am Körper|Drück dich hoch, der Körper bleibt gerade','Die Ellbogen gehen nach außen.'),'Breite Liegestütze':U('liegestuetz','brust schulter','Hände deutlich breiter als die Schultern|Senk die Brust zwischen die Hände|Drück dich hoch, der Bauch bleibt fest','Zu breit greifen, dann leidet die Schulter.'),'Erhöhte Liegestütze':U('liegehoch','brust trizeps','Stütz dich auf eine Bank oder einen Tisch|Senk die Brust zur Kante, der Körper bleibt gerade|Drück dich wieder weg','Die Hüfte knickt ab.'),
  'Pike Push-ups':U('pike','schulter trizeps','Schieb den Po hoch, der Körper ist ein umgedrehtes V|Senk den Kopf schräg nach vorn Richtung Boden|Drück dich zurück','Es wird ein normaler Liegestütz. Der Po bleibt oben.'),'Schulter-Taps':U('tap','schulter bauch','Geh in den hohen Stütz, Füße etwas breiter|Tipp mit einer Hand die andere Schulter an|Wechsel die Seite, die Hüfte bleibt ruhig','Die Hüfte schaukelt hin und her.'),'Schulterdrücken':U('schulterdruecken','schulter trizeps','Hanteln auf Schulterhöhe, der Bauch ist fest|Drück sie gerade nach oben|Langsam zurück auf Schulterhöhe','Ins Hohlkreuz fallen.'),'Seitheben':U('seitheben','schulter','Hanteln neben dem Körper, Ellbogen leicht gebeugt|Heb die Arme seitlich bis auf Schulterhöhe|Langsam senken','Mit Schwung arbeiten. Nimm lieber weniger Gewicht.'),
  'Dips':U('dips','brust trizeps schulter','Stütz dich hoch, die Schultern sind unten|Senk dich, bis die Oberarme waagerecht sind|Drück dich wieder ganz hoch','Zu tief gehen. Das belastet die Schulter.'),'Stütz halten':U('stuetz','trizeps schulter','Stütz dich mit gestreckten Armen hoch|Drück die Schultern nach unten, weg von den Ohren|Halten und weiteratmen','Die Schultern wandern zu den Ohren.'),'Dips am Stuhl':U('stuhldips','trizeps schulter','Hände an die Stuhlkante, Beine nach vorn|Senk dich nah am Stuhl ab|Drück dich über die Hände hoch','Zu weit weg vom Stuhl. Stell ihn an eine Wand.'),'Trizeps-Dips an der Bank':U('stuhldips','trizeps schulter','Hände an die Bankkante, Beine nach vorn|Senk dich nah an der Bank ab|Drück dich über die Hände hoch','Zu weit weg von der Bank.'),
  'Trizepsdrücken':U('trizepskabel','trizeps','Ellbogen an den Körper, Griff auf Brusthöhe|Drück den Griff ganz nach unten|Langsam zurück, die Ellbogen bleiben am Platz','Die Ellbogen wandern mit.'),'Trizepsdrücken über Kopf':U('trizepsueber','trizeps','Halt die Hantel mit beiden Händen über dem Kopf|Senk sie hinter den Kopf, die Ellbogen zeigen nach oben|Streck die Arme wieder','Die Ellbogen gehen weit auseinander.'),
  'Klimmzüge':U('klimmzug','ruecken bizeps',T.kz,'Mit Schwung hochreißen.'),'Negative Klimmzüge':U('klimmzug','ruecken bizeps','Spring hoch, das Kinn ist über der Stange|Lass dich so langsam wie möglich ab, etwa fünf Sekunden|Unten kurz loslassen und von vorn','Zu schnell fallen lassen. Das Ablassen ist die Übung.'),'Klimmzüge im Untergriff':U('klimmzug','bizeps ruecken','Greif schulterbreit, die Handflächen zeigen zu dir|Zieh dich hoch, bis das Kinn über der Stange ist|Langsam ablassen','Unten nicht ganz ausstrecken.'),'Latzug':U('latzug','ruecken bizeps','Setz dich, die Oberschenkel sind fest unter dem Polster|Zieh die Stange zur oberen Brust|Langsam nach oben, bis die Arme lang sind','Weit nach hinten lehnen und ziehen.'),'Überzüge':U('ueberzug','ruecken brust','Leg dich hin und halt die Hantel über der Brust|Führ sie mit fast geraden Armen hinter den Kopf|Zieh sie auf dem gleichen Weg zurück','Ins Hohlkreuz gehen.'),
  'Rudern':U('rudern','ruecken bizeps','Setz dich aufrecht hin, die Knie sind leicht gebeugt|Zieh den Griff zum Bauch, die Schulterblätter zusammen|Langsam nach vorn, ohne rund zu werden','Mit dem ganzen Oberkörper schaukeln.'),'Einarmiges Rudern':U('einarm','ruecken bizeps','Stütz dich mit einer Hand ab, der Rücken ist gerade|Zieh die Hantel zur Hüfte|Langsam ablassen','Zur Seite aufdrehen.'),'Rudern an der Stange':U('stangenrudern','ruecken bizeps',T.ru,'Der Po hängt durch.'),'Rudern mit gebeugten Knien':U('stangenrudernknie','ruecken bizeps','Stell die Füße auf, die Knie sind gebeugt|Zieh die Brust zur Stange|Langsam ablassen, die Hüfte bleibt oben','Die Hüfte sinkt ab.'),'Rudern mit erhöhten Füßen':U('stangenrudernhoch','ruecken bizeps','Leg die Füße auf eine Kiste|Zieh die Brust zur Stange, der Körper bleibt gerade|Langsam ablassen','Nur halb hochziehen.'),'Rudern im Untergriff':U('stangenrudern','bizeps ruecken','Greif so, dass die Handflächen zu dir zeigen|Zieh die Brust zur Stange|Langsam ablassen','Der Po hängt durch.'),'Rudern am Tisch':U('tischrudern','ruecken bizeps','Leg dich unter einen stabilen Tisch und greif die Kante|Zieh die Brust zur Kante|Langsam ablassen','Der Tisch kippt. Prüf vorher, ob er dich hält.'),'Handtuch-Rudern':U('handtuch','ruecken bizeps','Wickel ein Handtuch um einen festen Griff und lehn dich zurück|Zieh dich mit geradem Körper heran|Langsam zurück','Lose Türgriffe. Nimm etwas, das wirklich hält.'),
  'Face Pulls':U('facepull','schulterhinten nacken','Stell das Seil auf Augenhöhe|Zieh es zum Gesicht, die Ellbogen bleiben hoch|Langsam zurück','Zu viel Gewicht. Hier zählt saubere Technik.'),'Vorgebeugtes Seitheben':U('vorgebeugt','schulterhinten nacken','Beug dich nach vorn, der Rücken ist gerade|Heb die Hanteln seitlich nach oben|Langsam senken','Mit Schwung aus dem Rücken arbeiten.'),'Superman':U('superman','rueckenunten po','Leg dich auf den Bauch, die Arme nach vorn|Heb Arme und Beine gleichzeitig an|Oben halten, der Blick geht zum Boden','Den Kopf in den Nacken legen.'),'Schneeengel am Boden':U('engel','schulterhinten nacken','Leg dich auf den Bauch, die Arme nach vorn|Führ die Arme knapp über dem Boden zur Hüfte|Und wieder zurück','Die Arme auf dem Boden ablegen.'),
  'Bizepscurls':U('bizeps','bizeps','Ellbogen an den Körper, Handflächen nach vorn|Beug die Arme, nur die Unterarme bewegen sich|Langsam ablassen','Mit dem Rücken Schwung holen.'),'Hammercurls':U('hammer','bizeps unterarm','Die Handflächen zeigen zueinander|Beug die Arme, die Ellbogen bleiben am Körper|Langsam ablassen','Die Ellbogen wandern nach vorn.'),'Rucksack-Curls':U('rucksackcurl','bizeps','Pack einen Rucksack voll und halt ihn mit beiden Händen|Beug die Arme, die Ellbogen bleiben am Körper|Langsam ablassen','Schwung holen.'),
  'Hanteln tragen':U('tragen','unterarm nacken bauch','Nimm schwere Hanteln und steh aufrecht|Geh mit kleinen, ruhigen Schritten|Schultern tief, der Bauch bleibt fest','Zur Seite kippen.'),'Rucksack tragen':U('rucksacktragen','bauch unterarm','Halt den vollen Rucksack vor der Brust|Geh mit kleinen, ruhigen Schritten|Der Rücken bleibt gerade','Nach hinten lehnen.'),'An der Stange hängen':U('haengen','unterarm ruecken','Greif fest zu und lass dich hängen|Zieh die Schultern leicht nach unten|Ruhig atmen und halten','Ganz schlaff in den Schultern hängen.'),
  'Plank':U('plank','bauch','Ellbogen unter die Schultern, auf die Zehen|Spann Bauch und Po an, der Körper ist gerade|Halten und weiteratmen','Der Po hängt durch oder steht hoch.'),'Crunches':U('crunch','bauch','Leg dich auf den Rücken, die Füße stehen auf|Roll die Schultern vom Boden, das Kinn hat Abstand zur Brust|Langsam zurück','Am Kopf ziehen.'),'Beinheben':U('beinheben','bauch','Leg dich auf den Rücken, die Hände neben den Po|Heb die Beine, bis sie nach oben zeigen|Langsam senken, der untere Rücken bleibt am Boden','Der Rücken hebt ab. Dann die Knie beugen.')
};
export const MNAME:Record<string,string>={quads:'Oberschenkel',po:'Po',beinbizeps:'Beinrückseite',waden:'Waden',brust:'Brust',trizeps:'Trizeps',schulter:'Schulter',ruecken:'Rücken',bizeps:'Bizeps',unterarm:'Unterarme',bauch:'Bauch',rueckenunten:'Unterer Rücken',schulterhinten:'Hintere Schulter',nacken:'Nacken'};
const zw=(a:Punkt,b:Punkt,t:number):Punkt=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function haltung(m:Bewegung,t:number):Haltung{
  let a=m.a,b=m.b;if(m.m){if(t<.5){b=m.m;t*=2}else{a=m.m;t=(t-.5)*2}}
  const r:Haltung={...a,h:zw(a.h,b.h,t),s:zw(a.s,b.s,t),H:zw(a.H,b.H,t),F:zw(a.F,b.F,t)},zehe:Punkt=[11,3];
  if(a.H2||b.H2)r.H2=zw((a.H2||b.H2)!,(b.H2||a.H2)!,t);if(a.F2||b.F2)r.F2=zw((a.F2||b.F2)!,(b.F2||a.F2)!,t);
  if(a.z||b.z)r.z=zw(a.z||zehe,b.z||zehe,t);if(a.z2||b.z2)r.z2=zw(a.z2||zehe,b.z2||zehe,t);return r}
// eine Haltung als SVG
type Linie=(p:Punkt[],w:number,c?:string)=>string;
type Kreis=(p:Punkt,r:number,c:string)=>string;
export function figurBild(name:string,t:number):string{
  const u=UEBUNG[name],m=BEWEGUNG[u.b],o:string[]=[],L:Linie=(p,w,c='')=>`<path d="M${p.map(q=>q.map(rund).join(' ')).join('L')}" stroke-width="${w}"${c?` class="${c}"`:''}/>`,K:Kreis=(p,r,c)=>`<circle cx="${rund(p[0])}" cy="${rund(p[1])}" r="${r}" class="${c}"/>`;
  if(m.vorn)return vorn(m,t,L,K);
  const p=haltung(m,t),v=[p.s[0]-p.h[0],p.s[1]-p.h[1]],l=Math.hypot(...v),a:Punkt=[v[0]/l,v[1]/l],f:Punkt=[-a[1],a[0]],an=(d:number,q:number):Punkt=>[p.h[0]+a[0]*d*l+f[0]*q,p.h[1]+a[1]*d*l+f[1]*q],
    [kn,F]=gelenk(p.h,p.F,BEIN,p.n),[el2,H]=gelenk(p.s,p.H,ARM,p.e),fuss=(F:Punkt,z:Punkt=[11,3]):Punkt[]=>[F,[F[0]+z[0],F[1]+z[1]]],kopf:Punkt=[p.s[0]+a[0]*19+f[0]*3,p.s[1]+a[1]*19+f[1]*3];
  const ger=geraete(m.g||[],p,{H,F,an},L,K);o.push(ger.hinten);
  // hinteres Bein und hinterer Arm
  if(p.F2){const[k2,q]=gelenk(p.h,p.F2,BEIN,p.n2??p.n);o.push('<g class="fern">',L([p.h,k2,q],11),L(fuss(q,p.z2),8),'</g>')}
  if(p.H2){const[e2,q]=gelenk(p.s,p.H2,ARM,p.e2||p.e);o.push('<g class="fern">',L([p.s,e2,q],9.5),'</g>')}
  o.push(L([an(.02,0),an(.98,0)],18),L([p.h,kn,F],12),L(fuss(F,p.z),8));
  // Muskeln: Strich knapp neben dem Knochen
  const neben=(A:Punkt,B:Punkt,von:number,bis:number,q:number):Punkt[]=>{const d=[B[0]-A[0],B[1]-A[1]],n=Math.hypot(...d)||1,e=[d[0]/n,d[1]/n];return[von,bis].map((x):Punkt=>[A[0]+d[0]*x-e[1]*q,A[1]+d[1]*x+e[0]*q])},
    M:Record<string,()=>string>={brust:()=>L([an(.92,4.5),an(.6,5)],8),ruecken:()=>L([an(.86,-5),an(.42,-4.5)],8),rueckenunten:()=>L([an(.42,-4.5),an(.12,-4.5)],7.500),bauch:()=>L([an(.5,5),an(.12,4.5)],7),po:()=>K(an(-.02,-5.5),7.5,'mus'),nacken:()=>L([an(1.06,-3),an(.86,-6)],7),schulter:()=>K(p.s,7.6,'mus'),schulterhinten:()=>K(an(.95,-4.5),7,'mus'),
      quads:()=>L(neben(p.h,kn,.2,.88,-3.4*p.n),7),beinbizeps:()=>L(neben(p.h,kn,.2,.88,3.4*p.n),7),waden:()=>L(neben(kn,F,.1,.55,3*p.n),7),bizeps:()=>L(neben(p.s,el2,.25,.85,2.8*p.e),6.500),trizeps:()=>L(neben(p.s,el2,.25,.85,-2.8*p.e),6.500),unterarm:()=>L(neben(el2,H,.1,.7,0),6)};
  const arm=new Set(['bizeps','trizeps','unterarm','schulter']);
  o.push('<g class="mus">',...u.m.filter(x=>!arm.has(x)).map((x,i)=>`<g opacity="${i?.62:1}">${M[x]()}</g>`),'</g>');
  o.push(K(kopf,13,'kopf'),K(kopf,8.6,'rille'),`<g class="aug" transform="translate(${rund(kopf[0]+f[0]*3.400)} ${rund(kopf[1]+f[1]*3.400)}) rotate(${rund(Math.atan2(a[1],a[0])*57.3+90)})"><ellipse cx="-2.500" cy="0" rx="1.500" ry="2.500"/><ellipse cx="2.500" cy="0" rx="1.500" ry="2.500"/></g>`);
  o.push(`<g class="rand2">${L([p.s,el2,H],13)}</g>`,L([p.s,el2,H],9.500),'<g class="mus">',...u.m.map((x,i)=>arm.has(x)?`<g opacity="${i?.62:1}">${M[x]()}</g>`:''),'</g>',ger.vorne);
  return o.join('');
}
// von vorn: Seitheben
function vorn(m:Bewegung,t:number,L:Linie,K:Kreis):string{const s:Punkt[]=[[104,56],[136,56]],[v0,v1]=m.vorn!,H=zw(v0.H,v1.H,t),o:string[]=[];
  o.push(L([[112,104],[108,136],[106,166]],12),L([[128,104],[132,136],[134,166]],12),L([[106,167],[99,169]],8),L([[134,167],[141,169]],8),`<path d="M106 60L134 60L128 104L112 104Z" stroke-width="13" class="voll2"/>`);
  o.push(K([120,33],13,'kopf'),K([120,33],8.6,'rille'),'<g class="aug" transform="translate(120 33)"><ellipse cx="-2.500" cy="0" rx="1.500" ry="2.500"/><ellipse cx="2.500" cy="0" rx="1.500" ry="2.500"/></g>');
  for(const[i,q]of s.entries()){const v=i?1:-1,[e,h]=gelenk(q,[q[0]+v*H[0]*.78,q[1]+H[1]],ARM,v*-1);o.push(L([q,e,h],9.5),`<g class="mus">${K(q,7.6,'mus')}</g>`,`<g class="ger">${L([[h[0]-8,h[1]],[h[0]+8,h[1]]],3)}${L([[h[0]-8,h[1]-5],[h[0]-8,h[1]+5]],5)}${L([[h[0]+8,h[1]-5],[h[0]+8,h[1]+5]],5)}</g>`)}
  return o.join('')}
function geraete(g:string[],p:Haltung,{H,F,an}:{H:Punkt;F:Punkt;an:(d:number,q:number)=>Punkt},L:Linie,K:Kreis):{hinten:string;vorne:string}{
  let v='',b='';const kurz=(q:Punkt,w:number)=>{const c=Math.cos(w),s=Math.sin(w),x=(d:number,e:number):Punkt=>[q[0]+c*d-s*e,q[1]+s*d+c*e];return L([x(-9,0),x(9,0)],3)+L([x(-9,-5),x(-9,5)],5.500)+L([x(9,-5),x(9,5)],5.500)};
  const scheibe=(q:Punkt)=>K(q,17,'eisen')+K(q,11,'rille')+K(q,3,'nabe'),el=gelenk(p.s,p.H,ARM,p.e)[0],w=Math.atan2(H[1]-el[1],H[0]-el[0]);
  for(const x of g){const[n,q]=x.split(':'),c=(q?.split(',').map(Number)??[0,0]) as Punkt;
    if(n==='lang')v+=scheibe(H);if(n==='nacken')v+=scheibe(an(1.06,-9));if(n==='huefthantel')v+=scheibe(an(.04,12));
    if(n==='kurz')v+=kurz(H,0);if(n==='kurzquer')v+=kurz(H,w+Math.PI/2);if(n==='kurzhoch')v+=kurz(H,w);
    if(n==='rucksackhand')v+=`<rect x="${rund(H[0]-9)}" y="${rund(H[1]-2)}" width="20" height="24" rx="6" class="stoff"/>`;if(n==='rucksackarm')v+=`<rect x="${rund(H[0]-13)}" y="${rund(H[1]-16)}" width="22" height="28" rx="7" class="stoff"/>`;
    if(n==='stange')b+=L([[c[0],c[1]],[c[0]+46,c[1]],[c[0]+46,170]],4)+K(c,4,'nabe');if(n==='stange2')b+=L([[c[0],c[1]],[c[0]-46,c[1]],[c[0]-46,170]],4)+K(c,4.5,'nabe');
    if(n==='bank')b+=L([[56,141],[142,141]],8)+L([[70,144],[70,170]],4)+L([[128,144],[128,170]],4);if(n==='kleinebank')b+=L([[48,143],[82,143]],7)+L([[54,146],[54,170]],4)+L([[76,146],[76,170]],4);
    if(n==='stuetzbank')b+=L([[142,130],[204,130]],7)+L([[152,133],[152,170]],4)+L([[196,133],[196,170]],4);if(n==='schraeg')b+=L([[68,106],[104,146],[132,146]],8)+L([[86,130],[72,170]],4)+L([[122,149],[122,170]],4);
    if(n==='lehnbank')b+=L([[38,131],[72,131]],8)+L([[46,135],[46,170]],4)+L([[66,135],[66,170]],4);if(n==='sitz')b+=L([[80,142],[116,142]],7)+L([[78,140],[76,78]],7)+L([[98,145],[98,170]],4);if(n==='flachsitz')b+=L([[70,152],[108,152]],7)+L([[78,155],[78,170]],4)+L([[102,155],[102,170]],4);
    if(n==='fussplatte')b+=L([[158,132],[152,166]],5);if(n==='griff')b+=L([[76,70],[76,60],[H[0],60],[H[0],H[1]]],4);if(n==='kabel')b+=K(c,5,'nabe')+L([c,H],1.8)+L([c,[c[0]+(c[0]>200?8:22),c[1]],[c[0]+(c[0]>200?8:22),170]],4);if(n==='stab')v+=L([[H[0]-6,H[1]-2],[H[0]+10,H[1]+2]],4);
    if(n==='barren')b+=L([[96,112],[150,112]],4.500)+L([[146,114],[146,170]],4);if(n==='kasten')b+='<rect x="132" y="138" width="54" height="32" rx="4" class="kiste"/>';if(n==='kasten2')b+='<rect x="142" y="146" width="44" height="24" rx="4" class="kiste"/>';if(n==='kasten3')b+='<rect x="184" y="136" width="40" height="34" rx="4" class="kiste"/>';
    if(n==='stuhl')b+=L([[60,132],[96,132]],6)+L([[62,130],[58,84]],5)+L([[64,135],[62,170]],4)+L([[92,135],[92,170]],4);if(n==='tisch')b+=L([[40,99],[136,99]],7)+L([[48,102],[48,170]],4);
    if(n==='tuer')b+=L([[166,20],[166,170]],5)+L([[158,84],[166,84]],5)+L([[158,84],H],3);if(n==='liege')b+=L([[70,124],[180,124]],8)+L([[84,128],[84,170]],4)+L([[168,128],[168,170]],4);if(n==='polster')v+=K([F[0]+(F[1]>100?2:-7),F[1]-(F[1]>100?9:0)],5.500,'nabe');
    if(n==='presse')b+=L([[F[0]-18,F[1]-26],[F[0]+14,F[1]+10]],6)+L([[78,170],[168,72]],3.500)+L([[24,96],[62,140]],8)+L([[62,150],[84,150]],7)+L([[70,153],[70,170]],4);if(n==='fuss')b+=L([[56,160],[72,157]],6)+L([[58,162],[58,170]],4);
  }
  return{hinten:`<g class="ger">${b}</g>`,vorne:`<g class="ger">${v}</g>`}}

/** Ausschnitt, in den die ganze Bewegung passt: [x, y, Breite, Höhe] */
export function ausschnitt(name:string):[number,number,number,number]{
  const z=[0,.5,1].map(t=>figurBild(name,t)).join(''),x:number[]=[],y:number[]=[];
  for(const[,d]of z.matchAll(/ d="([^"]+)"/g))for(const[,a,b]of d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)){x.push(+a);y.push(+b)}
  for(const[,a,b]of z.matchAll(/cx="(-?[\d.]+)" cy="(-?[\d.]+)" r="1\d/g)){x.push(+a);y.push(+b-14)}
  const x0=Math.min(...x)-14,y0=Math.min(...y)-12;return[rund(x0),rund(y0),rund(Math.max(...x)+14-x0),rund(178-y0)]}
