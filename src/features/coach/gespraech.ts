import { flach, mitZeit, neuesTraining, SPORTARTEN, zeitAusUebungen } from '../../../shared/training/bearbeiten.ts'
import { vorgabe } from '../../../shared/training/ablauf.ts'
import { SCHONT, stufeAendern, tauschGeraet, umbau, type Wechsel } from '../../../shared/training/anpassen.ts'
import { KATALOG } from '../../../shared/training/katalog.ts'
import { fuerTag, planFuer } from '../../../shared/training/event.ts'
import { dauerText, festeVon, MUSKELN } from '../../../shared/training/planer.ts'
import { alsEinheit, type Einheit } from '../../../shared/training/plan.ts'
import type { PlanWunsch, Training } from '../../../shared/training/typen.ts'
import { saubern, verstehe, type Verstanden } from '../../../shared/training/verstehen.ts'
import type { Tag } from '../../../shared/domain/tage.ts'
import type { LocalDate } from '../../../shared/domain/types.ts'
import { addDays } from '../../../shared/domain/week.ts'
import type { Meine, PlanHandlung } from '../../lib/meine'
import type { jokerHandlung } from '../../lib/queries/jokers'
import type { Protokoll } from '../../lib/queries/protokoll'
import type { CoachStart } from './anlass'

/** Der Coach spricht nur Deutsch, auch wenn die App in einer anderen Sprache läuft. */
export const UEBERNEHMEN = 'So übernehmen'
const kurz = (t: Einheit) => (!t.min ? 'Heute zählt es.' : t.art === 'kraft' && t.zahl ? `ca. ${dauerText(t.min)}, ${t.zahl} ${t.zahl === 1 ? 'Übung' : 'Übungen'}` : dauerText(t.min))

/* ---------- Coach: versteht freien Text, fragt nach und schlägt Änderungen vor ----------
   Am Plan ändert sich nie etwas ohne "So übernehmen" oder einen eindeutigen Knopf.
   Seine Sätze stehen hier und nicht in de.ts, weil sie nur mit dem Ablauf zusammen Sinn ergeben. */

export interface Karte { name: string; unter?: string; zeilen: string[][]; offen: boolean; ja: () => void }
export type Eintrag = { id: number } & ({ art: 'ich' | 'coach'; text: string } | { art: 'karte'; karte: Karte } | { art: 'uebung'; name: string })
type Wahl = [text: string, tun: () => unknown]
export interface Buehne {
  m: () => Meine
  handlung: () => PlanHandlung
  joker: () => ReturnType<typeof jokerHandlung>
  protokolle: () => Protokoll[]
  geh: (wohin: 'plan' | 'training') => void
  gesicht: (k: 'denkt' | 'redet', lang?: number) => void
  hatFigur: (name: string) => boolean
  merkeSatz: (text: string) => void
  warte: (ms: number) => Promise<void>
}

const LANG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'], ALLE = [0, 1, 2, 3, 4, 5, 6]
const gross1 = (s: string) => s[0].toUpperCase() + s.slice(1)
const datum = (d: LocalDate) => new Date(`${d}T12:00:00`).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })
/** Tage, die der Plan selbst füllt, ohne den festen Sport */
const eigeneTage = (l: Einheit[]) => l.filter((t) => !t.fest).map((t) => t.d)
const kopie = (t: Einheit): Einheit => ({ ...t, bloecke: t.bloecke.map((b) => b.map((z) => ({ ...z }))) })
const als = (t: Einheit, neu: Training): Einheit => ({ ...t, ...neu })
const kgText = (v: number) => String(v).replace('.', ',')
const einmalig = (l: Wechsel[]) => [...new Map(l.map((x) => [x[0], x])).values()]
/** So lange gilt ein Plan ohne festes Ende; davor wird er von Hand beendet */
const OFFEN_TAGE = 3650
const GRUPPEN: Record<string, string[]> = { beine: ['beine'], push: ['push'], pull: ['pull'], arme: ['push', 'pull'], core: [], alles: ['push', 'pull', 'beine'] }
const GERAETNAME: Record<string, string> = { bank: 'Hantelbank', rack: 'Rack', lang: 'Langhantel', kurz: 'Kurzhanteln', kabel: 'Kabelzug', beinpresse: 'Beinpresse', maschine: 'Maschine', stange: 'Klimmzugstange', barren: 'Dip-Station' }
/** Lieber einen harmlosen Satz zu wenig merken als einen über Gesundheit zu viel */
const HEIKEL = /weh|schmerz|krank|arzt|aerzt|klinik|spital|therap|tablett|medika|pille|spritz|blut|herz|atem|luft|schwind|ohnm|fieber|husten|grippe|corona|infekt|allerg|asthma|diabet|zucker|epilep|verletz|bruch|gebroch|op |operat|narbe|entzuend|schwang|periode|regel|tage |mens|gewicht|dick|duenn|fett|abnehm|zunehm|kalor|hunger|essen|kotz|erbrech|ritz|suizid|umbring|sterben|tot |traurig|depri|angst|panik|allein|weinen|stress|mobb|schlaf|muede|alkohol|drog|kiff|rauch|steroid|testo|\d{5,}|@|www|http/

export class Gespraech {
  log: Eintrag[] = []
  wahl: Wahl[] = []
  laeuft = false
  tippt = false
  private nr = 0
  private lauf = 0
  private zuletzt = ''
  private hoerer = new Set<() => void>()
  private bild = {}
  constructor(private b: Buehne) {}

  abo = (h: () => void) => { this.hoerer.add(h); return () => { this.hoerer.delete(h) } }
  stand = () => this.bild
  private neu() { this.bild = {}; this.hoerer.forEach((h) => h()) }

  start(womit?: CoachStart) {
    this.lauf++; this.log = []; this.laeuft = false; this.tippt = false
    if (womit === 'lust') void this.lust()
    else if (womit === 'verpasst') void this.verpasst()
    else this.themen()
  }
  ende() { this.lauf++ }

  /* Bausteine */
  // eine von mehreren Formulierungen, nie zweimal hintereinander dieselbe
  private eine(...l: string[]) { const m = l.filter((x) => x !== this.zuletzt); return (this.zuletzt = m[Math.floor(Math.random() * m.length)]) }
  private async sag(...texte: (string | false | undefined)[]): Promise<boolean> {
    const l = this.lauf
    this.laeuft = true; this.wahl = []
    for (const t of texte) {
      if (!t) continue
      this.tippt = true; this.neu(); this.b.gesicht('denkt')
      await this.b.warte(420 + t.length * 6)
      if (l !== this.lauf) return false
      this.tippt = false; this.log.push({ id: ++this.nr, art: 'coach', text: t }); this.b.gesicht('redet', t.length); this.neu()
    }
    return true
  }
  private frag(...wahl: Wahl[]) { this.wahl = wahl; this.neu() }
  private antwort(text: string) { this.laeuft = true; this.log.push({ id: ++this.nr, art: 'ich', text }); this.wahl = []; this.neu() }
  waehle(i: number) { const w = this.wahl[i]; if (!w) return; this.antwort(w[0]); void w[1]() }

