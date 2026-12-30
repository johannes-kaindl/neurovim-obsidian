// vendored from obsidian-kit@0.172.0, src/apps/neurovim/obsidian/app.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
import { openNote } from '../../../kit-obsidian/open-note';
import { rememberKeyServers } from '../../../kit-obsidian/endpoint-secrets';
import { addOpenSidebarCommand, openSidebarView } from '../../../kit-obsidian/sidebar-view';
import { Notice, MarkdownView, type Plugin } from 'obsidian';
import type { EditorView } from '@codemirror/view';
import { loadPluginData } from '../core/loadPluginData';
import { formatElapsed } from '../../../kit/elapsed';
import { ObsidianStorage } from './ObsidianStorage';
import { BundledContent } from '../core/BundledContent';
import { MissionSession } from '../core/MissionSession';
import { ObsidianMissionApp } from './ObsidianMissionApp';
import { HubView, VIEW_TYPE_NEUROVIM } from './HubView';
import { HudMount, type HudActive, type HudRenderProps } from '../core/HudMount';
import { objectiveFor } from '../core/missionObjective';
import { ObsidianHudDom } from './ObsidianHudDom';
import { resolveHudTarget } from '../core/hudPlacement';
import { diffHighlightField, showDivergentLines, clearHighlight } from './diffHighlight';
import { resolvePresence } from '../core/missionPresence';
import { shouldShowPausedBanner, type LineProgress } from '../core/missionProgress';
import { PausedBanner } from '../core/PausedBanner';
import { isMissionEditorKeystroke } from '../core/keystrokeCounter';
import { NeuroVimSettingTab } from './SettingsTab';
import type { NeuroVimPlugin } from '../index';
import { installFolderHide, type FolderHideHandle } from '../../../kit-obsidian/folder-hide';
import { buildResultView } from '../core/resultView';
import { authoredPar } from '../core/masteryTier';
import { ResultModal } from './ResultModal';
import { BriefingModal } from './BriefingModal';
import { LoreModal } from './LoreModal';
import { MODE as CIPHER_MODE, CIPHER_MAX_TOKENS, ENDPOINT_CALLER, setCipherThinking } from '../core/cipherRequest';
import { thinkingStrings, type ModelBarHostOptions } from './modelBarHost';
import { CorePortAdapter } from './CorePortAdapter';
import { createLlmConnection, type LlmConnection } from '../../../kit-obsidian/llm-connection';
import { WIDE_REDACT_RULES } from '../../../kit/redact';
import { findEndpointManager, onEndpointManagerChanged } from '../../../kit-obsidian/endpoint-source';
import { endpointKeyOf } from '../../../kit/endpoint-source';
import { functionModelAt } from '../../../kit/llm-settings';
import { getLang, t } from '../core/i18n';
import { initPluginLanguage } from '../../../kit-obsidian/plugin-language';
import { DEFAULT_SETTINGS, FUNCTION_DEBRIEF, isLlmConfigured, mergeStoredSettings, REQUEST_MIGRATIONS, type VimDojoSettings } from '../core/settings';
import { loadRequestSettings, onLevelFor, thinkingFor } from '../../../kit/sampling-profiles';
import {
  buildRunTrace, TraceStore, CipherUplink, ChatSession, buildKnowledge, quickReference,
  type RunTrace, type LlmResult, type MissionContext,
} from '@neurovim/core';
import { ENTRIES } from '@neurovim/content';
import { realClock } from '../../../kit-obsidian/clock';
import { createStatusBarItem, type StatusBarItemHandle } from '../../../kit-obsidian/status-bar-item';
import { registerCliActions } from '../../../kit-obsidian/cli-actions';
import { cliState, neurovimCliActions, type NeuroVimCliDeps } from './cli';
import type { HubTab } from '../core/hubTabs';
import type { PluginData, MissionSummary } from '@neurovim/core';


/** data.json blob = PluginData plus our settings under a reserved key. */
type StoredBlob = Partial<PluginData> & { __settings?: Partial<VimDojoSettings> };

