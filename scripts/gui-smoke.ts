/**
 * GUI-Smoke-Treiber — fährt die Prüfpunkte aus `docs/SMOKE.md` gegen ein **laufendes**
 * Obsidian statt von Hand.
 *
 * Warum getrackt (CORE-TEST-02 b): Die fünf Befunde vom 2026-08-15 (Tab-Leiste läuft aus
 * dem Panel, Reader ohne CRT-Palette, ASCII-Rahmen brechen, Karten uneinheitlich
 * ausgerichtet) fand **kein** Unit-Test — 208 grüne Tests sahen keinen davon, weil sie
 * alle in der Naht zum Host sitzen: echtes Theme-CSS, echte Obsidian-Button-Defaults,
 * echte Panel-Breite. Genau diese Schicht misst dieser Treiber.
 *
 * ## Voraussetzung
 *
 * Zweitinstanz mit eigenem Profil und eigenem Port, nie die regulaere Instanz (kein `quit`,
 * kein Neustart fremder Fenster). `--port` ist Pflicht.
 *
 * Lauf: `tools/obsidian-cdp/messlauf.sh` (Dach, README § Messlauf in einem Aufruf) startet die Zweitinstanz, hält den Lock (`--exclusive focus`, davor, mit `export`)
 * und räumt auf; das Rezept steht nur dort. Für diesen Treiber: `REPO=neurovim-obsidian`.
 *
 * Besonderheiten dieses Treibers (aus dem früheren Rezept übernommen):
 *   Setup (`--setup`): baut den Staging-Vault aus dem Fixture, seedet den Spielstand
 *
 * Vertrauensdialog, Restricted Mode und Aktivierung erledigt `bereiteInstanzVor` im Treiber.
 * Je Messlauf ein frischer Prozess; der erste Lauf nach einer Profilanlage ist ein Aufwaermlauf.
 * Flags: `--vault <name>` (Default `neurovim-obsidian`; Abschnitt R4 laeuft nur dort, weil er einen
 * geseedeten Bestwert braucht), `--reload` (Plugin neu laden), `--ohne-modell` (R7 ueberspringen:
 * kein Lauf gegen einen echten Endpunkt, z. B. weil LM Studio belegt ist).
 *
 * Exit 0 gruen/uebersprungen, 1 bei Rot oder „nichts gemessen", 2 bei Abbruch (Vorbedingung).
 *
 * ⚠️ Chromium drosselt nicht-fokussierte Fenster: ohne Fokus bleibt die View leer und man
 * debuggt ein Phantom. `main()` holt das Fenster deshalb aktiv nach vorn.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { fakeManagerAendereMit } from "../../../tools/obsidian-cdp/fake-manager.js";
import { Cdp, attachTo, beimAbbruch, bereiteInstanzVor, entferneFakeManager, installFakeManager, closeExtraLeaves, istAbgebrochen, ladePluginNeu, pollUntil, releaseAlwaysOnTop, requireVisible, schliesseDialog, schliesseEinstellungen, setAppConfig, setPluginSetting, warteAufFakeManagerHoerer } from "../../../tools/obsidian-cdp/cdp.js";
import { startLlmStub } from "../../../tools/obsidian-cdp/llm-stub.js";
import { createBilanz, parseArgs, runDriver, Vorbedingung } from "../../../tools/obsidian-cdp/bilanz.js";
import { buildHerkunft, buildVault, requireEigenerBuild, stagingVaultDir } from "../../../tools/obsidian-cdp/vault.js";

const PLUGIN_ID = "neurovim";
/** R7c: ein Gemma-4-Modellname (die Familie liest der Kit aus dem Namen) und die gemma-förmige Antwort des Stubs. */
const GEMMA_MODELL = "google/gemma-4-e4b";
const GEMMA_ANTWORT = "Use dw to delete a word.";
const GEMMA_STUECKE = ["Thinking Process:\n", "1. The user wants a debrief.\n2. Keep it short.\n", "<channel|>", "Use dw ", "to delete a word."];
/** src/vendor/kit-app/neurovim/obsidian/HubView.tsx: VIEW_TYPE_NEUROVIM */
const HUB_VIEW = "neurovim-hub";
/** CL1–CL3: Claude über den Manager. Modellname und Schlüssel des Anthropic-Stubs; die Antwort kommt nach dem Denken. */
const CLAUDE_MODELL = "claude-haiku-5-5";
const CLAUDE_SCHLUESSEL = "sk-ant-smoke-neurovim";
const CLAUDE_DENKEN = "Ich pruefe zuerst, welcher Befehl ein Wort loescht. ";
const CLAUDE_ANTWORT = "Use dw to delete a word.";
/** CRT-Akzent aus styles.css (.nv-crt --nv-accent). Der Reader muss ihn tragen. */
const CRT_ACCENT = "rgb(69, 255, 138)";

// --- Prüfpunkte -------------------------------------------------------------

const args = parseArgs(process.argv.slice(2));

/** Soll-Liste je Gruppe — der Nenner der Bilanz (CORE-TEST-19). Ein Punkt, der nie aufgezeichnet
 *  wird (Gruppe abgebrochen, Vorbedingung fehlt), zaehlt als „nichts gemessen" und setzt Exit 1;
 *  er erscheint nie als gruen. Zweig-Alternativen eines Punkts tragen denselben Namen. */
const GRUPPEN = {
  tabs: ["R2-1 alle Tabs lesbar bei schmaler Sidebar"],
  klappen: ["R2-2 Gruppe klappt zu", "R2-2 Zähler bleibt eingeklappt sichtbar", "R2-2 Klappzustand ist persistiert"],
  karten: ["R2-5 Karten richten sich einheitlich aus"],
  reader: [
    "R2-3 Reader trägt denselben Grund wie der Hub",
    "R2-4 ASCII-Rahmen brechen nicht um",
    "R2-4 Kopier-Knopf ist ausgeblendet",
  ],
  wertung: [
    "R4-1 Chip nur bei gespielter Mission mit Bestwert",
    "R4-2 Chip bricht die Missionszeile nicht um",
    "R4-4 Tier-Farben lesbar in allen vier Schema/Theme-Kombinationen",
    "R4-3 Result-Modal trägt Badge und Par",
    "R4-5 Aktionsleiste bleibt bei langem Debrief-Text erreichbar",
    "R7c Gemma-förmige Antwort: Debrief zeigt nur die Antwort, das Denken ist weg",
  ],
  hilfe: ["R6 Hilfe-Zeile steht als erste Zeile der Einstellungen, mit Doku-Knopf und Bug-Icon"],
  body: [
    "N2-1 Body am Draht trägt Profilwerte, nicht feste Werte",
    "N2-2 Überschreibung und Denkstufe ändern den Body (Gegenprobe zu N2-1)",
    "N2-3 Die Session zeigt, was wirklich gesendet wurde",
  ],
  verbindung: [
    "W1 Kein apiKey in data.json (Schlüssel liegt im Schlüsselbund)",
    "W2 Der Schlüssel kommt aus dem Schlüsselbund als Bearer-Header am Draht an",
    "W3 Schwärzung: Token geht als Platzhalter hinaus und kommt im Original zurück",
  ],
  kontext: ["W4 Kontextlänge steht an der Endpunkt-Zeile"],
  anfrage: [
    "N1 Abschnitt Request ist vorhanden, klappt auf und zeigt Modus, Felder und Denkstufe",
    "N1-2 Zweites Öffnen zeigt die Anfrage aus N2 („Last request“ ist frisch)",
    "N1-3 Überschreiben und Zurücksetzen nacheinander: Abschnitt bleibt offen, Wert wird gespeichert und wieder gelöscht",
  ],
  quelle: [
    "R5-1 Manager an: Settings zeigen den Baustein statt der lokalen Liste",
    "R5-2 Manager an: der Resolver nimmt Manager-Endpunkt und Default-Modell",
    "R5-3 Manager aus: lokale Liste zurueck (Gegenprobe zu R5-1/R5-2)",
  ],
  ordner: [
    "F1 Ausblenden versteckt den Ordner UND seinen Inhalt",
    "F1b Inhalt des Ordners ist mitgemessen",
    "F2 Einblenden macht ihn wieder sichtbar",
    "F3 Pop-out aktiv: Regel greift im Hauptfenster, nicht im Pop-out",
    "F4 Laden bei aktivem Pop-out: Ordner ist ausgeblendet",
    "F5 Laden bei aktivem Pop-out: Tastenzähler zählt im Hauptfenster",
  ],
  cipher: [
    "R3-0 Die Frage erreicht die Verbindung",
    "R3-1 CUT behält das Teilergebnis und gibt die Eingabe frei",
    "R3-2 RST leert den Kanal",
    "R3-3 ein voller Turn landet als Antwort",
  ],
  claude: [
    "CL1 Fake-Manager mit Anbieter anthropic: der Endpunkt kommt nur mit Opt-in, das Plugin wählt ihn",
    "CL2 CIPHER-Frage gegen den Claude-Stub: Messages-API mit Schlüssel, Antwort im Chat, Denken nicht im Text",
    "CL3 Fehler mitten im Strom: der Chat zeigt eine Fehlerzeile mit der Meldung der API, die Eingabe ist frei",
  ],
  modellzeile: [
    "M-a Die Modellzeile steht über dem Chat, genau einmal, und trägt ihren Namen",
    "M-b Das Dropdown listet die Modelle des Stub-Endpunkts, ohne Manager kein „Automatisch“",
    "M-c Ein Modellwechsel wirkt am Draht: die nächste Frage trägt das neue Modell",
    "M-d Während CIPHER antwortet, ist die Zeile gesperrt (Gegenprobe: danach frei)",
    "M-e Die Denk-Steuerung steht in der Zeile, kein zweiter Knopf",
    "M-f Bei 240 px Breite läuft die Zeile nicht über",
    "M-g Ein Modell- oder Denkstufenwechsel außerhalb der Zeile erscheint ohne Bedienung",
    "M-h Die Zeile übersteht den 500-ms-Takt: dieselbe Wurzel, dieselben Einträge",
    "M-m Eine zweite Zeile ohne Modell schaltet CIPHER nicht ab (Gegenprobe: ganz ohne Modell verschwindet der Tab)",
  ],
  modellgruppen: [
    "M-i Mit Manager zeigt die Zeile je Endpunkt eine Gruppe, der nicht erreichbare ist gesperrt, und die Wahl unter dem zweiten Endpunkt bindet Endpunkt und Modell",
    "M-j Verwaiste Wahl: ist der Endpunkt abgeschaltet, nennt die Zeile ihn als abgeschaltet, kein anderer springt ein und die gespeicherte Wahl bleibt (Gegenprobe: wieder an, Wahl zeigt wieder)",
    "M-k Eine Wahl von außen (Verbindung, nicht die Zeile) erscheint ohne Bedienung im Dropdown",
    "M-l Gegenprobe: ohne Manager zeigt dieselbe Zeile keine Gruppen",
  ],
  statusleiste: [
    "S-a Mit laufender Mission steht der Timer-Eintrag in der Statusleiste und zählt weiter",
    "S-b Der Schalter „Status bar“ in den Einstellungen hängt den Eintrag ab, die Mission läuft weiter und die Wahl wird gespeichert",
    "S-c Der Schalter wieder an: der Eintrag steht wieder da, mit dem Zählerstand der laufenden Mission",
  ],
  pause: [
    "P-a Missionsstart über die Oberfläche: Vim an, Statusleiste läuft, Tasten im Missionseditor zählen",
    "P-b Verlassen der Missionsnotiz: Pause mit Hinweis, Vim wieder aus, die Uhr steht",
    "P-c Tasten in der anderen Notiz zählen während der Pause nicht",
    "P-d Nach der Schwelle steht das Banner mit RETURN und ABORT",
    "P-e RETURN: Missionsnotiz aktiv, Banner weg, Uhr läuft, Vim an",
    "P-f ABORT aus dem Banner: Zustand idle, Banner weg, Vim wie vor dem Start (aus)",
    "P-g Gegenprobe: war Vim vor dem Start an, schaltet das Verlassen es nicht ab",
  ],
  echt: ["R7 Kit-Chat-Client streamt gegen den echten Endpunkt", "R7b Anzeigetext des Streams enthält keinen Denktext"],
} as const satisfies Record<string, readonly string[]>;
type Gruppe = keyof typeof GRUPPEN;
const C0 = "C0 Kein liegen gebliebener CIPHER-Stub aus einem abgebrochenen Vorlauf";
const PUNKTE: readonly string[] = [C0, ...Object.values(GRUPPEN).flat()];

const bilanz = createBilanz({ punkte: PUNKTE });

function record(name: string, passed: boolean, detail: string): void {
  bilanz.record(name, passed, detail);
}

/** Nicht anwendbar in dieser Lage (Staging-Vault fehlt, natives Schema, kein Code-Block, Flag). */
function skipped(name: string, reason: string): void {
  bilanz.skipped(name, reason);
}

/** Gegenstand nicht erreicht (Zugang oder Vorbedingung fehlt) — „nichts gemessen", Exit 1. */
function unmeasured(name: string, reason: string): void {
  bilanz.unmeasured(name, reason);
}

/** Fuehrt eine Pruefgruppe aus. Eine `Vorbedingung` oder ein Fehler darin macht jeden noch nicht
 *  aufgezeichneten Punkt der Gruppe zu „nichts gemessen" — nie zu rot und nie zu gruen. */
async function gruppe(name: Gruppe, lauf: () => Promise<void>): Promise<void> {
  try {
    await lauf();
  } catch (e) {
    const grund = e instanceof Vorbedingung ? e.message : `Abbruch im Treiber: ${(e as Error).message}`;
    const da = new Set(bilanz.eintraege().map((x) => x.name));
    for (const n of GRUPPEN[name]) if (!da.has(n)) unmeasured(n, grund);
  }
}

/**
 * Bricht den Lauf ab, statt rote Prüfpunkte zu melden.
 *
 * Der Unterschied ist der ganze Zweck: eine verletzte **Umgebungsbedingung** (Plugin aus,
 * falscher Vault, Hub nicht zu öffnen) ist kein Befund am geprüften Code. Meldet das
 * Werkzeug sie als roten Punkt, beginnt die Fehlersuche an der falschen Stelle — die
 * Lehre aus paperless-storage (LESSONS.md, 2026-08-14).
 */

async function requireEnvironment(cdp: Cdp, vault: string | undefined): Promise<void> {
  const name = await cdp.evaluate<string>("return app.vault.getName() || '';");
  if (vault && name !== vault) {
    throw new Vorbedingung(
      `Verbunden mit Vault "${name}", erwartet "${vault}". Mehrere Vault-Fenster offen?`,
    );
  }
  const active = await cdp.evaluate<boolean>(
    `return Boolean(app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}]);`,
  );
  if (!active) {
    throw new Vorbedingung(
      `Plugin "${PLUGIN_ID}" ist in "${name}" nicht aktiv. Deployt (npm run deploy) und eingeschaltet?`,
    );
  }
  const version = await cdp.evaluate<string>(
    `return app.plugins.manifests[${JSON.stringify(PLUGIN_ID)}]?.version ?? '?';`,
  );
  console.log(`   Vault "${name}", Plugin ${PLUGIN_ID} ${version}`);

  // Läuft dieser Lauf gegen den eigenen Stand? Die Versionszeile darüber ist dafür
  // strukturell blind: Store-Build und Repo-Build tragen dieselbe Nummer, und dieses Plugin
  // läuft im Vault unter der ID `neurovim`, was die Zuordnung zusätzlich verdeckt. Am
  // 2026-08-30 standen dachweit 69 von 150 grünen Prüfpunkten auf einem Build, der nicht
  // belegt der Repo-Stand war. Der Pfad kommt aus der LAUFENDEN Instanz, nicht aus
  // `stagingVaultDir(...)`: `--vault` dockt an ein beliebiges Fenster an, geprüft wird,
  // was gemessen wird. Der main.js-Guard ist zentral und wird importiert; das
  // styles.css-Gegenstück darunter ist
  // uebernommen aus local-image-generator/scripts/gui-smoke.ts (e6fbb53), 2026-09-03 (via json_viewer).
  const vaultInfo = await cdp.evaluate<{ basePath: string; configDir: string }>(
    "return { basePath: app.vault.adapter.basePath, configDir: app.vault.configDir };",
  );
  const pluginDir = join(vaultInfo.basePath, vaultInfo.configDir, "plugins", PLUGIN_ID);
  requireEigenerBuild(join(pluginDir, "main.js"), join(process.cwd(), "main.js"));
  // Dieselbe Frage für `styles.css` — der zentrale Guard kennt nur `main.js`, R2-1/R2-3
  // messen aber gerendertes CSS (Tab-Geometrie, gemalte Reader-Farbe). Ein altes
  // Stylesheet neben frischer main.js erschiene dort als Plugin-Befund statt als
  // Deploy-Fehler.
  const css = buildHerkunft(join(pluginDir, "styles.css"), join(process.cwd(), "styles.css"));
  if (css.art === "fehlt") {
    throw new Vorbedingung(`Im Vault liegt kein styles.css: ${css.pfad}\nZuerst deployen.`);
  }
  if (css.art === "fremd") {
    const z = (n: number) => n.toLocaleString("de-DE");
    throw new Vorbedingung(
      `Das styles.css im Vault ist nicht der gebaute Repo-Stand: ${css.pfad}\n`
      + `  im Vault: ${z(css.bytes)} Bytes · gebaut: ${z(css.erwarteteBytes)} Bytes\n`
      + "R2-1/R2-3 messen gerendertes CSS. Zuerst deployen, dann erneut laufen.",
    );
  }
  console.log("   Build im Vault = Repo-Stand (main.js + styles.css sha1-gleich)");
}

/** Öffnet den Hub in der rechten Sidebar und wartet, bis er gezeichnet ist. */
async function openHub(cdp: Cdp): Promise<void> {
  // Warten, bis der View-Typ registriert IST, bevor setViewState läuft. Direkt nach
  // enablePlugin (Gegenprobe, --reload) ist onload noch nicht durch; setViewState auf
  // einen unbekannten Typ scheitert dann still und der Lauf bricht mit "Hub öffnete
  // sich nicht" ab — ein Treiber-Mangel, der wie ein Plugin-Fehler aussieht.
  // (Aufgedeckt von der Gegenprobe am 2026-08-16.)
  const registered = await pollUntil<boolean>(
    cdp,
    `return Boolean(app.viewRegistry.getViewCreatorByType(${JSON.stringify(HUB_VIEW)}));`,
    15_000,
    500,
  );
  if (!registered) {
    throw new Vorbedingung(
      `View-Typ "${HUB_VIEW}" ist nicht registriert — Plugin geladen, aber onload nicht durch?`,
    );
  }
  // Erst abräumen, dann EIN neues Blatt. Zwei Gründe, beide 2026-08-16 gemessen:
  // (a) nach disablePlugin bleiben die Blatt-Hüllen zurück, sind aber vom Workspace
  //     abgetrennt — getRightLeaf(false) greift eine davon, setViewState läuft ohne
  //     Fehler durch und rendert ins Nichts (dieselbe Falle wie bei openFile, siehe
  //     tools/obsidian-cdp/cdp.ts § openExisting);
  // (b) setViewState IN einer Poll-Schleife erzeugt pro Runde ein weiteres Blatt —
  //     der Lauf hinterließ so 16 verwaiste Hub-Blätter.
  await cdp.evaluate(`
    app.workspace.detachLeavesOfType(${JSON.stringify(HUB_VIEW)});
    await new Promise((r) => setTimeout(r, 300));
    const leaf = app.workspace.getRightLeaf(true);
    await leaf.setViewState({ type: ${JSON.stringify(HUB_VIEW)}, active: true });
    app.workspace.revealLeaf(leaf);
    return true;
  `);
  const ready = await pollUntil<boolean>(
    cdp,
    "return Boolean(document.querySelector('.nv-tabs'));",
    20_000,
    500,
  );
  if (!ready) throw new Vorbedingung("Hub-Pane öffnete sich nicht (.nv-tabs nie erschienen).");
}

/** Wechselt auf einen Hub-Tab, indem der Knopf mit dem Label geklickt wird. */
async function selectTab(cdp: Cdp, label: string): Promise<boolean> {
  return cdp.evaluate<boolean>(`
    const btn = [...document.querySelectorAll('.nv-tabs .nv-tab')]
      .find((b) => b.textContent.trim() === ${JSON.stringify(label)});
    if (!btn) return false;
    btn.click();
    await new Promise((r) => setTimeout(r, 700));
    return true;
  `);
}

// --- R2-1: Tab-Leiste läuft nicht aus dem Panel ------------------------------

/**
 * Misst den **Effekt** (kein Tab ragt über die Panel-Kante), nicht die Ursache
 * (`flex-wrap`-Wert). Der Defekt bestand darin, dass UPLINK unerreichbar war — genau das
 * wird geprüft, und zwar bei künstlich verschmälertem Panel, weil er nur dort auftrat.
 */