  private karte({ name, unter, zeilen = [], tun, danach, anders }: { name: string; unter?: string; zeilen?: string[][]; tun: () => Promise<boolean>; danach?: string; anders?: () => unknown }) {
    const k: Karte = { name, unter, zeilen, offen: true, ja: () => { if (!k.offen) return; this.antwort(UEBERNEHMEN); void los() } }
    const los = async () => {
      k.offen = false
      const ok = await tun()
      if (await this.sag(ok ? danach ?? this.eine('Erledigt.', 'Steht im Plan.', 'Ist drin.') : 'Das hat nicht geklappt. Schau kurz, ob du Netz hast, und versuch es noch einmal.')) this.frag(...this.ENDE)
    }
    this.log.push({ id: ++this.nr, art: 'karte', karte: k })
    this.frag(['Lieber anders', async () => { k.offen = false; if (anders) return anders(); if (await this.sag('Klar. Worum geht es?')) this.themen() }])
    this.wahl.push([UEBERNEHMEN, los])
  }
  private get ENDE(): Wahl[] {
    return [['Zurück zum Plan', () => this.b.geh('plan')], ['Noch was anderes', async () => { if (await this.sag(this.eine('Klar, was gibt es?', 'Schieß los.', 'Ich höre.'))) this.themen() }]]
  }
  private themen = () => this.frag(['Kein Bock heute', () => this.lust()], ['Mir tut etwas weh', () => this.weh()], ['Ich bin krank', () => this.krank()], ['Wenig Zeit', () => this.wenig()], ['Ich fahre in Urlaub', () => this.urlaub()], ['Gerät ist belegt', () => this.geraetFrage({ weg: [] })], ['Plan umbauen', () => this.umbauen()])
  private async umbauen() {
    if (await this.sag('Was soll sich ändern?')) this.frag(['Ein Tag geht nicht mehr', () => this.tagWeg(null)], ['Öfter trainieren', () => this.anzahl({ mehr: true })], ['Seltener trainieren', () => this.anzahl({ mehr: false })], ['Sport dazunehmen', () => this.sportDazu(null)],
      ...(this.basis.some((t) => t.art === 'extra') ? [['Sport rausnehmen', () => this.sportWeg({ sport: null })] as Wahl] : []), ['Länger oder kürzer', () => this.planDauer({})])
  }

  /* Blick auf den Plan */
  private get m() { return this.b.m() }
  private get heute() { return this.m.jetzt.d }
  private get basis() { return this.m.basis }
  private get ab() { return this.b.handlung().ab }
  private heuteT(): Einheit | null { return this.m.jetzt.stand === 'offen' ? this.m.jetzt.t ?? null : null }
  private naechstes(): Einheit | undefined { return this.m.tage.find((t) => t.date >= this.m.heute && t.stand === 'offen')?.t }
  private freieTage(ab: number) { return ALLE.filter((d) => d >= ab && !this.m.tage[d].slot && !this.m.tage[d].post) }
  private tagName(d: number) { return d === this.heute ? 'heute' : d === this.heute + 1 ? 'morgen' : LANG[d] }
  private am(d: number) { return d === this.heute ? 'heute' : d === this.heute + 1 ? 'morgen' : 'am ' + LANG[d] }
  /** alle Trainings, die diese Woche wirklich gelten, auch verpasste */
  private dieseWoche(): Einheit[] { return this.m.tage.flatMap((t) => (t.slot ? [fuerTag(alsEinheit(t.slot.session), t.date)] : [])) }
  /** nur diese Woche: das Training am Tag d ersetzen */
  private nurDiesesMal(d: number, neu: Einheit) { return this.b.handlung().woche(this.dieseWoche().map((t) => (t.d === d ? neu : t))) }

  private locker(t: Einheit): Einheit { if (t.bau) return als(t, mitZeit(t, Math.max(15, Math.round((t.min * 0.7) / 5) * 5), this.m.vorlieben)); const q = als(t, stufeAendern(kopie(t), false).t); q.min = q.zeit = q.dauer = Math.max(20, Math.round((t.min * 0.7) / 5) * 5); return q }
  // die ersten zwei Übungen, je zwei Sätze: genug, damit es zählt
  private kurzform(t: Einheit): Einheit {
    const q = kopie(t)
    if (t.art === 'kraft' && q.bloecke.length) { q.bloecke = [q.bloecke[0].map((z) => ({ ...z, saetze: 2 }))]; q.zahl = q.bloecke[0].length; q.warm = 2 } else if (q.bloecke[0]?.[0]) q.bloecke[0][0].wdh = '10 Min.'
    q.min = q.zeit = q.dauer = 10
    return q
  }
  /** Joker für einen Tag; sind keine mehr da, sagt er das ehrlich */
  private async nimmJoker(tag: Tag, text: string) {
    if (!this.b.joker().frei(tag.date)) {
      if (await this.sag(tag.date > addDays(this.m.heute, 1) ? 'Joker gibt es nur für heute oder morgen. Meld dich einfach kurz vorher.' : 'Deine Joker für diesen Monat sind weg. Ohne Foto reißt die Serie, aber das entscheidest du.')) this.frag(...(tag.date === this.m.heute && this.heuteT() ? [['Dann 10 Minuten', () => this.deal(this.heuteT()!)] as Wahl] : []), ...this.ENDE)
      return
    }
    if (await this.b.joker().setze(tag)) { if (await this.sag(text)) this.frag(...this.ENDE) } else if (await this.sag('Der Joker ist nicht angekommen. Versuch es gleich noch einmal.')) this.frag(...this.ENDE)
  }

  /* Von selbst gemeldet: zu viel verpasst */
  private async verpasst() {
    const n = this.m.tage.filter((t) => t.stand === 'verpasst').length
    if (await this.sag(`Du hast diese Woche ${n === 2 ? 'zwei' : n} Trainings verpasst. Kein Drama, aber ich merke mir sowas.`, 'Was war los?')) this.frag(['Keine Lust', () => this.lust()], ['Keine Zeit', () => this.wenig()], ['Ich war krank', () => this.krank()], ['Mir tut etwas weh', () => this.weh()],
      ['Alles gut, weiter', async () => { const t = this.naechstes(); if (await this.sag('So will ich das hören.', t && `${t.name} wartet ${this.am(t.d)}.`)) this.frag(...this.ENDE) }])
  }