export class NeuroVimApp {
  constructor(readonly plugin: Plugin) {
    this.llm = createLlmConnection({
      app: this.plugin.app,
      pluginId: this.plugin.manifest.id,
      caller: ENDPOINT_CALLER,
      capability: 'chat',
      // Zusage: Text geht nur an den gewählten Endpunkt. Fällt er aus (abgeschaltet, gelöscht, ohne Schlüssel), springt keiner ein (`strictChoice`).
      strictChoice: true,
      mode: CIPHER_MODE,
      // The answer is only shown and never written over existing text, hence the wide rule set.
      redact: { rules: WIDE_REDACT_RULES },
      maxTokens: CIPHER_MAX_TOKENS,
      truncated: 'error',
      // Opt in to Claude: a manager endpoint with provider "anthropic" is then offered to CIPHER
      // too, and the question goes to Anthropic's Messages API. Without it the plugin never sees one.
      transports: { anthropic: true },
      // The kit's own texts (deviation notice) follow the UI language, asked per notice.
      lang: () => getLang(),
      getSettings: () => ({ endpoints: this.settings.llmEndpoints, choice: this.settings.choice, request: this.settings.request }),
      // The patch lands in the settings BEFORE it is saved (the connection reads the rows back
      // right away). Not `saveSettings()`: that would repaint on a call the connection makes
      // from inside `resolve()`.
      persist: async (patch) => {
        if (patch.endpoints !== undefined) this.settings.llmEndpoints = patch.endpoints;
        if (patch.choice !== undefined) this.settings.choice = patch.choice;
        if (patch.request !== undefined) this.settings.request = patch.request;
        await this.persist();
      },
    });
    this.port = new CorePortAdapter(this.llm, () => this.llmConfigured());
    this.debriefPort = new CorePortAdapter(this.llm, () => this.llmConfigured(), (src) => functionModelAt(this.settings.functions, FUNCTION_DEBRIEF, endpointKeyOf(src)));
  }

  settings: VimDojoSettings = { ...DEFAULT_SETTINGS };
  private storage!: ObsidianStorage;
  private data!: PluginData;
  private content = new BundledContent();
  private missions: MissionSummary[] = [];
  private session!: MissionSession;
  private hud: HudMount | undefined;
  private statusBar!: StatusBarItemHandle;
  private banner: PausedBanner | undefined;
  /** Lines reported divergent by the last failed submit. The live highlight is the
   *  intersection of these with the currently divergent ones, so a corrected line clears
   *  immediately while never revealing a line the player has not submitted against yet. */
  private revealedLines: number[] = [];
  /** Last known line progress; kept when the note is closed so the HUD does not flicker. */
  private progress: LineProgress | null = null;
  /** Line set currently dispatched to the editor, so the 500ms tick only sends a CM6
   *  transaction when the highlight actually changed — the player is typing in that
   *  editor, and a redundant dispatch twice a second is pure noise. */
  private highlighted = '';
  private boxDismissed = false;
  /** Hint text for the first divergent line — set on failed submit, cleared on success/reset. */
  private hint: string | null = null;
  /** Objective panel expanded? Run-scoped: open at every start, kept across HUD re-mounts. */
  private objectiveOpen = true;
  private vimRestore: boolean | null = null;
  private tick: number | null = null;
  private cipherSession = new ChatSession();
  /** Installed once after onLayoutReady, updated from applyMissionFolderVisibility(). */
  private folderHide: FolderHideHandle | null = null;
  private traceStore: TraceStore | null = null;
  private cipherUplink: CipherUplink | null = null;
  /** CIPHER's connection to the LLM: endpoint source (manager or local list with keychain),
   *  remembered resolution, request values from the kit's profile table, client with time
   *  limits, response check and the settings sections. Reasoning is never shown (`onReasoning`
   *  is left out); a reply cut off at the token limit without text is an error (`truncated`). */
  readonly llm: LlmConnection;

  /** Bumped when the endpoint manager's list changes: the model row reloads its model list on it. */
  private endpointEpoch = 0;
  private modelBarOptions: ModelBarHostOptions | null = null;
  /** What the UPLINK model row needs. One object for the plugin's lifetime: every closure reads live state, and the
   *  row (built once into the pane) reads the latest options through the pane on each repaint. */
  private modelBar(): ModelBarHostOptions {
    return this.modelBarOptions ??= {
      app: this.plugin.app,
      llm: this.llm,
      label: 'CIPHER',
      needsModel: true,
      busy: () => this.cipherSession.busy,
      listKey: () => JSON.stringify([this.endpointEpoch, this.settings.choice, this.settings.llmEndpoints.map((e) => e.url)]),
      onError: (e) => console.warn('[neurovim] model row', e),
      thinking: {
        family: () => this.llm.source().family,
        backend: () => this.llm.source().backend,
        current: () => thinkingFor(this.settings.request, CIPHER_MODE, this.llm.thinkingContext()),
        onLevel: () => onLevelFor(this.settings.request, CIPHER_MODE),
        setLevel: (l) => setCipherThinking(this.settings, l, () => this.saveSettings(), this.llm.thinkingContext()),
        levelPicker: () => this.settings.request.levelPickerInChat,
        strings: thinkingStrings(),
      },
    };
  }