async function checkTabWrap(cdp: Cdp): Promise<void> {
  const result = await cdp.evaluate<
    { ok: boolean; overflow: number; clipped: string[]; rows: number; width: number; n: number } | null
  >(`
    const tabs = document.querySelector('.nv-tabs');
    if (!tabs) return null;
    if (tabs.querySelectorAll('.nv-tab').length === 0) return null;
    // Die Sidebar ueber Obsidians eigene API verschmaelern, nicht ueber style.width:
    // das Blatt bekommt seine Breite vom Split, ein Inline-Stil darauf verpufft
    // (gemessen 2026-08-16 — der Pruefpunkt war deshalb blind).
    const split = app.workspace.rightSplit;
    const sizeBefore = split.getSize ? split.getSize() : null;
    if (split.setSize) split.setSize(240);
    await new Promise((r) => setTimeout(r, 500));

    const t = document.querySelector('.nv-tabs');
    const buttons = [...t.querySelectorAll('.nv-tab')];
    const box = t.getBoundingClientRect();
    let overflow = 0;
    const clipped = [];
    const tops = new Set();
    for (const b of buttons) {
      const r = b.getBoundingClientRect();
      tops.add(Math.round(r.top));
      if (r.right > box.right + 1) overflow += 1;
      // Zweite Defektform: mit min-width:0 laufen die Tabs nicht ueber, sie SCHRUMPFEN
      // und schneiden ihr Label ab. Fuer den Spieler ist beides derselbe Schaden —
      // der Tab ist nicht lesbar. Also beides messen.
      // Gemessen wird das Element, das TATSAECHLICH clippt: seit der Umbruch-Norm haengt
      // overflow:hidden am Label-Span, nicht am Button. Am Button gemessen waeren
      // scrollWidth und clientWidth danach immer gleich — der Pruefpunkt waere blind
      // fuer genau den Defekt, den die Ellipse erzeugt. Fallback auf den Button, damit
      // die Messung auch ohne Span (aeltere Fassung) noch etwas misst.
      const m = b.querySelector('.nv-tab-label') || b;
      if (m.scrollWidth > m.clientWidth + 1) clipped.push(b.textContent.trim());
    }
    if (split.setSize && sizeBefore) split.setSize(sizeBefore);
    await new Promise((r) => setTimeout(r, 300));
    return {
      ok: overflow === 0 && clipped.length === 0,
      overflow, clipped, rows: tops.size, width: Math.round(box.width), n: buttons.length,
    };
  `);
  if (!result) {
    throw new Vorbedingung("Tab-Leiste nicht gefunden — Hub nicht offen?");
  }
  const problems = [
    result.overflow > 0 ? `${result.overflow} über der Kante` : "",
    result.clipped.length > 0 ? `abgeschnitten: ${result.clipped.join(", ")}` : "",
  ].filter(Boolean).join("; ");
  record(
    "R2-1 alle Tabs lesbar bei schmaler Sidebar",
    result.ok,
    result.ok
      ? `${result.n} Tabs bei 240px vollständig sichtbar, Leiste nutzt ${result.rows} Zeile(n)`
      : `${problems} (Leistenbreite ${result.width}px, ${result.rows} Zeile(n))`,
  );
}

// --- R2-2: Gruppen klappen, Zähler bleibt ------------------------------------

async function checkCollapse(cdp: Cdp): Promise<void> {
  const before = await cdp.evaluate<{ cards: number; label: string; count: string } | null>(`
    const group = document.querySelector('.nv-archive-group');
    if (!group) return null;
    return {
      cards: group.querySelectorAll('.nv-card').length,
      label: (group.querySelector('.nv-archive-label-text') || {}).textContent || '',
      count: (group.querySelector('.nv-archive-count') || {}).textContent || '',
    };
  `);
  if (!before || before.cards === 0) {
    throw new Vorbedingung("keine Archiv-Gruppe mit Karten gefunden");
  }
  const after = await cdp.evaluate<{ cards: number; count: string; expanded: string } | null>(`
    const group = document.querySelector('.nv-archive-group');
    group.querySelector('.nv-archive-label').click();
    await new Promise((r) => setTimeout(r, 700));
    const g2 = document.querySelector('.nv-archive-group');
    return {
      cards: g2.querySelectorAll('.nv-card').length,
      count: (g2.querySelector('.nv-archive-count') || {}).textContent || '',
      expanded: g2.querySelector('.nv-archive-label').getAttribute('aria-expanded') || '',
    };
  `);
  const collapsed = after !== null && after.cards === 0;
  const countKept = after !== null && after.count.trim() === before.count.trim() && after.count.trim() !== "";
  record(
    "R2-2 Gruppe klappt zu",
    collapsed,
    collapsed
      ? `"${before.label.trim()}": ${before.cards} Karten → 0, aria-expanded=${after?.expanded}`
      : `Karten blieben sichtbar (${after?.cards ?? "?"})`,
  );
  record(
    "R2-2 Zähler bleibt eingeklappt sichtbar",
    countKept,
    countKept
      ? `Zähler "${after?.count.trim()}" steht weiterhin im Kopf`
      : `Zähler verschwand oder änderte sich: "${before.count.trim()}" → "${after?.count.trim() ?? "?"}"`,
  );
  // Persistenz: der Zustand muss in den Settings stehen, nicht nur im DOM.
  const persisted = await cdp.evaluate<boolean>(`
    const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
    return Object.entries(p.settings.uiCollapsed || {}).some(([k, v]) => k.startsWith('archive:') && v === true);
  `);
  record(
    "R2-2 Klappzustand ist persistiert",
    persisted,
    persisted
      ? "settings.uiCollapsed trägt einen archive:*-Eintrag"
      : "settings.uiCollapsed hat keinen archive:*-Eintrag — Zustand überlebt den Neustart nicht",
  );
  // Wieder aufklappen, damit die folgenden Punkte Karten vorfinden.
  await cdp.evaluate(`
    const g = document.querySelector('.nv-archive-group');
    if (g.querySelectorAll('.nv-card').length === 0) g.querySelector('.nv-archive-label').click();
    await new Promise((r) => setTimeout(r, 600));
    return true;
  `);
}

// --- R2-5: Karten richten sich einheitlich aus -------------------------------

/**
 * Der Defekt: offene Karten sind `<button>`, gesperrte `<div>`; Obsidian zentriert die
 * Flex-Items seiner Buttons, also saß das LVL-Abzeichen der einen Sorte mittig und das
 * der anderen links. Gemessen wird die **Position** des Abzeichens relativ zur Karte —
 * ein Vergleich der CSS-Regel würde den Defekt gerade nicht sehen.
 */
async function checkCardAlignment(cdp: Cdp): Promise<void> {
  const result = await cdp.evaluate<{ open: number; locked: number; kinds: string } | null>(`
    const cards = [...document.querySelectorAll('.nv-card')];
    const offsetOf = (card) => {
      const badge = card.querySelector('.nv-card-badge') || card.querySelector('.nv-card-title');
      if (!badge) return null;
      return Math.round(badge.getBoundingClientRect().left - card.getBoundingClientRect().left);
    };
    const open = cards.find((c) => !c.classList.contains('is-locked'));
    const locked = cards.find((c) => c.classList.contains('is-locked'));
    if (!open || !locked) return null;
    return {
      open: offsetOf(open),
      locked: offsetOf(locked),
      kinds: open.tagName + '/' + locked.tagName,
    };
  `);
  if (!result || result.open === null || result.locked === null) {
    unmeasured("R2-5 Karten richten sich einheitlich aus", "keine offene UND gesperrte Karte gleichzeitig sichtbar");
    return;
  }
  const equal = Math.abs(result.open - result.locked) <= 1;
  record(
    "R2-5 Karten richten sich einheitlich aus",
    equal,
    equal
      ? `Abzeichen beider Sorten (${result.kinds}) beginnt bei ${result.open}px`
      : `Abzeichen versetzt: offen ${result.open}px vs. gesperrt ${result.locked}px (${result.kinds})`,
  );
}

// --- R2-3 / R2-4: der Reader -------------------------------------------------

async function checkReader(cdp: Cdp): Promise<void> {
  // Im Kaltstart einer frischen Instanz braucht das Modal laenger als eine feste Wartezeit
  // (Task „R2-3 und R4-3 rot vor dem Umbau": der erste Lauf rot, der zweite gruen ohne
  // Codeaenderung). Deshalb abwarten statt einmal pruefen.
  const clicked = await cdp.evaluate<boolean>(`
    const card = [...document.querySelectorAll('.nv-card')].find((c) => !c.classList.contains('is-locked'));
    if (!card) return false;
    card.click();
    return true;
  `);
  const opened = clicked && (await pollUntil<boolean>(cdp, "return document.querySelector('.nv-lore-modal') ? true : null;", 15_000, 250)) === true;
  if (!opened) {
    throw new Vorbedingung("Reader ließ sich nicht öffnen");
  }

  // R2-3: Effekt messen — die tatsächlich gemalte Farbe, nicht die gesetzte Klasse.
  // Die Klasse war im Defektfall längst da; was fehlte, war die Regel dahinter.
  // Gemessen wird der **Rahmen** des Modals und die Farbe des gerenderten Markdown —
  // NICHT die Titelfarbe. Der Titel bezieht sein Grün aus `.nv-lore-title`, einer Regel,
  // die es schon vor dem Fix gab: der Prüfpunkt war damit im Defektfall grün (Gegenprobe
  // 2026-08-16). Kaputt war, dass Rahmen und Fließtext dem Theme folgten.
  const colors = await cdp.evaluate<
    { scheme: string; modalBg: string; paraColor: string | null; paneBg: string } | null
  >(`
    const modal = document.querySelector('.nv-lore-modal');
    if (!modal) return null;
    const body = modal.querySelector('.nv-lore-body');
    if (!body) return null;
    const para = body.querySelector('p, li, h1, h2');
    // Referenzwert aus dem Hub daneben: dieselbe Palette, unabhaengig gemessen.
    const pane = document.querySelector('.nv-root');
    return {
      scheme: modal.classList.contains('nv-crt') ? 'crt' : 'native',
      modalBg: getComputedStyle(modal).backgroundColor,
      paraColor: para ? getComputedStyle(para).color : null,
      paneBg: pane ? getComputedStyle(pane).backgroundColor : '',
    };
  `);
  if (!colors) {
    throw new Vorbedingung("Reader-Körper nicht gefunden");
  } else if (colors.scheme !== "crt") {
    skipped("R2-3 Reader trägt denselben Grund wie der Hub", `natives Schema aktiv (${colors.scheme}) — Punkt gilt nur für CRT`);
  } else {
    // Der Reader muss denselben Grund tragen wie der Hub dahinter — genau dieser
    // Unterschied war auf dem Smoke-Screenshot vom 2026-08-15 zu sehen.
    const ok = colors.modalBg === colors.paneBg;
    record(
      "R2-3 Reader trägt denselben Grund wie der Hub",
      ok,
      ok
        ? `Modal und Pane beide ${colors.modalBg}, Fließtext ${colors.paraColor ?? "—"}`
        : `Modal ${colors.modalBg}, Hub-Pane ${colors.paneBg} — der Reader folgt dem Theme statt dem Schema`,
    );
  }

  // R2-4: Der ASCII-Rahmen darf nicht umbrechen. Gemessen wird, dass der Block
  // horizontal scrollen KANN und dass sein Umbruchverhalten `pre` ist — beides
  // zusammen, weil ein schmaler Block ohne Überlauf sonst falsch grün würde.
  // Gemessen wird der Bruch selbst: wie viele Zeilen der Block **textlich** hat gegen
  // die, die er **gerendert** belegt. Ein umgebrochener ASCII-Rahmen braucht mehr Zeilen
  // als er Zeilenumbrüche enthält — das ist der Schaden, den Johannes gesehen hat.
  // `white-space` allein taugt nicht: der Wert stand auch im Defektfall auf `pre`
  // (Gegenprobe 2026-08-16), gebrochen hat es am `code` darin.
  const ascii = await cdp.evaluate<
    { found: boolean; textLines: number; renderedLines: number; copyHidden: boolean } | null
  >(`
    const modal = document.querySelector('.nv-lore-modal');
    const pre = modal && modal.querySelector('.nv-lore-body pre');
    if (!pre) return { found: false, textLines: 0, renderedLines: 0, copyHidden: false };
    const copy = modal.querySelector('.copy-code-button');
    // Gerenderte Zeilen = Zeilenboxen des Textes (Range-Rects nach Oberkante gruppiert),
    // NICHT scrollHeight/lineHeight: die Scrollhöhe enthält die horizontale Scrollleiste —
    // also genau den Beweis, dass der Block scrollt statt umzubrechen — und meldete im
    // Staging-Vault 13 Zeilen für 11 (gemessen 2026-09-03: 11 Zeilenboxen, 248 px bei
    // 19,5 px Zeilenhöhe, Scrollleiste ~33 px). Ein umgebrochener Rahmen hat dagegen
    // wirklich mehr Zeilenboxen als Zeilenumbrüche.
    const text = pre.textContent.replace(/\\n$/, '');
    const range = document.createRange();
    range.selectNodeContents(pre.querySelector('code') || pre);
    const tops = new Set([...range.getClientRects()].map((r) => Math.round(r.top)));
    return {
      found: true,
      textLines: text.split('\\n').length,
      renderedLines: tops.size,
      copyHidden: !copy || getComputedStyle(copy).display === 'none',
    };
  `);
  if (!ascii || !ascii.found) {
    skipped("R2-4 ASCII-Rahmen brechen nicht um", "dieses Artefakt enthält keinen Code-Block");
    skipped("R2-4 Kopier-Knopf ist ausgeblendet", "dieses Artefakt enthält keinen Code-Block");
  } else {
    const ok = ascii.renderedLines === ascii.textLines;
    record(
      "R2-4 ASCII-Rahmen brechen nicht um",
      ok,
      ok
        ? `${ascii.textLines} Textzeilen belegen ${ascii.renderedLines} gerenderte Zeilen`
        : `${ascii.textLines} Textzeilen belegen ${ascii.renderedLines} Zeilen — der Rahmen bricht auseinander`,
    );
    record(
      "R2-4 Kopier-Knopf ist ausgeblendet",
      ascii.copyHidden,
      ascii.copyHidden ? "kein sichtbarer copy-code-button im Reader" : "Kopier-Knopf liegt über dem Rahmen",
    );
  }

  // Beide Formen des Schliessen-Knopfs (1.12.4 `.modal-close-button`, 1.14.4 `.modal-header-button`); ohne offenes Modal ein No-op. Offen ist hier nur das Lore-Modal (`.nv-lore-modal`).
  await schliesseDialog(cdp, { escapeRueckfall: false });
  await new Promise((r) => setTimeout(r, 400));
}


// --- R4: Wertungs-Anzeige (ParTier) — nur im Staging-Vault ------------------------

const STAGING_VAULT = "neurovim-obsidian";
/** Mission mit gemessenem Par (20, Kern 0.2.8) und gespieltem Bestwert (20 → Gold) im Fixture. */
const PAR_MISSION = "KATA-12";
/** Mission ohne Bestwert im Fixture (seit Kern 0.2.8 hat jede Mission ein Par) — darf keinen Chip tragen. */
const NO_PAR_MISSION = "M-01";

/**
 * `--setup`: Staging-Vault aus dem getrackten Fixture bauen und den Spielstand seeden.
 * `buildVault` entfernt `data.json` absichtlich (Auslieferungszustand); der Seed kommt
 * danach aus `scripts/smoke-fixture/plugin-data.json`, damit der Vault einen Bestwert auf einer
 * Par-Mission trägt — im Arbeits-Vault gibt es den nicht, und dessen `data.json` ist der
 * echte Spielstand, an dem nichts präpariert wird.
 */
function setupStagingVault(): void {
  const vaultDir = stagingVaultDir(STAGING_VAULT);
  const log = buildVault({
    repoRoot: process.cwd(),
    vaultDir,
    fixtureDir: join(process.cwd(), "docs/images/fixture"),
    pluginId: PLUGIN_ID,
  });
  log.forEach((l) => console.log(`   ${l}`));
  const seed = join(process.cwd(), "scripts/smoke-fixture/plugin-data.json");
  writeFileSync(join(vaultDir, ".obsidian", "plugins", PLUGIN_ID, "data.json"), readFileSync(seed));
  console.log(`   Spielstand geseedet aus scripts/smoke-fixture/plugin-data.json (${PAR_MISSION} gespielt)`);
  // Den Vault oeffnet die Zweitinstanz: Eintrag in `$UD/obsidian.json`, dann starten (Kopf dieser
  // Datei). Ein `obsidian://`-Link ginge an die reguelaere Instanz.
  console.log(`\n✅ Vault gebaut: ${vaultDir}\n   Dann Zweitinstanz starten und: npm run smoke:gui -- --port <port>`);
}

/**
 * Die Tier-Anzeige aus `073f4db` ist durch Unit-Tests gedeckt, aber keiner sieht, wie sie
 * SITZT. Zwei Risiken, beide nur am Code belegt: die Missionszeile ist ein Grid mit drei
 * Spalten, der Chip hängt in der dritten Zelle — ob er dort bleibt oder eine Zeile
 * aufmacht, entscheidet das Rendering; und das Result-Modal zeigt das Badge nur nach einem
 * echten Lauf mit Tastenanschlägen (0 Anschläge → UNVERIFIED → kein Urteil).
 *
 * Läuft nur im Staging-Vault: dort liegt der geseedete Bestwert. Im Arbeits-Vault wäre
 * „kein Chip" korrekt und der Punkt bestätigte sich selbst.
 */