  /* Urlaub, Schmerzen, Krankheit: ruhig und sachlich */
  private async urlaub(tage?: number | null, gym?: boolean | null): Promise<void> {
    if (!tage) { if (await this.sag(this.eine('Schön! Wie lange bist du weg?', 'Nice. Wie lange bist du weg?'))) this.frag(['Ein paar Tage', () => this.urlaub(4, gym)], ...[1, 2, 3].map((n): Wahl => [n + (n > 1 ? ' Wochen' : ' Woche'), () => this.urlaub(n * 7, gym)])); return }
    if (gym == null) { if (await this.sag('Gibt es dort ein Gym?')) this.frag(['Ja', () => this.urlaub(tage, true)], ['Nein', () => this.urlaub(tage, false)], ['Weiß ich noch nicht', () => this.urlaub(tage, false)]); return }
    if (gym) { if (await this.sag('Perfekt, dann gibt es keine Ausreden. Sollen die Trainings im Urlaub kürzer sein?')) this.frag(['Ja, 30 Minuten', () => this.vorschlag({ name: 'Urlaubsplan', tage, min: 30 })], ['Nein, so lassen', async () => { if (await this.sag('Alles klar, dann bleibt dein Plan. Gute Reise!')) this.frag(...this.ENDE) }]); return }
    if (await this.sag('Kein Problem, dann trainierst du mit deinem Körpergewicht. Findest du dort eine Stange, zum Beispiel auf einem Spielplatz?')) this.frag(['Ja', () => this.vorschlag({ name: 'Urlaubsplan', tage, cali: true })], ['Nein', () => this.vorschlag({ name: 'Urlaubsplan', tage, cali: true, stange: false })], ['Ich mache lieber Pause', () => this.pause(tage, 'Gute Reise! Danach steigen wir locker wieder ein.')])
  }
  private async weh(wo?: string | null, stark?: boolean): Promise<void> {
    if (!wo) {
      if (await this.sag('Das tut mir leid. Wo tut es weh?')) this.frag(...Object.keys(SCHONT).map((w): Wahl => [w, () => this.weh(w, stark)]), ['Woanders', async () => { if (await this.sag('Dann mach damit bitte erst einmal Pause und frag einen Arzt. Ich rate da lieber nicht.')) this.frag(['Pause eintragen', () => this.pause(7, 'Gute Besserung!')], ['Zurück', this.themen]) }])
      return
    }
    const richtig = async () => { if (await this.sag('Dann belaste die Stelle bitte gar nicht und lass einen Arzt draufschauen. Bist du unter 18, sag auch deinen Eltern Bescheid.', 'Bis dahin kannst du den Rest trainieren, wenn dabei nichts wehtut.')) void this.vorschlag({ name: 'Schonplan', wo }) }
    if (stark) return richtig()
    if (await this.sag('Das tut mir leid. Wie fühlt es sich an?')) this.frag(['Es zieht nur ein bisschen', async () => { if (await this.sag('Dann schonen wir die Stelle eine Woche. Wird es nicht besser, geh bitte zum Arzt.')) void this.vorschlag({ name: 'Schonplan', tage: 7, wo }) }],
      ['Es tut richtig weh', richtig], ['Ich war schon beim Arzt', async () => { if (await this.sag('Gut. Was dort gesagt wurde, gilt immer vor meinem Plan.')) void this.vorschlag({ name: 'Schonplan', tage: 14, wo }) }])
  }
  private async krank() { if (await this.sag('Gute Besserung! Mit Fieber oder Husten bitte nicht trainieren.', 'Ich trage dir eine Pause ein, dann bleibt deine Serie.')) this.frag(['3 Tage Pause', () => this.pause(3, 'Erledigt. Ruh dich aus.')], ['Eine Woche Pause', () => this.pause(7, 'Erledigt. Ruh dich aus.')]) }
  private async pause(tage: number, text: string) {
    const ok = await this.b.handlung().bisTag('Pause', addDays(this.ab, tage - 1), [])
    if (await this.sag(ok ? text : 'Das hat nicht geklappt. Schau kurz, ob du Netz hast.', ok && `Weiter geht es am ${datum(addDays(this.m.sonder?.bis ?? addDays(this.ab, tage - 1), 1))}.`)) this.frag(...this.ENDE)
  }
  private async wiederFit(wo?: string | null) {
    const s = this.m.sonder
    if (s) {
      const zurueck = async (locker: boolean) => {
        if (!(await this.b.handlung().beenden())) { if (await this.sag('Das hat nicht geklappt. Schau kurz, ob du Netz hast.')) this.frag(...this.ENDE); return }
        const t = this.naechstes()
        if (locker && t) await this.nurDiesesMal(t.d, this.locker(t))
        if (await this.sag(locker && t ? 'Dein normaler Plan ist zurück. Das nächste Training habe ich leichter gemacht.' : 'Dein normaler Plan ist zurück. Übertreib es am ersten Tag nicht.', locker && !!wo && `Zieht es bei ${wo} wieder, hör sofort auf.`)) this.frag(...this.ENDE)
      }
      if (await this.sag(this.eine('Sehr gut, das freut mich.', 'Endlich! Das höre ich gern.'), s.name === 'Pause' ? 'Dann beende ich deine Pause. Wie willst du einsteigen?' : `Dann kann der ${s.name.replace('Angepasster', 'angepasste')} weg. Wie willst du einsteigen?`)) this.frag(['Erst mal locker', () => zurueck(true)], ['Ganz normal', () => zurueck(false)], ['Doch noch warten', async () => { if (await this.sag('Vernünftig. Ich lasse alles, wie es ist.')) this.frag(...this.ENDE) }])
      return
    }
    const j = this.m.tage.filter((t) => t.date >= this.m.heute && t.stand === 'joker')
    if (j.length) {
      if (await this.sag('Willkommen zurück! Soll ich deinen Joker zurücknehmen?')) this.frag(['Ja, locker einsteigen', async () => { for (const t of j) await this.b.joker().nimmWeg(t); if (j[0].t) await this.nurDiesesMal(j[0].d, this.locker(j[0].t)); if (await this.sag('Erledigt. Das nächste Training ist etwas leichter.')) this.frag(...this.ENDE) }], ['Nein, noch nicht', async () => { if (await this.sag('Kein Stress. Erst ganz gesund werden.')) this.frag(...this.ENDE) }])
      return
    }
    const n = this.naechstes()
    if (await this.sag(this.eine('Stark. Dann ran an die Hanteln.', 'Sehr gut. Dann hast du ja keine Ausrede mehr.'), n && `Als Nächstes kommt ${n.name}, ${this.tagName(n.d)}.`)) this.frag(...this.ENDE)
  }

  /* Muskelkater und müde: erst einordnen, dann entlasten */
  private async kater(g?: string | null): Promise<void> {
    if (!g) { if (await this.sag(this.eine('Glückwunsch, da hat jemand was getan.', 'Das ist der Beweis, dass du da warst.', 'Tja, wer hart trainiert, merkt es auch.'), 'Wo zieht es am meisten?')) this.frag(['Beine', () => this.kater('beine')], ['Brust und Schultern', () => this.kater('push')], ['Rücken', () => this.kater('pull')], ['Arme', () => this.kater('arme')], ['Überall', () => this.kater('alles')], ['Es ist richtig schlimm', () => this.katerSchlimm()]); return }
    const t = this.naechstes(), trifft = t && t.d <= this.heute + 1 && t.namen.flatMap((n) => MUSKELN[n] ?? []).some((x) => GRUPPEN[g]?.includes(x))
    if (!t || !trifft) { if (await this.sag(t ? `Dann passt dein Plan. Als Nächstes kommt ${t.name}, ${this.tagName(t.d)}. Bis dahin ist das Gröbste weg.` : 'Diese Woche steht nichts mehr an, was da drankommt. Glück gehabt.', 'Leichte Bewegung hilft übrigens mehr als Sofa.')) this.frag(...this.ENDE, ['Es ist richtig schlimm', () => this.katerSchlimm()]); return }
    const frei = this.freieTage(t.d + 1)[0]
    if (await this.sag(`${gross1(this.tagName(t.d))} steht ${t.name} an, das trifft genau diese Muskeln. Ein bisschen Muskelkater ist okay, bei starkem wartest du besser.`)) this.frag(...(frei != null ? [[`Auf ${LANG[frei]} schieben`, () => this.verlege(t, frei)] as Wahl] : []), ['Leichter trainieren', () => this.leichterHeute(t)],
      ['Geht schon', async () => { if (await this.sag(this.eine('Das ist die Einstellung. Wärm dich lange auf.', 'So kenne ich dich. Aber ordentlich aufwärmen!'))) this.frag(...this.ENDE) }], ['Es ist richtig schlimm', () => this.katerSchlimm()])
  }
  private async katerSchlimm() { if (await this.sag('Dann mach bitte Pause, bis du dich wieder normal bewegen kannst.', 'Ist der Muskel stark geschwollen, wird es nach ein paar Tagen nicht besser oder ist dein Urin dunkel, geh sofort zum Arzt.')) this.frag(['3 Tage Pause', () => this.pause(3, 'Eingetragen. Trink genug und beweg dich nur locker.')], ['Zurück', this.themen]) }
  private leichterHeute(t: Einheit) { const q = this.locker(t); this.karte({ name: `${t.name}, leichter`, unter: `${gross1(this.tagName(t.d))}, ca. ${q.min} Minuten. Ein Satz weniger und etwas weniger Gewicht.`, tun: () => this.nurDiesesMal(t.d, q) }) }
  private async muede() {
    const t = this.heuteT()
    if (!t) { if (await this.sag(this.m.fertig ? 'Du hast heute schon abgeliefert. Jetzt darfst du müde sein.' : 'Heute steht nichts an. Leg dich früh hin, das ist auch Training.')) this.frag(...this.ENDE); return }
    const frei = this.freieTage(this.heute + 1)[0]
    if (await this.sag('Verstehe. Mit wenig Schlaf bringt ein hartes Training nicht viel.', 'Was geht heute noch?')) this.frag(['Etwas Lockeres', () => this.leichterHeute(t)], ...(frei != null ? [[`Auf ${this.tagName(frei)} schieben`, () => this.verlege(t, frei)] as Wahl] : []), ['Gar nichts', () => this.nimmJoker(this.m.jetzt, 'Joker ist gesetzt, deine Serie bleibt. Handy weg und schlafen.')])
  }

