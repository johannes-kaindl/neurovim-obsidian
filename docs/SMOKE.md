---
plugin: neurovim
bereich: internal
summary: "Prüfpunkte, die gegen ein laufendes Obsidian gefahren werden, nicht gegen einen Mock."
---

# GUI-Smoke — NeuroVim

Prüfpunkte, die gegen ein **laufendes** Obsidian gefahren werden, nicht gegen einen Mock. Was hier steht, kann die vitest-Suite strukturell nicht sehen: echtes Theme-CSS, Obsidians eigene `<button>`-Defaults, echte Panel-Breiten, echtes Markdown-Rendering.

> **Anlass:** Am 2026-08-15 fand ein Durchklick fünf Darstellungsfehler in THE ARCHIVE. 208 grüne Unit-Tests sahen keinen davon — alle fünf saßen in der Naht zum Host.

## Ausführen

Der Smoke läuft in einer **Zweitinstanz** mit eigenem Profil und eigenem Port (`--port` ist Pflicht); die reguläre Instanz wird nie beendet oder neu gestartet. Ein Lauf braucht den Lock für den eigenen Port.

```bash
UD=/tmp/obs-test-neurovim-obsidian; mkdir -p "$UD"
lsof -nP -iTCP:<port> -sTCP:LISTEN; pgrep -f "user-data-dir=$UD"      # beides leer
cp ~/Library/Application\ Support/obsidian/obsidian-<version>.asar "$UD"/
# $UD/obsidian.json: {"vaults":{"v":{"path":"$STAGING_VAULTS_DIR/neurovim-obsidian","ts":<ms>,"open":true}},"language":"en"}

# Bauen, Staging-Vault aus dem Fixture herstellen (Spielstand geseedet für R4)
npm run build && npm run smoke:gui -- --setup

python3 ~/.claude/hooks/obsidian-cdp-lock.py acquire --label neurovim-obsidian --intent "GUI-Smoke" --exclusive focus --port <port> --ttl 300
/Applications/Obsidian.app/Contents/MacOS/Obsidian --user-data-dir="$UD" --remote-debugging-port=<port> &

# Fahren (Default-Vault neurovim-obsidian; je Lauf ein frischer Prozess)
npm run smoke:gui -- --port <port>
npm run smoke:gui -- --port <port> --reload       # lädt das Plugin vorher neu
npm run smoke:gui -- --port <port> --ohne-modell  # R7 (echter Endpunkt) überspringen
python3 ~/.claude/hooks/obsidian-cdp-lock.py release
```

Vertrauensdialog, eingeschränkter Modus und Aktivierung erledigt der Treiber selbst (`bereiteInstanzVor`). Die Bilanz hat vier Zustände: grün, rot, übersprungen (nicht anwendbar, z. B. R4 außerhalb des Staging-Vaults) und **nichts gemessen** (Gegenstand nicht erreicht, z. B. R7 ohne geladenes Modell auf `:1234`); Rot und „nichts gemessen" setzen Exit 1, ein Abbruch Exit 2. Der Nenner ist die Soll-Liste im Treiber.

`--reload` schaltet das Plugin im laufenden Obsidian aus und wieder ein, damit neu deployter Code übernommen wird — ein Obsidian-Neustart würde den Debug-Port schließen.

## Prüfpunkte

| # | Prüft | Gemessener Effekt |
|---|---|---|
| R2-1 | Tab-Leiste bleibt bei schmaler Sidebar bedienbar | Kein Tab ragt über die Panel-Kante **und** kein Label ist abgeschnitten (`scrollWidth > clientWidth`), bei per `rightSplit.setSize(240)` verschmälerter Sidebar |
| R2-2 | Archiv-Gruppen klappen zu | Karten verschwinden, `aria-expanded=false`, Zähler bleibt im Kopf stehen, Zustand steht in `settings.uiCollapsed` |
| R2-3 | Reader folgt dem CRT-Schema | Hintergrund des Modals **gleich** dem des Hub-Panes — beide aus derselben Palette |
| R2-4 | ASCII-Rahmen brechen nicht um | Gerenderte Zeilenzahl ≤ Textzeilenzahl + 1; dazu: kein sichtbarer Kopier-Knopf |
| R2-5 | Karten richten sich einheitlich aus | Abzeichen der offenen (`<button>`) und der gesperrten (`<div>`) Karte beginnen an derselben x-Position |