async function checkMasteryTier(cdp: Cdp, vault: string | undefined): Promise<void> {
  if (vault !== STAGING_VAULT) {
    for (const n of GRUPPEN.wertung) skipped(n, `läuft nur im Staging-Vault "${STAGING_VAULT}" (--setup, dann --vault ${STAGING_VAULT})`);
    return;
  }
  if (!(await selectTab(cdp, "MISSIONS"))) {
    throw new Vorbedingung("MISSIONS-Tab nicht gefunden");
  }

  // --- R4-1: Chip nur dort, wo ein Bestwert gespielt ist (Par haben seit 0.2.8 alle) ---------------------
  const rows = await cdp.evaluate<{
    par: { found: boolean; chip: string | null; height: number; chipTop: number; xpTop: number; chipMitte: number; xpMitte: number; chipH: number; xpH: number; metaRight: number; chipRight: number } | null;
    noPar: { found: boolean; chip: string | null; height: number } | null;
  }>(`
    const row = (id) => [...document.querySelectorAll('.nv-mission')]
      .find((r) => r.querySelector('.nv-mission-id')?.textContent.trim() === id);
    const measure = (r) => {
      if (!r) return null;
      const chip = r.querySelector('.nv-mission-tier');
      const xp = r.querySelector('.nv-mission-xp');
      const meta = r.querySelector('.nv-mission-meta');
      const b = (e) => e ? e.getBoundingClientRect() : { top: 0, right: 0, height: 0 };
      const mitte = (e) => { const x = b(e); return x.top + x.height / 2; };
      return {
        found: true,
        chip: chip ? chip.className : null,
        height: r.getBoundingClientRect().height,
        chipTop: b(chip).top, xpTop: b(xp).top, chipMitte: mitte(chip), xpMitte: mitte(xp), chipH: b(chip).height, xpH: b(xp).height, metaRight: b(meta).right, chipRight: b(chip).right,
      };
    };
    return { par: measure(row(${JSON.stringify(PAR_MISSION)})), noPar: measure(row(${JSON.stringify(NO_PAR_MISSION)})) };
  `);
  if (!rows.par || !rows.noPar) {
    throw new Vorbedingung(`Missionszeilen nicht gefunden (${PAR_MISSION}: ${Boolean(rows.par)}, ${NO_PAR_MISSION}: ${Boolean(rows.noPar)})`);
  }
  const chipOk = rows.par.chip !== null && rows.par.chip.includes("nv-tier-gold") && rows.noPar.chip === null;
  record(
    "R4-1 Chip nur bei gespielter Mission mit Bestwert",
    chipOk,
    chipOk
      ? `${PAR_MISSION} trägt nv-tier-gold, ${NO_PAR_MISSION} trägt keinen Chip`
      : `${PAR_MISSION}: ${rows.par.chip ?? "kein Chip"} · ${NO_PAR_MISSION}: ${rows.noPar.chip ?? "kein Chip"}`,
  );

  // --- R4-2: der Chip bleibt in seiner Zelle — gemessen an Höhe und Zeile ----------
  // Ein umgebrochenes Grid-Kind stünde eine Zeile tiefer als das XP-Feld und machte die
  // Zeile höher als eine ohne Chip. Beides wird gemessen, nicht die Klasse.
  // Gleiche Zeile heisst: die Mitten liegen naeher beieinander als die kleinere der beiden Hoehen. Die Oberkanten zu vergleichen war zu
  // streng (Chip und XP-Feld haben verschiedene Schriftgroessen, ihre Oberkanten liegen auch in einer Zeile bis ~3 px auseinander,
  // Task „GUI-Smoke R4-2 rot“); ein umgebrochener Chip steht eine ganze Zeile tiefer, die Mitten weichen dann um mehr als eine Hoehe ab.
  const sameLine = Math.abs(rows.par.chipMitte - rows.par.xpMitte) < Math.min(rows.par.chipH, rows.par.xpH);
  const notTaller = rows.par.height <= rows.noPar.height + 1;
  const inCell = rows.par.chipRight <= rows.par.metaRight + 1;
  const gridOk = rows.par.chip !== null && sameLine && notTaller && inCell;
  record(
    "R4-2 Chip bricht die Missionszeile nicht um",
    gridOk,
    `Zeile mit Chip ${Math.round(rows.par.height)}px, ohne ${Math.round(rows.noPar.height)}px; `
      + `Chip/XP-Mitte Δ${Math.round(Math.abs(rows.par.chipMitte - rows.par.xpMitte))}px (Oberkante Δ${Math.round(Math.abs(rows.par.chipTop - rows.par.xpTop))}px, Hoehen ${Math.round(rows.par.chipH)}/${Math.round(rows.par.xpH)}px)`
      + (inCell ? "" : "; Chip ragt aus der Meta-Zelle"),
  );

  // --- R4-4: die Tier-Farben sind in beiden Schemata und beiden Themes lesbar ------
  // Gold/Silber/Bronze sind feste Hex-Werte (kein Theme-Token heißt Gold). Ob Silber auf
  // hellem Grund noch lesbar ist, hatte niemand gesehen — hier wird es gerechnet: WCAG-
  // Kontrast der drei Variablen gegen den tatsächlich gemalten Hintergrund der
  // Missionszeile, in allen vier Kombinationen aus Farbschema (crt/native) und Obsidian-
  // Theme (dunkel/hell). Schwelle 3:1 (grafische UI-Elemente). Gemessen wird der
  // gerenderte Wert, nicht das Stylesheet; Theme und Schema werden danach zurückgestellt.
  // Vorwert zusaetzlich als window-Global sichern (nicht nur hier im Node-Closure): ein
  // SIGINT mitten in der Theme/Schema-Schleife trifft main()s Signal-Handler, der diese
  // lokale `before`-Variable nicht sieht — ohne das Global bliebe ein abgebrochener Lauf im
  // FALSCHEN Theme/Schema stehen, sichtbar fuer die ganze Obsidian-Instanz.
  const before = await cdp.evaluate<{ theme: string; scheme: string }>(`
    const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
    const b = { theme: app.vault.getConfig('theme') || 'obsidian', scheme: p.settings.colorScheme };
    window.__nvSmokeThemeBefore = b;
    return b;
  `);
  const combos: string[] = [];
  let worst = Infinity;
  try {
    for (const theme of ["obsidian", "moonstone"] as const) {
      await setAppConfig(cdp, "theme", theme);
      for (const scheme of ["crt", "native"] as const) {
        await setPluginSetting(cdp, PLUGIN_ID, "colorScheme", scheme);
        // Der Hub rendert im 500-ms-Takt, der Renderer drosselt Timer auf 1 Hz.
        const ok = await pollUntil<boolean>(
          cdp,
          `return Boolean(document.querySelector('.nv-root.nv-${scheme} .nv-mission'));`,
          5_000,
          250,
        );
        if (!ok) { combos.push(`${theme}/${scheme}: Hub nicht im Schema gerendert`); worst = 0; continue; }
        const r = await cdp.evaluate<Record<string, number>>(`
          const row = document.querySelector('.nv-root .nv-mission');
          const toRgb = (c) => { const m = c.match(/[\\d.]+/g) || []; return m.slice(0, 3).map(Number); };
          const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
          const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
          // gemalter Hintergrund: erster Vorfahr mit deckender Farbe, sonst body
          let el = row, bg = null;
          while (el && !bg) { const c = getComputedStyle(el).backgroundColor; if (c && !/rgba\\(.*, 0\\)$/.test(c) && c !== 'transparent') bg = toRgb(c); el = el.parentElement; }
          if (!bg) bg = toRgb(getComputedStyle(document.body).backgroundColor);
          const cs = getComputedStyle(row);
          const out = {};
          for (const t of ['gold', 'silver', 'bronze']) {
            const probe = document.createElement('span'); probe.style.color = cs.getPropertyValue('--nv-tier-' + t).trim();
            row.appendChild(probe); out[t] = Math.round(contrast(toRgb(getComputedStyle(probe).color), bg) * 10) / 10; probe.remove();
          }
          return out;
        `);
        const minHere = Math.min(r.gold!, r.silver!, r.bronze!);
        worst = Math.min(worst, minHere);
        combos.push(`${theme === "moonstone" ? "hell" : "dunkel"}/${scheme}: Au ${r.gold} · Ag ${r.silver} · Cu ${r.bronze}`);
      }
    }
  } finally {
    await setPluginSetting(cdp, PLUGIN_ID, "colorScheme", before.scheme).catch(() => undefined);
    await setAppConfig(cdp, "theme", before.theme).catch(() => undefined);
    await cdp.evaluate(`delete window.__nvSmokeThemeBefore; return true;`).catch(() => undefined);
  }
  record(
    "R4-4 Tier-Farben lesbar in allen vier Schema/Theme-Kombinationen",
    worst >= 3,
    `${combos.join(" | ")} — schwächster Kontrast ${worst}:1${worst >= 3 ? "" : " (unter 3:1)"}`,
  );

  // --- R4-3: das Result-Modal trägt Badge und Par nach einem echten Lauf ------------
  // Ein echter Lauf, weil das Badge an `unverified` hängt: die Tastenanschläge kommen als
  // Keydown im Capture-Pfad an (so zählt das Plugin), der Text als Datei-Schreibvorgang,
  // denn `submit()` liest die Notiz aus dem Vault, nicht aus dem Editor.
  const KEYS = 18; // < par 20 → Gold
  let gemmaStub: Awaited<ReturnType<typeof startLlmStub>> | null = null;
  try {
    // Kein Result-Modal darf vor dem Lauf offen sein — sonst misst der Prüfpunkt ein
    // liegen gebliebenes Modal (mit Badge) statt des neuen. Gemessen 2026-09-03: die
    // Gegenprobe (Par entfernt) blieb GRÜN, weil das Modal des vorigen Laufs noch stand.
    const stale = await cdp.evaluate<number>(`
      // Das Result-Modal hat keinen Obsidian-Schließknopf; sein Ausgang ist der eigene
      // Knopf „ZURÜCK ZUM NEXUS" (.nv-btn-nexus). Ein Klick schließt EIN Modal — daher die
      // Schleife, gemessen 2026-09-03 an drei liegen gebliebenen Modalen.
      for (let i = 0; i < 10 && document.querySelector('.nv-result-modal'); i++) {
        const b = document.querySelector('.nv-result-modal .nv-btn-nexus');
        if (b) b.click(); else document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
        await new Promise((r) => setTimeout(r, 250));
      }
      return document.querySelectorAll('.nv-result-modal').length;
    `);
    if (stale > 0) {
      throw new Vorbedingung(`${stale} Result-Modal(e) ließen sich vor dem Lauf nicht schließen`);
    }
    // R7c: ein Fake-Endpunkt antwortet gemma-förmig (Denken OHNE Öffner im `content`, dann `<channel|>`, dann die
    // Antwort). Er muss VOR dem Abschluss stehen, denn das Result-Modal bekommt den Debrief-Knopf beim Öffnen.
    gemmaStub = await startLlmStub({ models: [GEMMA_MODELL], standard: { stuecke: GEMMA_STUECKE } });
    await cdp.evaluate(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      window.__nvGemmaVorher = { eps: JSON.parse(JSON.stringify(p.settings.llmEndpoints)), traces: p.settings.recordTraces };
      p.settings.llmEndpoints = [{ url: ${JSON.stringify(gemmaStub.url)}, model: ${JSON.stringify(GEMMA_MODELL)} }];
      p.settings.recordTraces = true;
      p.llm.invalidate();
      return true;
    `);
    await cdp.evaluate(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      await p.beginMission(${JSON.stringify(PAR_MISSION)});
      return true;
    `);
    // Editor abwarten statt 800 ms zu raten — im Kaltstart kommt er spaeter (siehe R2-3).
    const started = await pollUntil<boolean>(
      cdp,
      `const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
       return p.session.state === 'active' && Boolean(p.missionEditorView()) ? true : null;`,
      15_000,
      250,
    );
    if (started !== true) {
      throw new Vorbedingung("Mission startete nicht (kein aktiver Editor)");
    }
    const typed = await cdp.evaluate<number>(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      const cm = p.missionEditorView();
      for (let i = 0; i < ${KEYS}; i++) {
        cm.contentDOM.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }));
      }
      return p.session.metrics.getResult(0).keystrokes;
    `);
    await cdp.evaluate(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      const doc = await p.content.getMission(${JSON.stringify(PAR_MISSION)});
      const f = app.vault.getAbstractFileByPath(p.session.notePath);
      await app.vault.modify(f, doc.solution);
      await new Promise((r) => setTimeout(r, 300));
      await p.handleSubmit();
      return true;
    `);
    const modal = await pollUntil<{ tier: string | null; text: string } | null>(
      cdp,
      `const m = document.querySelector('.nv-result-modal'); if (!m) return null;
       const t = m.querySelector('.nv-result-tier');
       return { tier: t ? t.className : null, text: t ? t.textContent.trim() : '' };`,
      20_000,
      200,
    );
    const modalOk = Boolean(modal) && modal!.tier !== null && modal!.tier.includes("nv-tier-gold") && modal!.text.includes("PAR 20");
    record(
      "R4-3 Result-Modal trägt Badge und Par",
      modalOk,
      !modal ? `kein Result-Modal (gezählte Anschläge: ${typed})`
        : modalOk ? `"${modal.text}" nach ${typed} gezählten Anschlägen`
        : `Badge ${modal.tier ?? "fehlt"}, Text "${modal.text}", Anschläge ${typed}`,
    );

    // --- R7c: gemma-förmige Antwort über den echten Weg (Knopf → Plugin → Adapter → Modal) ---------
    // Der Kit-Client liefert das Denken zuerst als Antwort-Token und nimmt es mit `onContentReset` zurück, sobald
    // `<channel|>` kommt. Bleibt der Reset zwischen Adapter und Modal hängen, steht das Denken bis zum Ende im Text.
    if (modal) {
      const rest = await cdp.evaluate<{ text: string; geklickt: boolean }>(`
        const b = document.querySelector('.nv-result-modal .nv-btn-debrief');
        if (b) b.click();
        const t0 = Date.now();
        while (Date.now() - t0 < 15000) {
          await new Promise((r) => setTimeout(r, 200));
          const s = document.querySelector('.nv-result-modal .nv-debrief-stream');
          const txt = s ? s.textContent : '';
          if (b && txt.includes(${JSON.stringify(GEMMA_ANTWORT)}) && !txt.includes('analysiert')) { await new Promise((r) => setTimeout(r, 500)); break; }
        }
        const s = document.querySelector('.nv-result-modal .nv-debrief-stream');
        return { text: s ? s.textContent.trim() : '', geklickt: Boolean(b) };`);
      const sauberG = rest.geklickt && rest.text === GEMMA_ANTWORT;
      record(
        "R7c Gemma-förmige Antwort: Debrief zeigt nur die Antwort, das Denken ist weg",
        sauberG,
        !rest.geklickt ? "kein Debrief-Knopf im Result-Modal (llmConfigured/recordTraces?)"
          : sauberG ? `Anzeige "${rest.text}" nach Stub mit ${GEMMA_STUECKE.length} Häppchen (Denken, <channel|>, Antwort)`
          : `Anzeige weicht ab: ${JSON.stringify(rest.text.slice(0, 160))}`,
      );
    } else {
      unmeasured("R7c Gemma-förmige Antwort: Debrief zeigt nur die Antwort, das Denken ist weg", "kein Result-Modal aus R4-3");
    }

    // --- R4-5: Aktionsleiste bleibt bei langem Debrief-Text erreichbar ---------------
    // Wirt-Eigenschaft aus der UI-Adoption-Task "stream-area" (kein Kit-Modul liefert sie):
    // der Debrief-Bereich streamt unbegrenzt langen Text VOR der Aktionsleiste im DOM
    // (ResultApp in ResultModal.tsx) — ohne eigenen Scroll-Container würde der
    // „ZURÜCK ZUM NEXUS"-Knopf aus dem sichtbaren Modal-Bereich geschoben. Echtes
    // CIPHER-Streaming braucht Netzwerk/LLM (dafür gibt es scripts/debrief-lab.mjs) — hier
    // wird nur die Geometrie geprüft: Text synthetisch einsetzen, Knopf-Bounding-Rect gegen
    // die sichtbare Modal-Fläche vergleichen.
    if (modal) {
      // Gegenprobe gefahren (2026-09-12), zwei Fehlschläge vor dieser Fassung:
      // (1) Ein Vergleich gegen `.nv-result-body` selbst bleibt IMMER grün — der
      //     Flex-Container wächst mit dem Text mit, der Knopf sitzt also immer an dessen
      //     eigenem unteren Rand, ob sichtbar oder nicht.
      // (2) `getBoundingClientRect()` OHNE zu scrollen bleibt bei überlaufendem Inhalt IMMER
      //     rot, selbst mit korrektem `overflow-y: auto` — das Rect misst die Layout-Position
      //     in der (ungescrollten) Flow-Reihenfolge, nicht die durch Clipping sichtbare.
      // Die tragende Messung: den Scroll-Container tatsächlich ans Ende scrollen, DANACH
      // messen, ob der Knopf innerhalb von dessen eigener (geclippter) Fläche liegt — das
      // ist exakt das, was ein Mensch mit einem Scrollbalken auch täte.
      const geo = await cdp.evaluate<{ btnBottom: number; boxBottom: number; scrollable: boolean } | null>(`
        const btn = document.querySelector('.nv-result-modal .nv-btn-nexus');
        const body = document.querySelector('.nv-result-modal .nv-result-body');
        if (!btn || !body) return null;
        // Synthetischer Debrief-Text statt eines echten Streams (der braucht Netzwerk/LLM,
        // dafür gibt es scripts/debrief-lab.mjs) — mit Leerzeichen, sonst bricht 'pre-wrap'
        // nicht um (Gegenprobe 2026-09-12: ein zusammenhaengender String ohne Spatien blaeht
        // die Hoehe kaum auf, weil nichts umbricht).
        let stream = document.querySelector('.nv-result-modal .nv-debrief-stream');
        if (!stream) {
          stream = document.createElement('div');
          stream.className = 'nv-debrief-stream';
          body.insertBefore(stream, body.querySelector('.nv-result-actions'));
        }
        stream.textContent = 'lorem ipsum '.repeat(400);
        await new Promise((r) => setTimeout(r, 50));
        const scrollable = body.scrollHeight > body.clientHeight;
        body.scrollTop = body.scrollHeight;
        await new Promise((r) => setTimeout(r, 50));
        const boxRect = body.getBoundingClientRect();
        const btnRect = btn.getBoundingClientRect();
        return { btnBottom: btnRect.bottom, boxBottom: boxRect.bottom, scrollable };
      `);
      record(
        "R4-5 Aktionsleiste bleibt bei langem Debrief-Text erreichbar",
        Boolean(geo) && geo!.scrollable && geo!.btnBottom <= geo!.boxBottom + 1,
        !geo ? "Result-Modal-Struktur nicht gefunden"
          : !geo.scrollable ? "kein Scroll-Container — Textmenge hat den Body nicht überlaufen lassen"
          : `nach Scroll ans Ende: Knopf-Unterkante ${geo.btnBottom.toFixed(0)} vs. Box-Unterkante ${geo.boxBottom.toFixed(0)}`,
      );
    } else {
      unmeasured("R4-5 Aktionsleiste bleibt bei langem Debrief-Text erreichbar", "kein Result-Modal aus R4-3");
    }
  } finally {
    await cdp.evaluate(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      const v = window.__nvGemmaVorher;
      if (v) { p.settings.llmEndpoints = v.eps; p.settings.recordTraces = v.traces; p.llm.invalidate(); delete window.__nvGemmaVorher; }
      return true;`).catch(() => undefined);
    await gemmaStub?.stop().catch(() => undefined);
    // Modal schließen, einen hängen gebliebenen Lauf beenden, Missionsnotiz zumachen.
    await cdp.evaluate(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      // Das Result-Modal hat keinen Obsidian-Schließknopf; sein Ausgang ist der eigene
      // Knopf „ZURÜCK ZUM NEXUS" (.nv-btn-nexus). Ein Klick schließt EIN Modal — daher die
      // Schleife, gemessen 2026-09-03 an drei liegen gebliebenen Modalen.
      for (let i = 0; i < 10 && document.querySelector('.nv-result-modal'); i++) {
        const b = document.querySelector('.nv-result-modal .nv-btn-nexus');
        if (b) b.click(); else document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
        await new Promise((r) => setTimeout(r, 250));
      }
      if (p.session.activeMissionId) { p.session.end(); p.restoreVim(); p.repaint(); }
      for (const leaf of app.workspace.getLeavesOfType('markdown')) {
        if (leaf.view?.file?.path?.startsWith(p.settings.missionFolder)) leaf.detach();
      }
      return true;
    `).catch(() => undefined);
  }
}


// --- R3: CIPHER-Uplink — die Naht, die `main.ts` selbst nicht bewacht ---------

/**
 * Warum dieser Abschnitt existiert: Seit Slice A (2026-08-18) kommen Prompt-Bau,
 * Chat-Session und Turn-Choreografie aus `@neurovim/core`; hier unten bleibt die
 * **Verdrahtung** — `uplink()` baut `CorePortAdapter` aus `isLlmConfigured(settings)`
 * und der Kit-Verbindung `plugin.llm`. Wäre sie falsch, blieben alle Kern- und
 * Adapter-Tests trotzdem grün: die bekommen ihre Settings vom Test, nicht vom Plugin.
 * `main.ts` hat keine Test-Naht — genau diese Lücke blieb nach der Trace-Rückportierung
 * schon einmal offen.
 *
 * **Der Transport wird gestubbt, nicht das Modell befragt.** Geprüft wird die
 * Verdrahtung, nicht die Antwortqualität — dafür gibt es `scripts/debrief-lab.mjs`.
 * Ein Stub macht den Lauf reproduzierbar und unabhängig davon, ob gerade ein lokaler
 * Endpunkt läuft. Gepatcht wird nur im Speicher; `saveSettings` läuft hier nie, also
 * bleibt `data.json` unberührt.
 */
async function checkCipherUplink(cdp: Cdp): Promise<void> {
  // Erst stubben, DANN den Tab wählen: UPLINK gibt es nur bei konfiguriertem LLM, und der
  // Stub konfiguriert eines. So läuft der Abschnitt auch im Staging-Vault, der keinen
  // Endpunkt kennt (bis 2026-09-03 wurde er dort übersprungen).
  // Transport + Endpunkt-Auflösung durch einen kontrollierten Stub ersetzen. Der Stub
  // streamt ein Stück, wartet, und richtet sich dann danach, ob abgebrochen wurde —
  // damit ist CUT überhaupt erst beobachtbar (ein sofort fertiger Stream wäre vorbei,
  // bevor der Knopf existiert).
  const patched = await cdp.evaluate<boolean>(`
    const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
    if (!p || !p.llm) return false;
    window.__nvSmokeRestore = {
      complete: p.llm.complete,
      resolve: p.llm.resolve,
      invalidate: p.llm.invalidate,
      endpoints: p.settings.llmEndpoints,
    };
    // Konfiguriert-Gate erfüllen, ohne die echten Werte zu speichern.
    p.settings.llmEndpoints = [{ url: 'http://nv-smoke.invalid:1234', apiKey: '', model: 'stub' }];
    // Der Adapter fragt die Verbindung (llm.resolve / llm.complete), nicht Resolver und Client.
    const SRC = {
      kind: 'local', config: { url: 'http://nv-smoke.invalid:1234', apiKey: '', model: 'stub' }, model: 'stub',
      family: null, familySource: 'none', backend: 'unknown', backendSource: 'none', sentModel: 'stub',
    };
    const base = { reasoning: '', timing: { startedAt: 0, endedAt: 0 }, facts: null, deviations: [], source: SRC };
    p.llm.resolve = async () => SRC;
    p.llm.invalidate = () => {};
    // Der Stub haelt den Stream offen, bis der Treiber ihn freigibt (R3-3) oder die
    // Oberflaeche ihn abbricht (R3-1). KEINE Timer-Schleife: Obsidians Renderer drosselt
    // setTimeout auf 1 Hz (gemessen 2026-09-03, 7 Ticks in 6 s bei 100 ms Soll, mit und
    // ohne Fokus) — 40 × 100 ms wurden so zu 40 s, und R3-3 lief rot, obwohl die Antwort
    // spaeter korrekt landete. Ein Treiber-Befund, kein Plugin-Befund.
    p.llm.complete = (req, h) => new Promise((resolve) => {
      const msgs = req && req.messages ? req.messages : [];
      window.__nvSmokeSawModel = msgs.length > 0 && msgs.some((m) => m.role === 'user') ? 'stub' : null;
      const onToken = (h && h.onToken) || (() => {});
      const signal = h && h.signal;
      onToken('Use d');
      const cut = () => resolve({ ok: false, kind: 'aborted', detail: 'stream aborted', partial: 'Use d', ...base });
      const finish = () => {
        onToken('w.');
        resolve({ ok: true, content: 'Use dw.', toolCalls: [], truncated: false, streamed: true, ...base });
      };
      window.__nvSmokeRelease = finish;
      if (signal && signal.aborted) { cut(); return; }
      if (signal) signal.addEventListener('abort', () => { window.__nvSmokeRelease = null; cut(); }, { once: true });
    });
    // Einen etwaigen zuvor gebauten Uplink verwerfen, damit er den Stub sieht.
    p.cipherUplink = null;
    return true;
  `);

  if (!patched) {
    // KEIN skipped(): dass plugin.llm nicht am Plugin hängt, ist
    // genau die Verdrahtungsänderung in main.ts, für die dieser Abschnitt existiert.
    // Als Skip gemeldet würde R3 sich in seinem eigenen Fehlerfall selbst bestätigen.
    throw new Vorbedingung("Verbindung (plugin.llm) nicht am Plugin gefunden");
  }
  // Der Hub rendert im 500-ms-Takt; der Tab braucht einen Tick, um aufzutauchen.
  const tabShown = await pollUntil<boolean>(
    cdp,
    "return [...document.querySelectorAll('.nv-tabs .nv-tab')].some((b) => b.textContent.trim() === 'UPLINK');",
    5_000,
    250,
  );
  if (!tabShown || !(await selectTab(cdp, "UPLINK"))) {
    throw new Vorbedingung("UPLINK-Tab erschien trotz gestubbter Konfiguration nicht");
  }

  try {
    // --- R3-1: CUT behält das Teilergebnis und gibt die Eingabe frei ---------
    await cdp.evaluate(`
      const input = document.querySelector('.nv-uplink-input');
      input.value = 'wie loesche ich ein Wort?';
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      return true;
    `);

    const streaming = await pollUntil<boolean>(
      cdp,
      "return Boolean(document.querySelector('.nv-uplink-cursor')) && Boolean(document.querySelector('.nv-btn-abort'));",
      8_000,
      200,
    );
    if (!streaming) {
      throw new Vorbedingung("Stream startete nicht (kein Cursor / kein CUT-Knopf) — Verdrahtung von uplink() prüfen");
    }

    // Der Adapter muss die Frage als Nachricht an die Verbindung geben. Das Modell am Draht misst N2-1.
    // (Umgeschrieben für Welle 15: vorher ging die Modellwahl durch `cipherClient.stream`.)
    const model = await cdp.evaluate<string | null>("return window.__nvSmokeSawModel ?? null;");
    record(
      "R3-0 Die Frage erreicht die Verbindung",
      model === "stub",
      model === "stub" ? "llm.complete bekam eine user-Nachricht" : "llm.complete bekam keine user-Nachricht",
    );

    await cdp.evaluate(`
      document.querySelector('.nv-btn-abort').click();
      await new Promise((r) => setTimeout(r, 1500));
      return true;
    `);

    const afterCut = await cdp.evaluate<{ text: string; inputEnabled: boolean; busyBtn: boolean }>(`
      const lines = [...document.querySelectorAll('.nv-uplink-line.nv-uplink-assistant .nv-uplink-text')];
      const input = document.querySelector('.nv-uplink-input');
      return {
        text: lines.length ? lines[lines.length - 1].textContent.trim() : '',
        inputEnabled: Boolean(input) && !input.disabled,
        busyBtn: Boolean(document.querySelector('.nv-btn-abort')),
      };
    `);

    // Beides zusammen ist der Prüfpunkt: Wäre CUT wie RST gebaut (Turn enteignet), fiele
    // der gekillte Turn durch seinen Identitätscheck — das Teilergebnis ginge verloren
    // UND `busy` bliebe hängen, die Eingabe also gesperrt.
    const cutOk = afterCut.text.includes("signal cut") && afterCut.inputEnabled && !afterCut.busyBtn;
    record(
      "R3-1 CUT behält das Teilergebnis und gibt die Eingabe frei",
      cutOk,
      cutOk
        ? `"${afterCut.text}", Eingabe wieder frei`
        : `Text=${JSON.stringify(afterCut.text)}, Eingabe frei=${afterCut.inputEnabled}, CUT noch da=${afterCut.busyBtn}`,
    );

    // --- R3-2: RST leert den Kanal ------------------------------------------
    await cdp.evaluate(`
      document.querySelector('.nv-btn-reset').click();
      await new Promise((r) => setTimeout(r, 800));
      return true;
    `);
    const afterReset = await cdp.evaluate<number>(
      "return document.querySelectorAll('.nv-uplink-line').length;",
    );
    record(
      "R3-2 RST leert den Kanal",
      afterReset === 0,
      afterReset === 0 ? "keine Zeilen mehr im Log" : `${afterReset} Zeile(n) blieben stehen`,
    );

    // --- R3-3: ein voller Turn landet als Antwort ----------------------------
    await cdp.evaluate(`
      const input = document.querySelector('.nv-uplink-input');
      input.value = 'zweite Frage';
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      return true;
    `);
    // Erst wenn der Stub den zweiten Turn haelt, darf er ihn beenden — sonst gaebe die
    // Freigabe den ERSTEN (laengst abgebrochenen) Turn frei oder liefe ins Leere.
    const held = await pollUntil<boolean>(
      cdp,
      "return typeof window.__nvSmokeRelease === 'function' && Boolean(document.querySelector('.nv-btn-abort'));",
      8_000,
      200,
    );
    if (held) await cdp.evaluate("window.__nvSmokeRelease(); window.__nvSmokeRelease = null; return true;");
    const answered = held && await pollUntil<boolean>(
      cdp,
      `return [...document.querySelectorAll('.nv-uplink-assistant .nv-uplink-text')]
         .some((e) => e.textContent.includes('Use dw.'));`,
      10_000,
      300,
    );
    const roles = await cdp.evaluate<string[]>(`
      return [...document.querySelectorAll('.nv-uplink-line')].map((l) =>
        l.classList.contains('nv-uplink-user') ? 'user'
        : l.classList.contains('nv-uplink-error') ? 'error' : 'assistant');
    `);
    record(
      "R3-3 ein voller Turn landet als Antwort",
      answered === true && roles.join(",") === "user,assistant",
      !held ? "zweiter Turn startete nicht (kein Stub-Halt / kein CUT-Knopf)"
        : answered === true ? `Zeilen: ${roles.join(", ")}` : "Antwort 'Use dw.' erschien nicht",
    );
  } finally {
    // Stub zurückbauen. Der Kanal bleibt geleert — das ist Sitzungszustand, nichts
    // Persistiertes (ChatSession wird bewusst nicht gespeichert).
    await cdp
      .evaluate(`
        const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
        const r = window.__nvSmokeRestore;
        if (p && r) {
          p.llm.complete = r.complete;
          p.llm.resolve = r.resolve;
          p.llm.invalidate = r.invalidate;
          p.settings.llmEndpoints = r.endpoints;
          p.cipherUplink = null;
          p.cipherSession.reset();
        }
        delete window.__nvSmokeRestore;
        delete window.__nvSmokeSawModel;
        delete window.__nvSmokeRelease;
        return true;
      `)
      .catch(() => undefined);
  }
}