  /* Keine Lust: strenger Kumpel */
  private lustMal = 0
  private async deal(t: Einheit) { const ok = await this.nurDiesesMal(t.d, this.kurzform(t)); if (await this.sag(ok ? this.eine('Geht doch. Zwei Übungen, je zwei Sätze.', 'Stark. Zwei Übungen, dann bist du durch.') : 'Der Plan ließ sich gerade nicht ändern. Mach einfach die ersten zwei Übungen.')) this.frag(['Training starten', () => this.b.geh('training')], ['Zurück zum Plan', () => this.b.geh('plan')]) }
  private async lust() {
    const t = this.heuteT()
    if (this.m.fertig) { if (await this.sag(this.eine('Du hast heute doch schon abgeliefert, du Angeber.', 'Musst du auch nicht. Dein Foto von heute ist längst im Kasten.'))) this.frag(...this.ENDE); return }
    if (!t) { if (await this.sag(this.eine('Heute steht gar nichts an. Couch genehmigt.', 'Kein Training heute. Du beschwerst dich umsonst.'))) this.frag(...this.ENDE); return }
    this.lustMal++
    const frei = this.freieTage(this.heute + 1)[0], spruch = this.lustMal > 1 ? this.eine('Schon wieder? Die Ausrede kenne ich bereits.', 'Du nochmal. Die Hantel wartet immer noch.') : this.eine('Kenn ich. Die Hantel hat auch keine Lust, liegt aber trotzdem pünktlich da.', 'Lust kommt beim Machen, nicht beim Rumliegen.', 'Dein Sofa läuft nicht weg. Deine Serie schon.', 'Niemand hat je gesagt: Hätte ich bloß nicht trainiert.')
    if (await this.sag(spruch, 'Deal: nur 10 Minuten. Hast du dann immer noch keine Lust, hörst du auf.')) this.frag(['Deal, 10 Minuten', () => this.deal(t)],
      ...(frei != null ? [[`Auf ${this.tagName(frei)} schieben`, () => this.verlege(t, frei, `Na gut. ${t.name} ist jetzt ${this.am(frei)}. Ich vergesse nichts.`)] as Wahl] : []),
      ['Heute wirklich nicht', () => this.nimmJoker(this.m.jetzt, this.eine('Okay, Joker gesetzt. Morgen gilt das nicht mehr.', 'Ausnahmsweise. Joker ist gesetzt, deine Serie lebt noch.'))])
  }

  /* Zeit */
  private async wenig(e: { heute?: boolean; min?: number | null; tage?: number | null } = {}): Promise<void> {
    const t = this.heuteT()
    if (e.heute && t) {
      const min = e.min || 20
      if (min >= t.min) { if (await this.sag(`Dein Training dauert heute ${t.min} Minuten. Das passt doch.`)) this.frag(...this.ENDE); return }
      let q: Einheit
      if (min < 30) {
        const rund = Math.max(10, min - (min % 5))
        q = { ...this.kurzform(t), min: rund, zeit: rund, dauer: rund }
        if (min >= 20 && t.art === 'kraft') { q.bloecke = t.bloecke.slice(0, 2).map((b) => b.map((z) => ({ ...z, saetze: 2 }))); q.zahl = q.bloecke.flat().length; q.warm = 3 }
      } else q = als(t, mitZeit(t, min, this.m.vorlieben))
      if (await this.sag(this.eine('Reicht völlig, wenn du nicht trödelst.', 'Kurz und knackig. Handy bleibt in der Tasche.'))) this.karte({ name: `${t.name} in ${q.min} Minuten`, unter: 'Nur heute.', zeilen: flach(q).map((z) => [`${z.name}, ${z.saetze} × ${z.wdh}`]), tun: () => this.nurDiesesMal(t.d, q) })
      return
    }
    if (e.tage) return this.vorschlag({ name: 'Kurzplan', tage: e.tage, min: Math.max(30, e.min || 30) })
    if (await this.sag('Kein Stress, kurz ist besser als gar nicht. Wie lange geht das so?')) this.frag(...(t ? [['Nur heute', () => this.wenig({ heute: true, min: e.min || 20 })] as Wahl] : []), ['Eine Woche', () => this.vorschlag({ name: 'Kurzplan', tage: 7, min: 30 })], ['Zwei Wochen', () => this.vorschlag({ name: 'Kurzplan', tage: 14, min: 30 })], ['Ab jetzt immer', () => this.vorschlag({ name: 'Kurzplan', min: 30, immer: true })])
  }
  /** nur diese Woche; ein verpasstes Training wird so nachgeholt */
  private async verlege(t: Einheit, nach: number, text?: string): Promise<void> {
    const vorbei = this.m.tage[t.d].date < this.ab, da = this.dieseWoche().find((x) => x.d === nach && x.d !== t.d)
    if (vorbei && da) { const frei = this.freieTage(this.heute); if (await this.sag(`${gross1(this.tagName(nach))} ist schon ${da.name} dran. ${frei.length ? 'Wann stattdessen?' : 'Diese Woche ist kein Tag mehr frei.'}`)) this.frag(...frei.map((d): Wahl => [gross1(this.tagName(d)), () => this.verlege(t, d)]), ...this.ENDE); return }
    const liste = this.dieseWoche().map((x) => (x.d === t.d ? { ...t, d: nach } : x.d === nach ? { ...x, d: t.d } : x))
    const ok = await this.b.handlung().woche(liste, vorbei ? this.m.tage[t.d].date : undefined)
    if (await this.sag(!ok ? 'Das hat nicht geklappt. Schau kurz, ob du Netz hast.' : text ?? (da ? `Getauscht: ${t.name} ist jetzt ${this.tagName(nach)}, ${da.name} ${this.tagName(t.d)}.` : `Erledigt. ${t.name} ist jetzt ${this.am(nach)}.`))) this.frag(...this.ENDE)
  }
  private async schieben({ von, nach }: { von?: number | null; nach?: number | null }): Promise<void> {
    const offen = (d: number) => { const x = this.m.tage[d]; return x.slot && (x.stand === 'offen' || x.stand === 'verpasst') ? fuerTag(alsEinheit(x.slot.session), x.date) : undefined }
    if (von != null) {
      const x = this.m.tage[von]
      if (!offen(von)) { if (await this.sag(x.stand === 'fertig' ? `${LANG[von]} hast du doch schon trainiert. Mehr geht nicht.` : `Am ${LANG[von]} steht gar kein Training an. Problem gelöst.`)) this.frag(...this.ENDE); return }
    }
    let t = von != null ? offen(von) : this.heuteT() ?? this.naechstes()
    if (von == null && nach != null && t?.d === nach) t = this.m.tage.find((x) => x.date >= this.m.heute && x.d !== nach && x.stand === 'offen')?.t ?? t
    if (!t) { if (await this.sag('Diese Woche ist nichts mehr offen, was ich schieben könnte.')) this.frag(...this.ENDE); return }
    if (nach != null && nach >= this.heute && nach !== t.d && !this.m.tage[nach].post) return this.verlege(t, nach)
    const frei = this.freieTage(this.heute).filter((d) => d !== t.d), tag = this.m.tage[t.d], joker: Wahl[] = tag.stand === 'offen' && this.b.joker().frei(tag.date) ? [['Gar nicht, Joker', () => this.nimmJoker(tag, 'Joker ist gesetzt, deine Serie bleibt.')]] : []
    if (!frei.length) { if (await this.sag(`Für ${t.name} ist diese Woche kein Tag mehr frei.${joker.length ? ' Ich kann dir einen Joker geben.' : ''}`)) this.frag(...(joker.length ? [['Joker nehmen', joker[0][1]] as Wahl, ['Doch nicht', this.themen] as Wahl] : this.ENDE)); return }
    if (await this.sag(`Okay, ${t.name} ${this.tagName(t.d)}. Wann stattdessen?`)) this.frag(...frei.map((d): Wahl => [gross1(this.tagName(d)), () => this.verlege(t, d)]), ...joker)
  }