**Nicht automatisiert** (bleibt Hand-Runde): „wirkt der Gruppenkopf klickbar?", Ästhetik, Lesefluss. Der Treiber misst, was mechanisch entscheidbar ist — nicht, was gefällt.

## Warum diese Messungen und nicht die naheliegenden

Drei Prüfpunkte waren im ersten Entwurf **im Defektfall grün**. Die Gegenprobe hat sie entlarvt; die Korrekturen stehen als Kommentar im Treiber:

- **R2-1** verschmälerte das Panel über `pane.style.width` — wirkungslos, das Blatt bekommt seine Breite vom Split. Jetzt über `app.workspace.rightSplit.setSize()`.
- **R2-3** maß die **Titelfarbe**. Die kommt aus `.nv-lore-title`, einer Regel, die es schon vor dem Fix gab. Kaputt war der *Rahmen*, also wird jetzt der Hintergrund gegen den des Hubs verglichen.
- **R2-4** maß `white-space`. Der Wert stand auch im Defektfall auf `pre` — gebrochen hat es am `code` darin. Jetzt wird der Bruch selbst gezählt (gerenderte gegen textliche Zeilen).

Merksatz: **den Schaden messen, nicht die Regel, die ihn beheben soll.**

## Durchläufe

⚠️ **Zahlen vor dem 2026-09-02 sind mit Vorbehalt zu lesen.** Bis dahin verbuchte `skipped()` einen übersprungenen Prüfpunkt als bestandenen (`passed: true`), und die Schlusszeile meldete `N/N grün` — ein Punkt, der nichts gemessen hat, war in der Zahl nicht von einem unterscheidbar, der gehalten hat. Wie viele der „8/8" vom 16.08. tatsächlich gemessen wurden, ist rückwirkend **nicht mehr feststellbar**. Seit `scripts/gui-smoke.ts` drei Zustände kennt, lautet die Bilanz `X grün · Y übersprungen · Z rot (von N)` und listet die Gründe; der Exit-Code bleibt bei Skips grün, weil ein Skip kein Fehlschlag ist — nur kein Erfolg.