// --- Hauptlauf ---------------------------------------------------------------


// --- R5 Endpunkt-Quelle (Welle 8) -------------------------------------------------------------
// Der LLM Endpoint Manager wird als FAKE-API in den Plugin-Slot gelegt (Form-Pruefung
// `isLlmEndpointManagerApi`), mit einer URL, die die lokale Liste nicht traegt — zwei verschiedene
// Werte im Protokoll sind der Beleg, dass gemessen wurde. Zurueckgesetzt wird im `finally` UND im
// Abbruch-Handler: ein liegen gebliebener Fake wuerde die echte Registrierung eines installierten
// Managers ueberschreiben.
const MGR_URL = "http://127.0.0.1:9313";
const MGR_MODEL = "nv-fake-modell";

const installiereManager = (cdp: Cdp): Promise<unknown> => installFakeManager(cdp, {
  endpunkte: [{ id: "fake1", label: "Fake-Endpunkt", url: MGR_URL, models: [MGR_MODEL], defaultModel: MGR_MODEL, configModel: "keins" }],
});
const entferneManager = (cdp: Cdp): Promise<unknown> => entferneFakeManager(cdp);
const aufloesungNv = (cdp: Cdp): Promise<{ url: string | null; model: string | null }> => cdp.evaluate(`
  const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
  p.llm.invalidate();
  const r = await p.llm.resolve();
  return { url: r.config ? r.config.url : null, model: r.config ? (r.model || null) : null };
`);

/** Misst den Endpunkt-Abschnitt im Einstellungen-Fenster (eigenes CDP-Target ab 1.13). */
// --- Ordner ausblenden (Kit folder-hide) ---------------------------------------

interface HideState { gefunden: boolean; titelAus: boolean; kinderAus: boolean | null }

/** Zustand des Missions-Ordners im Explorer des HAUPTfensters (`rootSplit.doc`). */
async function ordnerZustand(cdp: Cdp): Promise<HideState> {
  return cdp.evaluate<HideState>(`
    const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
    const pfad = p.settings.missionFolder.replace(/\\/+$/, "");
    const doc = app.workspace.rootSplit.doc;
    const titel = doc.querySelector('.nav-folder-title[data-path=' + JSON.stringify(pfad) + ']');
    if (!titel) return { gefunden: false, titelAus: false, kinderAus: null };
    const kinder = titel.nextElementSibling && titel.nextElementSibling.classList.contains("nav-folder-children") ? titel.nextElementSibling : null;
    return {
      gefunden: true,
      titelAus: doc.defaultView.getComputedStyle(titel).display === "none",
      kinderAus: kinder ? doc.defaultView.getComputedStyle(kinder).display === "none" : null,
    };
  `);
}

async function setzeVersteckt(cdp: Cdp, an: boolean): Promise<void> {
  await cdp.evaluate(`
    const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
    p.settings.hideMissionFolder = ${an};
    await p.saveSettings();
    p.applyMissionFolderVisibility(); // der Weg, den der Einstellungs-Tab nach dem Speichern geht
    await new Promise((r) => setTimeout(r, 200));
    return true;
  `);
}

async function checkFolderHide(cdp: Cdp): Promise<void> {
  console.log("\nF · Ordner ausblenden (Kit folder-hide)");
  const vorher = await cdp.evaluate<boolean>(`return app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}].settings.hideMissionFolder;`);
  let popout = false;
  try {
    // Der Explorer muss im Hauptfenster sichtbar sein, sonst gibt es nichts zu messen.
    await cdp.evaluate(`
      if (app.workspace.getLeavesOfType("file-explorer").length === 0) await app.commands.executeCommandById("file-explorer:open");
      const l = app.workspace.getLeavesOfType("file-explorer")[0];
      if (l) app.workspace.revealLeaf(l);
      // Ohne aufgeklappten Ordner gibt es keinen Kinder-Container — dann misst F1 den Inhalt nicht.
      const pfad = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}].settings.missionFolder.replace(/\\/+$/, "");
      const item = l?.view?.fileItems?.[pfad];
      window.__nvSmokeWarZu = item ? item.collapsed === true : null;
      if (item && item.collapsed) await item.setCollapsed(false);
      await new Promise((r) => setTimeout(r, 800));
      return true;`);
    await setzeVersteckt(cdp, false);
    const sichtbar = await pollUntil<HideState>(cdp, `
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      const pfad = p.settings.missionFolder.replace(/\\/+$/, "");
      const t = app.workspace.rootSplit.doc.querySelector('.nav-folder-title[data-path=' + JSON.stringify(pfad) + ']');
      return t ? { gefunden: true } : null;`, 6000, 300);
    if (sichtbar === null) throw new Vorbedingung("Missions-Ordner im Explorer nicht gefunden");

    await setzeVersteckt(cdp, true);
    const an = await ordnerZustand(cdp);
    record("F1 Ausblenden versteckt den Ordner UND seinen Inhalt", an.titelAus && an.kinderAus !== false,
      `Titel ${an.titelAus ? "aus" : "SICHTBAR"}, Kinder ${an.kinderAus === null ? "(kein Container)" : an.kinderAus ? "aus" : "SICHTBAR"}`);
    if (an.kinderAus === null) unmeasured("F1b Inhalt des Ordners ist mitgemessen", "kein Kinder-Container im Explorer (Ordner nicht aufklappbar) — Inhalt nicht gemessen");
    else record("F1b Inhalt des Ordners ist mitgemessen", true, "Kinder-Container vorhanden und ausgeblendet");

    await setzeVersteckt(cdp, false);
    const aus = await ordnerZustand(cdp);
    record("F2 Einblenden macht ihn wieder sichtbar", aus.gefunden && !aus.titelAus && aus.kinderAus !== true,
      `Titel ${aus.titelAus ? "AUS" : "sichtbar"}, Kinder ${aus.kinderAus === true ? "AUS" : "sichtbar"}`);

    // Pop-out: aktives Dokument ist NICHT das Hauptfenster; die Regel muss trotzdem dort landen,
    // wo der Explorer lebt, und darf im Pop-out nichts hinterlassen.
    const po = await cdp.evaluate<{ ok: boolean; aktivIstPopout: boolean }>(`
      const leaf = app.workspace.openPopoutLeaf();
      await new Promise((r) => setTimeout(r, 1200));
      const win = leaf.view.containerEl.ownerDocument.defaultView;
      win.focus();
      await new Promise((r) => setTimeout(r, 500));
      window.__nvSmokePopout = leaf;
      return { ok: leaf.view.containerEl.ownerDocument !== app.workspace.rootSplit.doc, aktivIstPopout: activeDocument !== app.workspace.rootSplit.doc };`);
    popout = po.ok;
    if (!po.ok) { unmeasured("F3 Pop-out aktiv: Regel greift im Hauptfenster, nicht im Pop-out", "Pop-out-Fenster liess sich nicht öffnen"); }
    else {
      const blaetterVorher = await cdp.evaluate<number>(`return window.__nvSmokePopout.view.containerEl.ownerDocument.adoptedStyleSheets.length;`);
      await setzeVersteckt(cdp, true);
      const imPopout = await ordnerZustand(cdp);
      const blaetterNachher = await cdp.evaluate<number>(`return window.__nvSmokePopout.view.containerEl.ownerDocument.adoptedStyleSheets.length;`);
      record("F3 Pop-out aktiv: Regel greift im Hauptfenster, nicht im Pop-out", imPopout.titelAus && blaetterNachher === blaetterVorher,
        `aktives Dokument ${po.aktivIstPopout ? "= Pop-out" : "= Hauptfenster (Pop-out nicht aktiv geworden)"}, Titel ${imPopout.titelAus ? "aus" : "SICHTBAR"}, Blätter im Pop-out ${blaetterVorher} → ${blaetterNachher}`);

      // Laden bei aktivem Pop-out (die Bauart, an der slide-deck 0.4.0 mit NotAllowedError nicht mehr lud).
      const geladen = await cdp.evaluate<string>(`
        try {
          await app.plugins.disablePlugin(${JSON.stringify(PLUGIN_ID)});
          await app.plugins.enablePlugin(${JSON.stringify(PLUGIN_ID)});
          await new Promise((r) => setTimeout(r, 1500));
          window.__nvSmokePopout.view.containerEl.ownerDocument.defaultView.focus();
          await new Promise((r) => setTimeout(r, 500));
          return app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}] ? "ok" : "Plugin nach enablePlugin nicht geladen";
        } catch (e) { return String(e); }`);
      const nachLaden = await pollUntil<HideState>(cdp, `
        const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
        if (!p) return null;
        const pfad = p.settings.missionFolder.replace(/\\/+$/, "");
        const t = app.workspace.rootSplit.doc.querySelector('.nav-folder-title[data-path=' + JSON.stringify(pfad) + ']');
        return t && getComputedStyle(t).display === "none" ? { gefunden: true } : null;`, 6000, 300);
      record("F4 Laden bei aktivem Pop-out: Ordner ist ausgeblendet", geladen === "ok" && nachLaden !== null,
        geladen !== "ok" ? geladen : nachLaden !== null ? "Titel im Hauptfenster aus" : "Titel nach dem Laden sichtbar");

      // F5: dieselbe Lage (Plugin lädt bei aktivem Pop-out), der Tastenzähler. Bis 0.14.1 hing er an
      // `activeDocument` zur Ladezeit, also am Pop-out; im Hauptfenster zählte er nichts.
      if (geladen !== "ok") unmeasured("F5 Laden bei aktivem Pop-out: Tastenzähler zählt im Hauptfenster", "Plugin nach F4 nicht geladen");
      else {
        const z = await cdp.evaluate<{ imHaupt: boolean; n: number } | string>(`
          try {
            const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
            // Pop-out schließen, damit die Mission im Hauptfenster öffnet (bei aktivem Pop-out öffnet sie dort).
            window.__nvSmokePopout?.detach();
            await new Promise((r) => setTimeout(r, 800));
            await p.beginMission(${JSON.stringify(PAR_MISSION)});
            for (let i = 0; i < 40 && !(p.session.state === 'active' && p.missionEditorView()); i++) await new Promise((r) => setTimeout(r, 250));
            const cm = p.missionEditorView();
            if (!cm) return "kein Missions-Editor";
            const imHaupt = cm.contentDOM.ownerDocument === app.workspace.rootSplit.doc;
            for (let i = 0; i < 5; i++) cm.contentDOM.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }));
            return { imHaupt, n: p.session.metrics.getResult(0).keystrokes };
          } catch (e) { return String(e); }`);
        if (typeof z === "string") unmeasured("F5 Laden bei aktivem Pop-out: Tastenzähler zählt im Hauptfenster", z);
        else if (!z.imHaupt) unmeasured("F5 Laden bei aktivem Pop-out: Tastenzähler zählt im Hauptfenster", "Missions-Editor liegt im Pop-out, nicht im Hauptfenster (Gültigkeitsbedingung verfehlt)");
        else record("F5 Laden bei aktivem Pop-out: Tastenzähler zählt im Hauptfenster", z.n === 5, `Anschläge im Hauptfenster-Editor: ${z.n} von 5`);
      }
    }
  } finally {
    await cdp.evaluate(`
      try { window.__nvSmokePopout?.detach(); } catch {}
      delete window.__nvSmokePopout;
      if (window.__nvSmokeWarZu === true) {
        const l = app.workspace.getLeavesOfType("file-explorer")[0];
        const q = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}]?.settings.missionFolder.replace(/\\/+$/, "");
        await l?.view?.fileItems?.[q]?.setCollapsed?.(true);
      }
      delete window.__nvSmokeWarZu;
      // F4 hat das Plugin bei aktivem Pop-out neu geladen. main.ts bindet den Tastatur-Zaehler beim
      // Laden an activeDocument (Befund, s. Abschlussmeldung) — er haengt danach am geschlossenen
      // Pop-out und zaehlt im Hauptfenster nichts mehr (R4-3 im NAECHSTEN Lauf rot: Anschlaege 0).
      // Deshalb ohne Pop-out ein zweites Mal laden, damit der Lauf den Vault sauber hinterlaesst.
      await app.plugins.disablePlugin(${JSON.stringify(PLUGIN_ID)});
      await app.plugins.enablePlugin(${JSON.stringify(PLUGIN_ID)});
      await new Promise((r) => setTimeout(r, 1200));
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      if (p) { p.settings.hideMissionFolder = ${vorher}; await p.saveSettings(); p.applyMissionFolderVisibility(); }
      return true;`).catch(() => undefined);
    void popout;
  }
}

/** CL1–CL3 — Claude (Anthropic API) über den LLM Endpoint Manager (Kit 0.62.0, Opt-in `transports.anthropic` in `src/vendor/kit-app/neurovim/obsidian/app.ts`).
 *  Gegenstelle: der zentrale LLM-Stub im Anthropic-Modus (Messages-API; geprüft werden `x-api-key`, `anthropic-version`,
 *  `model`, `max_tokens`). Kein Aufruf an api.anthropic.com, kein Schlüssel, kein Modell. Anders als R3 stubbt dieser Abschnitt
 *  `llm.complete` NICHT: die Anfrage läuft über Verbindung, Kit-Client und Anthropic-Transport im Renderer bis an den Stub.
 *  Der Fake-Manager filtert in `list()` und `resolve()` nach `transports` und liefert den Claude-Eintrag nur, wenn der Aufrufer
 *  ihn verlangt (Brücke, `fake-manager.ts`); entfernt man den Opt-in aus `main.ts`, sieht das Plugin ihn nie (CL1 rot). */