  /* Geräte */
  private async geraetFrage(e: { weg?: string[]; nur?: string[]; uebung?: string | null; fest?: boolean }): Promise<void> {
    if (e.nur) { const was = e.nur.length ? 'mit ' + e.nur.map((g) => GERAETNAME[g]).join(' und ') : 'nur mit deinem Körpergewicht'; if (await this.sag(`Kein Problem, dann trainierst du ${was}. Wie lange?`)) this.frag(['Nur heute', () => this.geraetTun(e, 1)], ['Eine Woche', () => this.geraetTun(e, 7)], ['Ab jetzt immer', () => this.geraetTun(e, 0)]); return }
    if (e.uebung) return this.geraetTun({ uebung: e.uebung }, 1)
    if (!e.weg?.length) { if (await this.sag(this.eine('Typisch, alle auf einmal. Was ist besetzt?', 'Wie immer, wenn man was braucht. Was ist besetzt?'))) this.frag(...['bank', 'rack', 'kabel', 'stange', 'barren', 'beinpresse'].map((g): Wahl => [GERAETNAME[g], () => this.geraetTun({ weg: [g] }, 1)]), ['Alles voll', () => this.geraetTun({ nur: [] }, 1)]); return }
    if (e.fest) { if (await this.sag(`Kein Problem. Fehlt ${e.weg.map((g) => GERAETNAME[g]).join(' und ')} nur heute oder immer?`)) this.frag(['Nur heute', () => this.geraetTun(e, 1)], ['Immer', () => this.geraetTun(e, 0)]); return }
    return this.geraetTun(e, 1)
  }
  private async geraetTun(e: { weg?: string[]; nur?: string[]; uebung?: string | null }, tage: number): Promise<void> {
    const heute = this.heuteT() ?? this.naechstes(), ziel = tage === 1 ? (heute ? [heute] : []) : this.basis, liste: Wechsel[] = []
    const neu = ziel.map((t) => { const u = tauschGeraet(t, e); liste.push(...u.liste); return u.liste.length ? als(t, u.t) : t }), w = einmalig(liste)
    if (!w.length) { if (await this.sag(e.uebung ? `${e.uebung} steht ${ziel[0]?.d === this.heute ? 'heute' : 'gerade'} gar nicht im Plan. Tauschen geht auch direkt im Training.` : 'Das brauchst du in deinem Training gar nicht. Weiter geht es.')) this.frag(...this.ENDE); return }
    if (!(await this.sag(this.eine('Dann so:', 'Kein Grund zum Rumstehen. Mach stattdessen:', 'Gibt immer einen Plan B:')))) return
    const bis = addDays(this.ab, tage - 1), h = this.b.handlung()
    this.karte({
      name: tage === 1 ? `${gross1(this.tagName(ziel[0].d))} etwas anders` : tage ? 'Plan ohne Geräte' : 'Neuer Plan', unter: tage === 1 ? `${ziel[0].name}.` : tage ? `Bis ${datum(bis)}.` : 'Ab jetzt.', zeilen: w,
      tun: () => (tage === 1 ? this.nurDiesesMal(ziel[0].d, neu[0]) : tage ? h.bisTag(e.nur?.length === 0 ? 'Plan ohne Geräte' : 'Angepasster Plan', bis, neu) : h.immer(neu)),
    })
  }