| Datum | Obsidian | Ergebnis | Gegenprobe |
|---|---|---|---|
| 2026-08-16 | 1.13.7 | **8/8** | **3/8** mit ausgebauten Fixes — R2-1/R2-3/R2-4/R2-5 rot mit dem historischen Symptom (Tabs abgeschnitten; Modal `rgb(40,42,55)` gegen Hub `rgb(8,18,12)`; 5 Textzeilen auf 13 gerenderten; Abzeichen 80px gegen 11px). Die drei R2-2-Punkte blieben grün — korrekt, ihr Code war nicht Teil der Gegenprobe. |
| 2026-10-25 | 1.14.5 | **42 grün · 0 rot · 2 übersprungen · 0 nichts gemessen** (von 44; R7/R7b übersprungen mit `--ohne-modell`). Davor 39 grün · 0 rot · 2 übersprungen von 41 | CL1–CL3 je einzeln rot gemacht: (A) falscher Schlüssel im Fake-Manager → CL2 und CL3 rot; (B) kein Strom-Fehler im Stub → CL3 rot, CL1/CL2 grün; (C) der Opt-in aus `main.js` entfernt (gebaut, deployt, frischer Prozess) → CL1, CL2, CL3 rot (Backend `unknown`, keine Anfrage am Stub). |
| 2026-10-25 | 1.14.5 | **50 grün · 0 rot · 2 übersprungen · 0 nichts gemessen** (von 52; M-a bis M-h neu, R7/R7b übersprungen mit `--ohne-modell`; Baseline davor 42/0/2/0) | M-a bis M-h gegen die Quelle: (S1) der Effekt im Preact-Behälter mit wechselnder Abhängigkeit statt leerer Liste (baut bei jedem Anstrich neu) → nur M-h rot (1 von 1), der Vitest bleibt grün (er sieht die Preact-Ebene nicht); (S2) `disabled` weg → nur M-d rot; (S3) `setModel`-Aufruf weg → nur M-c rot; (S4b) die Denkstufe nicht im Stempel des Hosts → nur M-g rot; (S4) der `update()`-Effekt nach dem Anstrich weg → die Liste kommt nie an (M-a, M-b rot, der Rest „nichts gemessen“ durch den Abbruch) |
| 2026-11-14 | 1.14.x | **54 grün · 0 rot · 2 übersprungen · 0 nichts gemessen** (von 56; M-i bis M-l neu auf obsidian-kit 0.89.0, R7/R7b übersprungen mit `--ohne-modell`; Zweitinstanz Port 9769, Stand nach `b3e4948`) | Mutation `endpoints: () => []` in `modelBarHost.ts`: M-i und M-j rot (52 grün · 2 rot), nach der Wiederherstellung 54/0. Mutation `subscribe` als Nichts: alles grün — M-k trennt das Abo der Zeile nicht vom 500-ms-Takt des Hubs (siehe unten). Der Lauf davor fand drei Mängel im Treiber selbst: M-i prüfte den Hinweis-Eintrag statt „ein gesperrter Hinweis in der Gruppe“, M-j maß ohne zweiten Hörer am Fake (das Abo des Plugins hängt sich erst bei einem Layout-Ereignis an), M-d/M-g/N1 erwarteten den alten Denk-Knopf bzw. ein Modell ohne bekannte Familie |
| 2026-12-23 | 1.16.2 | **57 grün · 0 rot · 2 übersprungen · 0 nichts gemessen** (von 59; Stand 0.22.4, R7/R7b übersprungen mit `--ohne-modell`; Zweitinstanz Port 9916) | M-j an die feste Endpunktwahl (`strictChoice`) angepasst: Der erste Lauf war mit der alten Erwartung „Automatic“ rot |
| 2026-12-25 | 1.16.2 | **64 grün · 0 rot · 2 übersprungen · 0 nichts gemessen** (von 66; Commit `0a025f1`, danach nur CHANGELOG und Versionsnummern zu 0.22.5; P-a bis P-g zur Pause neu, R7/R7b übersprungen mit `--ohne-modell`; Zweitinstanz Port 9917) | keine in diesem Lauf |

Die Gegenprobe deckte außerdem **zwei Mängel im Treiber selbst** auf: `setViewState` in einer Poll-Schleife erzeugte pro Runde ein weiteres Hub-Blatt (16 verwaiste nach mehreren Läufen), und nach `enablePlugin` greift `getRightLeaf(false)` eine vom Workspace abgetrennte Hülle, die ohne Fehler ins Nichts rendert. Beides ist behoben; der Lauf räumt seine Blätter im `finally` ab.

## Abweichungen zur Vorlage (`3d-codeblocks`)

Material für die spätere Kit-Extraktion (Dach-`AGENTS.md`, Extraktions-Schwelle):