  /** The CIPHER uplink is usable: with the manager installed it decides (endpoint and model
   *  come from it); without it at least one local endpoint needs its own model. */
  llmConfigured(): boolean {
    return findEndpointManager(this.plugin.app) !== null || isLlmConfigured(this.settings);
  }
  /** Active hub tab + guide search query — session-local UI state, not persisted. */
  private hubTab: HubTab = 'nexus';
  private guideQuery = '';

  private externalTab: NeuroVimSettingTab | null = null;

  async load(): Promise<void> {
    // FIRST: before any command, ribbon icon, view or settings tab resolves a text.
    initPluginLanguage();
    this.storage = new ObsidianStorage(this.plugin);
    const blob = (await this.plugin.loadData()) as StoredBlob | null;
    // mergeStoredSettings migrates the 0.4.x `llmEndpoint` field into `llmEndpoints` and
    // drops it — the legacy field is neither read nor written after this point. See
    // src/settings.ts for why a plain spread of the raw blob would resurrect it.
    this.settings = mergeStoredSettings(blob?.__settings);
    // Gleich beim Laden: für welchen Server die Schlüssel der Liste gelten, bevor eine Fassung vom anderen Gerät ankommen kann.
    rememberKeyServers(this.plugin.app, this.plugin.manifest.id, this.settings.llmEndpoints);
    // Invalid saved request settings were reset to the profile — say so once instead of
    // dropping the user's value silently.
    const { dropped } = loadRequestSettings(blob?.__settings, REQUEST_MIGRATIONS);
    if (dropped.length > 0) {
      new Notice(t('request.dropped', dropped.length));
      console.warn('NeuroVim: request settings dropped', dropped);
    }
    this.data = await loadPluginData(this.storage);
    this.missions = await this.content.listMissions();

    this.session = new MissionSession({
      app: new ObsidianMissionApp(this.plugin.app),
      content: this.content,
      getFolder: () => this.settings.missionFolder,
      getData: () => this.data,
      setData: async (d) => { this.data = d; await this.persist(); },
      clock: realClock,
    });

    // Only wire the store when we have a plugin dir — never fall back to the vault root
    // (a "undefined/traces.jsonl" folder there would break the never-touch-vault-content
    // invariant). dir is populated for every loaded plugin in practice; this is a guard.
    if (this.plugin.manifest.dir) {
      this.traceStore = new TraceStore(this.plugin.app.vault.adapter, `${this.plugin.manifest.dir}/traces.jsonl`);
    }

    this.hud = new HudMount(new ObsidianHudDom(this.plugin.app));
    this.statusBar = createStatusBarItem({ plugin: this.plugin, visible: this.settings.showStatusBar, text: null, cls: 'nv-statusbar' });
    this.banner = new PausedBanner(this.plugin.app.workspace.containerEl);
    this.plugin.registerEditorExtension([diffHighlightField]);
    this.plugin.registerEvent(this.plugin.app.workspace.on('layout-change', () => this.repaint()));
    // The mission pauses the moment the player's cursor leaves the mission note —
    // Obsidian's Vim mode is global, so staying "active" elsewhere is what broke typing.
    this.plugin.registerEvent(this.plugin.app.workspace.on('active-leaf-change', () => this.syncPresence()));

    this.plugin.registerView(VIEW_TYPE_NEUROVIM, (leaf) => new HubView(leaf));
    this.plugin.addRibbonIcon('terminal', 'NeuroVim', () => void this.activateView());

    addOpenSidebarCommand(this.plugin, { id: 'open', lang: getLang(), open: () => void this.activateView() });
    this.plugin.addCommand({ id: 'submit', name: t('cmd.submit'), callback: () => void this.handleSubmit() });
    this.plugin.addCommand({ id: 'reset', name: t('cmd.reset'), callback: () => void this.handleReset() });

    // The commands at the Obsidian CLI (`neurovim:status` and the reading actions of `obsidian/cli.ts`); nothing on an app without the API.
    const cli: NeuroVimCliDeps = {
      content: this.content,
      session: this.session,
      missions: () => this.missions,
      data: () => this.data,
      settings: () => this.settings,
      llmConfigured: () => this.llmConfigured(),
    };
    registerCliActions(this.plugin, neurovimCliActions(cli), { state: () => cliState(cli) });

    // Count keystrokes in the capture phase so Vim normal-mode commands and navigation
    // (h/j/k/l, motions, operators) are seen before CodeMirror/Vim consumes them — a bubble
    // or in-editor keydown handler never fires for those. Scoped to editor targets only.
    // Bound per document (main window plus every pop-out), never to `activeDocument` at load:
    // a restored pop-out may be the active one then, and the main window would count nothing.
    this.plugin.app.workspace.onLayoutReady(() => {
      this.countKeystrokesIn(this.plugin.app.workspace.rootSplit.doc);
      this.countKeystrokesIn(activeDocument);
    });
    this.plugin.registerEvent(this.plugin.app.workspace.on('window-open', (_win, win) => this.countKeystrokesIn(win.document)));
    this.plugin.registerEvent(this.plugin.app.workspace.on('active-leaf-change', () => this.countKeystrokesIn(activeDocument)));

    const settingTab = new NeuroVimSettingTab(this.plugin.app, this.plugin as NeuroVimPlugin);
    this.externalTab = settingTab;
    this.plugin.addSettingTab(settingTab);
    this.plugin.register(() => { settingTab.dispose(); });
    // Not before the layout is ready: the kit reads the documents of the workspace (main window, sidebars).
    this.plugin.app.workspace.onLayoutReady(() => {
      this.folderHide = installFolderHide(
        this.plugin.app,
        this.settings.missionFolder,
        this.settings.hideMissionFolder,
        (e) => console.error('[neurovim] folder hide failed', e),
      );
    });
    this.plugin.register(() => { this.folderHide?.remove(); this.folderHide = null; });
    // A change in the manager's list (endpoint added, switched, a Claude entry above the local one): forget the remembered
    // resolution and let the model row reload its list on the next repaint.
    this.plugin.register(onEndpointManagerChanged(this.plugin.app, () => { this.endpointEpoch++; this.llm.invalidate(); this.repaint(); }));
    this.tick = window.setInterval(() => { this.syncPresence(); this.repaint(); }, 500);
    // Only auto-open the pane on startup if the user opted in (default off) — otherwise the
    // pane still opens on demand via the ribbon icon or the "Open NeuroVim" command.
    if (this.settings.openPaneOnStartup) {
      this.plugin.app.workspace.onLayoutReady(() => void this.activateView());
    }
  }