  /* Plan auf Dauer umbauen */
  private wunsch(o: Partial<PlanWunsch> = {}): PlanWunsch {
    const v = this.m.vorlieben, b = this.basis, days = o.days ?? (b.length ? b.map((t) => t.d) : v.days)
    return { mode: v.mode, fav: v.fav, stufe: v.stufe, min: v.min, ziel: v.ziel, extra: b.length && v.ziel?.art !== 'event' ? b.filter((t) => t.art === 'extra' && !t.fest).map((t) => t.name) : v.extra, ...o, days, fest: festeVon(b).filter((f) => days.includes(f.d)) }
  }
  private neuBauen(w: PlanWunsch, neueZeit: boolean): Einheit[] {
    return planFuer(w, this.m.heute).map((t) => {
      const alt = this.basis.find((x) => x.d === t.d)
      // was gleich bleibt, behält auch seine von Hand gewählten Übungen
      return alt && alt.name === t.name && !neueZeit ? alt : { ...t, zeit: t.art === 'kraft' ? w.min : t.min, mit: alt?.mit ?? [] }
    })
  }
  private async planKarte(o: Partial<PlanWunsch>, name: string) {
    const w = this.wunsch(o), neu = this.neuBauen(w, o.min !== undefined)
    if (!(await this.sag(this.eine('So sieht deine Woche dann aus:', 'Mein Vorschlag:')))) return
    this.karte({ name, unter: 'Ab jetzt.', zeilen: neu.map((t) => [`${LANG[t.d]}: ${t.name}`]), tun: () => this.b.handlung().immer(neu, { days: eigeneTage(neu), extra: w.extra, min: w.min }) })
  }
  private async tagWeg(tag: number | null): Promise<void> {
    const tage = this.wunsch().days
    if (tag == null) { if (await this.sag('Welcher Tag geht nicht mehr?')) this.frag(...tage.map((d): Wahl => [LANG[d], () => this.tagWeg(d)])); return }
    if (!tage.includes(tag)) { if (await this.sag(`Am ${LANG[tag]} trainierst du sowieso nicht. Schon erledigt.`)) this.frag(...this.ENDE); return }
    const rest = tage.filter((d) => d !== tag), frei = ALLE.filter((d) => !tage.includes(d))
    if (await this.sag(`Okay, ${LANG[tag]} ist ab jetzt frei. Willst du dafür an einem anderen Tag trainieren?`)) this.frag(...frei.map((d): Wahl => [LANG[d], () => this.planKarte({ days: [...rest, d] }, `${LANG[d]} statt ${LANG[tag]}`)]), ...(rest.length ? [['Nein, einen Tag weniger', () => this.planKarte({ days: rest }, 'Ein Tag weniger')] as Wahl] : []))
  }
  private async tagDazu(tag: number): Promise<void> {
    const tage = this.wunsch().days
    if (tage.includes(tag)) { if (await this.sag(`${LANG[tag]} ist schon ein Trainingstag. Streber.`)) this.frag(...this.ENDE); return }
    return this.planKarte({ days: [...tage, tag] }, `${LANG[tag]} kommt dazu`)
  }
  private async anzahl({ n, mehr }: { n?: number | null; mehr?: boolean | null }): Promise<void> {
    const tage = this.wunsch().days
    if (!n) { const l = (mehr ? [1, 2] : [-1, -2]).map((x) => tage.length + x).filter((x) => x > 0 && x < 8); if (!l.length) { if (await this.sag(mehr ? 'Mehr als jeden Tag geht nicht. Selbst ich mache mal Pause.' : 'Weniger als einmal pro Woche ist keinmal. Einmal schaffst du.')) this.frag(...this.ENDE); return } if (await this.sag(mehr ? this.eine('Ehrgeizig, gefällt mir. Wie oft pro Woche?', 'Sehr gut. Wie oft pro Woche?') : 'Kein Problem, dranbleiben zählt. Wie oft pro Woche?')) this.frag(...l.map((x): Wahl => [`${x}-mal`, () => this.anzahl({ n: x })])); return }
    n = Math.max(1, Math.min(7, Math.round(n)))
    if (n === tage.length) { if (await this.sag(`Das machst du doch schon: ${n}-mal pro Woche.`)) this.frag(...this.ENDE); return }
    // möglichst die gewohnten Tage behalten, Abstand vor Enge
    const nah = (d: number, l: number[]) => Math.min(9, ...l.filter((x) => x !== d).map((x) => Math.min(Math.abs(x - d), 7 - Math.abs(x - d)))), days = [...tage]
    const fest = new Set(festeVon(this.basis).map((f) => f.d))
    while (days.length > n) { let i = 0, eng = 10; days.forEach((d, k) => { if (fest.has(d) && days.some((x) => !fest.has(x))) return; const a = nah(d, days); if (a <= eng) { eng = a; i = k } }); days.splice(i, 1) }
    while (days.length < n) days.push(ALLE.filter((x) => !days.includes(x)).sort((a, b) => nah(b, days) - nah(a, days))[0])
    if (n > 5 && !(await this.sag('Muskeln wachsen in der Pause. Deshalb plane ich dir lockere Tage mit ein.'))) return
    return this.planKarte({ days }, `${n}-mal pro Woche`)
  }
  private async sportWeg({ sport, verletzt, wo }: { sport?: string | null; verletzt?: boolean; wo?: string | null }): Promise<void> {
    const drin = this.basis.filter((t) => t.art === 'extra'), t = drin.find((x) => sport && (x.namen.includes(sport) || x.name === sport)), v = this.m.vorlieben, h = this.b.handlung()
    if (verletzt && !(await this.sag('Das ist vernünftig. Lass das bitte auch einen Arzt anschauen, falls du es noch nicht getan hast.'))) return
    if (!sport) { if (await this.sag('Was soll raus?')) this.frag(...drin.map((x): Wahl => [x.name, () => this.sportWeg({ sport: x.name })])); return }
    if (!t) {
      void h.vorlieben({ extra: v.extra.filter((x) => x !== sport) })
      if (await this.sag(`${sport} steht gar nicht in deinem Plan. Ich plane es auch in Zukunft nicht ein.`, verletzt && 'Soll ich den Rest auch an deine Verletzung anpassen?')) this.frag(...(verletzt ? [['Ja', () => this.weh(wo)] as Wahl, ['Nein, danke', async () => { if (await this.sag('Okay. Gute Besserung!')) this.frag(...this.ENDE) }] as Wahl] : this.ENDE))
      return
    }
    const sanft = ['Schwimmen', 'Radfahren'].filter((x) => x !== sport && !(wo === 'Schulter' && x === 'Schwimmen') && !(wo === 'Knie' && x === 'Radfahren'))
    const raus = (neu: string | null) => {
      const extra = v.extra.filter((x) => x !== sport).concat(neu && neu !== 'Krafttraining' ? [neu] : [])
      const plan = neu ? this.basis.map((x) => (x !== t ? x : { ...neuesTraining(neu === 'Krafttraining' ? null : neu, t.d, v), mit: t.mit })) : this.basis.filter((x) => x !== t)
      this.karte({ name: neu ? `${neu} statt ${sport}` : `${sport} ist raus`, unter: `${LANG[t.d]}, ab jetzt.`, zeilen: neu ? [[sport, neu]] : [[`${LANG[t.d]} ist frei`]], tun: () => h.immer(plan, { extra, days: eigeneTage(plan) }) })
    }
    if (await this.sag(verletzt ? `${sport} ist raus. Möchtest du stattdessen etwas Sanfteres machen?` : this.eine(`Okay, ${sport} fliegt raus. Was willst du dafür machen?`, `Endlich sagst du es. Was machen wir statt ${sport}?`))) this.frag(...(verletzt ? sanft : [...sanft, 'Krafttraining']).map((x): Wahl => [x, () => raus(x)]), ['Tag frei lassen', () => raus(null)])
  }
  private async sportDazu(sport?: string | null, tag?: number): Promise<void> {
    const v = this.m.vorlieben
    if (!sport) { if (await this.sag('Welcher Sport soll dazu?')) this.frag(...[...SPORTARTEN, ...v.sport].filter((x) => !this.basis.some((t) => t.name === x)).map((x): Wahl => [x, () => this.sportDazu(x)])); return }
    if (this.basis.some((t) => t.name === sport)) { if (await this.sag(`${sport} ist doch schon drin.`)) this.frag(...this.ENDE); return }
    const frei = ALLE.filter((d) => !this.basis.some((t) => t.d === d))
    if (!frei.length) { if (await this.sag('Deine Woche ist schon komplett voll. Erst muss etwas anderes raus.')) this.frag(...this.ENDE); return }
    if (tag == null) { if (await this.sag(this.eine(`${sport}, gute Wahl. An welchem Tag?`, `${sport}? Gefällt mir. Wann?`))) this.frag(...frei.map((d): Wahl => [LANG[d], () => this.sportDazu(sport, d)])); return }
    const plan: Einheit[] = [...this.basis, { ...neuesTraining(sport, tag, v), mit: [] }]
    this.karte({ name: `${sport} kommt dazu`, unter: 'Ab jetzt.', zeilen: [[`${LANG[tag]}: ${sport}, 45 Min.`]], tun: () => this.b.handlung().immer(plan, { days: eigeneTage(plan) }) })
  }
  private async planDauer({ min, mehr }: { min?: number | null; mehr?: boolean | null }): Promise<void> {
    const jetzt = this.m.vorlieben.min
    if (!min) { if (await this.sag(`Gerade planst du ${jetzt} Minuten. Wie lange soll ein Training ab jetzt dauern?`)) this.frag(...[30, 45, 60, 75, 90].filter((x) => x !== jetzt && (mehr == null || (mehr ? x > jetzt : x < jetzt))).map((x): Wahl => [dauerText(x), () => this.planDauer({ min: x })]), ['Doch nicht', this.themen]); return }
    min = Math.max(30, Math.min(150, Math.round(min / 5) * 5))
    return this.planKarte({ min }, `Ab jetzt ${dauerText(min)}`)
  }

