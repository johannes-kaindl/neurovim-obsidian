import { App, PluginSettingTab, Setting } from 'obsidian';
import type { SettingDefinitionGroup, SettingDefinitionItem } from 'obsidian';
import type NeuroVimPlugin from './main';
import { githubHelpUrls, helpSettingDefinition, HELP_SETTING_TEXTS_DE, HELP_SETTING_TEXTS_EN } from './vendor/kit-obsidian/help-setting';
import { getLang, t } from './i18n';
import { statusBarSettingDefinition } from './vendor/kit-obsidian/status-bar-item';
import { installTabRefreshOnOpen, renderSettingDefinitions, settingBodyHost } from './vendor/kit-obsidian/settings_walker';

export class NeuroVimSettingTab extends PluginSettingTab {
  // The kit walker bundles every render-hatch cleanup from one renderSettingDefinitions()
  // call into a single function — run it before the next rebuild and on hide().
  private cleanupPrevious: () => void = () => {};

  constructor(app: App, private readonly plugin: NeuroVimPlugin) {
    super(app, plugin);
    // "Last request" and the deviation list live in the plugin session, not in the tab — reopen
    // must redraw them, or the section shows the state from when the tab was last built.
    // Installed once for the tab's lifetime and NOT undone in hide(): Obsidian keeps one tab
    // instance per plugin and reopens that same instance, so an uninstall on close would leave
    // every later open without the refresh.
    installTabRefreshOnOpen(this, () => this.renderImperative());
  }

  // ── Declarative settings API (Obsidian 1.13) ────────────────────────────
  // One truth for both render paths: getSettingDefinitions() returns the structure; simple
  // rows are `control` defs read/written via get/setControlValue (with coercion), the
  // stateful CIPHER rows are `render` hatches that keep the original imperative logic.

  getControlValue(key: string): unknown {
    const s = this.plugin.settings as unknown as Record<string, unknown>;
    // colorScheme is stored as 'crt' | 'native' but surfaced as a toggle (crt = on) — the
    // rest of the plugin reads the string directly, only this control view is boolean.
    if (key === 'colorScheme') return this.plugin.settings.colorScheme === 'crt';
    return s[key];
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    const s = this.plugin.settings as unknown as Record<string, unknown>;
    if (key === 'colorScheme') s.colorScheme = (value as boolean) ? 'crt' : 'native';
    // An empty mission folder falls back to the default rather than materializing notes at
    // the vault root — same coercion the old onChange did inline.
    else if (key === 'missionFolder') s.missionFolder = (value as string).trim() || '_neurovim/';
    // A text control hands back a string; store a non-negative number and fall back to the
    // default on anything unparseable rather than writing NaN into data.json.
    else if (key === 'pausedBannerMinutes') {
      const n = Number.parseInt(String(value), 10);
      s.pausedBannerMinutes = Number.isFinite(n) && n >= 0 ? n : 5;
    }
    else s[key] = value;
    await this.plugin.saveSettings();
    // Both the folder path and the toggle change what the explorer should show — re-derive
    // the adopted stylesheet from the (possibly just-changed) current settings either way.
    if (key === 'missionFolder' || key === 'hideMissionFolder') this.plugin.applyMissionFolderVisibility();
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
    // UI-STANDARD §8 help row: first item, before every heading. The row's texts are the kit's, in the UI language.
    return [
      helpSettingDefinition({ ...githubHelpUrls('neurovim-obsidian'), texts: getLang() === 'de' ? HELP_SETTING_TEXTS_DE : HELP_SETTING_TEXTS_EN }),
      this.missionsGroup(), this.appearanceGroup(), this.cipherGroup(),
    ];
  }