  private readonly keystrokeDocs = new WeakSet<Document>();

  /** Idempotent: one capture listener per document, however many events announce it. */
  private countKeystrokesIn(doc: Document): void {
    if (this.keystrokeDocs.has(doc)) return;
    this.keystrokeDocs.add(doc);
    this.plugin.registerDomEvent(doc, 'keydown', (e: KeyboardEvent) => {
      // 'active' rather than "a mission exists": a paused mission must not count keys
      // typed in another note. This is the structural fix for the KEYSTROKES 0 run.
      if (this.session.state !== 'active') return;
      if (!isMissionEditorKeystroke(e.key, e.target)) return;
      // Record only keystrokes typed into the mission note's OWN editor — not another note
      // open in a split during the run. The trace is persisted and can be sent to the LLM,
      // so it must never capture a different note's content. Counting keeps the wider
      // any-editor scope: omitting the key argument counts without recording.
      // Vim mode is deferred (best-effort, CM internals): the tracker supports `mode`,
      // wiring passes undefined for v1. CIPHER reads the raw key sequence fine without it.
      const record = this.settings.recordTraces && this.isMissionNoteKeydown(e.target);
      this.session.metrics.addKeystroke(record ? e.key : undefined);
    }, { capture: true });
  }

  /** Läuft auch, wenn `load()` nie kam (`data.json` beim Start nicht lesbar, Kit `external-settings`). */
  unload(): void {
    if (this.tick !== null) window.clearInterval(this.tick);
    this.hud?.detach();
    this.banner?.hide();
    // reset() disowns the turn, so a resumed continuation fails the uplink's identity
    // check instead of calling repaint() and re-creating the HUD after teardown.
    this.cipherUplink?.reset(this.cipherSession);
    this.restoreVim();
  }

