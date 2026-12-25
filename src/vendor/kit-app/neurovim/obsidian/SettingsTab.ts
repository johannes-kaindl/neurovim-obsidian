// vendored from obsidian-kit@0.171.0, src/apps/neurovim/obsidian/SettingsTab.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
import { parseNumberControl } from "../../../kit/num";
import { App, PluginSettingTab, Setting } from 'obsidian';
import type { SettingDefinitionItem } from 'obsidian';
import type { NeuroVimPlugin } from '../index';
import { getLang, t } from '../core/i18n';
import { statusBarSettingDefinition } from '../../../kit-obsidian/status-bar-item';
import { folderHideSettingDefinition } from '../../../kit-obsidian/folder-hide';
import { installSettingsOverviewRefresh, settingsOverviewDefinitions, type SettingsArea } from '../../../kit-obsidian/settings-overview';
import { DEFAULT_SETTINGS, FUNCTION_DEBRIEF, normalizeMissionFolder } from '../core/settings';
import { installUpdateOnShow, settingBodyHost } from '../../../kit-obsidian/settings_walker';
import { functionChoiceStore, renderFunctionModelPicker } from '../../../kit-obsidian/function-models-setting';

export class NeuroVimSettingTab extends PluginSettingTab {
  private readonly uninstallRefresh: () => void;
  private readonly uninstallOverview: () => void;

  constructor(app: App, private readonly plugin: NeuroVimPlugin) {
    super(app, plugin);
    // "Last request" and the deviation list live in the plugin session, the status bar value outside the tab — reopen
    // must re-read the definitions. Installed once for the tab's lifetime and NOT undone in hide(): Obsidian keeps one tab
    // instance per plugin and reopens that same instance, so an uninstall on close would leave every later open without it.
    this.uninstallRefresh = installUpdateOnShow(this);
    this.uninstallOverview = installSettingsOverviewRefresh(this, () => this.areas());
  }

  /** Releases the hooks on plugin unload. */
  dispose(): void { this.uninstallOverview(); this.uninstallRefresh(); }

  // ── Declarative settings API ────────────────────────────────────────────
  // The host draws from getSettingDefinitions() (floor 1.15.1, no display()): simple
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
    // the vault root; a trailing slash is dropped (the folder control hands back none).
    else if (key === 'missionFolder') s.missionFolder = normalizeMissionFolder(value);
    // The number control hands back a number (or, from an old caller, a string); store a non-negative
    // whole number and fall back to the default on anything unparseable rather than writing NaN into data.json.
    else if (key === 'pausedBannerMinutes') {
      // Ein geleertes Feld ist keine 0 (die den Hinweis abschaltete), sondern die Vorgabe.
      s.pausedBannerMinutes = Math.trunc(parseNumberControl(String(value).trim(), { min: 0 }) ?? DEFAULT_SETTINGS.pausedBannerMinutes);
    }
    else s[key] = value;
    await this.plugin.saveSettings();
    // Both the folder path and the toggle change what the explorer should show — re-derive
    // the adopted stylesheet from the (possibly just-changed) current settings either way.
    if (key === 'missionFolder' || key === 'hideMissionFolder') this.plugin.applyMissionFolderVisibility();
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
    // UI-STANDARD §8 help row and the areas (Einstellungs-Angleichung round 2): one page of sections, 12 rows are under the sub-page threshold.
    return settingsOverviewDefinitions({ help: { repo: 'neurovim-obsidian' }, areas: this.areas(), lang: getLang() });
  }

  private areas(): SettingsArea[] {
    const lang = getLang();
    return [
      { kind: 'fach', name: t('set.group.missions'), desc: t('set.group.missionsDesc'), items: [
        { name: t('set.autoVim.name'),
          desc: t('set.autoVim.desc'),
          control: { type: 'toggle', key: 'autoVim' } },
        // 0 turns the reminder off (a valid value), so the native number control: min 0, and the default for an emptied field.
        { name: t('set.pausedBanner.name'),
          desc: t('set.pausedBanner.desc'),
          control: { type: 'number', key: 'pausedBannerMinutes', min: 0, max: 1440, defaultValue: DEFAULT_SETTINGS.pausedBannerMinutes, placeholder: '5' } },
        { name: t('set.recordTraces.name'),
          desc: t('set.recordTraces.desc'),
          control: { type: 'toggle', key: 'recordTraces' } },
      ] },
      { kind: 'storage', items: [
        { name: t('set.missionFolder.name'),
          desc: t('set.missionFolder.desc'),
          control: { type: 'folder', key: 'missionFolder', placeholder: DEFAULT_SETTINGS.missionFolder } },
        // Default stays "visible" (D6): the human works in the mission notes, so a fresh install does not hide the folder.
        folderHideSettingDefinition({ key: 'hideMissionFolder', defaultValue: DEFAULT_SETTINGS.hideMissionFolder, folder: lang === 'de' ? 'Missionsordner' : 'mission folder', path: this.plugin.settings.missionFolder, lang }),
      ] },
      { kind: 'appearance', items: [
        { name: t('set.openPane.name'),
          desc: t('set.openPane.desc'),
          control: { type: 'toggle', key: 'openPaneOnStartup' } },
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
          strings: { lang },
        }),
      ] },
      // The CIPHER uplink is the plugin's connection: endpoint source, endpoint list and the "Request" section are the kit connection's
      // (`renderSettings`), drawn in one hatch with a host of its own; the rows' names/descs still feed Obsidian's settings search.
      { kind: 'connection', items: [
        { name: t('set.cipher.name'), desc: t('set.cipher.desc'), render: this.renderCipherIntro },
        { name: t('set.connection.name'), desc: t('set.connection.desc'), render: this.renderConnection },
        { name: t('set.debriefModel.name'), desc: t('set.debriefModel.desc'), render: this.renderDebriefModel },
      ] },
    ];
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

  private renderDebriefModel = (setting: Setting): void => {
    const { plugin } = this;
    renderFunctionModelPicker(new Setting(settingBodyHost(setting)).setName(t('set.debriefModel.name')), {
      llm: plugin.llm,
      id: FUNCTION_DEBRIEF,
      choices: functionChoiceStore(() => plugin.settings, () => plugin.saveSettings()),
      name: t('set.debriefModel.name'),
      desc: t('set.debriefModel.desc'),
      emptyLabel: t('set.debriefModel.empty'),
      lang: getLang(),
    });
  };

  hide(): void {
    // Drops the connection's model lists: they hold promises and outlive every tab rebuild,
    // so an endpoint that failed one probe would stay "unreachable" for the rest of the session.
    this.plugin.llm.hideSettings();
    super.hide();
  }
}