  /* Zu leicht, zu schwer: gilt auf Dauer */
  private async schwierig(hoch: boolean, uebung?: string | null): Promise<void> {
    const t = this.heuteT() ?? this.naechstes()
    if (!t || t.art !== 'kraft') { if (await this.sag('Merke ich mir. Sag es mir beim nächsten Krafttraining noch einmal.')) this.frag(...this.ENDE); return }
    const alle = flach(t).map((z) => z.name.split(' oder ')[0])
    if (!uebung) { if (await this.sag(hoch ? this.eine('Große Worte. Was genau ist zu leicht?', 'Hört, hört. Was ist dir zu leicht?') : this.eine('Ehrlich ist gut. Was ist zu schwer?', 'Kein Ding, jeder fängt mal an. Was ist zu schwer?'))) this.frag(['Das ganze Training', () => this.schwierigTun(hoch, null, t)], ...alle.slice(0, 6).map((n): Wahl => [n, () => this.schwierigTun(hoch, n, t)])); return }
    const z = this.m.tage.filter((x) => x.date >= this.m.heute && x.stand === 'offen').map((x) => x.t!).find((x) => flach(x).some((y) => y.name.split(' oder ').includes(uebung)))
    if (!z) { if (await this.sag(`${uebung} steht diese Woche nicht mehr an. ${hoch ? 'Beim nächsten Mal legst du etwas drauf.' : 'Beim nächsten Mal nimmst du weniger Gewicht.'}`)) this.frag(['Übung ansehen', () => this.zeigUebung(uebung)], ...this.ENDE); return }
    return this.schwierigTun(hoch, uebung, z)
  }
  private async schwierigTun(hoch: boolean, uebung: string | null, t: Einheit): Promise<void> {
    const { t: neu, liste } = stufeAendern(t, hoch, uebung), z = uebung ? flach(t).find((y) => y.name.split(' oder ').includes(uebung)) : undefined, kg = z ? vorgabe(z, this.b.protokolle()).letztes?.kg : 0
    if (kg && uebung) { if (await this.sag(hoch ? `Dann nimm nächstes Mal ${kgText(kg + 2.5)} statt ${kgText(kg)} kg. Sauber bleiben, sonst zählt es nicht.` : `Dann nimm nächstes Mal ${kgText(Math.max(2.5, kg - 5))} statt ${kgText(kg)} kg. Saubere Technik schlägt Gewicht.`)) this.frag(['Übung ansehen', () => this.zeigUebung(uebung)], ...(liste.length ? [[hoch ? 'Lieber ein Satz mehr' : 'Lieber ein Satz weniger', () => this.schwKarte(t, als(t, neu), liste, hoch)] as Wahl] : []), ...this.ENDE); return }
    if (!liste.length) { if (await this.sag(hoch ? 'Mehr Sätze bringen hier nichts mehr. Mach jede Wiederholung langsamer, dann reden wir weiter.' : 'Weniger Sätze lohnen sich kaum. Mach längere Pausen und hör auf, bevor es unsauber wird.')) this.frag(...this.ENDE); return }
    if (await this.sag(hoch ? this.eine('Na dann, beschwer dich nachher nicht:', 'Wie du willst:') : 'So wird es machbar:')) this.schwKarte(t, als(t, neu), liste, hoch)
  }
  private schwKarte(t: Einheit, neu: Einheit, liste: Wechsel[], hoch: boolean) {
    const q = zeitAusUebungen({ ...neu, eigen: true }), am = this.m.tage[t.d].am
    this.karte({ name: hoch ? 'Eine Stufe schwerer' : 'Eine Stufe leichter', unter: `${t.name}, ab jetzt ca. ${dauerText(q.min)}.`, zeilen: liste, tun: () => this.b.handlung().tage([{ am, neu: q }]) })
  }

  /* Fragen */
  private async zeigUebung(n: string): Promise<void> {
    if (!this.b.hatFigur(n)) { if (await this.sag(`${n} kenne ich noch nicht gut genug, um es dir zu zeigen.`)) this.frag(...this.ENDE); return }
    if (!(await this.sag(this.eine(`${n}, schau her:`, `${n}, so geht es:`)))) return
    this.log.push({ id: ++this.nr, art: 'uebung', name: n })
    this.frag(['Zu schwer für mich', () => this.schwierig(false, n)], ['Übung tauschen', () => this.geraetFrage({ uebung: n })], ...this.ENDE)
  }
  private async wasHeute(tag?: number | null) {
    const d = tag ?? this.heute, x = this.m.tage[d], n = this.naechstes(), dann = n && `Weiter geht es ${this.tagName(n.d)} mit ${n.name}.`
    if (d === this.heute && this.m.fertig) { if (await this.sag('Heute bist du schon fertig.', dann ?? 'Diese Woche ist nichts mehr offen.')) this.frag(...this.ENDE); return }
    if (!x.t || x.stand === 'joker') { if (await this.sag(`${gross1(this.tagName(d))} ist Pause.`, dann)) this.frag(...this.ENDE); return }
    if (await this.sag(`${gross1(this.tagName(d))} ist ${x.t.name} dran, ${kurz(x.t)}.`, x.t.art === 'kraft' && x.t.bloecke.length > 0 && `Los geht es mit ${flach(x.t).slice(0, 3).map((z) => z.name).join(', ')}.`)) this.frag(...(d === this.heute ? [['Training starten', () => this.b.geh('training')] as Wahl] : []), ...this.ENDE)
  }
  private async essen() { if (await this.sag('Beim Essen mache ich dir keine Vorschriften und keine Diätpläne.', 'Iss regelmäßig und genug, trink viel Wasser. Pulver und Booster brauchst du nicht. Willst du dein Gewicht verändern, sprich mit deinem Arzt, unter 18 auch mit deinen Eltern.')) this.frag(...this.ENDE) }
  /* Ernst: kein Witz, kein Training, klare Hilfe */
  private anruf = (t: string, nr: string): Wahl => [t, () => { location.href = 'tel:' + nr; this.frag(['Es geht mir wieder besser', async () => { if (await this.sag('Gut. Lass es trotzdem abklären, bevor du wieder trainierst.')) this.frag(...this.ENDE) }]) }]
  private async notfall() { if (await this.sag('Hör sofort auf zu trainieren und setz oder leg dich hin.', 'Sag jemandem in deiner Nähe Bescheid. Bei Schmerzen in der Brust, Atemnot oder wenn du bewusstlos warst: Ruf die 112.')) this.frag(this.anruf('112 anrufen', '112'), ['Es geht schon wieder', () => this.pause(3, 'Gut. Lass es trotzdem abklären, bevor du wieder trainierst. Ich habe dir eine Pause eingetragen.')]) }
  private async kummer() { if (await this.sag('Danke, dass du das schreibst. Das ist wichtiger als jedes Training.', 'Ich bin nur ein Trainings-Coach und kann dir dabei nicht richtig helfen. Andere können das, kostenlos und ohne dass du deinen Namen sagen musst.', 'Sprich am besten auch mit jemandem, dem du vertraust. Bist du gerade in Gefahr, ruf die 112.')) this.frag(this.anruf('Nummer gegen Kummer: 116 111', '116111'), this.anruf('Telefonseelsorge: 0800 111 0 111', '08001110111'), ['Zurück', this.themen]) }