- `scripts/lib/cdp.ts` **unverändert** übernommen (Herkunftsstempel in Zeile 1; *seit dem Abend des 2026-08-16 nicht mehr im Repo, sondern importiert aus `obsidian-plugins/tools/obsidian-cdp/cdp.ts` — Extraktion vollzogen*). Genutzt werden `Cdp`, `attachTo`, `closeExtraLeaves`, `pollUntil` — die Notiz-Helfer (`openNote`, `reopenNote`, `openExisting`) braucht vim-dojo nicht: geprüft wird eine **Sidebar-View**, keine Notiz im Hauptbereich. Das ist der erste sichtbare Schnitt zwischen „Brücke" und „Notiz-Werkzeug".
- Eine verletzte Umgebungsbedingung (`Vorbedingung` aus `bilanz.ts`) bricht den Lauf mit Ansage ab (Exit 2), statt rote Prüfpunkte am Plugin zu melden (LESSONS.md 2026-08-14, paperless-storage); innerhalb einer Prüfgruppe macht sie deren offene Punkte zu „nichts gemessen".
- Neu: **`--reload`**. In `3d-codeblocks` steht das Neuladen nur als Snippet in der Anleitung; als Schalter im Treiber ist es bei jeder Gegenprobe einen Handgriff weniger.

## R3 — CIPHER-Uplink

Seit Slice A (2026-08-18) kommen Prompt-Bau, Chat-Session und Turn-Choreografie aus `@neurovim/core`. Hier unten bleibt die **Verdrahtung** (`uplink()` baut den `CorePortAdapter` aus den Settings) — und die hat in `main.ts` keine Test-Naht: Wäre sie falsch, blieben alle Kern- und Adapter-Tests grün, weil die ihre Settings vom Test bekommen statt vom Plugin.

Der Treiber **stubbt den Transport**, statt ein Modell zu befragen: geprüft wird die Verdrahtung, nicht die Antwortqualität (dafür `scripts/debrief-lab.mjs`). Damit läuft der Abschnitt auch ohne erreichbaren LLM-Endpunkt. Gepatcht wird nur im Speicher — `data.json` bleibt unberührt, der Stub wird im `finally` zurückgebaut.

| Prüfpunkt | Was er misst |
|---|---|
| R3-0 Die Frage erreicht die Verbindung | `llm.complete` bekommt die Frage des Spielers als user-Nachricht (das Modell am Draht misst N2-1) |
| R3-1 CUT behält das Teilergebnis und gibt die Eingabe frei | Der abgebrochene Turn behält seine Identität, hängt `— signal cut` an und räumt `busy` ab |
| R3-2 RST leert den Kanal | Der enteignete Turn schreibt nicht mehr in den geleerten Verlauf |
| R3-3 ein voller Turn landet als Antwort | Genau zwei Zeilen: `user`, `assistant` |

**R3-1 ist der eigentliche Punkt.** CUT und RST sehen im Code fast gleich aus, sind aber zwei Operationen: CUT lässt dem gekillten Turn die Identität (er räumt auf und zeigt sein Teilergebnis), RST enteignet ihn. Wer beides zu einer Methode zusammenzieht, strandet `busy` auf `true` und verwirft den Teiltext — beim Umzug in den Kern ist genau das passiert und nur an einem klemmenden Test aufgefallen.

## R4 — Wertungs-Anzeige (ParTier), nur im Staging-Vault

Die Tier-Anzeige aus `073f4db` ist durch Unit-Tests gedeckt, aber keiner sieht, wie sie **sitzt**. Zwei Risiken waren nur am Code belegt: die Missionszeile ist ein Grid mit drei Spalten und der Chip hängt in der dritten Zelle — ob er dort bleibt, entscheidet das Rendering; und das Badge im Result-Modal erscheint nur nach einem Lauf mit Tastenanschlägen (0 Anschläge → UNVERIFIED → kein Urteil), also nur nach einem echten Durchlauf.

Der Abschnitt braucht einen Spielstand mit gespielter Par-Mission. Im Arbeits-Vault gibt es den nicht, und dessen `data.json` ist der echte Spielstand — daran wird nichts präpariert. Deshalb läuft R4 **nur im Staging-Vault** und wird sonst als übersprungen geführt:

```bash
npm run build && npm run smoke:gui -- --setup    # Vault aus docs/images/fixture + Seed
npm run smoke:gui -- --vault neurovim-obsidian --reload
```