async function checkClaude(cdp: Cdp): Promise<void> {
  console.log("\nCL · CIPHER mit Claude über den Manager");
  const [CL1, CL2, CL3] = GRUPPEN.claude;
  let stub: Awaited<ReturnType<typeof startLlmStub>> | null = null;
  let manager = false;
  try {
    stub = await startLlmStub({
      anbieter: "anthropic",
      schluessel: CLAUDE_SCHLUESSEL,
      models: [{ id: CLAUDE_MODELL, capabilities: { effort: { supported: true }, thinking: { types: { adaptive: { supported: true } } } } }],
      takt: 40,
      standard: { reasoning: CLAUDE_DENKEN, text: CLAUDE_ANTWORT, laenge: 8, model: CLAUDE_MODELL },
    });
    await installFakeManager(cdp, {
      endpunkte: [{
        id: "fake-claude", label: "Claude API", url: stub.url, models: [CLAUDE_MODELL], defaultModel: CLAUDE_MODELL, configModel: "default",
        provider: "anthropic", backend: "anthropic", apiKey: CLAUDE_SCHLUESSEL, hasSecret: true, transport: "anthropic",
      }],
      invalidiere: [PLUGIN_ID],
    });
    manager = true;

    // --- CL1: Opt-in-Sicht ------------------------------------------------------------------------------------
    // `ohne`/`mit` messen nur den Filter des Fakes (Kontrolle am Fake). Die Verdrahtung beweist `plugin.llm.source()`
    // nach einer frischen Auflösung: Backend `anthropic`, Familie `claude`, Modell aus dem Eintrag.
    const sicht = await cdp.evaluate<{ ohne: number; mit: number; quelle: string; modell: string; familie: string | null; backend: string }>(`
      const api = app.plugins.plugins["llm-endpoint-manager"].api;
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      p.llm.invalidate();
      await p.llm.resolve({ force: true });
      const src = p.llm.source();
      return {
        ohne: api.list({ capability: "chat" }).length,
        mit: api.list({ capability: "chat", transports: ["http", "anthropic"] }).length,
        quelle: src.backendSource, modell: src.model, familie: src.family, backend: src.backend,
      };
    `);
    record(
      CL1,
      sicht.ohne === 0 && sicht.mit === 1 && sicht.quelle === "manager" && sicht.modell === CLAUDE_MODELL && sicht.backend === "anthropic" && sicht.familie === "claude",
      `Kontrolle am Fake: list() ohne transports ${sicht.ohne}, mit ["http","anthropic"] ${sicht.mit}; Plugin: Backend ${sicht.backend} (Quelle ${sicht.quelle}), Familie ${sicht.familie}, Modell ${sicht.modell}`,
    );

    // UPLINK gibt es, sobald ein Manager da ist; der Hub rendert im 500-ms-Takt.
    const tabDa = await pollUntil<boolean>(cdp, "return [...document.querySelectorAll('.nv-tabs .nv-tab')].some((b) => b.textContent.trim() === 'UPLINK');", 5_000, 250);
    if (!tabDa || !(await selectTab(cdp, "UPLINK"))) throw new Vorbedingung("UPLINK-Tab erschien trotz Fake-Manager nicht");
    await cdp.evaluate(`const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}]; p.cipherSession.reset(); p.cipherUplink = null; return true;`);

    // --- CL2: eine Frage über den echten Weg -----------------------------------------------------------------
    await cdp.evaluate(`
      const input = document.querySelector('.nv-uplink-input');
      input.value = 'wie loesche ich ein Wort?';
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      return true;
    `);
    const beantwortet = await pollUntil<boolean>(
      cdp,
      `return [...document.querySelectorAll('.nv-uplink-assistant .nv-uplink-text')].some((e) => e.textContent.includes(${JSON.stringify(CLAUDE_ANTWORT)})) && !document.querySelector('.nv-btn-abort') ? true : null;`,
      20_000,
      250,
    );
    const anzeige = await cdp.evaluate<string>(`return [...document.querySelectorAll('.nv-uplink-line')].map((l) => l.textContent).join(' | ');`);
    const nachrichten = stub.anfragen().filter((a) => a.route === "messages");
    const letzte = nachrichten.at(-1);
    const body = (letzte?.json ?? {}) as Record<string, unknown>;
    const kopf = letzte?.header ?? {};
    const verboten = ["temperature", "top_p", "top_k", "min_p", "presence_penalty"].filter((k) => k in body);
    const draht = nachrichten.length > 0 && kopf["x-api-key"] === CLAUDE_SCHLUESSEL && typeof kopf["anthropic-version"] === "string"
      && body.model === CLAUDE_MODELL && typeof body.max_tokens === "number" && body.stream === true && verboten.length === 0;
    const ohneDenken = !anzeige.includes("pruefe zuerst");
    record(
      CL2,
      beantwortet === true && draht && ohneDenken,
      `Antwort ${beantwortet === true ? "im Chat" : "NICHT im Chat"}, Denken ${ohneDenken ? "nicht im Text" : "IM TEXT"}; Anfragen ${nachrichten.length}, x-api-key ${kopf["x-api-key"] === CLAUDE_SCHLUESSEL ? "ok" : "FALSCH"}, anthropic-version ${String(kopf["anthropic-version"])}, model ${String(body.model)}, max_tokens ${String(body.max_tokens)}, stream ${String(body.stream)}, verbotene Felder: ${verboten.length === 0 ? "keine" : verboten.join(",")}, Body-Felder: ${Object.keys(body).filter((k) => k !== "messages" && k !== "system").join(",")}`,
    );

    // --- CL3: Fehler mitten im Strom --------------------------------------------------------------------------
    // Zwei gleiche Einträge: ein `network`-Fehler wiederholt der Adapter einmal auf frischer Auflösung (CorePortAdapter).
    const fehlerAntwort = { text: "Teilantwort vor dem Fehler und mehr Text. ".repeat(3), laenge: 8, model: CLAUDE_MODELL, stromFehler: { nach: 3, typ: "overloaded_error", meldung: "Overloaded" } };
    stub.antworten([fehlerAntwort, fehlerAntwort]);
    const vorher = stub.anfragen().filter((a) => a.route === "messages").length;
    await cdp.evaluate(`
      const input = document.querySelector('.nv-uplink-input');
      input.value = 'zweite Frage';
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      return true;
    `);
    const fehlerZeile = await pollUntil<{ text: string; detail: string; frei: boolean }>(
      cdp,
      `const e = document.querySelector('.nv-uplink-line.nv-uplink-error');
       if (!e || document.querySelector('.nv-btn-abort')) return null;
       const input = document.querySelector('.nv-uplink-input');
       return { text: e.querySelector('.nv-uplink-text')?.textContent ?? '', detail: e.querySelector('.nv-uplink-detail')?.textContent ?? '', frei: Boolean(input) && !input.disabled };`,
      30_000,
      300,
    );
    const nachFehler = stub.anfragen().filter((a) => a.route === "messages").length - vorher;
    record(
      CL3,
      fehlerZeile !== null && fehlerZeile.frei && /overload/i.test(fehlerZeile.detail),
      fehlerZeile === null ? `keine Fehlerzeile (Anfragen seit CL2: ${nachFehler})`
        : `Fehlerzeile "${fehlerZeile.text}", Detail ${JSON.stringify(fehlerZeile.detail.slice(0, 80))}, Eingabe ${fehlerZeile.frei ? "frei" : "GESPERRT"}, Anfragen am Stub: ${nachFehler}`,
    );
  } finally {
    if (manager) await entferneFakeManager(cdp).catch(() => undefined);
    await cdp
      .evaluate(`const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}]; p.cipherSession.reset(); p.cipherUplink = null; p.llm.invalidate(); return true;`)
      .catch(() => undefined);
    if (stub) await stub.stop().catch(() => undefined);
  }
}

/** Ein bereits GELADENES Chat-Modell auf dem lokalen LM-Studio-Endpunkt, sonst `null` — bewusst
 *  nur ein geladenes: eine Anfrage an ein nicht geladenes Modell löst ein JIT-Laden aus und
 *  verdrängt das Modell, an dem eine andere Sitzung gerade arbeitet. */
async function geladenesModell(url: string): Promise<string | null> {
  try {
    const res = await fetch(`${url}/api/v0/models`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const body = (await res.json()) as { data?: Array<{ id: string; state?: string; type?: string }> };
    const geladen = (body.data ?? []).filter((m) => m.state === "loaded" && (m.type === "llm" || m.type === "vlm"));
    // `NV_MODELL=<id>` waehlt eines der geladenen Modelle ausdruecklich (sonst gaebe es das erste, und das kann das eines anderen sein).
    const gewuenscht = process.env.NV_MODELL;
    return (gewuenscht ? geladen.find((m) => m.id === gewuenscht) : geladen[0])?.id ?? null;
  } catch {
    return null;
  }
}

/** Die Kit-Verbindung gegen einen ECHTEN Endpunkt: R3 stubbt `llm.complete` und beruehrt sie
 *  deshalb nie. Hier laeuft der echte Weg (Verbindung, Kit-Client + XHR-Transport im Renderer). */
async function checkCipherReal(cdp: Cdp): Promise<void> {
  console.log("\nR7 · CIPHER gegen einen echten Endpunkt");
  const name = "R7 Kit-Chat-Client streamt gegen den echten Endpunkt";
  const url = "http://127.0.0.1:1234";
  const nameB = "R7b Anzeigetext des Streams enthält keinen Denktext";
  if (args.has("ohne-modell")) { skipped(name, "--ohne-modell: kein Lauf gegen einen echten Endpunkt"); skipped(nameB, "--ohne-modell"); return; }
  const modell = await geladenesModell(url);
  if (modell === null) { { const g = `auf ${url} ist kein Modell geladen oder der Server antwortet nicht (ein Lauf löste sonst ein JIT-Laden aus); ohne echten Endpunkt: --ohne-modell`; unmeasured(name, g); unmeasured(nameB, g); } return; }
  await cdp.evaluate(`
    const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
    window.__nvSmokeReal = { resets: 0, shown: '', tokens: 0, erster: null, t0: Date.now(), fertig: false, ergebnis: null };
    const vorher = p.settings.llmEndpoints;
    p.settings.llmEndpoints = [{ url: ${JSON.stringify(url)}, model: ${JSON.stringify(modell)} }];
    p.llm.invalidate();
    p.llm.complete(
      { messages: [{ role: "user", content: "A vim session used these keys: l l l l w w d w j j x x d d k 0 c e n e w Escape :w. Name the single biggest inefficiency and its idiomatic fix, in two sentences." }] },
      { onToken: (t) => { const r = window.__nvSmokeReal; r.tokens += 1; r.shown += t; r.erster ??= Date.now() - r.t0; }, onContentReset: () => { window.__nvSmokeReal.shown = ''; window.__nvSmokeReal.resets += 1; } },
    ).then((o) => { window.__nvSmokeReal.ergebnis = o; }).catch((e) => { window.__nvSmokeReal.ergebnis = { ok: false, kind: "threw", detail: String(e), partial: "" }; })
      .finally(() => { p.settings.llmEndpoints = vorher; p.llm.invalidate(); window.__nvSmokeReal.fertig = true; });
    return true;`);
  await pollUntil<boolean>(cdp, `return window.__nvSmokeReal?.fertig === true ? true : null;`, 180_000, 500).catch(() => null);
  const r = await cdp.evaluate<{ tokens: number; erster: number | null; fertig: boolean; shown: string; resets: number; ergebnis: { ok: boolean; content?: string; kind?: string; detail?: string } | null }>(`
    const x = window.__nvSmokeReal; delete window.__nvSmokeReal; return x;`);
  const ok = r.fertig && r.ergebnis?.ok === true && r.tokens >= 2 && (r.ergebnis.content ?? "").trim() !== "";
  record(name, ok, !r.fertig ? "keine Antwort innerhalb von 180 s"
    : r.ergebnis?.ok !== true ? `Fehler ${r.ergebnis?.kind}: ${r.ergebnis?.detail}`
    : `${r.tokens} Token-Häppchen von ${modell}, erstes nach ${r.erster ?? "?"} ms, ${(r.ergebnis.content ?? "").length} Zeichen`);
  // Was die Anzeige am Ende haelt (Tokens, bei einem Reset geleert) muss die saubere Antwort sein, ohne Kanalmarke.
  const sauber = r.ergebnis?.ok === true && !r.shown.includes("<channel|>") && r.shown.trim() === (r.ergebnis.content ?? "").trim();
  record(nameB, sauber, sauber ? `${r.shown.length} Zeichen angezeigt, gleich der Antwort (${r.resets}× Anzeige geleert)` : `Anzeige (${r.shown.length} Zeichen) weicht von der Antwort ab: ${JSON.stringify(r.shown.slice(0, 120))}`);
}

/** Ein Fake-Endpunkt auf dem zentralen LLM-Stub: beantwortet /v1/models und streamt auf
 *  /v1/chat/completions einen Satz — und haelt jeden gesendeten Body fest. Nur so ist der Draht
 *  messbar; `lastRequest()` der Session zeigt, was das Plugin zu senden GLAUBT. CORS wie ein echter
 *  LM Studio (Stub-Default): der Stream-Weg (XHR) laeuft im Renderer und braucht Preflight und
 *  Header — ohne sie weicht der Client auf den Fallback ohne Stream aus (`stream:false`), und der
 *  Prüfpunkt misst dann den Ausweichweg statt den Normalfall. `echo`: die Antwort ist die letzte
 *  Nachricht des Spielers — so kommt ein Platzhalter zurück und der Prüfpunkt sieht, ob die
 *  Verbindung das Original wiederherstellt. */
async function starteFakeEndpunkt(modell: string, echo = false, kontext?: number): Promise<{ url: string; readonly bodies: Array<Record<string, unknown>>; readonly headers: Array<Record<string, string | string[] | undefined>>; stop: () => Promise<void> }> {
  const stub = await startLlmStub({
    models: [modell],
    standard: echo ? "echo" : "Use dw.",
    teile: 1,
    // Nur `loaded_context_length`, ohne `max_context_length` (`max: null`): W4 prueft die Zeile „loaded N tokens“, nicht „loaded N · max N“.
    ...(kontext !== undefined ? { kontext: { geladen: kontext, max: null } } : {}),
  });
  const chats = () => stub.anfragen().filter((a) => a.route === "chat");
  return {
    url: stub.url,
    get bodies() { return chats().map((a) => (a.json ?? { _unparseable: a.body }) as Record<string, unknown>); },
    get headers() { return chats().map((a) => a.header); },
    stop: () => stub.stop(),
  };
}

/** N2: was CIPHER tatsächlich auf den Draht schreibt. Die Kette ist die echte — Uplink → Adapter →
 *  Resolver (Ping, Backend-Probe) → Profil → Kit-Client → XHR — nur der Endpunkt ist ein Fake. */
async function checkRequestBody(cdp: Cdp): Promise<void> {
  const modell = "qwen/qwen3.8-27b";
  const fake = await starteFakeEndpunkt(modell);
  const frage = (ueberschreiben: string) => cdp.evaluate<{ ok: boolean; params: Record<string, unknown> | null }>(`
    const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
    ${ueberschreiben}
    p.llm.invalidate();
    p.cipherUplink = null;
    p.cipherSession.reset();
    await p.uplink().ask(p.cipherSession, "how do I delete a word?");
    const last = p.llm.session.lastRequest();
    const lines = p.cipherSession.lines ?? [];
    return { ok: true, params: last ? last.params : null };
  `);
  try {
    await cdp.evaluate(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      if (!("__nvVorherReq" in window)) window.__nvVorherReq = { eps: JSON.parse(JSON.stringify(p.settings.llmEndpoints)), request: JSON.parse(JSON.stringify(p.settings.request)) };
      p.settings.llmEndpoints = [{ url: ${JSON.stringify(fake.url)}, model: ${JSON.stringify(modell)} }];
      return true;
    `);
    // --- N2-1: Profilwerte am Draht (Familie qwen3.8 aus dem Namen, Backend unbekannt) ---
    await frage(`p.settings.request = { overrides: {}, thinking: {}, lastOnLevel: {}, levelPickerInChat: false };`);
    const b1 = fake.bodies[0];
    record(
      "N2-1 Body am Draht trägt Profilwerte, nicht feste Werte",
      b1 !== undefined && b1.model === modell && b1.stream === true && b1.temperature === 0.7 && b1.top_p === 0.8
        && b1.reasoning_effort === "none" && b1.max_tokens === 1024 && !("top_k" in b1),
      b1 ? `model ${String(b1.model)}, stream ${String(b1.stream)}, temperature ${String(b1.temperature)}, top_p ${String(b1.top_p)}, reasoning_effort ${String(b1.reasoning_effort)}, max_tokens ${String(b1.max_tokens)}, top_k ${"top_k" in b1 ? "DA" : "weg"}` : "kein Request angekommen",
    );
    // --- N2-2: Überschreibung und Denkstufe kommen am Draht an (Gegenprobe zu N2-1) ---
    await frage(`p.settings.request = { overrides: { companion: { "qwen3.8": { temperature: 0.3 } } }, thinking: { companion: "medium" }, lastOnLevel: {}, levelPickerInChat: false };`);
    const b2 = fake.bodies[1];
    record(
      "N2-2 Überschreibung und Denkstufe ändern den Body (Gegenprobe zu N2-1)",
      b2 !== undefined && b2.temperature === 0.3 && b2.reasoning_effort === "medium" && b2.top_p === 0.95 && b2.max_tokens === 2048,
      b2 ? `temperature ${String(b2.temperature)}, reasoning_effort ${String(b2.reasoning_effort)}, top_p ${String(b2.top_p)}, max_tokens ${String(b2.max_tokens)}` : "kein zweiter Request angekommen",
    );
    const letzte = await cdp.evaluate<Record<string, unknown> | null>(`
      const l = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}].llm.session.lastRequest();
      return l ? l.params : null;`);
    record(
      "N2-3 Die Session zeigt, was wirklich gesendet wurde",
      letzte !== null && b2 !== undefined && ["temperature", "top_p", "reasoning_effort", "max_tokens"].every((k) => letzte[k] === b2[k]),
      letzte ? `Session: temperature ${String(letzte.temperature)}, max_tokens ${String(letzte.max_tokens)}` : "keine Session-Aufzeichnung",
    );
  } finally {
    await cdp.evaluate(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      const v = window.__nvVorherReq;
      if (v) { p.settings.llmEndpoints = v.eps; p.settings.request = v.request; delete window.__nvVorherReq; }
      p.llm.invalidate();
      p.cipherUplink = null;
      p.cipherSession.reset();
      return true;
    `).catch(() => undefined);
    await fake.stop();
  }
}

/** M-a … M-h (Welle 27): die Kit-Modellzeile im UPLINK, am echten Hub und über die echte Kette (Uplink → Verbindung → Kit-Client → XHR);
 *  nur der Endpunkt ist ein Stub (zwei Modelle, die Antwort kommt nach 4 s, damit „CIPHER antwortet“ messbar ist). Der Hub zeichnet alle 500 ms
 *  neu: M-h misst, dass die Zeile das übersteht (dieselbe Wurzel und dieselben Einträge, also kein Neuzeichnen, das ein offenes Dropdown
 *  schlösse). Ob ein offenes NATIVES Dropdown offen bleibt, misst das nicht (das Popup ist kein DOM): der Punkt sagt, was er misst. */