  private async vorschlag(o: { name: string; tage?: number; min?: number; cali?: boolean; stange?: boolean; wo?: string | null; immer?: boolean }): Promise<void> {
    const liste: Wechsel[] = [], neu = this.basis.map((t) => {
      const q = o.min && o.min < (t.zeit ?? t.min) ? als(t, mitZeit(t, o.min, this.m.vorlieben)) : kopie(t), u = umbau(q, o)
      liste.push(...u.liste)
      return als(q, u.t)
    })
    const wechsel = einmalig(liste), h = this.b.handlung(), bis = addDays(this.ab, (o.tage ?? OFFEN_TAGE) - 1)
    if (!this.basis.length) { if (await this.sag('Du hast noch gar keinen Plan. Leg erst einen an, dann passe ich ihn an.')) this.frag(...this.ENDE); return }
    if (!(await this.sag(wechsel.length ? 'So würde ich deinen Plan ändern:' : o.min ? 'So würde ich deinen Plan kürzen:' : 'Dein Plan belastet die Stelle gar nicht. Er kann so bleiben.'))) return
    if (!wechsel.length && !o.min) return this.frag(...this.ENDE)
    this.karte({
      name: o.name, unter: [o.immer ? 'Ab jetzt' : o.tage ? `Bis ${datum(bis)}` : 'Bis du ihn beendest', o.cali && 'ohne Geräte', o.wo && `schont: ${o.wo}`, o.min && `${o.min} Minuten pro Training`].filter(Boolean).join(', ') + '.', zeilen: wechsel,
      // der Grund bleibt auf dem Gerät: gespeichert wird nur ein neutraler Name
      tun: () => (o.immer ? h.immer(neu, { min: o.min ?? this.m.vorlieben.min }) : h.bisTag(o.wo ? 'Angepasster Plan' : o.name, bis, neu, !o.tage)),
      danach: o.immer ? 'Erledigt. Dein Plan ist jetzt kürzer.' : o.tage ? `Erledigt. Ab dem ${datum(addDays(bis, 1))} gilt wieder dein normaler Plan.` : 'Erledigt. Sag mir einfach, wenn alles wieder gut ist.',
    })
  }

  /* vom verstandenen Thema zum Gespräch */
  private WEGE: Record<string, (e: Partial<Verstanden>) => unknown> = {
    schmerz: (e) => this.weh(e.wo, e.stark), kater: (e) => this.kater(e.gruppe), krank: () => this.krank(), muede: () => this.muede(), lust: () => this.lust(), besser: (e) => this.wiederFit(e.wo),
    zeit: (e) => this.wenig(e), urlaub: (e) => this.urlaub(e.tage, e.gym), geraet: (e) => this.geraetFrage(e), schieben: (e) => this.schieben(e), tagweg: (e) => this.tagWeg(e.tag ?? null), tagdazu: (e) => (e.tag == null ? this.umbauen() : this.tagDazu(e.tag)),
    sportweg: (e) => this.sportWeg(e), sportdazu: (e) => this.sportDazu(e.sport), anzahl: (e) => this.anzahl(e), dauer: (e) => this.planDauer(e), leicht: (e) => this.schwierig(true, e.uebung), schwer: (e) => this.schwierig(false, e.uebung),
    uebung: (e) => this.zeigUebung(e.uebung!), heute: (e) => this.wasHeute(e.tag), essen: () => this.essen(), notfall: () => this.notfall(), kummer: () => this.kummer(),
    hallo: async () => { if (await this.sag(this.eine('Na, auch mal wieder da?', 'Hey! Bereit oder brauchst du eine Ausrede?', 'Moin. Was liegt an?'))) this.themen() },
    danke: async () => { if (await this.sag(this.eine('Immer gern. Jetzt aber los.', 'Kein Ding. Dank mir mit einem Foto.', 'Dafür bin ich da.'))) this.frag(...this.ENDE) },
    hilfe: async () => { if (await this.sag('Ich bin dein Coach und passe deinen Plan an. Schreib einfach, wie du redest.', 'Zum Beispiel: „kb heute“, „montags geht nicht mehr“, „bank ist belegt“, „wie gehen dips“ oder „knie tut weh“.')) this.themen() },
  }
  // getippte Antwort auf die Knöpfe von eben: "ja", "nein", "2 wochen"
  private passt(t: string): Wahl | null {
    const s = saubern(t).trim(), l = this.wahl.map((w): [string, Wahl] => [saubern(w[0]).trim(), w])
    if (!l.length || s.split(' ').length > 4) return null
    const f = (p: (n: string) => boolean) => l.find(([n]) => p(n))?.[1] ?? null
    if (/^(ja|jo|jap|jep|yes|yep|klar|okay|ok|gerne|gern|deal|passt|mach|mach mal|bitte|natuerlich|sicher)( bitte| gerne| klar| coach)?$/.test(s)) return f((n) => /^(so uebernehmen|ja|deal|gibt es)/.test(n))
    if (/^(nein|noe|nope|no|eine|nee|lieber nicht|auf keinen fall)( danke)?$/.test(s)) return f((n) => /^(nein|lieber anders|doch nicht|eher nicht|zurueck)/.test(n))
    return s.length > 1 ? f((n) => n === s) ?? f((n) => n.startsWith(s + ' ') || (s.length > 3 && n.split(' ').includes(s))) : null
  }
  async schreib(text: string): Promise<void> {
    const t = text.trim()
    if (!t) return
    const direkt = this.passt(t)
    this.lauf++; this.tippt = false
    if (direkt) { this.antwort(t); await direkt[1](); return }
    for (const e of this.log) if (e.art === 'karte') e.karte.offen = false
    this.antwort(t)
    const v = verstehe(t, { heute: this.heute, katalog: KATALOG.keys(), sport: this.m.vorlieben.sport })
    if (v.thema === 'geraet' && v.weg?.length && / (kein\w*|ohne|nicht vorhanden|gibt es) /.test(saubern(t))) v.fest = true
    if (v.thema !== 'unklar') { await this.WEGE[v.thema](v); return }
    if (this.m.vorlieben.lernen && t.length > 2 && !HEIKEL.test(`${saubern(t)} ${t.toLowerCase()} `) && !v.vermutung?.some(([th]) => ['schmerz', 'krank', 'kater', 'muede', 'besser', 'essen', 'notfall', 'kummer'].includes(th))) this.b.merkeSatz(t)
    if (v.vermutung?.length) {
      if (await this.sag(this.eine('Nicht ganz sicher, was du meinst.', 'Hilf mir kurz. Was davon meinst du?'))) this.frag(...v.vermutung.map(([th, f, d]): Wahl => [f, () => this.WEGE[th](d)]), ['Etwas anderes', async () => { if (await this.sag('Okay. Worum geht es?')) this.themen() }])
      return
    }
    if (await this.sag(this.eine('Da komme ich nicht mit. Ich kann Training, sonst nichts.', 'Das ist mir zu hoch. Frag mich was über dein Training.'))) this.themen()
  }
}