  private missionsGroup(): SettingDefinitionGroup {
    return { type: 'group', heading: t('set.group.missions'), items: [
      { name: t('set.missionFolder.name'),
        desc: t('set.missionFolder.desc'),
        control: { type: 'text', key: 'missionFolder', placeholder: '_neurovim/' } },
      { name: t('set.hideMissionFolder.name'),
        desc: t('set.hideMissionFolder.desc'),
        control: { type: 'toggle', key: 'hideMissionFolder' } },
      { name: t('set.autoVim.name'),
        desc: t('set.autoVim.desc'),
        control: { type: 'toggle', key: 'autoVim' } },
      { name: t('set.openPane.name'),
        desc: t('set.openPane.desc'),
        control: { type: 'toggle', key: 'openPaneOnStartup' } },
      { name: t('set.pausedBanner.name'),
        desc: t('set.pausedBanner.desc'),
        control: { type: 'text', key: 'pausedBannerMinutes', placeholder: '5' } },
      { name: t('set.recordTraces.name'),
        desc: t('set.recordTraces.desc'),
        control: { type: 'toggle', key: 'recordTraces' } },
    ] };
  }

  private appearanceGroup(): SettingDefinitionGroup {
    return { type: 'group', heading: t('set.group.appearance'), items: [
      { name: t('set.hudPlacement.name'),
        desc: t('set.hudPlacement.desc'),
        control: { type: 'dropdown', key: 'hudPlacement', options: {
          auto: t('set.hudPlacement.auto'),
          sidebar: t('set.hudPlacement.sidebar'),
          box: t('set.hudPlacement.box'),
        } } },
      { name: t('set.crt.name'),
        desc: t('set.crt.desc'),
        control: { type: 'toggle', key: 'colorScheme' } },
      // UI-STANDARD §8 status bar entry: the mission timer lives there; on by default.
      statusBarSettingDefinition({
        value: this.plugin.settings.showStatusBar,
        onChange: (v) => this.setControlValue('showStatusBar', v),
        strings: { lang: getLang() },
      }),
    ] };
  }

  /** The CIPHER uplink section is stateful throughout — every row is a `render` hatch. Endpoint
   *  source, endpoint list and the "Request" section are the kit connection's (`renderSettings`),
   *  drawn in one hatch with a host of its own; the rows' names/descs still feed Obsidian's
   *  settings search. */
  private cipherGroup(): SettingDefinitionGroup {
    return { type: 'group', heading: t('set.group.cipher'), items: [
      { name: t('set.cipher.name'), desc: t('set.cipher.desc'), render: this.renderCipherIntro },
      { name: t('set.connection.name'), desc: t('set.connection.desc'), render: this.renderConnection },
    ] };
  }

  // ── Imperative fallback (Obsidian < 1.13) ───────────────────────────────
  // On 1.13+ the host calls getSettingDefinitions() and display() is never called; on
  // ≤1.12 getSettingDefinitions is not a render path, so the host calls display() instead.
  // renderImperative() reads the SAME structure and draws it with the kit's walker (classic
  // Setting API) — one truth, no second definition tree, no second copy of the walker.
  display(): void { this.renderImperative(); }

  private renderImperative(): void {
    // Run last pass's cleanups before tearing the rows down (mirrors the 1.13 framework
    // contract) — a hatch that returned a cleanup must have it invoked before its DOM goes.
    this.cleanupPrevious();
    this.containerEl.empty();
    this.cleanupPrevious = renderSettingDefinitions(this.containerEl, this.getSettingDefinitions(), this, this.app);
  }

  // ── CIPHER render hatches (stateful rows) ────────────────────────────────

  private renderCipherIntro = (setting: Setting): void => {
    const host = settingBodyHost(setting);
    host.createEl('p', {
      text: t('set.cipher.intro'),
      cls: 'setting-item-description',
    });
  };

  /** The kit connection draws source, list and request section. `renderSettings` empties its
   *  container when it redraws, so it gets a host of its own — never the tab. */
  private renderConnection = (setting: Setting): void => {
    this.plugin.llm.renderSettings(settingBodyHost(setting).createDiv(), { lang: getLang() });
  };

  hide(): void {
    // Drops the connection's model lists: they hold promises and outlive every tab rebuild,
    // so an endpoint that failed one probe would stay "unreachable" for the rest of the session.
    this.plugin.llm.hideSettings();
    this.cleanupPrevious();
    super.hide();
  }
}