`--setup` baut `$STAGING_VAULTS_DIR/neurovim-obsidian` per `buildVault`, schreibt danach `scripts/smoke-fixture/plugin-data.json` als Spielstand (KATA-12 mit Bestwert 20 bei Par 22 → Gold) und öffnet den Vault über den Pfad-URI als weiteres Fenster der laufenden Instanz.

| Prüfpunkt | Was er misst |
|---|---|
| R4-1 Chip nur bei gespielter Mission mit Bestwert | KATA-12 trägt `nv-tier-gold`, M-01 (im Fixture ungespielt, Par haben seit Kern 0.2.8 alle) trägt keinen Chip |
| R4-2 Chip bricht die Missionszeile nicht um | Chip und XP-Feld stehen in derselben Zeile (die Mitten liegen näher beieinander als die kleinere der beiden Höhen; die Oberkanten zu vergleichen war zu streng, sie weichen bei verschiedener Schriftgröße bis ~3 px ab), die Zeile mit Chip ist nicht höher als eine ohne, der Chip liegt innerhalb der Meta-Zelle — gemessen, nicht die Klasse |
| R4-3 Result-Modal trägt Badge und Par | Echter Lauf: 18 Keydowns im Capture-Pfad, Lösung per `vault.modify` (denn `submit()` liest die Notiz aus dem Vault, nicht aus dem Editor), dann `◆ GOLD — PAR 20` im Modal |
| R4-4 Tier-Farben lesbar in allen vier Schema/Theme-Kombinationen | WCAG-Kontrast der drei Farbvariablen gegen den gemalten Zeilenhintergrund, je Theme (dunkel/hell) × Schema (crt/native), Schwelle 3:1; Theme und Schema werden danach zurückgestellt. Erster Lauf: hell/native Gold **1,3:1**, Silber **2,0:1** — der Befund, den die Task als „hat niemand gesehen" führte; behoben mit dunkleren Metallen unter `.theme-light .nv-native` |
| R4-5 Aktionsleiste bleibt bei langem Debrief-Text erreichbar | Wirt-Eigenschaft aus der UI-Adoption-Deklaration „stream-area" (`AGENTS.md`) — kein Kit-Modul liefert sie. 4000 Zeichen synthetischer Text im Debrief-Bereich, danach Bounding-Rect von `.nv-btn-nexus` gegen `.nv-result-body`; `max-height`/`overflow-y: auto` auf dem Body hält den Knopf erreichbar statt ihn aus dem Modal zu schieben |
| R7c Gemma-förmige Antwort: Debrief zeigt nur die Antwort, das Denken ist weg | Fake-Endpunkt (Modell `google/gemma-4-e4b`) streamt Denken ohne Öffner im `content`, dann `<channel|>`, dann die Antwort; der Debrief-Knopf im Result-Modal läuft den echten Weg (Plugin → Adapter → `onContentReset` → Modal). Gegenprobe: `onContentReset` im `CorePortAdapter` abgeklemmt, Build neu → rot, die Anzeige trägt das Denken |

### CL1–CL3 — Claude über den Manager (Welle 26)

Gegenstelle ist der zentrale LLM-Stub im Anthropic-Modus (`tools/obsidian-cdp/llm-stub.ts`: Messages-API, `x-api-key`, `anthropic-version`, `model` und `max_tokens` werden geprüft), der Manager ein Fake (`transport: "anthropic"`). Anders als R3 stubbt der Abschnitt `llm.complete` nicht: die Frage läuft über Verbindung, Kit-Client und Anthropic-Transport im Renderer bis an den Stub. Kein Schlüssel, kein Modell, kein Netz.