async function checkModelRow(cdp: Cdp): Promise<void> {
  // Die Namen tragen eine bekannte Familie (qwen3.8): ohne sie bietet das Kit am Stub (Backend unbekannt) keine Denkstufen an, und die Zeile hätte kein Denk-Dropdown zu messen.
  const A = "qwen3.8-nv-a";
  const B = "qwen3.8-nv-b";
  const P = JSON.stringify(PLUGIN_ID);
  const stub = await startLlmStub({ models: [A, B], standard: { text: "Use dw.", verzoegerungMs: 4_000 } });
  const chats = () => stub.anfragen().filter((a) => a.route === "chat");
  const ROW = `document.querySelector('.nv-uplink-model .okit-model-bar')`;
  const SELECT = `document.querySelector('.nv-uplink-model .okit-model-bar-select')`;
  try {
    await cdp.evaluate(`
      const p = app.plugins.plugins[${P}];
      window.__nvVorherZeile = { eps: JSON.parse(JSON.stringify(p.settings.llmEndpoints)), request: JSON.parse(JSON.stringify(p.settings.request)) };
      p.settings.llmEndpoints = [{ url: ${JSON.stringify(stub.url)}, model: ${JSON.stringify(A)} }];
      p.settings.request = { overrides: {}, thinking: {}, lastOnLevel: {}, levelPickerInChat: false };
      p.llm.invalidate();
      p.cipherUplink = null;
      p.cipherSession.reset();
      return true;
    `);
    const tabShown = await pollUntil<boolean>(
      cdp,
      "return [...document.querySelectorAll('.nv-tabs .nv-tab')].some((b) => b.textContent.trim() === 'UPLINK');",
      5_000,
      250,
    );
    if (!tabShown || !(await selectTab(cdp, "UPLINK"))) throw new Vorbedingung("UPLINK-Tab erschien mit dem Stub-Endpunkt nicht");
    const listeDa = (await pollUntil<boolean>(cdp, `return Boolean(${ROW}) && document.querySelectorAll('.nv-uplink-model .okit-model-bar-select option').length >= 2;`, 8_000, 250)) === true;

    // --- M-a ---
    const a = await cdp.evaluate<{ zeilen: number; ueberLog: boolean; label: string }>(`
      const rows = document.querySelectorAll('.okit-model-bar');
      const row = ${ROW};
      const log = document.querySelector('.nv-uplink-log');
      return {
        zeilen: rows.length,
        ueberLog: Boolean(row && log && (row.compareDocumentPosition(log) & Node.DOCUMENT_POSITION_FOLLOWING)),
        label: (${SELECT})?.getAttribute('aria-label') ?? '',
      };
    `);
    record(
      "M-a Die Modellzeile steht über dem Chat, genau einmal, und trägt ihren Namen",
      listeDa && a.zeilen === 1 && a.ueberLog && a.label.includes("CIPHER"),
      `Zeilen ${a.zeilen}, vor dem Chat-Log ${a.ueberLog}, aria-label „${a.label}“${listeDa ? "" : " (die Liste kam nicht an)"}`,
    );

    // --- M-b ---
    const werte = await cdp.evaluate<string[]>(`return [...document.querySelectorAll('.nv-uplink-model .okit-model-bar-select option')].map((o) => o.value);`);
    record(
      "M-b Das Dropdown listet die Modelle des Stub-Endpunkts, ohne Manager kein „Automatisch“",
      werte.includes(A) && werte.includes(B) && !werte.includes(""),
      `Einträge: ${JSON.stringify(werte)} (Stub nennt ${A}, ${B})`,
    );

    // --- M-h (vor jeder Bedienung: der Ruhezustand über mehrere Takte) ---
    // Beruhigung vor der Marke: die Gruppe davor (`claude`) entfernt den Fake-Manager, und der Zeitgeber des Kits (`endpoint-source`, POLL_MS 2000)
    // meldet den Wegfall erst bei seinem nächsten Takt, also bis zu 2 s später, mitten im Messfenster. Die Zeile zeichnet dann zu Recht neu
    // (Manager weg); gemessen 2026-11-18 (Kit 0.93.0 und 0.95.0, je 2 von 2 Läufen rot). M-h misst den Ruhezustand, nicht diese Meldung.
    await new Promise((r) => setTimeout(r, 2_300));
    await cdp.evaluate(`
      window.__nvZeile = ${ROW};
      window.__nvOption = (${SELECT}).options[0];
      window.__nvOption.__nvMarke = true;
      return true;
    `);
    await new Promise((r) => setTimeout(r, 1_800));
    const h = await cdp.evaluate<{ gleicheWurzel: boolean; gleicherEintrag: boolean; zeilen: number }>(`
      return {
        gleicheWurzel: ${ROW} === window.__nvZeile,
        gleicherEintrag: (${SELECT}).options[0] === window.__nvOption && window.__nvOption.__nvMarke === true,
        zeilen: document.querySelectorAll('.okit-model-bar').length,
      };
    `);
    record(
      "M-h Die Zeile übersteht den 500-ms-Takt: dieselbe Wurzel, dieselben Einträge",
      h.gleicheWurzel && h.gleicherEintrag && h.zeilen === 1,
      `nach 1,8 s (3 bis 4 Takte): dieselbe Wurzel ${h.gleicheWurzel}, derselbe erste Eintrag ${h.gleicherEintrag}, Zeilen ${h.zeilen}`,
    );

    // --- M-c und M-d: Wechsel auf B, dann eine Frage; währenddessen ist die Zeile gesperrt ---
    await cdp.evaluate(`
      const s = ${SELECT};
      s.value = ${JSON.stringify(B)};
      s.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    `);
    await pollUntil<boolean>(cdp, `return app.plugins.plugins[${P}].llm.modelInUse() === ${JSON.stringify(B)};`, 4_000, 200);
    const gewaehlt = await cdp.evaluate<{ imUse: string; gespeichert: string }>(`
      const p = app.plugins.plugins[${P}];
      return { imUse: p.llm.modelInUse(), gespeichert: p.settings.llmEndpoints[0]?.model ?? '' };
    `);
    await cdp.evaluate(`
      const input = document.querySelector('.nv-uplink-input');
      input.value = 'how do I delete a word?';
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      return true;
    `);
    const gesperrt = (await pollUntil<boolean>(
      cdp,
      `const s = ${SELECT}; const r = document.querySelector('.nv-uplink-model .okit-model-bar-refresh');
       return Boolean(s && s.disabled && r && r.disabled);`,
      3_000,
      150,
    )) === true;
    const mitten = await cdp.evaluate<{ denk: boolean }>(`
      const d = [...document.querySelectorAll('.nv-uplink-model .okit-thinking-control button, .nv-uplink-model .okit-thinking-control select')];
      return { denk: d.length > 0 && d.every((e) => e.disabled) };
    `);
    const t0 = Date.now();
    while (Date.now() - t0 < 6_000 && chats().length === 0) await new Promise((r) => setTimeout(r, 150));
    const amDraht = chats()[0];
    const modellAmDraht = (amDraht?.json as { model?: string } | null | undefined)?.model;
    record(
      "M-c Ein Modellwechsel wirkt am Draht: die nächste Frage trägt das neue Modell",
      gewaehlt.imUse === B && gewaehlt.gespeichert === B && modellAmDraht === B,
      `modelInUse ${gewaehlt.imUse}, gespeichert ${gewaehlt.gespeichert}, Modell im Body der Frage am Stub: ${String(modellAmDraht)}`,
    );
    const wiederFrei = (await pollUntil<boolean>(
      cdp,
      `const s = ${SELECT}; const r = document.querySelector('.nv-uplink-model .okit-model-bar-refresh');
       return !document.querySelector('.nv-btn-abort') && Boolean(s && !s.disabled && r && !r.disabled);`,
      15_000,
      250,
    )) === true;
    record(
      "M-d Während CIPHER antwortet, ist die Zeile gesperrt (Gegenprobe: danach frei)",
      gesperrt && mitten.denk && wiederFrei,
      `Dropdown und Neu-laden gesperrt während der Antwort ${gesperrt}, Denk-Steuerung gesperrt ${mitten.denk}, nach der Antwort wieder frei ${wiederFrei}`,
    );

    // --- M-e ---
    const e = await cdp.evaluate<{ inZeile: number; gesamt: number }>(`
      return {
        inZeile: document.querySelectorAll('.nv-uplink-model .okit-model-bar .okit-thinking-control').length,
        gesamt: document.querySelectorAll('.okit-thinking-control').length,
      };
    `);
    record(
      "M-e Die Denk-Steuerung steht in der Zeile, kein zweiter Knopf",
      e.inZeile === 1 && e.gesamt === 1,
      `in der Zeile ${e.inZeile}, im ganzen Dokument ${e.gesamt}`,
    );

    // --- M-g: von außen (Einstellungen, Verbindung) ändern, nichts bedienen ---
    await cdp.evaluate(`await app.plugins.plugins[${P}].llm.setModel(${JSON.stringify(A)}); return true;`);
    const modellZeigt = (await pollUntil<boolean>(cdp, `return (${SELECT})?.value === ${JSON.stringify(A)};`, 3_000, 200)) === true;
    await cdp.evaluate(`
      const p = app.plugins.plugins[${P}];
      p.settings.request = { ...p.settings.request, thinking: { companion: 'high' }, lastOnLevel: { companion: 'high' } };
      await p.saveSettings();
      return true;
    `);
    const denkZeigt = (await pollUntil<boolean>(cdp, "return document.querySelector('.nv-uplink-model .okit-thinking-control select')?.value === 'high';", 3_000, 200)) === true;
    record(
      "M-g Ein Modell- oder Denkstufenwechsel außerhalb der Zeile erscheint ohne Bedienung",
      modellZeigt && denkZeigt,
      `Modell von außen auf ${A}: Zeile zeigt es ${modellZeigt}; Denkstufe von außen auf high: Denk-Dropdown zeigt high ${denkZeigt}`,
    );

    // --- M-m: eine Zeile ohne Modell neben einer vollständigen, danach nur Zeilen ohne Modell; der Hub zeichnet alle 500 ms ---
    const tabMit = async (modelle: string[]): Promise<boolean> => {
      await cdp.evaluate(`
        const p = app.plugins.plugins[${P}];
        p.settings.llmEndpoints = ${JSON.stringify(modelle)}.map((model) => ({ url: ${JSON.stringify(stub.url)}, model }));
        p.llm.invalidate();
        return true;
      `);
      await new Promise((r) => setTimeout(r, 1_800));
      return cdp.evaluate<boolean>("return [...document.querySelectorAll('.nv-tabs .nv-tab')].some((b) => b.textContent.trim() === 'UPLINK');");
    };
    const mitLuecke = await tabMit([A, ""]);
    const ohneModell = await tabMit(["", ""]);
    const wiederDa = await tabMit([A]);
    record(
      "M-m Eine zweite Zeile ohne Modell schaltet CIPHER nicht ab (Gegenprobe: ganz ohne Modell verschwindet der Tab)",
      mitLuecke && !ohneModell && wiederDa,
      `Tab UPLINK bei [Modell, leer] ${mitLuecke}, bei [leer, leer] ${ohneModell}, danach bei [Modell] ${wiederDa}`,
    );
    if (!(await selectTab(cdp, "UPLINK"))) throw new Vorbedingung("UPLINK-Tab ließ sich nach M-m nicht wieder öffnen");
    await pollUntil<boolean>(cdp, `return Boolean(${ROW});`, 5_000, 250);

    // --- M-f: schmale Seitenleiste ---
    const f = await cdp.evaluate<{ ok: boolean; zeileBreite: number; ueber: number; selectBreite: number } | null>(`
      const split = app.workspace.rightSplit;
      const before = split.getSize ? split.getSize() : null;
      if (split.setSize) split.setSize(240);
      await new Promise((r) => setTimeout(r, 700));
      const row = ${ROW};
      const box = document.querySelector('.nv-uplink').getBoundingClientRect();
      let result = null;
      if (row) {
        const r = row.getBoundingClientRect();
        const kinder = [...row.children].filter((c) => c.getBoundingClientRect().width > 0);
        const ueber = kinder.filter((c) => c.getBoundingClientRect().right > r.right + 1).length;
        const sel = row.querySelector('select');
        result = {
          ok: r.right <= box.right + 1 && row.scrollWidth <= row.clientWidth + 1 && ueber === 0,
          zeileBreite: Math.round(r.width), ueber, selectBreite: Math.round(sel ? sel.getBoundingClientRect().width : 0),
        };
      }
      if (split.setSize && before) split.setSize(before);
      await new Promise((r) => setTimeout(r, 300));
      return result;
    `);
    record(
      "M-f Bei 240 px Breite läuft die Zeile nicht über",
      f !== null && f.ok && f.selectBreite >= 60,
      f ? `Zeile ${f.zeileBreite} px breit, ${f.ueber} Kind(er) rechts über dem Rand, Dropdown ${f.selectBreite} px (nicht auf null gedrückt)` : "keine Zeile gefunden",
    );
  } finally {
    await cdp.evaluate(`
      const p = app.plugins.plugins[${P}];
      const v = window.__nvVorherZeile;
      if (v) { p.settings.llmEndpoints = v.eps; p.settings.request = v.request; delete window.__nvVorherZeile; }
      delete window.__nvZeile; delete window.__nvOption;
      p.llm.invalidate();
      p.cipherUplink = null;
      p.cipherSession.reset();
      return true;
    `).catch(() => undefined);
    await stub.stop();
  }
}

/** M-i … M-l (Welle 34, obsidian-kit 0.89.0): die Gruppen der Modellzeile am echten Hub. Ein echter Endpunkt-Manager ist im Staging-Vault nicht
 *  installiert; der Fake-Manager der Brücke (`fake-manager.ts`) liefert drei Endpunkte, einer davon antwortet auf `models()` nie (`unerreichbar`). Vorlage:
 *  koda-agent, Punkte 139–141. Gemessen wird das echte `<select>` der Zeile im UPLINK; die Gegenprobe (M-l) nimmt denselben Aufbau ohne Manager. */
async function checkModelGroups(cdp: Cdp): Promise<void> {
  console.log("\nM-i … M-l · Modellzeile mit Gruppen je Endpunkt");
  const [MI, MJ, MK, ML] = GRUPPEN.modellgruppen;
  const P = JSON.stringify(PLUGIN_ID);
  const SELECT = `document.querySelector('.nv-uplink-model .okit-model-bar-select')`;
  const stub = await startLlmStub({ models: ["nv-lokal-a", "nv-lokal-b"] });
  let manager = false;
  interface Zeile { gruppen: { label: string; optionen: { text: string; wert: string; gesperrt: boolean }[] }[]; text: string; wert: string; warn: string | null }
  const lies = (bedingung: string): string => `
    const s = ${SELECT};
    if (!s) return null;
    const w = document.querySelector('.nv-uplink-model .okit-model-bar-warn');
    const z = {
      gruppen: [...s.querySelectorAll('optgroup')].map((g) => ({ label: g.label, optionen: [...g.querySelectorAll('option')].map((o) => ({ text: o.textContent ?? '', wert: o.value, gesperrt: o.disabled })) })),
      text: s.selectedOptions[0]?.textContent ?? '', wert: s.value,
      warn: w && !w.classList.contains('is-hidden') ? (w.getAttribute('aria-label') ?? '') : null,
    };
    return (${bedingung}) ? z : null;`;
  const warte = (bedingung: string): Promise<Zeile | null> => pollUntil<Zeile>(cdp, lies(bedingung), 15_000, 250).catch(() => null);
  const wahl = (): Promise<unknown> => cdp.evaluate(`return JSON.parse(JSON.stringify(app.plugins.plugins[${P}].llm.choice()));`);
  try {
    await cdp.evaluate(`
      const p = app.plugins.plugins[${P}];
      window.__nvVorherGruppen = { eps: JSON.parse(JSON.stringify(p.settings.llmEndpoints)), choice: JSON.parse(JSON.stringify(p.settings.choice)) };
      p.settings.choice = {};
      await p.saveSettings();
      return true;`);
    const url = stub.url;
    await installFakeManager(cdp, {
      endpunkte: [
        { id: "lm", label: "Smoke LM", url, models: ["nv-eins", "nv-zwei"] },
        { id: "zwei", label: "Smoke Zwei", url, models: ["z-eins", "z-zwei"] },
        { id: "aus", label: "Smoke Offline", url, models: ["aus-std"], unerreichbar: true },
      ],
      invalidiere: [PLUGIN_ID],
    });
    manager = true;
    // Das Abo des Plugins auf den Manager (`onEndpointManagerChanged`, seit onload) hängt sich erst beim nächsten Layout-Ereignis an, wenn der Manager beim Start fehlte (Kit-Grenze). Wie in Obsidian
    // nach dem Einschalten des Managers: ein Layout-Ereignis auslösen. Dann stehen zwei Hörer am Fake (Plugin und Zeile); ohne den Plugin-Hörer löst nach einer Änderung niemand neu auf.
    await cdp.evaluate(`app.workspace.trigger('layout-change'); return true;`);
    const tabDa = await pollUntil<boolean>(cdp, "return [...document.querySelectorAll('.nv-tabs .nv-tab')].some((b) => b.textContent.trim() === 'UPLINK');", 8_000, 250);
    if (!tabDa || !(await selectTab(cdp, "UPLINK"))) throw new Vorbedingung("UPLINK-Tab erschien trotz Fake-Manager nicht");
    // Vorbedingung aus der Brücke (Welle 35): layout-change auslösen und warten, bis zwei Hörer am Fake hängen (Plugin und Zeile).
    const hoerer = await warteAufFakeManagerHoerer(cdp);
    if (!hoerer.erreicht) throw new Vorbedingung(`am Fake-Manager hängen nicht zwei Hörer (Plugin und Zeile; gezählt ${hoerer.hoerer}): die Änderungs-Punkte hätten nichts zu messen`);

    // --- M-i: Gruppen, gesperrter Eintrag, Wahl unter dem zweiten Endpunkt ---
    const z = await warte(`z.gruppen.length === 3 && z.gruppen.every((g) => g.optionen.length > 0)`);
    // Der UPLINK-Tab ist da und der Fake steht: bleibt die Zeile ohne drei Gruppen, ist das der Befund (Mutationsprobe `endpoints: () => []` ergab sonst „nichts gemessen“ statt Rot).
    if (z === null) record(MI, false, `die Zeile zeigte nach 15 s keine drei Gruppen (Stand: ${await cdp.evaluate<string>(`return JSON.stringify([...(${SELECT})?.options ?? []].map((o) => o.textContent));`)})`);
    else {
      const lm = z.gruppen.find((g) => g.label === "Smoke LM");
      const zwei = z.gruppen.find((g) => g.label === "Smoke Zwei");
      const aus = z.gruppen.find((g) => g.label === "Smoke Offline");
      const gruppenOk = !!lm && !!zwei && !!aus
        && lm.optionen.some((o) => o.text === "nv-zwei") && zwei.optionen.some((o) => o.text === "z-zwei")
        && aus.optionen.some((o) => o.gesperrt && o.wert === '' && /not reachable|nicht erreichbar/i.test(o.text));
      await cdp.evaluate(`
        const s = ${SELECT};
        const o = [...s.querySelectorAll("optgroup[label='Smoke Zwei'] option")].find((x) => x.textContent === 'z-zwei');
        s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise((r) => setTimeout(r, 1500)); return true;`);
      const nach = await warte(`z.text === 'z-zwei'`);
      const c = await wahl();
      const gebunden = JSON.stringify(c) === JSON.stringify({ endpointId: "zwei", model: "z-zwei" });
      record(MI, gruppenOk && gebunden && nach !== null,
        `Gruppen ${z.gruppen.map((g) => `${g.label}[${g.optionen.map((o) => o.text + (o.gesperrt ? " (gesperrt)" : "")).join(", ")}]`).join(" · ")} · nach der Wahl gezeigt „${nach?.text ?? "?"}“, gespeichert ${JSON.stringify(c)} (soll {endpointId:zwei, model:z-zwei})`);
    }

    // --- M-j: Endpunkt abschalten → verwaist; wieder an → Wahl zeigt wieder ---
    const aus = await fakeManagerAendereMit(cdp, { enabled: { zwei: false } });
    const orphan = await warte(`z.warn !== null && /switched off|abgeschaltet/i.test(z.text)`);
    const diag = await cdp.evaluate<string>(`
      const p = app.plugins.plugins[${P}]; const s = ${SELECT}; const w = document.querySelector('.nv-uplink-model .okit-model-bar-warn');
      return JSON.stringify({ reason: p.llm.source().reason ?? null, aktiv: p.llm.activeEndpointId() ?? null, wahl: p.llm.choice(), text: s?.selectedOptions[0]?.textContent ?? null, warnKlasse: w?.className ?? null });`);
    const nachAus = await wahl();
    const bleibt = JSON.stringify(nachAus) === JSON.stringify({ endpointId: "zwei", model: "z-zwei" });
    const an = await fakeManagerAendereMit(cdp, { enabled: { zwei: true } });
    const zurueck = await warte(`z.warn === null && z.text === 'z-zwei'`);
    const keinErsatz = (JSON.parse(diag) as { aktiv: string | null }).aktiv === null;
    record(MJ, orphan !== null && keinErsatz && bleibt && zurueck !== null,
      `abgeschaltet (Hörer gemeldet: ${"gemeldet" in aus ? aus.gemeldet : "?"}): ${orphan ? `Zeile „${orphan.text}“, Warnzeichen „${orphan.warn}“` : `kein Hinweis „abgeschaltet“ mit Warnzeichen (Stand: ${diag})`} · Wahl blieb ${bleibt} (${JSON.stringify(nachAus)}) · wieder an (${"gemeldet" in an ? an.gemeldet : "?"}): ${zurueck ? `Zeile „${zurueck.text}“, kein Warnzeichen` : "Wahl kam NICHT zurück"}`);

    // --- M-k: Wahl von außen ---
    await cdp.evaluate(`await app.plugins.plugins[${P}].llm.setChoice({ endpointId: 'lm', model: 'nv-zwei' }); return true;`);
    const aussen = await warte(`z.text === 'nv-zwei'`);
    record(MK, aussen !== null, `setChoice(lm/nv-zwei) an der Verbindung: Zeile zeigt „${aussen?.text ?? (await cdp.evaluate<string>(`return (${SELECT})?.selectedOptions[0]?.textContent ?? '';`))}“ ohne Bedienung (misst, dass die Zeile folgt; ob das Abo der Zeile oder der 500-ms-Takt des Hubs es zeichnet, trennt der Punkt nicht)`);

    // --- M-l: Gegenprobe ohne Manager ---
    await entferneFakeManager(cdp, { invalidiere: [PLUGIN_ID] });
    manager = false;
    await cdp.evaluate(`
      const p = app.plugins.plugins[${P}];
      p.settings.choice = {};
      p.settings.llmEndpoints = [{ url: ${JSON.stringify(stub.url)}, model: 'nv-lokal-a' }];
      await p.saveSettings(); p.llm.invalidate(); return true;`);
    const tabNeu = await pollUntil<boolean>(cdp, "return [...document.querySelectorAll('.nv-tabs .nv-tab')].some((b) => b.textContent.trim() === 'UPLINK');", 8_000, 250);
    if (tabNeu) await selectTab(cdp, "UPLINK");
    const flach = await warte(`z.gruppen.length === 0 && [...document.querySelectorAll('.nv-uplink-model .okit-model-bar-select option')].some((o) => o.textContent === 'nv-lokal-b')`);
    const optionen = await cdp.evaluate<string[]>(`return [...document.querySelectorAll('.nv-uplink-model .okit-model-bar-select option')].map((o) => o.textContent ?? '');`);
    record(ML, flach !== null, `ohne Manager: ${flach ? flach.gruppen.length : "?"} Gruppen, Optionen ${JSON.stringify(optionen)} (soll: keine Gruppe, die lokalen Modelle nv-lokal-a/b)`);
  } finally {
    if (manager) await entferneFakeManager(cdp, { invalidiere: [PLUGIN_ID] }).catch(() => undefined);
    await cdp.evaluate(`
      const p = app.plugins.plugins[${P}]; const v = window.__nvVorherGruppen;
      if (v) { p.settings.llmEndpoints = v.eps; p.settings.choice = v.choice; await p.saveSettings(); delete window.__nvVorherGruppen; }
      p.llm.invalidate(); p.cipherUplink = null; p.cipherSession.reset(); return true;`).catch(() => undefined);
    await stub.stop().catch(() => undefined);
  }
}

/** S-a … S-c (Welle 35, Kit-Baustein status-bar-item): der Statusleisten-Schalter am echten Fenster. Der Timer-Eintrag steht nur bei laufender Mission; der Schalter in den
 *  Einstellungen (Zeile „Status bar“) wird am echten Toggle der Einstellungen umgelegt, nicht über `setVisible`. Gemessen wird das Element in `.status-bar` des Hauptfensters. */
async function checkStatusBar(cdp: Cdp, port: number, vault: string | undefined): Promise<void> {
  console.log("\nS-a … S-c · Statusleisten-Schalter");
  const [SA, SB, SC] = GRUPPEN.statusleiste;
  const P = JSON.stringify(PLUGIN_ID);
  const EL = `document.querySelector('.status-bar .nv-statusbar')`;
  const lies = () => cdp.evaluate<{ da: boolean; sichtbar: boolean; text: string }>(`
    const e = ${EL};
    return { da: Boolean(e), sichtbar: Boolean(e) && getComputedStyle(e).display !== 'none', text: e?.textContent?.trim() ?? '' };`);
  const schalter = async (): Promise<boolean | null> => {
    await cdp.evaluate(`app.setting.open(); app.setting.openTabById(${P}); await new Promise((r) => setTimeout(r, 1500)); return true;`);
    const sicht = await attachTo("settings", port, vault).catch(() => null);
    if (!sicht) { await schliesseEinstellungen(cdp); return null; }
    try {
      return await sicht.evaluate<boolean>(`
        const wurzel = document.querySelector(".modal.mod-settings") ?? document.body;
        const zeile = [...wurzel.querySelectorAll(".setting-item")].find((z) => z.querySelector(".setting-item-name")?.textContent?.trim() === "Status bar");
        const t = zeile?.querySelector(".checkbox-container");
        if (!t) return false;
        t.click();
        await new Promise((r) => setTimeout(r, 600));
        return true;`);
    } finally {
      sicht.close?.();
      await schliesseEinstellungen(cdp);
    }
  };
  await cdp.evaluate(`const p = app.plugins.plugins[${P}]; window.__nvVorherStatus = p.settings.showStatusBar; p.settings.showStatusBar = true; await p.saveSettings(); return true;`);
  try {
    await cdp.evaluate(`const p = app.plugins.plugins[${P}]; if (p.session.activeMissionId) { p.session.end(); p.restoreVim(); p.repaint(); } await p.beginMission(${JSON.stringify(PAR_MISSION)}); return true;`);
    const aktiv = await pollUntil<boolean>(cdp, `const p = app.plugins.plugins[${P}]; return p.session.state === 'active' && Boolean(p.missionEditorView()) ? true : null;`, 15_000, 250);
    if (aktiv !== true) throw new Vorbedingung("Mission startete nicht (kein aktiver Editor)");
    const a1 = await pollUntil<string>(cdp, `const e = ${EL}; const t = e?.textContent?.trim() ?? ''; return /^▸ ${PAR_MISSION} \\d\\d:\\d\\d$/.test(t) ? t : null;`, 8_000, 250);
    await new Promise((r) => setTimeout(r, 2200));
    const a2 = (await lies()).text;
    record(SA, a1 !== null && a2 !== "" && a2 !== a1, `Eintrag „${a1 ?? (await lies()).text}“, 2,2 s später „${a2}“ (soll: zwei verschiedene Zählerstände derselben Mission)`);

    const geklickt = await schalter();
    if (geklickt !== true) throw new Vorbedingung("Zeile „Status bar“ mit Schalter in den Einstellungen nicht gefunden");
    await new Promise((r) => setTimeout(r, 1200));
    const aus = await lies();
    const lauf = await cdp.evaluate<{ gespeichert: boolean; zustand: string; kennung: string | null }>(`
      const p = app.plugins.plugins[${P}];
      return { gespeichert: p.settings.showStatusBar, zustand: p.session.state, kennung: p.session.activeMissionId ?? null };`);
    record(SB, !aus.da && lauf.gespeichert === false && lauf.zustand === "active" && lauf.kennung === PAR_MISSION,
      `nach dem Klick: Eintrag ${aus.da ? "NOCH DA (" + aus.text + ")" : "abgehängt"}, showStatusBar=${lauf.gespeichert}, Mission ${lauf.kennung} ${lauf.zustand}`);

    await schalter();
    const an = await pollUntil<string>(cdp, `const e = ${EL}; const t = e?.textContent?.trim() ?? ''; return /^▸ ${PAR_MISSION} \\d\\d:\\d\\d$/.test(t) ? t : null;`, 8_000, 250);
    const ein = await lies();
    const mm = (t: string) => { const m = /(\d\d):(\d\d)$/.exec(t); return m ? Number(m[1]) * 60 + Number(m[2]) : -1; };
    record(SC, an !== null && ein.sichtbar && mm(an) >= mm(a2) && mm(an) - mm(a2) < 60,
      `Eintrag „${an ?? ein.text}“ (sichtbar ${ein.sichtbar}); Zählerstand vorher ${a2}, nachher ${an ?? "?"} (soll: weitergezählt, nicht bei 00:00 neu)`);
  } finally {
    await cdp.evaluate(`
      const p = app.plugins.plugins[${P}];
      if (p.session.activeMissionId) { p.session.end(); p.restoreVim(); p.repaint(); }
      if ('__nvVorherStatus' in window) { p.settings.showStatusBar = window.__nvVorherStatus; delete window.__nvVorherStatus; await p.saveSettings(); }
      return true;`).catch(() => undefined);
  }
}

