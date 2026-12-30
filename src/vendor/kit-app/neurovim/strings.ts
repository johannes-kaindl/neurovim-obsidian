// vendored from obsidian-kit@0.172.0, src/apps/neurovim/strings.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
// UI texts of the plugin, English (canonical) and German (PROF-OBS-07, UI-STANDARD §11).
// Pure: no obsidian or DOM import, so the pure layers (resultView, loreIndex) can use `t()` and stay testable in Node.
// What is NOT here: the game content (missions, briefings, lore, cheatsheet, welcome text) and CIPHER's prompts and
// answers. They come from the vendored `neurovim-standalone` snapshot or from the model and stay English.
// The texts of the kit blocks (connection settings, model row, help row, status bar switch) come from the kit
// in the language of `getLang()`; see SettingsTab.ts and llm/modelBarHost.ts.
import { defineStrings } from '../../kit/i18n';

export const STRINGS = {
  en: {
    // Commands and ribbon (the ids never change: bound hotkeys hang on them)
    'cmd.submit': 'Submit mission',
    'cmd.reset': 'Reset mission',

    // Notices
    'notice.error': 'NeuroVim: {0}',
    'notice.paused': '>_ Mission paused — Vim restored.',
    'notice.differ.one': '>_ {0} line differs — keep going',
    'notice.differ.other': '>_ {0} lines differ — keep going',
    'notice.reset': '>_ Transmission reset. Timer restarted.',
    'notice.aborted': '>_ Mission aborted.',
    'request.dropped': '{0} saved request setting(s) were invalid and were reset to the profile.',

    // Errors that reach a notice
    'error.noSolution': 'Mission {0} has no solution — cannot play',
    'error.noteNotFound': 'Note not found: {0}',

    // Status bar
    'status.running': '▸ {0} {1}',
    'status.paused': '▸ {0} PAUSED {1}',

    // Hub tabs
    'hub.tab.nexus': 'NEXUS',
    'hub.tab.missions': 'MISSIONS',
    'hub.tab.archive': 'ARCHIVE',
    'hub.tab.guide': 'GUIDE',
    'hub.tab.uplink': 'UPLINK',
    'hub.level': 'LVL {0} · {1} XP',
    'hub.nextMission': '▶ NEXT MISSION: {0} — {1}',
    'hub.bestRun': 'Best run: {0}',
    'hub.guide.search': 'search keys… (e.g. delete, ciw, :%s)',
    'hub.guide.empty': 'No matches. CORP scrubbed that page.',
    'hub.archive.badge': 'LVL {0}',
    'hub.archive.locked': 'Locked — reach level {0} to recover.',
    'archive.loot': 'LOOT — Recovered Files',
    'archive.fragment': 'FRAGMENTS — Intercepts',

    // Mission HUD
    'hud.objective': 'Objective',
    'hud.keys': '{0} keys',
    'hud.linesTip': 'Lines matching the solution',
    'hud.lines': '{0}/{1} lines',
    'hud.submit': 'SUBMIT',
    'hud.reset': 'RESET',
    'hud.abort': 'ABORT',
    'hud.hint': 'HINT',
    'hud.hintTip': 'Show what the first error should be',
    'hud.cipher': 'CIPHER',
    'hud.cipherTip': 'Ask CIPHER for Vim advice',
    'hud.dismissTip': 'Hide HUD (this mission)',
    'hud.vimOff': '⚠ Vim mode off — Settings → Editor',

    // Paused reminder
    'banner.paused': '{0} PAUSED',
    'banner.return': 'RETURN',
    'banner.abort': 'ABORT',

    // Briefing and lore reader
    'briefing.title': '>_ MISSION BRIEFING — {0}',
    'briefing.begin': '▶ BEGIN MISSION',
    'lore.noData': '_No data on file._',
    'lore.back': '← ARCHIVE',

    // Result
    'result.complete': '✓ MISSION COMPLETE',
    'result.time': 'TIME',
    'result.keystrokes': 'KEYSTROKES',
    'result.ksPerMin': 'KS/MIN',
    'result.newBest': 'NEW BEST',
    'result.tier': '◆ {0} — PAR {1}',
    'result.tier.gold': 'GOLD',
    'result.tier.silver': 'SILVER',
    'result.tier.bronze': 'BRONZE',
    'result.par': 'PAR {0}',
    'result.unverified': 'UNVERIFIED — no keystrokes recorded, not saved as a best',
    'result.back': '← CLOSE',
    'result.debrief.request': '> REQUEST DEBRIEF',
    'result.debrief.working': '> CIPHER analyzing…',
    'result.debrief.error': 'Signal lost. Check your uplink.',
    'result.debrief.retry': '> RETRY',

    // CIPHER chat
    'chat.title': 'UPLINK // CIPHER',
    'chat.channel': 'channel: {0}',
    'chat.you': 'YOU >',
    'chat.cipher': 'CIPHER >',
    'chat.placeholder': 'ask CIPHER…',
    'chat.cut': 'CUT',
    'chat.send': 'SEND',
    'chat.reset': 'RST',
    'chat.resetTip': 'Reset channel (clear history)',
    'chat.think.on': 'Thinking: {0}',
    'chat.think.off': 'Thinking: off',
    'chat.think.pickerLabel': 'Thinking level',

    // Settings
    'set.group.missions': 'Missions',
    'set.group.missionsDesc': 'Vim mode, reminders and run traces',
    'set.missionFolder.name': 'Mission folder',
    'set.missionFolder.desc':
      'Where throwaway mission notes are materialized. Safe to delete anytime — deleting a note or the whole folder loses no progress (XP/best times live in the plugin).',
    'set.autoVim.name': 'Auto Vim mode',
    'set.autoVim.desc':
      "Turn Obsidian's Vim mode on while a mission is active and restore your previous setting when it ends. Changes your global editor Vim setting for the duration.",
    'set.openPane.name': 'Open pane on startup',
    'set.openPane.desc':
      'Open the NeuroVim pane automatically when Obsidian starts. Off by default — open it anytime via the ribbon icon or the "Open sidebar" command.',
    'set.pausedBanner.name': 'Paused reminder after',
    'set.pausedBanner.desc':
      'Minutes a mission may stay paused before a floating reminder appears over the workspace. A paused mission shows in the status bar (unless you hide the status bar entry below); this is the extra nudge. Set to 0 to disable it.',
    'set.recordTraces.name': 'Record run traces',
    'set.recordTraces.desc':
      'Save the keystroke sequence of each successful mission to a local file (traces.jsonl in the plugin folder). Powers CIPHER debriefs and offline balance analysis. Stored locally, never sent automatically. On by default.',
    'set.hudPlacement.name': 'HUD placement',
    'set.hudPlacement.desc':
      'Where mission-control (timer, submit/reset/abort) appears during a mission. The floating box can also be dismissed per mission with its × button.',
    'set.hudPlacement.auto': 'Auto — sidebar when open, else floating box',
    'set.hudPlacement.sidebar': 'Sidebar only',
    'set.hudPlacement.box': 'Floating box only',
    'set.crt.name': 'CRT color scheme',
    'set.crt.desc':
      'On: fixed cyberpunk look (dark background, phosphor green) — theme-independent, always legible. Off: adaptive Obsidian-theme colors that blend into your light/dark theme.',
    'set.cipher.name': 'CIPHER uplink (experimental)',
    'set.cipher.desc': 'Ask CIPHER for Vim advice via any OpenAI-compatible endpoint.',
    'set.cipher.intro':
      "Ask CIPHER for Vim advice via any OpenAI-compatible endpoint (LM Studio, Ollama, OpenRouter, …). Privacy: the endpoint you configure gets your question, the earlier questions and answers of this chat and the active mission (identifier, title, category, goal, par). A debrief sends the mission and your run: the keys you pressed, their number, the time and whether it is a new best. No other content of your vault is sent. The feature stays off until an endpoint has a model. The same server can sit in the list twice — localhost at your desk, a LAN IP on the road.",
    'set.debriefModel.name': 'Debrief model',
    'set.debriefModel.desc': 'Model for the debrief after a mission. It goes to the same endpoint as the chat and applies only there: if another endpoint answers, the debrief uses the model of the chat. Choose again after you change the address of a row in the local list.',
    'set.debriefModel.empty': 'Same as the chat',
    'set.connection.name': 'Endpoints and request',
    'set.connection.desc':
      'Ordered fallback list — the first reachable one is used; each row sets its own model and optionally its own API key. Below it: what CIPHER sends with each question (sampling values and thinking level, per model family).',
  },
  de: {
    'cmd.submit': 'Mission abgeben',
    'cmd.reset': 'Mission zurücksetzen',

    'notice.error': 'NeuroVim: {0}',
    'notice.paused': '>_ Mission pausiert — Vim-Modus wiederhergestellt.',
    'notice.differ.one': '>_ {0} Zeile weicht ab — weitermachen',
    'notice.differ.other': '>_ {0} Zeilen weichen ab — weitermachen',
    'notice.reset': '>_ Transmission zurückgesetzt. Timer neu gestartet.',
    'notice.aborted': '>_ Mission abgebrochen.',
    'request.dropped': '{0} gespeicherte Anfrage-Einstellung(en) waren ungültig und wurden auf das Profil zurückgesetzt.',

    'error.noSolution': 'Mission {0} hat keine Lösung — sie lässt sich nicht spielen',
    'error.noteNotFound': 'Notiz nicht gefunden: {0}',

    'status.running': '▸ {0} {1}',
    'status.paused': '▸ {0} PAUSIERT {1}',

    'hub.tab.nexus': 'NEXUS',
    'hub.tab.missions': 'MISSIONEN',
    'hub.tab.archive': 'ARCHIV',
    'hub.tab.guide': 'LEITFADEN',
    'hub.tab.uplink': 'UPLINK',
    'hub.level': 'LVL {0} · {1} XP',
    'hub.nextMission': '▶ NÄCHSTE MISSION: {0} — {1}',
    'hub.bestRun': 'Bester Lauf: {0}',
    'hub.guide.search': 'Tasten suchen … (z. B. delete, ciw, :%s)',
    'hub.guide.empty': 'Keine Treffer. CORP hat diese Seite gelöscht.',
    'hub.archive.badge': 'LVL {0}',
    'hub.archive.locked': 'Gesperrt — erreiche Level {0}, um es zu bergen.',
    'archive.loot': 'BEUTE — Geborgene Dateien',
    'archive.fragment': 'FRAGMENTE — Abgefangenes',

    'hud.objective': 'Ziel',
    'hud.keys': '{0} Tasten',
    'hud.linesTip': 'Zeilen, die mit der Lösung übereinstimmen',
    'hud.lines': '{0}/{1} Zeilen',
    'hud.submit': 'ABGEBEN',
    'hud.reset': 'NEUSTART',
    'hud.abort': 'ABBRECHEN',
    'hud.hint': 'HINWEIS',
    'hud.hintTip': 'Zeigt, was beim ersten Fehler stehen müsste',
    'hud.cipher': 'CIPHER',
    'hud.cipherTip': 'CIPHER um Vim-Rat fragen',
    'hud.dismissTip': 'HUD ausblenden (für diese Mission)',
    'hud.vimOff': '⚠ Vim-Modus aus — Einstellungen → Editor',

    'banner.paused': '{0} PAUSIERT',
    'banner.return': 'ZURÜCK',
    'banner.abort': 'ABBRECHEN',

    'briefing.title': '>_ MISSIONSBRIEFING — {0}',
    'briefing.begin': '▶ MISSION BEGINNEN',
    'lore.noData': '_Keine Daten vorhanden._',
    'lore.back': '← ARCHIV',

    'result.complete': '✓ MISSION ABGESCHLOSSEN',
    'result.time': 'ZEIT',
    'result.keystrokes': 'TASTENANSCHLÄGE',
    'result.ksPerMin': 'TA/MIN',
    'result.newBest': 'NEUE BESTMARKE',
    'result.tier': '◆ {0} — PAR {1}',
    'result.tier.gold': 'GOLD',
    'result.tier.silver': 'SILBER',
    'result.tier.bronze': 'BRONZE',
    'result.par': 'PAR {0}',
    'result.unverified': 'UNBESTÄTIGT — keine Tastenanschläge aufgezeichnet, nicht als Bestmarke gespeichert',
    'result.back': '← SCHLIESSEN',
    'result.debrief.request': '> DEBRIEF ANFORDERN',
    'result.debrief.working': '> CIPHER analysiert…',
    'result.debrief.error': 'Signal verloren. Prüfe deinen Uplink.',
    'result.debrief.retry': '> ERNEUT VERSUCHEN',

    'chat.title': 'UPLINK // CIPHER',
    'chat.channel': 'Kanal: {0}',
    'chat.you': 'DU >',
    'chat.cipher': 'CIPHER >',
    'chat.placeholder': 'CIPHER fragen…',
    'chat.cut': 'KAPPEN',
    'chat.send': 'SENDEN',
    'chat.reset': 'RST',
    'chat.resetTip': 'Kanal zurücksetzen (Verlauf löschen)',
    'chat.think.on': 'Denken: {0}',
    'chat.think.off': 'Denken: aus',
    'chat.think.pickerLabel': 'Denkstufe',

    'set.group.missions': 'Missionen',
    'set.group.missionsDesc': 'Vim-Modus, Erinnerungen und Lauf-Spuren',
    'set.missionFolder.name': 'Missionsordner',
    'set.missionFolder.desc':
      'Hier werden die Wegwerf-Notizen der Missionen angelegt. Du kannst ihn jederzeit löschen — das Löschen einer Notiz oder des ganzen Ordners kostet keinen Fortschritt (XP und Bestzeiten liegen im Plugin).',
    'set.autoVim.name': 'Vim-Modus automatisch',
    'set.autoVim.desc':
      'Schaltet den Vim-Modus von Obsidian ein, solange eine Mission läuft, und stellt deine vorherige Einstellung wieder her, wenn sie endet. Ändert in der Zwischenzeit deine globale Vim-Einstellung des Editors.',
    'set.openPane.name': 'Bereich beim Start öffnen',
    'set.openPane.desc':
      'Öffnet den NeuroVim-Bereich automatisch, wenn Obsidian startet. Standardmäßig aus — du kannst ihn jederzeit über das Ribbon-Symbol oder den Befehl „Seitenleiste öffnen“ öffnen.',
    'set.pausedBanner.name': 'Erinnerung bei Pause nach',
    'set.pausedBanner.desc':
      'Minuten, die eine Mission pausiert bleiben darf, bevor eine schwebende Erinnerung über dem Arbeitsbereich erscheint. Eine pausierte Mission steht in der Statusleiste (außer du blendest den Statusleisten-Eintrag unten aus); das hier ist der zusätzliche Anstoß. 0 schaltet ihn ab.',
    'set.recordTraces.name': 'Lauf-Spuren aufzeichnen',
    'set.recordTraces.desc':
      'Speichert die Tastenfolge jeder erfolgreichen Mission in einer lokalen Datei (traces.jsonl im Plugin-Ordner). Speist die CIPHER-Debriefs und die Balance-Analyse ohne Netz. Bleibt lokal und wird nie automatisch gesendet. Standardmäßig an.',
    'set.hudPlacement.name': 'Platz des HUDs',
    'set.hudPlacement.desc':
      'Wo die Missionssteuerung (Timer, Abgeben, Neustart, Abbrechen) während einer Mission erscheint. Die schwebende Box lässt sich je Mission auch mit ihrem ×-Knopf ausblenden.',
    'set.hudPlacement.auto': 'Automatisch — Seitenleiste, wenn offen, sonst schwebende Box',
    'set.hudPlacement.sidebar': 'Nur Seitenleiste',
    'set.hudPlacement.box': 'Nur schwebende Box',
    'set.crt.name': 'CRT-Farbschema',
    'set.crt.desc':
      'An: fester Cyberpunk-Look (dunkler Hintergrund, Phosphorgrün) — unabhängig vom Theme und immer lesbar. Aus: anpassbare Farben des Obsidian-Themes, die sich in dein helles oder dunkles Theme einfügen.',
    'set.cipher.name': 'CIPHER-Uplink (experimentell)',
    'set.cipher.desc': 'Frage CIPHER über einen beliebigen OpenAI-kompatiblen Endpunkt nach Vim-Rat.',
    'set.cipher.intro':
      'Frage CIPHER über einen beliebigen OpenAI-kompatiblen Endpunkt (LM Studio, Ollama, OpenRouter, …) nach Vim-Rat. Datenschutz: Der Endpunkt, den du einrichtest, bekommt deine Frage, die früheren Fragen und Antworten dieses Chats und die aktive Mission (Kennung, Titel, Kategorie, Ziel, Par). Eine Nachbesprechung sendet die Mission und deinen Lauf: die gedrückten Tasten, ihre Zahl, die Zeit und ob es ein neuer Bestwert ist. Anderer Inhalt deines Vaults geht nicht hinaus. Die Funktion bleibt aus, bis ein Endpunkt ein Modell hat. Derselbe Server darf zweimal in der Liste stehen — localhost am Schreibtisch, eine LAN-Adresse unterwegs.',
    'set.debriefModel.name': 'Debrief-Modell',
    'set.debriefModel.desc': 'Modell für das Debrief nach einer Mission. Es geht an denselben Endpunkt wie der Chat und gilt nur dort: Antwortet ein anderer, nimmt das Debrief das Modell des Chats. Änderst du die Adresse einer Zeile der lokalen Liste, wähle neu.',
    'set.debriefModel.empty': 'Wie der Chat',
    'set.connection.name': 'Endpunkte und Anfrage',
    'set.connection.desc':
      'Geordnete Rückfallliste — der erste erreichbare Eintrag wird benutzt; jede Zeile hat ihr eigenes Modell und optional einen eigenen API-Schlüssel. Darunter: was CIPHER mit jeder Frage mitschickt (Sampling-Werte und Denkstufe, je Modellfamilie).',
  },
} as const;

defineStrings(STRINGS);

// Kit-Konvention der Apps (`<ID>_STRINGS_EN/DE`): dieselben Wörterbücher unter den Namen, die der App-Index ausgibt.
export const NEUROVIM_STRINGS = STRINGS;
export const NEUROVIM_STRINGS_EN = STRINGS.en;
export const NEUROVIM_STRINGS_DE = STRINGS.de;

/** Was ein Neubeginn mit Standardwerten kostet (Kit `external-settings`, `startOver`). */
export const START_OVER = {
  en: "Your XP, completed missions, best results and unlocked lore are stored in the same file and start again from zero.",
  de: "Deine XP, erledigten Missionen, Bestwerte und freigeschaltete Lore stehen in derselben Datei und beginnen danach bei null.",
};