  /** Read Obsidian's Vim-mode editor config. */
  private vimEnabled(): boolean {
    return !!(this.plugin.app.vault as unknown as { getConfig?: (k: string) => unknown })
      .getConfig?.('vimMode');
  }

  /** Set Obsidian's Vim mode and apply it live to open editors. */
  private setVim(on: boolean): void {
    const vault = this.plugin.app.vault as unknown as { setConfig?: (k: string, v: unknown) => void };
    vault.setConfig?.('vimMode', on);
    this.plugin.app.workspace.updateOptions();
  }

  /** On mission start (if autoVim): remember the current Vim state and turn it on. */
  private enterAutoVim(): void {
    if (!this.settings.autoVim || this.vimRestore !== null) return;
    this.vimRestore = this.vimEnabled();
    if (!this.vimRestore) this.setVim(true);
  }

  /** On mission end: restore the Vim state we found before the mission. */
  private restoreVim(): void {
    if (this.vimRestore === null) return;
    const restore = this.vimRestore;
    this.vimRestore = null;
    if (!restore) this.setVim(false);
  }

  /** Path of the note the player is currently in, or null. */
  private activeNotePath(): string | null {
    return this.plugin.app.workspace.getActiveViewOfType(MarkdownView)?.file?.path ?? null;
  }

  /**
   * Reconcile mission state against where the player actually is. Called from
   * active-leaf-change and from the 500ms tick as a safety net for cases that fire no
   * event. Both pause/resume and the Vim latch are idempotent, so repeated calls are free.
   */
  private syncPresence(): void {
    if (this.session.state === 'idle') return;
    const presence = resolvePresence(this.activeNotePath(), this.session.notePath);
    if (presence === 'away' && this.session.state === 'active') {
      this.session.pause();
      this.restoreVim();
      new Notice(t('notice.paused'));
    } else if (presence === 'focused' && this.session.state === 'paused') {
      this.session.resume();
      this.enterAutoVim();
    } else {
      return; // nothing changed — the caller's own repaint covers the steady state
    }
    this.repaint();
  }

  /** Open the mission note again; presence sync then resumes the run. If the note is still
   *  open in some leaf, reveal that one rather than duplicating it; otherwise open it in a
   *  NEW tab so the note the player is currently working in stays put. */
  private async returnToMission(): Promise<void> {
    const path = this.session.notePath;
    if (!path) return;
    const file = this.plugin.app.vault.getFileByPath(path);
    if (!file) return;
    await openNote(this.plugin.app, file, { where: 'tab', reuse: true });
    this.syncPresence();
  }

  /** True if a NeuroVim pane leaf is currently rendered (not in a collapsed sidebar). */
  private isPaneVisible(): boolean {
    return this.plugin.app.workspace.getLeavesOfType(VIEW_TYPE_NEUROVIM).some((leaf) => {
      const el = (leaf.view as unknown as { containerEl?: HTMLElement }).containerEl;
      return !!el && el.offsetParent !== null;
    });
  }

  /** True if a keydown target sits inside the mission note's own CM editor (not another
   *  editor open in a split). Recording is confined to the mission editor because the
   *  trace is persisted and LLM-shippable. */
  private isMissionNoteKeydown(target: EventTarget | null): boolean {
    const cm = this.missionEditorView();
    return !!cm && target instanceof Node && cm.dom.contains(target);
  }

  /** CM6 EditorView of the active mission note, if it's open in a markdown leaf. */
  private missionEditorView(): EditorView | null {
    const path = this.session.notePath;
    if (!path) return null;
    for (const leaf of this.plugin.app.workspace.getLeavesOfType('markdown')) {
      const view = leaf.view;
      if (view instanceof MarkdownView && view.file?.path === path) {
        const cm = (view.editor as unknown as { cm?: EditorView }).cm;
        if (cm) return cm;
      }
    }
    return null;
  }

  /** Every settings write goes through here — the settings tab's declarative controls and the
   *  thinking toggle. Endpoint edits never come this way: the connection saves through its own
   *  `persist` and invalidates its remembered resolution itself. */
  async saveSettings(): Promise<void> {
    await this.persist();
    this.statusBar?.setVisible(this.settings.showStatusBar);
    this.repaint();
  }

