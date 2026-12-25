# NeuroVim (vim-dojo)

> [🇬🇧 English](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/README.md) · 🇩🇪 Deutsch

[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue.svg)](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/LICENSE) [![Docs: CC BY-SA 4.0](https://img.shields.io/badge/docs-CC%20BY--SA%204.0-lightgrey.svg)](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/LICENSE-DOCS) [![Release](https://img.shields.io/github/v/release/johannes-kaindl/neurovim-obsidian?label=release)](https://github.com/johannes-kaindl/neurovim-obsidian/releases) [![Downloads](https://img.shields.io/badge/dynamic/json?logo=obsidian&color=%23483699&label=downloads&query=%24%5B%22neurovim%22%5D.downloads&url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json)](https://obsidian.md/plugins?id=neurovim) ![Platform](https://img.shields.io/badge/platform-Obsidian%201.16.2%2B%20·%20desktop%20%26%20mobile-7c3aed)

> Lerne Vim, indem du einen Cyberpunk-Agententhriller spielst — mitten in Obsidian.

Ein KI-Handler namens **CIPHER** vergibt „Missionen", die in Wahrheit Vim-Übungen sind: CORP-korrumpierte Transmissionen wiederherstellen, die Uhr schlagen, XP verdienen. Du lernst Vim fast nebenbei; die Geschichte ist der Haken.

<p align="center"><img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/hero.png" width="820" alt="Eine NeuroVim-Mission in einer Obsidian-Notiz: die korrumpierte Transmission im Editor mit aktivem Vim-Modus, daneben das Missions-HUD mit verstrichener Zeit, Tastenanschlägen, Zeilenfortschritt und den Schritten des Ziels (Aufnahme in englischer Oberfläche)"></p>
<p align="center"><img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/hero-demo.gif" width="800" alt="In einer Missionsnotiz verlässt der Cursor mit ESC den Einfügemodus, 3w springt drei Wörter zu einem Lauf verdorbener Blockzeichen, ciw ersetzt ihn durch das Wort midnight, und der Zeilenzähler im HUD tickt."></p>

NeuroVim begann als Obsidian-Plugin, wuchs dann zu einem Multi-Target-Spiel heran ([`neurovim-standalone`](https://git.jkaindl.de/jkaindl/NeuroVIM): Web + Desktop + Obsidian). **vim-dojo** holt es als eigenständiges, vollwertiges Obsidian-Plugin zurück nach Hause.

## Funktionen

- **54 spielbare Missionen** über zwei Story-Bögen — 40 Story-Transmissionen und 14 Katas, jede davon eine Vim-Übung im Gewand eines Reparaturauftrags. Missionen schalten sich mit steigendem Level frei.
- **Echtes Vim, echte Notizen.** Missionen materialisieren als Wegwerf-Notizen, die du mit Obsidians eigenem Vim-Modus bearbeitest — kein Simulator, kein Sandbox-Widget.
- **Missions-HUD** mit Live-Zeilenfortschritt, verstrichener Zeit, Tastenanschlägen und einer Diff-Markierung, die jede Zeile in dem Moment freigibt, in dem sie stimmt.
- **Hinweise nach einem vergeblichen Abgeben** — zeichengenau, sie zeigen exakt, wo deine Zeile abweicht (`ex»it«` statt `ex»fil«`).
- **XP, Level und Bestwerte** pro Mission (Zeit und Tastenanschläge), sodass eine bereits gelöste Mission zum Speedrun-Ziel wird.
- **Pausensicher.** Verlässt du die Missionsnotiz, stoppt die Uhr, deine vorherige Vim-Einstellung gilt wieder, und Tippen an anderer Stelle zählt nicht mit. Ein Klick in die Notiz setzt die Mission fort. Nach fünf Minuten bietet zusätzlich ein Banner ZURÜCK oder ABBRECHEN.
- **CIPHER-Uplink** (optional) — Vim-Rat in Rolle und Debriefings nach dem Lauf, geliefert von jedem OpenAI-kompatiblen LLM-Endpunkt, auch einem rein lokalen — oder von Claude über den LLM Endpoint Manager.
- **Spickzettel** — eine durchsuchbare Vim-Referenz direkt im Plugin-Bereich.
- **Deutsche und englische Oberfläche** — Knöpfe, Tab-Namen (deutsch: MISSIONEN, ARCHIV, LEITFADEN), Einstellungen, Hinweise und Befehle folgen der Sprache von Obsidian. Missionen, Lore und Spickzettel bleiben englisch.

<img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/briefing.png" width="584" alt="The mission briefing: CIPHER explaining the job in character before the mission starts">

<img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/missions.png" width="412" alt="The MISSIONS tab: completed missions marked with a check, available ones showing their XP reward, later ones still locked">

## Voraussetzungen

- **Obsidian 1.16.2 oder neuer**, Desktop oder Mobil.
- **Obsidians Vim-Modus** (Einstellungen → Editor → Vim-Tastenbelegung) für das gedachte Erlebnis. Ohne ihn funktioniert das Spiel zwar weiterhin — du reparierst Transmissionen dann nur ohne Vim-Tastenbelegung, was den Sinn der Sache verfehlt.
- **Optional, nur für CIPHER:** ein OpenAI-kompatibler Endpunkt (LM Studio, Ollama, OpenRouter, …). Ohne den LLM Endpoint Manager bleibt die Funktion vollständig aus, solange die Endpunktliste leer ist oder eine ihrer Zeilen kein Modell hat. Wie du einen lokalen LLM-Server aufsetzt, steht zentral im [Setup-Guide für lokale LLMs](https://jkaindl.de/uplink/llm-setup/) — inklusive der `/v1`-Falle und dem Zugriff vom Handy auf den Rechner.
- **Optional, für Claude:** das Plugin **LLM Endpoint Manager** mit einem Claude-Eintrag (API-Schlüssel im Schlüsselbund des Managers). CIPHER schickt seine Fragen dann an die API von Anthropic statt an ein lokales Modell, sobald dieser Eintrag der benutzte ist — die Wahlregel steht unten unter [Verbindung](#verbindung).

## Installation

**Aus dem Community-Store:** Einstellungen → Community-Plugins → Durchsuchen → „NeuroVim" suchen → Installieren → Aktivieren.

**Manuell, aus einem Release:** `main.js`, `manifest.json` und `styles.css` aus dem [neuesten Release](https://github.com/johannes-kaindl/neurovim-obsidian/releases) nach `<vault>/.obsidian/plugins/neurovim/` legen und NeuroVim unter Community-Plugins aktivieren.

Das Bauen aus dem Quelltext ist unter [Entwickeln / aus dem Quelltext bauen](#entwickeln--aus-dem-quelltext-bauen) beschrieben.

## Verwendung

Öffne den Bereich über das Terminal-Symbol in der Seitenleiste oder den Befehl **NeuroVim: Seitenleiste öffnen** (englisch: Open sidebar). Er ist in Reiter gegliedert:

- **NEXUS** — dein Status (Level/XP), die Willkommens-Transmission und ein Knopf für die nächste Mission.
- **MISSIONEN** — die vollständige Missionsliste.
- **ARCHIV** — die Lore-Artefakte, die du dir verdient hast.
- **LEITFADEN** — ein durchsuchbarer Vim-Spickzettel (nach Taste oder Beschreibung filtern).
- **UPLINK** — der CIPHER-Chat (erscheint, sobald jeder Endpunkt deiner Liste ein Modell hat oder der LLM Endpoint Manager installiert ist).

Eine Mission läuft so ab:

1. Wähle eine Mission (oder nimm „nächste Mission"). Ein Briefing erklärt das Ziel; **MISSION BEGINNEN** materialisiert die Transmission als Notiz und startet die Uhr.
2. Repariere die korrumpierten Zeilen in der Notiz mit Vim. Das HUD verfolgt Fortschritt, Zeit und Tastenanschläge.
3. Drück **ABGEBEN**, wenn der Text deiner Meinung nach stimmt. Weicht noch eine Zeile ab, bietet das HUD **HINWEIS** an, der auf die erste davon zeigt. Stimmt alles, erhältst du XP, und Zeit und Tastenanschläge werden festgehalten. Sie später zu unterbieten, ist das eigentliche Spiel.

Verfügbare Befehle in der Palette (in einem deutschen Obsidian): **NeuroVim: Seitenleiste öffnen**, **NeuroVim: Mission abgeben**, **NeuroVim: Mission zurücksetzen**; in einem englischen **NeuroVim: Open sidebar**, **NeuroVim: Submit mission**, **NeuroVim: Reset mission**.

## Kommandozeile

Das Plugin bringt Befehle für das Command Line Interface von Obsidian mit (in den allgemeinen Einstellungen von Obsidian einzuschalten). Die Befehle brauchen Obsidian 1.12.2 oder neuer (das Plugin verlangt ohnehin 1.16.2), laufen gegen die laufende Desktop-App und antworten auf Englisch. In einem Vault, der nicht der Standard-Vault ist, erreicht sie nur `vault=<name>` **an erster Stelle**; ohne antwortet das CLI `Error: Command … not found`. Der Exit-Code des CLI ist auch bei Fehlern 0 und stderr bleibt leer, deshalb `ok` in der Antwort mit `format=json` lesen; `obsidian-shell run` macht daraus Exit 20.

| Befehl | Parameter | Wirkung |
|---|---|---|
| `neurovim:status` | | Befehle und Stand: Mission, Stufe, XP, Serie, Zahl der Missionen, CIPHER eingerichtet, Aufzeichnung und Auto-Vim |
| `neurovim:missions` | `arc=I` oder `arc=II`, `limit=` (Vorgabe 100) | Missionen mit Stand, XP und Bestwerten |
| `neurovim:guide` | `query=`, `limit=` (Vorgabe 50) | Durchsucht den Vim-Leitfaden |
| `neurovim:archive` | `limit=` (Vorgabe 100) | Artefakte und welche davon gesperrt sind; gesperrte ohne Zusammenfassung |
| `neurovim:lore` | `id=` (Pflicht) | Text eines freigeschalteten Artefakts |

Jeder Befehl nimmt `format=json`. Alle lesen nur; keiner startet, setzt zurück oder gibt eine Mission ab, keiner gibt einen Hinweis oder nennt die Zahl passender Zeilen, und keiner spricht mit einem Endpunkt.

```text
$ obsidian vault=<vault> neurovim:missions limit=2
54 missions: 12 unlocked, 1 completed; showing 2 (raise it with limit=).
M-01  completed  The Three Modes (gold)
M-02  unlocked  Basic Navigation — hjkl
```

## Konfiguration

Einstellungen → NeuroVim, eine Seite mit den Abschnitten **Missionen**, **Ablage**, **Darstellung** und **Verbindung**.

### Missionen

- **Vim-Modus automatisch** — schaltet Obsidians Vim-Modus ein, solange eine Mission läuft, und stellt deine vorherige Einstellung danach wieder her. Beachte: das ändert für diese Dauer deine *globale* Editor-Einstellung.
- **Erinnerung bei Pause nach** — Minuten, die eine pausierte Mission ruhen darf, bevor die schwebende Erinnerung mit ZURÜCK und ABBRECHEN erscheint (Vorgabe 5); `0` schaltet sie ab. Eine pausierte Mission steht auch in der Statusleiste, außer **Statusleiste** ist aus. Telefone haben keine Statusleiste.
- **Lauf-Spuren aufzeichnen** — siehe [Aufzeichnungen & Privatsphäre](#aufzeichnungen--privatsphäre).

### Ablage

- **Missionsordner** — wo Wegwerf-Missionsnotizen angelegt werden (Vorgabe `_neurovim/`).
- **Missionsordner im Datei-Explorer ausblenden** — nur die Anzeige; der Ordner existiert weiter und synct weiter. Standardmäßig aus.

### Darstellung

- **Bereich beim Start öffnen** — standardmäßig aus; der Bereich öffnet sich nur auf Zuruf.
- **Platz des HUDs** — wo die Missionssteuerung (Uhr, ABGEBEN, NEUSTART, ABBRECHEN) während einer Mission erscheint. Der schwebende Kasten lässt sich pro Mission über sein ×-Symbol schließen.
- **CRT-Farbschema** — an: ein fester Cyberpunk-Look (dunkler Hintergrund, Phosphorgrün), themenunabhängig und immer lesbar. Aus: adaptive Farben, die sich in dein helles oder dunkles Obsidian-Theme einfügen.
- **Statusleiste** — zeigt den Missions-Timer in der Statusleiste; standardmäßig an.

### Verbindung

- **Endpunkte** — eine geordnete Liste statt einer einzelnen URL. Der erste erreichbare Endpunkt gewinnt, sodass eine synchronisierte Liste denselben lokalen LLM-Server abdeckt, der am Schreibtisch als `localhost` und unterwegs als LAN-IP auftaucht. Endpunkte lassen sich über Vorlagen oder durch Eintippen einer URL hinzufügen; „Verbindung prüfen“ prüft jeden Eintrag und markiert den aktiven. Bestehende Einzel-Endpunkt-Konfigurationen aus 0.4.x werden automatisch migriert — beim Update ist nichts zu tun.

Ist das Plugin **LLM Endpoint Manager** installiert, kommen die Endpunkte (samt Schlüsseln) stattdessen von ihm, und die Einstellungen bieten eine Endpunkt- und Modellwahl. Ist dort ein Endpunkt gewählt, schickt CIPHER deinen Text nur an diesen. Deine lokale Liste wird nur mit „automatisch (erster erreichbarer)“ benutzt, solange der Manager aus ist. Meldet der Manager keinen Endpunkt oder kann er seine Einstellungen nicht lesen, gibt es keinen Rückfall auf die lokale Liste.

**Claude (Anthropic):** Claude gibt es nur über den Manager: Steht dort ein Claude-Eintrag, kann CIPHER ihn nutzen, und dann gehen deine Fragen an Anthropic (nicht an ein lokales Modell). Bei der Wahl „Automatisch“ gewinnt der erste erreichbare, aktivierte Chat-Eintrag in der Reihenfolge der Manager-Liste: Steht ein Claude-Eintrag über deinem lokalen, wird er zuerst genommen. Willst du lokal bleiben, wähle deinen lokalen Endpunkt ausdrücklich in den Einstellungen oder schiebe ihn in der Liste des Managers nach oben. Ohne den Manager ändert sich nichts.

- **Modell** — jeder Endpunkt der Liste braucht eines; schon mit einer Zeile ohne Modell bleibt CIPHER aus. Das Dropdown füllt der Endpunkt über `/v1/models`. Antwortet der Endpunkt ohne Liste, tippst du den Namen ein. Solange der Endpunkt nicht erreichbar ist, ist das Feld gesperrt und behält das gespeicherte Modell. Meldet der Endpunkt sie (LM Studio, Ollama), steht die Kontextlänge des Modells unter der Zeile des Endpunkts.
- **Debrief-Modell** — ein eigenes Modell für das Debrief nach einer Mission. Ohne Wahl nimmt das Debrief das Modell des Chats. Die Wahl gilt an dem Endpunkt, an dem du sie getroffen hast; antwortet ein anderer, nimmt das Debrief das Modell des Chats.
- **Anfrage** — was CIPHER mit jeder Frage mitschickt: Sampling-Werte (temperature, top_p, top_k, …) und die Denkstufe. Die Voreinstellungen kommen aus einer Profiltabelle je Modellfamilie (Qwen, Gemma, gpt-oss) und Backend, das Modell bekommt also die Werte, die sein Hersteller empfiehlt, statt eines festen Satzes für alle. Der Abschnitt (standardmäßig eingeklappt) zeigt, was gesendet wird und was davon wirkt, erlaubt pro Modellfamilie eigene Werte, und listet die letzte Anfrage und die Abweichungen dieser Sitzung. Denken ist standardmäßig aus, das ist der schnellere Weg: CIPHER antwortet direkt, statt zu überlegen; mit einer Stufe darf das Modell vorher nachdenken. gpt-oss lässt sich nicht ganz abschalten, dort geht die niedrigste Stufe raus.
- **API-Schlüssel** — optional, für Endpunkte, die einen verlangen. Er liegt im Schlüsselbund von Obsidian, nicht in der `data.json` des Plugins; ein Schlüssel aus einer früheren Version zieht kurz nach dem Start von Obsidian dorthin um.

<a href="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/settings.png"><img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/thumbs/settings.png" width="380" alt="NeuroVim-Einstellungen auf einer Seite: die Hilfe-Zeile und die Abschnitte Missionen, Ablage, Darstellung (mit der Zeile Statusleiste) und Verbindung mit einem aktiven CIPHER-Endpunkt, dem Abschnitt Anfrage und der Zeile Debrief-Modell (Aufnahme in englischer Oberfläche)"></a>

<sub>Ein Klick auf die Vorschau öffnet die ganze Seite.</sub>

<img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/archive.png" width="412" alt="The ARCHIVE tab: a recovered loot artifact next to locked ones, each showing the level needed to unlock it">

<img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/reader.png" width="584" alt="A lore artifact open in the reader, rendered as markdown in the CRT colour scheme">

<img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/guide.png" width="412" alt="The GUIDE tab filtered by the search term delete, listing the matching Vim keys">

## Funktionsweise

- **Der Inhalt steckt im Plugin** — die Geschichte wird *erspielt*, nicht durch Dateien im Vault vorweggenommen. Missionen schalten sich nach und nach mit dem Level frei.
- **Menüs, Story und Fortschritt leben im Plugin-Bereich** (NEXUS). XP und Bestzeiten speichert das Plugin selbst (`data.json`).
- **Missionen materialisieren als Wegwerf-Notizen** in einem Ordner deiner Wahl (Vorgabe `_neurovim/`). Du reparierst die Transmission in einer **echten Obsidian-Notiz mit echtem Vim-Modus**. Eine Missionsnotiz — oder den ganzen Ordner — zu löschen, kostet keinen Fortschritt; die nächste Mission legt sie neu an. (Passt zur Lore: Transmissionen sind flüchtig.)

Unter deinen Notizen **schreibt das Plugin nur in den konfigurierten Missionsordner**; seine eigenen Daten (`data.json`, `traces.jsonl`) liegen in seinem Plugin-Ordner.

## CIPHER-Uplink (experimentell, optional)

Frag CIPHER um Vim-Rat — in Rolle, betrieben von jedem OpenAI-kompatiblen Endpunkt (LM Studio, Ollama, OpenRouter, …) oder von Claude über den LLM Endpoint Manager. Endpunkt und Modell stellst du unter Einstellungen → NeuroVim → Verbindung → Endpunkte ein. Ohne den LLM Endpoint Manager bleibt die Funktion vollständig aus, solange die Liste leer ist oder eine ihrer Zeilen kein Modell hat. Während einer Mission bekommt das HUD einen CIPHER-Knopf, der den Uplink mit dem Kontext der Mission öffnet.

Eine Modellzeile oben im UPLINK-Tab zeigt, welches Modell CIPHER benutzt, und wechselt es, ohne die Ansicht zu verlassen. Ohne den LLM Endpoint Manager listet das Dropdown die Modelle des aktiven Endpunkts. Wähle dort nicht „Automatisch“: Das löscht das gewählte Modell, und CIPHER bleibt aus, bis du unter Einstellungen → NeuroVim → Verbindung → Endpunkte wieder eines wählst. Mit dem Manager listet das Dropdown die Modelle aller seiner Endpunkte, nach Endpunkt gruppiert: Deine Wahl legt Endpunkt und Modell fest, „Automatisch“ nimmt den ersten erreichbaren Endpunkt, und „Endpunkte verwalten …“ öffnet den Manager. „Modelle neu laden“ holt die Liste neu. Hat das Modell Denkstufen, stellt ein zweites Dropdown die Stufe ein (zum Beispiel Aus, Niedrig, Mittel oder Hoch). Ist der gewählte Endpunkt nicht mehr da, abgeschaltet oder ohne Schlüssel, steht das in einer Zeile darunter. Während CIPHER antwortet, ist die Zeile gesperrt.

<img src="https://raw.githubusercontent.com/johannes-kaindl/neurovim-obsidian/main/docs/images/uplink.png" width="412" alt="Der Reiter UPLINK: die Modellzeile mit den Dropdowns für Modell und Denkstufe über dem Chat, eine Frage des Spielers und CIPHERs Antwort in der Rolle (Aufnahme in englischer Oberfläche)">

Privatsphäre: Mit dem Chat geht heraus: deine Frage, die früheren Fragen und Antworten desselben Chats und — bei aktiver Mission — deren ID, Titel, Kategorie, die Zeile dazu, warum die Fertigkeit zählt, und der Par-Wert; dazu die mitgelieferte Vim-Kurzreferenz und der Tastenspickzettel, aus denen CIPHER arbeitet. Ein Debriefing schickt dieselben Missionsfelder, die Anschlagzahl, die Zeit und die Tastenfolge des Laufs. Niemals sonstige Vault-Inhalte. Es geht an den Endpunkt, der gerade benutzt wird: Ein lokaler behält es auf deinem Rechner, ein gehosteter und Claude (Anthropic) nicht.

## Aufzeichnungen & Privatsphäre

NeuroVim kann die Tastenfolge jeder erfolgreichen Mission in eine lokale Datei schreiben (`traces.jsonl`, im Plugin-Ordner). Das speist CIPHERs Debriefing („du bist mit `l l l` zu Wort 3 gelaufen — `3w` ist ein einziger Sprung") und erlaubt es, die Missionsbalance offline auszuwerten.

- **Nur lokal.** Aufzeichnungen landen im Plugin-Ordner deines Vaults und werden nirgendwohin automatisch gesendet. Forderst du ein CIPHER-Debriefing an, geht die Sequenz dieses Laufs an den von dir konfigurierten LLM-Endpunkt (ein lokales Modell via LM Studio/Ollama bleibt auf deinem Rechner) — dieselbe Verbindung, die der CIPHER-Chat ohnehin nutzt.
- **Auch Claude bekommt die Tastenfolge.** Benutzt CIPHER einen Claude-Eintrag des Endpoint Managers, geht die Sequenz des Laufs beim Debriefing an Anthropic.
- **Eng begrenzt.** Aufgezeichnet werden nur Tastenanschläge im Editor einer aktiven Mission. Nichts sonst in deinem Vault wird berührt.
- **Abschaltbar.** In den Einstellungen unter „Lauf-Spuren aufzeichnen“ ausschalten. `traces.jsonl` kannst du jederzeit löschen.

## Dokumentation

Einstieg ist der [Doku-Index](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/docs/README.md) (englisch):

- **[Getting started](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/docs/getting-started.md)** — von der Installation bis zur ersten abgeschlossenen Mission.
- **[Troubleshooting](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/docs/troubleshooting.md)** — die Meldung, ihre Ursache und die Abhilfe.

## Entwickeln / aus dem Quelltext bauen

```bash
npm install
npm run vendor    # Snapshot von @neurovim/core + @neurovim/content aus dem Monorepo ziehen
npm run build     # → main.js
npm run gate      # Lint + Typecheck + Tests
```

`npm run vendor` liest das Monorepo aus `NEUROVIM_MONOREPO` (Vorgabe: der Maintainer-Checkout von `neurovim-standalone` unter `~/Projects/jkaindl/apps/neurovim` — Variable setzen, falls deiner woanders liegt) und schreibt einen gepinnten Snapshot nach `src/vendor/neurovim/` (siehe `src/vendor/neurovim/VENDOR.json`). Das Monorepo bleibt die einzige Quelle der Wahrheit für Spiellogik und Inhalte.

`npm run lint` führt `eslint-plugin-obsidianmd` aus — dasselbe Regelwerk, mit dem der Community-Store prüft — bei `--max-warnings 0`. Manueller Smoke-Test: [`docs/SMOKE.md`](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/docs/SMOKE.md#manual-smoke-test-3-min).

Vor einem Pull Request bitte [`CONTRIBUTING.md`](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/CONTRIBUTING.md) lesen — vor allem, welche Änderungen hierher gehören und welche ins Monorepo. Konventionen stehen in [`AGENTS.md`](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/AGENTS.md), die Architektur in [`docs/internal/architecture.md`](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/docs/internal/architecture.md), die bekannten Fallstricke je Bereich in [`.claude/rules/`](https://github.com/johannes-kaindl/neurovim-obsidian/tree/main/.claude/rules).

## Release

`npm run release <version>` folgt dem Dual-Push-Ablauf des Ökosystems (Forgejo als origin + GitHub-Spiegel; der Tag auf GitHub stößt den Community-Store-Release an). Das Release-Werkzeug selbst liegt zentral in `../../tools/release/`, ein Release verlangt also, dass das Repo im `obsidian-plugins/`-Arbeitsbereich liegt; Bauen und Testen funktionieren auch in einem alleinstehenden Clone. Einmalige Voraussetzungen: ein Forgejo-Repo als `origin`, ein `github`-Remote (`git remote add github git@github.com:<owner>/<repo>.git`) und `~/.forgejo-token`.

## Sicherheit

Unter deinen Notizen schreibt das Plugin nur in den konfigurierten Missionsordner, und es stellt keine Netzwerkanfragen, solange kein CIPHER-Endpunkt eingerichtet ist, im Plugin oder über den LLM Endpoint Manager. Was aufgezeichnet wird, was wohin gesendet wird und wie du eine Sicherheitslücke vertraulich meldest: [`SECURITY.md`](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/SECURITY.md).

## Lizenz

- **Code:** [GNU AGPL-3.0-or-later](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/LICENSE).
- **Dokumentation & Texte:** [CC BY-SA 4.0](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/LICENSE-DOCS).
- **Missionen und Erzählung:** stammen aus dem [Monorepo](https://git.jkaindl.de/jkaindl/NeuroVIM) unter CC BY-SA 4.0.

Für Verwendungen, zu denen die AGPL nicht passt, gibt es eine kommerzielle Lizenz — siehe [`LICENSING.md`](https://github.com/johannes-kaindl/neurovim-obsidian/blob/main/LICENSING.md).