| # | Prüft | Gemessener Effekt |
|---|---|---|
| CL1 Fake-Manager mit Anbieter anthropic: der Endpunkt kommt nur mit Opt-in, das Plugin wählt ihn | Opt-in `transports: { anthropic: true }` in `src/vendor/kit-app/neurovim/obsidian/app.ts` | `list()` des Fakes ohne `transports` 0, mit `["http","anthropic"]` 1 (nur eine Kontrolle am Fake); die Verdrahtung beweist `plugin.llm.source()` nach frischer Auflösung: Backend `anthropic`, Familie `claude`, Modell aus dem Eintrag |
| CL2 CIPHER-Frage gegen den Claude-Stub | Frage im UPLINK-Chat | Antwort steht im Chat, der Denktext des Stubs nicht; am Draht `x-api-key` gleich dem Schlüssel, `anthropic-version`, `model`, `max_tokens` (2048, die Reserve der `claude`-Familie statt der 1024 aus `cipherRequest.ts`), `stream: true`, kein `temperature`/`top_p`/`top_k`; dass `truncated: 'error'` bei einer normalen Antwort mit Denken nicht anspringt, ist damit gemessen |
| CL3 Fehler mitten im Strom | `overloaded_error` als `event: error` nach drei Deltas | Fehlerzeile „Signal lost. Check your uplink.“ mit der Meldung der API im Detail, Eingabe wieder frei, genau eine Anfrage am Stub (der Adapter wiederholt nicht) |

### M-a bis M-h und M-m — die Modellzeile im UPLINK (Welle 27)

Gegenstelle ist der zentrale LLM-Stub mit **zwei Modellen** (`qwen3.8-nv-a`, `qwen3.8-nv-b`) und einer Antwort, die erst nach 4 s kommt (damit „CIPHER antwortet“ messbar ist). Anders als R3 stubbt der Abschnitt nichts im Plugin: die Kette ist die echte (Uplink, Verbindung, Kit-Client, XHR), nur der Endpunkt ist ein Stub. Der Hub zeichnet alle 500 ms neu.

| # | Prüft | Gemessener Effekt |
|---|---|---|
| M-a Die Modellzeile steht über dem Chat, genau einmal, und trägt ihren Namen | Host-Behälter `.nv-uplink-model` in `CipherChat.tsx` | eine Wurzel `.okit-model-bar`, vor `.nv-uplink-log`, `aria-label` „Model for CIPHER“ |
| M-b Das Dropdown listet die Modelle des Stub-Endpunkts, ohne Manager kein „Automatisch“ (ab Kit 0.171.2) | `llm.models()` am Stub, `needsModel` | Werte `qwen3.8-nv-a`, `qwen3.8-nv-b`, kein leerer; bis 0.23.0 stand der leere dabei und löschte das Modell der Zeile |
| M-c Ein Modellwechsel wirkt am Draht | `change` am Dropdown, dann eine Frage | `modelInUse`, gespeichertes Modell der Zeile und das `model` im Body der Frage am Stub sind das neue Modell |
| M-d Während CIPHER antwortet, ist die Zeile gesperrt | `disabled: () => busy` | Dropdown, Neu-laden und Denk-Steuerung gesperrt, solange die Antwort aussteht; Gegenprobe: nach der Antwort alles wieder frei |
| M-e Die Denk-Steuerung steht in der Zeile, kein zweiter Knopf | `thinking`-Option | genau ein `.okit-thinking-control`, in der Zeile |
| M-f Bei 240 px Breite läuft die Zeile nicht über | `flex-wrap` der Kit-CSS | Zeile endet im Panel, kein Kind rechts über dem Rand, Dropdown nicht auf null gedrückt |
| M-g Ein Wechsel außerhalb der Zeile erscheint ohne Bedienung | `llm.setModel` von außen, `saveSettings()` mit neuer Denkstufe | Dropdown zeigt das Modell, das Denk-Dropdown zeigt die Stufe ohne Klick (innerhalb weniger Takte) |
| M-h Die Zeile übersteht den 500-ms-Takt | Effekt mit leerer Abhängigkeitsliste, `update()` nur bei Änderung | nach 1,8 s dieselbe Wurzel und derselbe erste Eintrag (ein markierter Knoten überlebt die Takte) |
| M-m Eine zweite Zeile ohne Modell schaltet CIPHER nicht ab (ab Kit 0.171.2) | `isLlmConfigured` am Takt des Hubs | der Tab UPLINK bleibt bei [Modell, leer]; Gegenprobe im selben Lauf: bei [leer, leer] ist er weg, danach wieder da |