  /** Re-derives the hide rule from the CURRENT settings — safe to call after either the toggle or
   *  the folder path changes. The handle targets the documents of the workspace, never
   *  `activeDocument`: since Obsidian 1.13 the settings window is a separate document, so a toggle
   *  flipped there would otherwise target the wrong window. Before the layout is ready there is
   *  no handle yet; the install picks the settings up then. */
  applyMissionFolderVisibility(): void {
    this.folderHide?.update(this.settings.missionFolder, this.settings.hideMissionFolder);
  }

  /** data.json kam von außen (Sync): derselbe Prüfweg wie beim Start; abhängige Zustände und der Einstellungs-Tab ziehen nach. */
  async reloadSettings(raw: Record<string, unknown>): Promise<void> {
    // Aus dem übergebenen Stand, nie ein zweites Mal lesen: eine halbe Datei ergäbe Vorgaben statt XP und Missionen.
    const data = await loadPluginData(new ObsidianStorage({ loadData: () => Promise.resolve(raw) } as unknown as Plugin));
    Object.assign(this.settings, mergeStoredSettings((raw as StoredBlob).__settings));
    this.data = data;
    this.llm.invalidate();
    this.statusBar.setVisible(this.settings.showStatusBar);
    this.applyMissionFolderVisibility();
    this.repaint();
    this.externalTab?.update();
  }

  /** Persist PluginData + settings under one data.json blob. Before the progress is loaded nothing is written: the key
   *  migration of the LLM connection runs on its own timer and would replace the file with the settings alone. */
  private async persist(): Promise<void> {
    if ((this.data as PluginData | undefined) === undefined) return;
    const blob: StoredBlob = { ...this.data, __settings: this.settings };
    await this.plugin.saveData(blob);
  }

  /** Opens one archive artifact. Title comes from the index the click originated in,
   *  so a lookup failure still yields a titled modal instead of a dead end. */
  private async openLore(id: string, title: string): Promise<void> {
    let body = '';
    try {
      body = (await this.content.getLore(id)).body;
    } catch {
      body = ''; // LoreModal renders "_No data on file._"
    }
    new LoreModal(this.plugin.app, id, title, body, this.settings.colorScheme).open();
  }

  private async handleStart(id: string): Promise<void> {
    let doc;
    try {
      doc = await this.content.getMission(id);
    } catch (e) {
      new Notice(t('notice.error', (e as Error).message));
      return;
    }
    if (doc.briefingBody) {
      new BriefingModal(
        this.plugin.app, doc.title, doc.briefingBody, this.settings.colorScheme,
        () => void this.beginMission(id),
      ).open();
    } else {
      await this.beginMission(id);
    }
  }

  /** Actually start the mission: materialize + open the transmission, start the timer. */
  private async beginMission(id: string): Promise<void> {
    try {
      await this.session.start(id);
      this.boxDismissed = false;
      this.hint = null;
      this.objectiveOpen = true;
      this.enterAutoVim();
      const m = this.missions.find((x) => x.mission_id === id);
      this.cipherSession.setMission(m
        ? { id: m.mission_id, title: m.title, category: m.category, why: m.why, parKeystrokes: m.par_keystrokes }
        : null);
      this.repaint();
    } catch (e) {
      new Notice(t('notice.error', (e as Error).message));
    }
  }

  private async handleSubmit(): Promise<void> {
    if (!this.session.activeMissionId) return;
    const res = await this.session.submit();
    const cm = this.missionEditorView();
    if (res.ok) {
      if (cm) clearHighlight(cm);
      this.hint = null;
      this.revealedLines = [];
      this.highlighted = '';
      // end() hands the trace out as it tears the run down — the tracker holds the events
      // and resetting it drops them, so this is the last moment they exist.
      const events = this.session.end();
      this.restoreVim();
      this.cipherSession.setMission(null);

      const m = this.missions.find((x) => x.mission_id === res.result.mission_id);
      const par = m?.par_keystrokes ?? null;
      // Only an authored par earns a verdict — see masteryTier.ts. The trace keeps the raw
      // override above either way, because it records what was configured, not what we judged.
      const judgedPar = m ? authoredPar(m) : null;
      const trace = buildRunTrace(res.result, events, par, new Date().toISOString());
      if (this.settings.recordTraces) void this.traceStore?.append(trace);

      const runDebrief = this.settings.recordTraces && this.llmConfigured()
        ? (onToken: (tok: string) => void, onReset: () => void, signal: AbortSignal) => this.runDebrief(trace, onToken, onReset, signal)
        : null;

      new ResultModal(this.plugin.app, buildResultView(res.result, res.unverified, judgedPar), this.settings.colorScheme, runDebrief).open();
    } else {
      // Reveal every line that is wrong right now. The repaint at the end of this method
      // draws them and then clears them one by one as they get corrected — drawing here
      // too would just dispatch the same decoration set twice.
      this.revealedLines = cm ? this.session.divergentLinesFor(cm.state.doc.toString()) : [];
      const off = res.diff.lines_off;
      new Notice(t(off === 1 ? 'notice.differ.one' : 'notice.differ.other', off));
      void this.session.requestHint().then((h) => { if (h) { this.hint = h; this.repaint(); } });
    }
    this.repaint();
  }