/** P-a … P-g: Pause-Lifecycle der Mission am echten Obsidian (Notizwechsel, Statusleiste, Banner, Vim-Option).
 *  Die Banner-Schwelle ist die kleinste, die die Einstellung zulässt (1 Minute; 0 schaltet das Banner ab), der Lauf wartet sie ab. */
async function checkPauseLifecycle(cdp: Cdp): Promise<void> {
  console.log("\nP-a … P-g · Pause-Lifecycle (wartet die Banner-Schwelle von 1 min ab)");
  const [PA, PB, PC, PD, PE, PF, PG] = GRUPPEN.pause;
  const P = JSON.stringify(PLUGIN_ID);
  const ANDERE = "Smoke-Pause.md";
  interface Lage { vim: boolean; datei: string | null; zustand: string; mission: string | null; uhr: number; tasten: number; leiste: string; banner: boolean; knoepfe: string[] }
  const lage = () => cdp.evaluate<Lage>(`
    const p = app.plugins.plugins[${P}];
    const b = document.querySelector('.nv-paused-banner');
    return {
      vim: Boolean(app.vault.getConfig('vimMode')),
      datei: app.workspace.getActiveFile()?.path ?? null,
      zustand: p.session.state,
      mission: p.session.notePath ?? null,
      uhr: p.session.state === 'idle' ? 0 : p.session.elapsedMs(),
      tasten: p.session.state === 'idle' ? 0 : p.session.metrics.getKeystrokes(),
      leiste: document.querySelector('.status-bar .nv-statusbar')?.textContent?.trim() ?? '',
      banner: Boolean(b) && b.getClientRects().length > 0,
      knoepfe: b ? [...b.querySelectorAll('.nv-btn-return, .nv-btn-abort')].map((x) => x.textContent) : [],
    };`);
  const taste = () => cdp.evaluate(`
    const cm = app.workspace.activeLeaf?.view?.editor?.cm;
    if (!cm) return false;
    cm.contentDOM.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }));
    await new Promise((r) => setTimeout(r, 200));
    return true;`);
  const verlasse = () => cdp.evaluate(`
    await app.workspace.getLeaf(false).openFile(app.vault.getAbstractFileByPath(${JSON.stringify(ANDERE)}));
    await new Promise((r) => setTimeout(r, 1500));
    return true;`);
  const starte = async (vimVorher: boolean): Promise<void> => {
    await cdp.evaluate(`
      const p = app.plugins.plugins[${P}];
      if (p.session.activeMissionId) { p.session.end(); p.restoreVim(); p.repaint(); }
      app.vault.setConfig('vimMode', ${vimVorher}); app.workspace.updateOptions();
      return true;`);
    await openHub(cdp);
    if (!(await selectTab(cdp, "MISSIONS"))) throw new Vorbedingung("Reiter MISSIONS nicht gefunden");
    const geklickt = await cdp.evaluate<boolean>(`
      const row = [...document.querySelectorAll('.nv-mission')].find((r) => r.querySelector('.nv-mission-id')?.textContent.trim() === ${JSON.stringify(PAR_MISSION)});
      if (!row) return false;
      row.click();
      await new Promise((r) => setTimeout(r, 1200));
      document.querySelector('.nv-btn-begin')?.click();
      return true;`);
    if (!geklickt) throw new Vorbedingung(`Missionszeile ${PAR_MISSION} nicht gefunden`);
    const laeuft = await pollUntil<boolean>(cdp, `const p = app.plugins.plugins[${P}]; return p.session.state === 'active' && app.workspace.getActiveFile()?.path === p.session.notePath && p.missionEditorView() ? true : null;`, 15_000, 250);
    if (laeuft !== true) throw new Vorbedingung("Mission startete nicht (Zustand nicht active oder Missionsnotiz nicht aktiv)");
    await new Promise((r) => setTimeout(r, 1000));
  };

  await cdp.evaluate(`
    const p = app.plugins.plugins[${P}];
    window.__nvVorherPause = { vim: app.vault.getConfig('vimMode'), autoVim: p.settings.autoVim, minuten: p.settings.pausedBannerMinutes };
    p.settings.autoVim = true; p.settings.pausedBannerMinutes = 1; await p.saveSettings();
    if (!app.vault.getAbstractFileByPath(${JSON.stringify(ANDERE)})) await app.vault.create(${JSON.stringify(ANDERE)}, 'x\\n');
    return true;`);
  try {
    await starte(false);
    const a0 = await lage();
    await taste();
    const a1 = await lage();
    record(PA, a1.vim && /^▸ /.test(a1.leiste) && !/PAUSED/.test(a1.leiste) && a1.tasten > a0.tasten,
      `Vim ${a1.vim} (vorher aus), Leiste „${a1.leiste}“, Tasten ${a0.tasten} → ${a1.tasten}`);

    await verlasse();
    const b1 = await lage();
    const hinweis = await cdp.evaluate<boolean>(`return [...document.querySelectorAll('.notice')].some((n) => n.textContent.includes('Mission paused'));`);
    await new Promise((r) => setTimeout(r, 2500));
    const b2 = await lage();
    record(PB, b1.zustand === "paused" && /PAUSED/.test(b1.leiste) && hinweis && !b1.vim && b2.uhr === b1.uhr,
      `Zustand ${b1.zustand}, Leiste „${b1.leiste}“, Hinweis ${hinweis}, Vim ${b1.vim}, Uhr ${b1.uhr} → ${b2.uhr} ms`);

    const gesendet = await taste();
    const c = await lage();
    record(PC, gesendet === true && c.datei === ANDERE && c.tasten === b2.tasten,
      `Taste an ${c.datei} ${gesendet ? "gesendet" : "NICHT gesendet (kein Editor)"}, Zähler ${b2.tasten} → ${c.tasten}`);

    await pollUntil<boolean>(cdp, "return document.querySelector('.nv-paused-banner') ? true : null;", 75_000, 1_000);
    const d = await lage();
    record(PD, d.banner && d.knoepfe.length === 2, `Banner ${d.banner ? "sichtbar" : "fehlt"}, Knöpfe ${JSON.stringify(d.knoepfe)}`);

    await cdp.evaluate(`document.querySelector('.nv-paused-banner .nv-btn-return')?.click(); await new Promise((r) => setTimeout(r, 2000)); return true;`);
    const e1 = await lage();
    await new Promise((r) => setTimeout(r, 1500));
    const e2 = await lage();
    record(PE, e1.zustand === "active" && e1.datei === e1.mission && !e1.banner && e2.uhr > e1.uhr && e1.vim,
      `Zustand ${e1.zustand}, aktiv ${e1.datei} (Mission ${e1.mission}), Banner ${e1.banner}, Uhr ${e1.uhr} → ${e2.uhr} ms, Vim ${e1.vim}`);

    await verlasse();
    await pollUntil<boolean>(cdp, "return document.querySelector('.nv-paused-banner') ? true : null;", 75_000, 1_000);
    const vorAbbruch = await lage();
    await cdp.evaluate(`document.querySelector('.nv-paused-banner .nv-btn-abort')?.click(); await new Promise((r) => setTimeout(r, 2000)); return true;`);
    const f = await lage();
    record(PF, vorAbbruch.banner && f.zustand === "idle" && !f.banner && !f.vim,
      `vor dem Klick Banner ${vorAbbruch.banner}; danach Zustand ${f.zustand}, Banner ${f.banner}, Vim ${f.vim}`);

    await starte(true);
    await verlasse();
    const g = await lage();
    record(PG, g.zustand === "paused" && g.vim, `Zustand ${g.zustand}, Vim ${g.vim} (vor dem Start an)`);
  } finally {
    await cdp.evaluate(`
      const p = app.plugins.plugins[${P}];
      if (p.session.activeMissionId) { p.session.end(); p.restoreVim(); p.repaint(); }
      const v = window.__nvVorherPause;
      if (v) { p.settings.autoVim = v.autoVim; p.settings.pausedBannerMinutes = v.minuten; app.vault.setConfig('vimMode', v.vim); app.workspace.updateOptions(); delete window.__nvVorherPause; await p.saveSettings(); }
      const andere = app.vault.getAbstractFileByPath(${JSON.stringify(ANDERE)});
      if (andere) await app.vault.delete(andere);
      return true;`).catch(() => undefined);
  }
}

/** W1–W3 (Welle 15, Verbindungs-Tausch): was der Tausch dem Spieler zusagt, am echten Plugin gemessen.
 *  W1 Schlüssel verlässt `data.json` (Klartext-Schlüssel gesetzt, `resolve({ force: true })`, Datei gelesen —
 *  ohne vorher gesetzten Schlüssel misst der Punkt nichts), W2 der Schlüssel kommt als Bearer-Header am Draht an,
 *  W3 ein Bearer-Token im Text geht als Platzhalter hinaus und kommt im Ergebnis im Original zurück. */
async function checkConnectionSwap(cdp: Cdp): Promise<void> {
  const modell = "qwen/qwen3.8-27b";
  const schluessel = "sk-nv-smoke-0123456789abcdef";
  const token = "Bearer abcdefghijklmnop1234567890";
  const fake = await starteFakeEndpunkt(modell, true);
  try {
    await cdp.evaluate(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      if (!("__nvVorherW" in window)) window.__nvVorherW = JSON.parse(JSON.stringify(p.settings.llmEndpoints));
      p.settings.llmEndpoints = [{ url: ${JSON.stringify(fake.url)}, model: ${JSON.stringify(modell)}, apiKey: ${JSON.stringify(schluessel)} }];
      p.llm.invalidate();
      await p.llm.resolve({ force: true });
      await p.saveSettings();
      return true;
    `);
    const z = await cdp.evaluate<{ imSpeicher: boolean; secretId: boolean; datei: boolean }>(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      const raw = await app.vault.adapter.read(app.vault.configDir + "/plugins/" + ${JSON.stringify(PLUGIN_ID)} + "/data.json");
      const ep = p.settings.llmEndpoints[0] || {};
      return { imSpeicher: JSON.stringify(p.settings.llmEndpoints).includes(${JSON.stringify(schluessel)}), secretId: Boolean(ep.secretId), datei: raw.includes(${JSON.stringify(schluessel)}) };
    `);
    record(
      "W1 Kein apiKey in data.json (Schlüssel liegt im Schlüsselbund)",
      !z.imSpeicher && !z.datei && z.secretId,
      `Settings enthalten Schlüssel: ${z.imSpeicher}, data.json enthält Schlüssel: ${z.datei}, secretId gesetzt: ${z.secretId}`,
    );
    const antwort = await cdp.evaluate<{ ok: boolean; content: string }>(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      const r = await p.llm.complete({ messages: [{ role: "user", content: ${JSON.stringify(`why does this fail: ${token}`)} }] });
      return { ok: r.ok, content: r.ok ? r.content : String(r.detail) };
    `);
    const auth = String(fake.headers[0]?.authorization ?? "");
    record(
      "W2 Der Schlüssel kommt aus dem Schlüsselbund als Bearer-Header am Draht an",
      auth === `Bearer ${schluessel}`,
      auth === "" ? "kein Authorization-Header" : auth === `Bearer ${schluessel}` ? "Bearer <Schlüssel> am Draht" : "Header weicht ab",
    );
    const gesendet = JSON.stringify(fake.bodies[0] ?? {});
    record(
      "W3 Schwärzung: Token geht als Platzhalter hinaus und kommt im Original zurück",
      !gesendet.includes("abcdefghijklmnop1234567890") && gesendet.includes("[redacted-") && antwort.ok && antwort.content.includes("abcdefghijklmnop1234567890"),
      `am Draht ${gesendet.includes("abcdefghijklmnop1234567890") ? "KLARTEXT" : gesendet.includes("[redacted-") ? "Platzhalter" : "weder noch"}, im Ergebnis ${antwort.content.includes("abcdefghijklmnop1234567890") ? "Original" : "ohne Original"}`,
    );
  } finally {
    await cdp.evaluate(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      const v = window.__nvVorherW;
      if (v) {
        const sid = p.settings.llmEndpoints[0] && p.settings.llmEndpoints[0].secretId;
        if (sid && app.secretStorage) app.secretStorage.setSecret(sid, "");
        p.settings.llmEndpoints = v; delete window.__nvVorherW;
        await p.saveSettings();
      }
      p.llm.invalidate();
      return true;
    `).catch(() => undefined);
    await fake.stop();
  }
}

/** W4 (Welle 18): die Kontextlänge steht an der Endpunkt-Zeile (Kit-Zeile `.okit-ep-context`, kommt aus
 *  `renderSettings`). Zwei Fake-Endpunkte melden verschiedene Längen; nach dem Wechsel und neuem Öffnen des
 *  Tabs zeigt die Zeile die neue. Gegenprobe: ein Endpunkt, der keine Länge meldet, bekommt keine Zeile — sonst
 *  wäre der Punkt auch grün, wenn die Zeile ein fester Text wäre. */
async function checkContextFollows(cdp: Cdp, port: number, vault: string | undefined): Promise<void> {
  const name = "W4 Kontextlänge steht an der Endpunkt-Zeile";
  const a = await starteFakeEndpunkt("ctx-a", false, 1111);
  const b = await starteFakeEndpunkt("ctx-b", false, 2222);
  const c = await starteFakeEndpunkt("ctx-c", false);
  const setze = (fake: { url: string }, modell: string): string => `
    const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
    p.settings.llmEndpoints = [{ url: ${JSON.stringify(fake.url)}, model: ${JSON.stringify(modell)} }];
    p.llm.invalidate();
    await p.llm.resolve({ force: true });
    return true;`;
  const oeffne = `
    app.setting.open();
    app.setting.openTabById(${JSON.stringify(PLUGIN_ID)});
    await new Promise((r) => setTimeout(r, 2500));
    return true;`;
  let sicht = null as Awaited<ReturnType<typeof attachTo>> | null;
  try {
    await cdp.evaluate(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      if (!("__nvVorherCtx" in window)) window.__nvVorherCtx = JSON.parse(JSON.stringify(p.settings.llmEndpoints));
      return true;`);
    const zeile = `
      const t = [...document.querySelectorAll(".okit-ep-context")].map((e) => e.textContent.trim());
      return t.length ? t.join(" | ") : null;`;
    const messe = async (fake: { url: string }, modell: string, erwartet: string | null): Promise<string | null> => {
      await cdp.evaluate(setze(fake, modell));
      await schliesseEinstellungen(cdp);
      await cdp.evaluate(oeffne);
      sicht?.close?.();
      sicht = await attachTo("settings", port, vault).catch(() => null);
      if (!sicht) return "kein Einstellungen-Fenster";
      if (erwartet === null) {
        await new Promise((r) => setTimeout(r, 3000));
        return await sicht.evaluate<string | null>(zeile);
      }
      return pollUntil<string>(sicht, zeile.replace("return t.length", `return t.join(" | ") === ${JSON.stringify(erwartet)} && t.length`), 8_000, 300).catch(() => null);
    };
    const erst = await messe(a, "ctx-a", "Context: loaded 1,111 tokens");
    if (erst === "kein Einstellungen-Fenster") throw new Vorbedingung("kein Einstellungen-Fenster am Port");
    const danach = await messe(b, "ctx-b", "Context: loaded 2,222 tokens");
    const ohne = await messe(c, "ctx-c", null);
    record(
      name,
      erst !== null && danach !== null && ohne === null,
      `A: ${erst ?? "keine Zeile"}; nach Wechsel auf B: ${danach ?? "keine/falsche Zeile"}; Gegenprobe ohne Länge: ${ohne ?? "keine Zeile (soll so sein)"}`,
    );
  } finally {
    await cdp.evaluate(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      if ("__nvVorherCtx" in window) { p.settings.llmEndpoints = window.__nvVorherCtx; delete window.__nvVorherCtx; }
      p.llm.invalidate();
      return true;`).catch(() => undefined);
    await schliesseEinstellungen(cdp);
    sicht?.close?.();
    await a.stop();
    await b.stop();
    await c.stop();
  }
}

/** N1: der Abschnitt „Request" in den Einstellungen — zweites Öffnen des Tabs (das erste macht R6),
 *  also auch der Beleg, dass der Tab beim erneuten Öffnen die Session neu liest („Last request"
 *  nach N2). Dann zwei Bearbeitungen hintereinander (Überschreiben, Zurücksetzen): der Abschnitt
 *  darf dazwischen nicht zuklappen (Pilot lingotuner: im grünen Smoke unsichtbar). */