**M-h misst den Mechanismus, nicht das native Popup:** ein geöffnetes `<select>` ist in Chromium kein DOM-Knoten, der Treiber kann es nicht aufklappen und nicht sehen, ob es offen bleibt. Gemessen wird, dass die Einträge, aus denen es besteht, nicht neu gebaut werden; das ist die Bedingung dafür, nicht der Beweis. Das Aussehen (CRT und `native`, hell und dunkel) prüft ein Bild, kein Punkt.

### M-i bis M-l — Gruppen je Endpunkt in der Modellzeile (Welle 34, obsidian-kit 0.89.0)

Ein echter Endpoint Manager ist im Staging-Vault nicht installiert. Der Fake-Manager der zentralen Brücke (`tools/obsidian-cdp/fake-manager.ts`) liefert drei Endpunkte (`lm`, `zwei`, einer davon mit unerreichbarer Modellliste); `fakeManagerAendereMit` schaltet Endpunkte um und meldet „changed“. Die Modelle der übrigen Punkte heißen `qwen3.8-nv-a` und `qwen3.8-nv-b`: nur ein Modell mit bekannter Familie bekommt vom Kit eine Denkstufen-Liste, ein unbekanntes am Stub (Backend unbekannt) keine.

| # | Prüft | Gemessener Effekt |
|---|---|---|
| M-i Gruppen je Endpunkt | `endpoints()` des Adapters, `setChoice` | je Endpunkt eine `<optgroup>`, die unerreichbare mit gesperrtem Hinweis-Eintrag; die Wahl unter dem zweiten Endpunkt steht danach als `{ endpointId, model }` in den Einstellungen |
| M-j Verwaiste Wahl | Endpunkt abschalten, wieder einschalten | Zeile nennt den gewählten Endpunkt als abgeschaltet, mit Warnzeichen, kein anderer springt ein, die gespeicherte Wahl bleibt unverändert; wieder an: die Wahl zeigt wieder, kein Warnzeichen |
| M-k Wahl von außen | `llm.setChoice` an der Verbindung | die Zeile zeigt das neue Modell ohne Bedienung |
| M-l Gegenprobe | Fake entfernt, lokaler Endpunkt | keine Gruppe, die lokalen Modelle als flache Liste |

**Grenzen.** M-k misst, dass die Zeile folgt, nicht durch welchen Weg: Das Abo der Zeile und der 500-ms-Takt des Hubs zeichnen beide, die Mutation „Abo entfernt“ bleibt grün. **Das Abo des Plugins auf den Manager** (`onEndpointManagerChanged` in `main.ts`) hängt sich erst beim nächsten Layout-Ereignis an, wenn der Manager beim Start fehlte (Kit-Grenze); der Treiber löst es nach dem Einbau des Fakes aus und prüft, dass zwei Hörer am Fake hängen, sonst bräche M-j mit einem Befund, den das Plugin nicht hat. Ein geöffnetes natives Dropdown und der iPhone-Webview sind nicht gemessen.

R7 (echter Endpunkt) bleibt `--ohne-modell`. Ein Debrief läuft über denselben Weg (`llm.complete` im Adapter); R7c deckt ihn mit einem Gemma-Stub ab, die Claude-Wire-Form kommt aus CL2.

### Gotcha — eine Gegenprobe im Speicher überlebt den Lauf