  private async handleReset(): Promise<void> {
    if (!this.session.activeMissionId) return;
    await this.session.reset();
    this.boxDismissed = false;
    this.hint = null;
    this.revealedLines = [];
    const cm = this.missionEditorView();
    if (cm) clearHighlight(cm);
    new Notice(t('notice.reset'));
    this.repaint();
  }

  private handleAbandon(): void {
    const cm = this.missionEditorView();
    if (cm) clearHighlight(cm);
    this.hint = null;
    this.revealedLines = [];
    this.highlighted = '';
    this.session.end();
    this.restoreVim();
    this.cipherSession.setMission(null);
    new Notice(t('notice.aborted'));
    this.repaint();
  }

  private readonly port: CorePortAdapter;
  /** The debrief's own port: its own model, and its own "drop what you showed" signal next to a running chat. */
  private readonly debriefPort: CorePortAdapter;

  /** The uplink, built on first use. Knowledge assembly walks the whole cheatsheet
   *  and the quick-reference note — not worth doing at load. */
  private uplink(): CipherUplink {
    this.cipherUplink ??= new CipherUplink(this.port, this.knowledge(), () => this.repaint());
    return this.cipherUplink;
  }

  private cipherKnowledge: ReturnType<typeof buildKnowledge> | null = null;
  private knowledge(): ReturnType<typeof buildKnowledge> {
    return this.cipherKnowledge ??= buildKnowledge(quickReference(ENTRIES));
  }

  /** One-shot CIPHER debrief for a completed run. The Result modal renders tokens
   *  via onToken and the final result. */
  private async runDebrief(
    trace: RunTrace,
    onToken: (tok: string) => void,
    onReset: () => void,
    signal: AbortSignal,
  ): Promise<LlmResult> {
    const m = this.missions.find((x) => x.mission_id === trace.mission_id);
    const mission: MissionContext | null = m
      ? {
          id: m.mission_id, title: m.title, category: m.category,
          why: m.why, parKeystrokes: m.par_keystrokes,
        }
      : null;
    this.debriefPort.onContentReset = onReset;
    try {
      return await new CipherUplink(this.debriefPort, this.knowledge()).debrief(trace, mission, onToken, signal);
    } finally {
      this.debriefPort.onContentReset = null;
    }
  }

  /** One CIPHER chat turn. Choreography and the stale-turn guard live in the core. */
  private async handleCipherAsk(question: string): Promise<void> {
    await this.uplink().ask(this.cipherSession, question);
  }

  private async activateView(): Promise<void> {
    if (await openSidebarView(this.plugin.app.workspace, VIEW_TYPE_NEUROVIM)) this.repaint();
  }