async function checkRequestSection(cdp: Cdp, port: number, vault: string | undefined): Promise<void> {
  const name = "N1 Abschnitt Request";
  const n1Stub = await startLlmStub({ models: ["qwen3.8-nv-n1"] });
  // Die Denkstufen-Zeile gibt es nur für ein Modell, dessen Familie das Kit kennt; ohne Endpunkt oder mit „stub“ fehlt sie (Kit seit 0.73.0).
  await cdp.evaluate(`
    const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
    if (!("__nvVorherN1" in window)) window.__nvVorherN1 = JSON.parse(JSON.stringify(p.settings.llmEndpoints));
    p.settings.llmEndpoints = [{ url: ${JSON.stringify(n1Stub.url)}, model: 'qwen3.8-nv-n1' }];
    p.llm.invalidate();
    await p.llm.resolve({ force: true });   // der Tab zeigt Familie und Stufen nur aus einer fertigen Auflösung
    return true;
  `);
  await cdp.evaluate(`
    app.setting.open();
    app.setting.openTabById(${JSON.stringify(PLUGIN_ID)});
    await new Promise((r) => setTimeout(r, 1500));
    return true;
  `);
  const sicht = await attachTo("settings", port, vault).catch(() => null);
  if (!sicht) {
    await schliesseEinstellungen(cdp);
    await n1Stub.stop().catch(() => undefined);
    throw new Vorbedingung("kein Einstellungen-Fenster am Port");
  }
  const abschnitt = `
    const wurzel = document.querySelector(".modal.mod-settings") ?? document.body;
    const kopf = [...wurzel.querySelectorAll(".okit-collapsible-header")].find((h) => h.textContent.trim() === "Request");
    const koerper = kopf ? kopf.nextElementSibling : null;
  `;
  try {
    // Aufklappen (Standard: zu) — ein echter Klick auf den Kopf, wie ihn der Nutzer macht.
    const offen = await sicht.evaluate<{ gefunden: boolean; offen: boolean }>(`
      ${abschnitt}
      if (!kopf) return { gefunden: false, offen: false };
      if (koerper.classList.contains("is-collapsed")) kopf.click();
      await new Promise((r) => setTimeout(r, 400));
      return { gefunden: true, offen: !koerper.classList.contains("is-collapsed") };
    `);
    if (!offen.gefunden) throw new Vorbedingung("Kopf „Request“ fehlt in den Einstellungen");
    const inhalt = await sicht.evaluate<{ namen: string[]; letzte: string | null; status: string | null }>(`
      ${abschnitt}
      // Die Auflösung des Endpunkts läuft im Hintergrund und zeichnet den Tab einmal neu; die Denkstufen-Zeile erscheint erst danach (bis zu 8 s warten).
      for (let i = 0; i < 32; i++) {
        const k = [...document.querySelectorAll(".modal.mod-settings .okit-collapsible-header")].find((h) => h.textContent.trim() === "Request")?.nextElementSibling;
        if (k && [...k.querySelectorAll(".setting-item-name")].some((n) => n.textContent.trim() === "Thinking level")) break;
        await new Promise((r) => setTimeout(r, 250));
      }
      return {
        namen: [...koerper.querySelectorAll(".setting-item-name")].map((n) => n.textContent.trim()),
        letzte: koerper.querySelector("pre.okit-request-last")?.textContent ?? null,
        status: koerper.querySelector(".okit-request-status")?.textContent?.trim() ?? null,
      };
    `);
    const erwartet = ["Companion", "Temperature (temperature)", "Token budget (max_tokens)", "Thinking level", "Last request"];
    const fehlt = erwartet.filter((n) => !inhalt.namen.includes(n));
    record(`${name} ist vorhanden, klappt auf und zeigt Modus, Felder und Denkstufe`,
      offen.offen && fehlt.length === 0 && inhalt.namen.some((n) => n.startsWith("Family:")),
      fehlt.length === 0 ? `${inhalt.namen.length} Zeilen, kein Feld fehlt` : `fehlt: ${fehlt.join(", ")} (Zeilen: ${inhalt.namen.join(" | ")})`);
    record("N1-2 Zweites Öffnen zeigt die Anfrage aus N2 („Last request“ ist frisch)",
      inhalt.letzte !== null && inhalt.letzte.includes('"temperature"') && inhalt.letzte.includes('"max_tokens"'),
      inhalt.letzte !== null ? `Aufzeichnung: ${inhalt.letzte.replace(/\s+/g, " ").slice(0, 80)}` : "keine Aufzeichnung — der Tab hat die Session beim erneuten Öffnen nicht neu gelesen");

    // --- N1-3: zwei Bearbeitungen hintereinander, der Abschnitt bleibt offen ---------------
    const setzen = await sicht.evaluate<boolean>(`
      ${abschnitt}
      const inp = koerper.querySelector('input[data-field="temperature"]');
      if (!inp) return false;
      inp.focus(); inp.value = "0.3"; inp.dispatchEvent(new Event("blur"));
      return true;
    `);
    const nachSetzen = setzen ? await pollUntil<{ eigen: boolean; offen: boolean }>(sicht, `
      ${abschnitt}
      const inp = koerper?.querySelector('input[data-field="temperature"]');
      if (!inp || !inp.classList.contains("okit-request-own")) return null;
      return { eigen: true, offen: !koerper.classList.contains("is-collapsed") };
    `, 8_000, 300).catch(() => null) : null;
    const zuruecksetzen = nachSetzen ? await sicht.evaluate<boolean>(`
      ${abschnitt}
      const inp = koerper.querySelector('input[data-field="temperature"]');
      const zeile = inp.closest(".setting-item");
      const knopf = zeile.querySelector('[aria-label="Reset"]');
      if (!knopf) return false;
      knopf.click();
      return true;
    `) : false;
    const nachReset = zuruecksetzen ? await pollUntil<{ offen: boolean; eigenWeg: boolean }>(sicht, `
      ${abschnitt}
      const inp = koerper?.querySelector('input[data-field="temperature"]');
      if (!inp || inp.classList.contains("okit-request-own")) return null;
      return { offen: !koerper.classList.contains("is-collapsed"), eigenWeg: inp.value === "" };
    `, 8_000, 300).catch(() => null) : null;
    const gespeichert = await cdp.evaluate<string>(`return JSON.stringify(app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}].settings.request.overrides);`);
    record("N1-3 Überschreiben und Zurücksetzen nacheinander: Abschnitt bleibt offen, Wert wird gespeichert und wieder gelöscht",
      Boolean(nachSetzen?.offen) && Boolean(nachReset?.offen) && Boolean(nachReset?.eigenWeg) && gespeichert === "{}",
      !setzen ? "Temperatur-Feld nicht gefunden"
        : !nachSetzen ? "Überschreibung kam nicht an (Feld nicht als eigen markiert)"
        : !zuruecksetzen ? "Zurücksetzen-Knopf fehlt"
        : !nachReset ? "Zurücksetzen griff nicht"
        : `nach Überschreiben ${nachSetzen.offen ? "offen" : "ZU"}, nach Zurücksetzen ${nachReset.offen ? "offen" : "ZU"}, gespeichert ${gespeichert}`);
  } finally {
    // Vorwert zurück, falls der Lauf mitten in der Überschreibung abbrach.
    await cdp.evaluate(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      if (p.settings.request && p.settings.request.overrides && p.settings.request.overrides.companion) {
        delete p.settings.request.overrides.companion;
        await p.saveSettings();
      }
      return true;
    `).catch(() => undefined);
    await cdp.evaluate(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      if ("__nvVorherN1" in window) { p.settings.llmEndpoints = window.__nvVorherN1; delete window.__nvVorherN1; p.llm.invalidate(); }
      return true;
    `).catch(() => undefined);
    await n1Stub.stop().catch(() => undefined);
    sicht.close?.();
    await schliesseEinstellungen(cdp);
  }
}

async function messeEinstellungenNv(
  cdp: Cdp, port: number, vault: string | undefined,
): Promise<{ baustein: boolean; zeilen: number } | null> {
  await cdp.evaluate(`
    app.setting.open();
    app.setting.openTabById(${JSON.stringify(PLUGIN_ID)});
    await new Promise((r) => setTimeout(r, 1500));
    return true;
  `);
  const sicht = await attachTo("settings", port, vault).catch(() => null);
  if (!sicht) { await schliesseEinstellungen(cdp); return null; }
  try {
    return await sicht.evaluate(`
      const wurzel = document.querySelector(".modal.mod-settings") ?? document.body;
      return {
        // Die Zeile des Bausteins (Name „Endpoints come from the LLM Endpoint Manager“), nicht irgendein
        // Text mit dem Produktnamen: der Request-Abschnitt nennt ihn seit obsidian-kit 0.59.0 im Hinweis.
        baustein: [...wurzel.querySelectorAll(".setting-item-name")].some((e) => /come from the LLM Endpoint Manager|kommen vom LLM Endpoint Manager/.test(e.textContent ?? "")),
        zeilen: wurzel.querySelectorAll(".okit-ep-row").length,
      };
    `);
  } finally {
    sicht.close?.();
    await schliesseEinstellungen(cdp);
  }
}

/** R6: die Hilfe-Zeile (UI-STANDARD §8) ist die erste Zeile des Tabs, mit Doku-Knopf und Bug-Icon. */
async function checkHelpRow(cdp: Cdp, port: number, vault: string | undefined): Promise<void> {
  const name = "R6 Hilfe-Zeile steht als erste Zeile der Einstellungen, mit Doku-Knopf und Bug-Icon";
  await cdp.evaluate(`
    app.setting.open();
    app.setting.openTabById(${JSON.stringify(PLUGIN_ID)});
    await new Promise((r) => setTimeout(r, 1500));
    return true;
  `);
  const sicht = await attachTo("settings", port, vault).catch(() => null);
  if (!sicht) {
    await schliesseEinstellungen(cdp);
    throw new Vorbedingung("kein Einstellungen-Fenster am Port");
  }
  try {
    const d = await sicht.evaluate<{ name: string | null; knoepfe: string[]; bug: number }>(`
      const wurzel = document.querySelector(".modal.mod-settings") ?? document.body;
      const erste = wurzel.querySelector(".vertical-tab-content .setting-item");
      return {
        name: erste?.querySelector(".setting-item-name")?.textContent?.trim() ?? null,
        knoepfe: erste ? [...erste.querySelectorAll("button")].map((b) => b.textContent.trim()) : [],
        bug: erste ? erste.querySelectorAll(".clickable-icon svg.lucide-bug, .clickable-icon svg.bug").length : 0,
      };
    `);
    record(name, d.name === "Help" && d.knoepfe.length === 1 && d.bug === 1,
      `erste Zeile "${d.name ?? "—"}", Knoepfe ${JSON.stringify(d.knoepfe)}, Bug-Icon: ${d.bug}`);
  } finally {
    sicht.close?.();
    await schliesseEinstellungen(cdp);
  }
}

async function checkEndpointSource(cdp: Cdp, port: number, vault: string | undefined): Promise<void> {
  // Der Punkt stellt seinen Gegenstand selbst her: eine lokale Liste mit einem toten Endpunkt,
  // unabhaengig davon, was der Vault gerade traegt. Der Vorwert liegt als window-Global, damit
  // ihn auch der Abbruch-Handler zurueckstellen kann.
  await cdp.evaluate(`
    const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
    if (!("__nvVorherEps" in window)) window.__nvVorherEps = JSON.parse(JSON.stringify(p.settings.llmEndpoints));
    p.settings.llmEndpoints = [{ url: "http://127.0.0.1:9", model: "nv-lokal" }];
    p.llm.invalidate();
    return true;
  `);
  try {
    await checkEndpointSourceMessung(cdp, port, vault);
  } finally {
    await cdp.evaluate(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      if ("__nvVorherEps" in window) { p.settings.llmEndpoints = window.__nvVorherEps; delete window.__nvVorherEps; }
      p.llm.invalidate();
      return true;
    `).catch(() => undefined);
  }
}

async function checkEndpointSourceMessung(cdp: Cdp, port: number, vault: string | undefined): Promise<void> {
  const lokal = await aufloesungNv(cdp);
  await installiereManager(cdp);
  try {
    const m = await messeEinstellungenNv(cdp, port, vault);
    if (!m) {
      unmeasured("R5-1 Manager an: Settings zeigen den Baustein statt der lokalen Liste", "kein Einstellungen-Fenster am Port");
    } else {
      record(
        "R5-1 Manager an: Settings zeigen den Baustein statt der lokalen Liste",
        m.baustein && m.zeilen === 0,
        `Baustein ${m.baustein ? "da" : "FEHLT"} · ${m.zeilen} lokale Zeile(n) (.okit-ep-row) sichtbar`,
      );
    }
    const r = await aufloesungNv(cdp);
    record(
      "R5-2 Manager an: der Resolver nimmt Manager-Endpunkt und Default-Modell",
      r.url === MGR_URL && r.model === MGR_MODEL && lokal.url !== MGR_URL,
      `${r.url} · Modell ${r.model} (ohne Manager: ${lokal.url ?? "kein Endpunkt"})`,
    );
  } finally {
    await entferneManager(cdp);
  }
  const m3 = await messeEinstellungenNv(cdp, port, vault);
  const r3 = await aufloesungNv(cdp);
  if (!m3) {
    unmeasured("R5-3 Manager aus: lokale Liste zurueck (Gegenprobe zu R5-1/R5-2)", "kein Einstellungen-Fenster am Port");
  } else {
    record(
      "R5-3 Manager aus: lokale Liste zurueck (Gegenprobe zu R5-1/R5-2)",
      !m3.baustein && m3.zeilen > 0 && r3.url !== MGR_URL,
      `${m3.zeilen} lokale Zeile(n) · Baustein ${m3.baustein ? "DA" : "weg"} · Resolver: ${r3.url ?? "kein Endpunkt"}`,
    );
  }
}

async function main(): Promise<void> {
  if (args.has("setup")) {
    setupStagingVault();
    return;
  }
  const port = Number(args.value("port") ?? "");
  if (!Number.isInteger(port) || port <= 0) {
    throw new Vorbedingung("--port <port> ist Pflicht (Zweitinstanz, siehe Kopf dieser Datei); kein Standardport.");
  }
  const vault = args.value("vault") ?? STAGING_VAULT;

  let cdp: Cdp | null = null;
  /** Vorwert außerhalb des try — er muss auch nach einem Abbruch zurückgestellt werden. */
  let collapsedBefore: unknown = null;
  // Ein SIGINT mitten im Lauf ueberspringt die einzelnen `finally`-Bloecke in
  // checkMasteryTier/checkCipherUplink NICHT im try/catch-Sinn, sondern beendet den
  // Node-Prozess sofort, bevor sie je erreicht werden. Vier Zustandssorten ueberleben das
  // sonst dauerhaft — bis zum naechsten Obsidian-Neustart, fuer die gesamte Instanz sichtbar:
  //  · Theme/Farbschema (R4-4) haengt im falschen Kombinationszustand fest.
  //  · Der CIPHER-Stub (R3) ersetzt `llm.complete`/`resolve` dauerhaft — ein echter
  //    Uplink-Aufruf landete bei der gestubbten Verbindung statt beim echten Server.
  //  · Eine aktive Mission haelt Vim-Modus/Editor-Capture fest (globale Tastatur-Wirkung).
  //  · `uiCollapsed` bleibt auf dem waehrend R2-2 gesetzten Testwert stehen.
  // Alle vier Wiederherstellungen sind idempotent (jede prueft ihre Vorbedingung selbst), die
  // Werte liegen als window-Globals (nicht als Node-Closures) — nur so erreicht sie ein
  // Handler, der unabhaengig davon feuert, WELCHE Pruef-Funktion gerade lief.
  // Seit Welle 21 ein Schritt des Abbruch-Moduls der Bruecke (`beimAbbruch`): derselbe Rueckbau laeuft im Normalweg (finally) und bei Ctrl-C,
  // idempotent, ohne zu warten. Angemeldet VOR der ersten Mutation; ohne Verbindung gibt es nichts zurueckzubauen.
  const zustandZurueck = async (): Promise<void> => {
    if (!cdp) return;
    await entferneFakeManager(cdp).catch(() => undefined);
    await cdp.evaluate(`
        const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
        const tb = window.__nvSmokeThemeBefore;
        if (p && tb) { p.settings.colorScheme = tb.scheme; await p.saveSettings(); app.vault.setConfig('theme', tb.theme); app.workspace.trigger('css-change'); }
        const r = window.__nvSmokeRestore;
        if (p && r) {
          p.llm.complete = r.complete;
          p.llm.resolve = r.resolve;
          p.llm.invalidate = r.invalidate;
          p.settings.llmEndpoints = r.endpoints;
          p.cipherUplink = null;
          p.cipherSession.reset();
        }
        if (p && p.session && p.session.activeMissionId) { p.session.end(); p.restoreVim(); p.repaint(); }
        for (const leaf of app.workspace.getLeavesOfType('markdown')) {
          if (p && leaf.view?.file?.path?.startsWith(p.settings.missionFolder)) leaf.detach();
        }
        if ("__nvVorherEps" in window && p) { p.settings.llmEndpoints = window.__nvVorherEps; delete window.__nvVorherEps; }
        if ("__nvVorherCtx" in window && p) { p.settings.llmEndpoints = window.__nvVorherCtx; delete window.__nvVorherCtx; }
        if ("__nvVorherW" in window && p) { p.settings.llmEndpoints = window.__nvVorherW; delete window.__nvVorherW; }
        if ("__nvVorherMgr" in window) {
          if (window.__nvVorherMgr === undefined) delete app.plugins.plugins["llm-endpoint-manager"];
          else app.plugins.plugins["llm-endpoint-manager"] = window.__nvVorherMgr;
          delete window.__nvVorherMgr;
        }
        const vp = window.__nvVorherPause;
        if (p && vp) { p.settings.autoVim = vp.autoVim; p.settings.pausedBannerMinutes = vp.minuten; app.vault.setConfig('vimMode', vp.vim); delete window.__nvVorherPause; await p.saveSettings?.(); }
        const cb = window.__nvSmokeCollapsedBefore;
        if (p && cb) { p.settings.uiCollapsed = cb; await p.saveSettings?.(); }
        app.workspace.detachLeavesOfType(${JSON.stringify(HUB_VIEW)});
        delete window.__nvSmokeThemeBefore;
        delete window.__nvSmokeRestore;
        delete window.__nvSmokeSawModel;
        delete window.__nvSmokeRelease;
        delete window.__nvSmokeCollapsedBefore;
        return true;
      `).catch(() => { console.log("  ! Aufraeumen im Renderer fehlgeschlagen — Vault von Hand pruefen (Theme, Vim-Modus, UPLINK-Stub)"); });
  };
  const zustand = beimAbbruch(zustandZurueck, "Testzustand im Renderer zurueckbauen");
  try {
    cdp = await attachTo("workspace", port, vault);
    if (!cdp) {
      throw new Vorbedingung(
        `Kein Obsidian-Fenster auf Port ${port} mit Vault "${vault}".\n`
        + `   Zweitinstanz starten (Rezept im Kopf dieser Datei), nicht die reguelaere Instanz neu starten.`,
      );
    }
    const live: Cdp = cdp;
    // Chromium drosselt nicht-fokussierte Fenster: ohne das ist das DOM leer und der
    // Lauf misst ein Phantom. `requireVisible` zielt auf das VERBUNDENE Fenster; ein
    // `osascript … activate` holte stattdessen die reguelaere Instanz nach vorn (Befund kl-w19).
    await requireVisible(live);

    // Vertrauensdialog, Restricted Mode und Aktivierung: zentrale Fassung. `pluginIds` sind
    // `manifest.id`s, `nurVault` der Name des Staging-Vaults.
    const vorbereitung = await bereiteInstanzVor(cdp, { pluginIds: [PLUGIN_ID], nurVault: vault, sprache: "en" });
    console.log(`   Instanz: ${vorbereitung.hinweis}`);
    await requireEnvironment(cdp, vault);
    if (args.has("reload")) {
      // Fuer die Gegenprobe: neu deployten Code uebernehmen, ohne Obsidian neu zu starten (ein Neustart wuerde den Debug-Port
      // wieder schliessen). `ladePluginNeu` laedt auch das Manifest nach (`disablePlugin`/`enablePlugin` allein tut das nicht,
      // gemessen 2026-08-19) und prueft mit `repoMainJs` vorher, dass der deployte Build der des Repos ist.
      console.log("   Plugin wird neu geladen…");
      const neu = await ladePluginNeu(cdp, PLUGIN_ID, { repoMainJs: join(process.cwd(), "main.js") });
      if (!neu.geladen) throw new Vorbedingung(`Plugin nach dem Neuladen nicht aktiv — ${neu.hinweis}`);
      console.log(`   Neu geladen: ${neu.hinweis}`);
    }
    // C0 — ein liegen gebliebener CIPHER-Stub aus einem per Ctrl-C abgebrochenen Vorlauf
    // (vor diesem Handler bzw. bei einem SIGKILL) waere sonst still UND gefaehrlich: wuerde
    // R3 spaeter unbesehen ueber ihn druebersetzen, capturete es die STUB-Funktionen als
    // "Original" und die Instanz bliebe bis zum Obsidian-Neustart permanent gestubbt. Deshalb
    // hier aktiv zurueckbauen, nicht nur melden.
    const staleStub = await cdp.evaluate<boolean>(`
      const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
      const r = window.__nvSmokeRestore;
      if (!p || !r) return false;
      p.llm.complete = r.complete;
      p.llm.resolve = r.resolve;
      p.llm.invalidate = r.invalidate;
      p.settings.llmEndpoints = r.endpoints;
      p.cipherUplink = null;
      p.cipherSession.reset();
      delete window.__nvSmokeRestore;
      delete window.__nvSmokeSawModel;
      delete window.__nvSmokeRelease;
      return true;
    `);
    record(
      C0,
      !staleStub,
      staleStub ? "Stub aus einem Vorlauf gefunden und zurueckgebaut" : "kein Rest gefunden",
    );

    collapsedBefore = await cdp.evaluate<unknown>(
      `const b = JSON.parse(JSON.stringify(app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}].settings.uiCollapsed || {}));
       window.__nvSmokeCollapsedBefore = b; return b;`,
    );
    await closeExtraLeaves(cdp);
    await openHub(cdp);

    await gruppe("tabs", () => checkTabWrap(live));

    if (!(await selectTab(cdp, "ARCHIVE"))) {
      throw new Vorbedingung("ARCHIVE-Tab nicht gefunden — falsche Plugin-Version deployt?");
    }
    await gruppe("klappen", () => checkCollapse(live));
    await gruppe("karten", () => checkCardAlignment(live));
    await gruppe("reader", () => checkReader(live));
    await gruppe("wertung", () => checkMasteryTier(live, vault));
    await gruppe("hilfe", () => checkHelpRow(live, port, vault));
    await gruppe("body", () => checkRequestBody(live));
    await gruppe("verbindung", () => checkConnectionSwap(live));
    await gruppe("kontext", () => checkContextFollows(live, port, vault));
    await gruppe("anfrage", () => checkRequestSection(live, port, vault));
    await gruppe("quelle", () => checkEndpointSource(live, port, vault));
    await gruppe("ordner", () => checkFolderHide(live));
    await gruppe("cipher", () => checkCipherUplink(live));
    await gruppe("claude", () => checkClaude(live));
    await gruppe("modellzeile", () => checkModelRow(live));
    await gruppe("modellgruppen", () => checkModelGroups(live));
    await gruppe("statusleiste", () => checkStatusBar(live, port, vault));
    await gruppe("pause", () => checkPauseLifecycle(live));
    await gruppe("echt", () => checkCipherReal(live));
  } catch (err) {
    if (err instanceof Vorbedingung) {
      console.error(`\n⛔ Abbruch — Voraussetzung nicht erfüllt:\n   ${err.message}\n`);
      console.error("   Das ist KEIN Befund am Plugin. Nichts wurde gemessen.\n");
      process.exitCode = 2;
      return;
    }
    throw err;
  } finally {
    await zustand.schliesse();
    if (istAbgebrochen()) return;
    if (cdp) {
      // Die Hub-Blätter, die dieser Lauf geöffnet hat, wieder abräumen — sonst wächst
      // ihre Zahl mit jedem Lauf (gemessen: 16 nach mehreren Durchläufen).
      await cdp
        .evaluate(`app.workspace.detachLeavesOfType(${JSON.stringify(HUB_VIEW)}); return true;`)
        .catch(() => undefined);
    }
    if (cdp && collapsedBefore !== null) {
      // Vorwert zurück: der Treiber klappt Gruppen zu und darf den Vault so nicht lassen.
      await cdp
        .evaluate(`
          const p = app.plugins.plugins[${JSON.stringify(PLUGIN_ID)}];
          p.settings.uiCollapsed = ${JSON.stringify(collapsedBefore)};
          await p.saveSettings?.();
          return true;
        `)
        .catch(() => undefined);
    }
    if (cdp) await releaseAlwaysOnTop(cdp).catch(() => undefined);
    cdp?.close();
  }

  // Die Soll-Liste ist der Nenner; `abschluss()` setzt Exit 1 bei Rot oder „nichts gemessen".
  bilanz.abschluss();
}

runDriver(main);