Die R4-Gegenproben mutieren das laufende Plugin (`p.missions`, `p.data.missions`), nicht die Dateien. Wer die Sabotage im Treiber zurückbaut und **ohne `--reload`** neu fährt, misst weiter den mutierten Zustand — gemessen 2026-09-03: der „saubere" Lauf nach der Gegenprobe meldete dieselben drei roten Punkte, weil KATA-12 im Speicher noch ohne Par und M-01 noch mit Par 40 stand. **Nach jeder Gegenprobe mit In-Memory-Mutation ist `--reload` Pflicht.**

Zweite Lehre aus derselben Runde: die erste R4-3-Gegenprobe blieb **grün**, obwohl das Par entfernt war — der Prüfpunkt fand ein Result-Modal aus dem vorigen Lauf (drei standen noch, zwei mit Badge). Das Result-Modal hat keinen Obsidian-Schließknopf, sein Ausgang ist `.nv-btn-nexus`; der Treiber schließt jetzt vor dem Lauf alle Result-Modale über diesen Knopf und bricht ab, wenn eines stehen bleibt. Ein Prüfpunkt, der „ein Modal mit Badge" sucht, muss vorher wissen, dass keines da ist.

### Gotcha — der Renderer drosselt Timer auf 1 Hz, auch mit Fokus

Der Stub des ersten Entwurfs hielt den Stream mit einer Schleife aus 40 × `setTimeout(100)` offen. Gemessen 2026-09-03 im ersten Live-Lauf des Abschnitts: **7 Ticks in 6 s** statt 60, mit und ohne `osascript activate` — Obsidians Renderer fährt `setTimeout` in diesem Fenster mit einer Sekunde Mindestabstand. Aus 4 s wurden 40 s, R3-3 lief nach 10 s rot, und die Antwort `Use dw.` landete Minuten später korrekt im Kanal. **Ein Treiber-Befund, kein Plugin-Befund** — und ohne die Sondierung wäre er als einer gelesen worden.

Der Stub hält den Stream seither ohne Timer: er bleibt in einem Promise stehen, bis der Treiber ihn über `window.__nvSmokeRelease()` freigibt (R3-3) oder das `AbortSignal` feuert (R3-1). Was in der Oberfläche passiert, bestimmt so allein der Prüfpunkt, nicht die Uhr des Renderers. Merksatz für jeden weiteren Stub: **ein Stub, der auf Zeit wartet, misst die Timer-Rate des Hosts mit.**

### Gotcha — die gemeldete Plugin-Version nach `--reload`

`disablePlugin`/`enablePlugin` lädt `main.js` neu, liest `manifest.json` aber **nicht**: `app.plugins.manifests[id].version` bleibt bis zum nächsten Obsidian-Neustart auf dem Stand vom App-Start. Gemessen 2026-08-19 (deployt 0.8.0, gemeldet 0.7.5).

Die Nummer taugt deshalb **nicht** als Beleg dafür, welcher Code läuft. Der Treiber vergleicht sie seit dem mit der `manifest.json` im Repo und meldet den Unterschied als Hinweis statt als Befund. Wer die Manifest-Version tatsächlich prüfen will (etwa nach einem `minAppVersion`-Wechsel), braucht einen echten Neustart.

## Manual smoke test (3 min)

A hand check in Obsidian, for when the GUI driver is not at hand.

1. Symlink/copy this repo's `manifest.json`, `main.js`, `styles.css` into a test vault's `.obsidian/plugins/neurovim/`, enable the plugin.
2. Click the terminal ribbon icon → the NeuroVim pane opens showing NEXUS with a mission list.
3. Click **M-01** → a note `NeuroVim/M-01-The-Three-Modes.md` opens; the pane switches to Mission-Control with a running timer.
4. Enable Vim mode (Settings → Editor → Vim key bindings) → edit the note to match the target.
5. Click **Submit** → on a mismatch you get "N lines differ"; when correct you get "+XP" and the pane returns to NEXUS with XP increased and M-01 marked ✓.
6. Delete the `NeuroVim/` folder → click M-01 again → note is re-created, no data lost.