  private repaint(): void {
    const id = this.session.activeMissionId;
    const vimActive = this.vimEnabled();
    const paused = this.session.state === 'paused';

    // Read the body straight from CodeMirror — a vault read twice a second would be
    // wasteful and async. While the note is closed the last known values simply stand.
    const liveCm = this.missionEditorView();
    if (id && liveCm) {
      const body = liveCm.state.doc.toString();
      this.progress = this.session.progressFor(body);
      // Recompute the highlight live so a corrected line clears at once, but never mark
      // a line the player has not yet submitted against — the mission stays "find the
      // corruption", not "here is everything that is wrong".
      const divergent = new Set(this.session.divergentLinesFor(body));
      const stillWrong = this.revealedLines.filter((l) => divergent.has(l));
      const key = stillWrong.join(',');
      if (key !== this.highlighted) {
        showDivergentLines(liveCm, stillWrong);
        this.highlighted = key;
      }
    }
    if (!id) { this.progress = null; this.revealedLines = []; this.highlighted = ''; }

    // Base mission-control props (shared by box and pane).
    const control: HudRenderProps | null = id && this.session.notePath
      ? {
          id,
          title: this.missions.find((m) => m.mission_id === id)?.title ?? id,
          elapsedMs: this.session.elapsedMs(),
          keystrokes: this.session.metrics.getKeystrokes(),
          vimActive,
          paused,
          progress: this.progress,
          scheme: this.settings.colorScheme,
          onSubmit: () => void this.handleSubmit(),
          onReset: () => void this.handleReset(),
          onAbandon: () => this.handleAbandon(),
          hint: this.hint,
          onHint: () => { if (this.hint) { new Notice(this.hint); this.hint = null; this.repaint(); } },
          objective: objectiveFor(this.missions.find((m) => m.mission_id === id)),
          objectiveOpen: this.objectiveOpen,
          onToggleObjective: () => { this.objectiveOpen = !this.objectiveOpen; this.repaint(); },
          onCipher: this.llmConfigured()
            ? () => { this.hubTab = 'uplink'; void this.activateView(); }
            : undefined,
        }
      : null;

    // Decide where the control goes: sidebar pane, floating box, or nowhere.
    const target = control
      ? resolveHudTarget(this.settings.hudPlacement, this.isPaneVisible(), this.boxDismissed)
      : 'none';

    // Floating box (with a dismiss handler for this mission).
    const boxActive: HudActive | null = target === 'box' && control && this.session.notePath
      ? {
          notePath: this.session.notePath,
          props: { ...control, onDismiss: () => { this.boxDismissed = true; this.repaint(); } },
        }
      : null;
    this.hud?.sync(boxActive);

    // Sidebar pane: NEXUS list, with the control block on top when targeted there.
    const view = this.plugin.app.workspace.getLeavesOfType(VIEW_TYPE_NEUROVIM)[0]?.view;
    if (view instanceof HubView) {
      view.setProps({
        missions: this.missions,
        data: this.data,
        onStart: (mid) => void this.handleStart(mid),
        control: target === 'sidebar' ? control : null,
        cipher: this.llmConfigured()
          ? {
              entries: this.cipherSession.entries,
              streaming: this.cipherSession.streaming,
              busy: this.cipherSession.busy,
              missionTitle: this.cipherSession.mission?.title ?? null,
              onAsk: (q) => void this.handleCipherAsk(q),
              // CUT keeps the turn's identity so it still lands its partial "— signal cut";
              // RST disowns it so it cannot append into the cleared channel. See CipherUplink.
              onAbort: () => this.cipherUplink?.abort(),
              onReset: () => this.cipherUplink?.reset(this.cipherSession),
              modelBar: this.modelBar(),
            }
          : null,
        activeTab: this.hubTab,
        onSelectTab: (tab) => { this.hubTab = tab; this.repaint(); },
        guideQuery: this.guideQuery,
        onGuideQuery: (q) => { this.guideQuery = q; this.repaint(); },
        onOpenLore: (id, title) => void this.openLore(id, title),
        collapsed: this.settings.uiCollapsed,
        onToggleCollapsed: (key) => {
          this.settings.uiCollapsed = {
            ...this.settings.uiCollapsed,
            [key]: !this.settings.uiCollapsed[key],
          };
          this.repaint();
          void this.saveSettings();
        },
        scheme: this.settings.colorScheme,
      });
    }

    // Status bar: present whenever a mission exists, so a paused run can never go
    // unnoticed no matter which note is open or whether the pane is closed.
    if (id) {
      const clock = formatElapsed(this.session.elapsedMs());
      this.statusBar.set(t(paused ? 'status.paused' : 'status.running', id, clock));
    } else {
      this.statusBar.set(null);
    }

    // Banner: only once a pause has outlasted the configured threshold.
    if (id && paused
      && shouldShowPausedBanner(this.session.pausedMs(), this.settings.pausedBannerMinutes)) {
      this.banner?.show({
        missionId: id,
        scheme: this.settings.colorScheme,
        onReturn: () => void this.returnToMission(),
        onAbort: () => this.handleAbandon(),
      });
    } else {
      this.banner?.hide();
    }
  }
}
