// vendored from obsidian-kit@0.145.0, src/apps/neurovim/obsidian/HubView.tsx — do not hand-edit; re-vendor via tools/sync-kit.sh
import { ItemView, WorkspaceLeaf } from 'obsidian';
import { render, h, Fragment } from 'preact';
import { ProgressionEngine, CHEATSHEET } from '@neurovim/core';
import type { MissionSummary, PluginData } from '@neurovim/core';
import { getWelcome, listLore } from '@neurovim/content';
import { MissionHud } from '../core/MissionHud';
import type { HudRenderProps } from '../core/HudMount';
import type { ColorScheme } from '../core/settings';
import { CipherChat, type CipherChatProps } from './CipherChat';
import { effectiveTab, type HubTab } from '../core/hubTabs';
import { missionRows } from '../core/missionRows';
import { nextMission } from '../core/nextMission';
import { parseWelcomeBlocks } from '../core/welcomeBlocks';
import { filterCheatsheet } from '../core/filterCheatsheet';
import { buildArchive } from '../core/loreIndex';
import { t } from '../core/i18n';

export const VIEW_TYPE_NEUROVIM = 'neurovim-hub';

export interface HubProps {
  missions: MissionSummary[];
  data: PluginData;
  onStart: (id: string) => void;
  /** When set, the mission-control block is shown at the top of the pane. */
  control: HudRenderProps | null;
  /** When set, the UPLINK // CIPHER chat tab is available. */
  cipher: CipherChatProps | null;
  activeTab: HubTab;
  onSelectTab: (tab: HubTab) => void;
  guideQuery: string;
  onGuideQuery: (q: string) => void;
  /** Opens the reader for one artifact. Title is passed through so a failed
   *  lookup still has a heading to show. */
  onOpenLore: (id: string, title: string) => void;
  /** Persisted collapse state, keyed `archive:<kind>`. Lives in settings.uiCollapsed
   *  rather than component state because the hub repaints every 500ms — local
   *  state would snap back open on the next tick. */
  collapsed: Record<string, boolean>;
  onToggleCollapsed: (key: string) => void;
  scheme: ColorScheme;
}

const WELCOME_BLOCKS = parseWelcomeBlocks(getWelcome());
/** Static bundle data — pulled once, not per repaint (the hub repaints every 500ms). */
const LORE = listLore();

function TabBar(p: { active: HubTab; uplinkVisible: boolean; onSelect: (tab: HubTab) => void }) {
  const tabs: { id: HubTab; label: string }[] = [
    { id: 'nexus', label: t('hub.tab.nexus') },
    { id: 'missions', label: t('hub.tab.missions') },
    { id: 'archive', label: t('hub.tab.archive') },
    { id: 'guide', label: t('hub.tab.guide') },
    ...(p.uplinkVisible ? [{ id: 'uplink' as HubTab, label: t('hub.tab.uplink') }] : []),
  ];
  return (
    <div class="nv-tabs" role="tablist">
      {tabs.map((tab) => (
        <button
          class={`nv-tab ${p.active === tab.id ? 'is-active' : ''}`}
          role="tab"
          aria-selected={p.active === tab.id}
          onClick={() => p.onSelect(tab.id)}
        ><span class="nv-tab-label">{tab.label}</span></button>
      ))}
    </div>
  );
}

function NexusTab(p: HubProps) {
  const prog = ProgressionEngine.getXpProgress(p.data.total_xp);
  const next = nextMission(p.missions, p.data);
  return (
    <div class="nv-nexus-home">
      <div class="nv-level">{t('hub.level', prog.level, p.data.total_xp)}</div>
      {WELCOME_BLOCKS.map((b) =>
        b.kind === 'quote'
          ? <div class="nv-welcome-quote">{b.lines.map((l) => <div>{l}</div>)}</div>
          : <p class="nv-welcome-para">{b.text}</p>,
      )}
      {next && (
        <button class="nv-btn nv-btn-submit nv-next-mission" onClick={() => p.onStart(next.mission_id)}>
          {t('hub.nextMission', next.mission_id, next.title)}
        </button>
      )}
    </div>
  );
}

function MissionsTab(p: HubProps) {
  return (
    <div class="nv-mission-list">
      {missionRows(p.missions, p.data).map(({ mission: m, unlocked, done, tier }) => {
        // `tier` is null for every mission without an authored par — most of them today. Absence
        // is the point: an empty slot says nothing, a computed tier would say something false.
        return (
          <button
            class={`nv-mission ${unlocked ? '' : 'is-locked'} ${done ? 'is-done' : ''}`}
            disabled={!unlocked}
            onClick={() => unlocked && p.onStart(m.mission_id)}
          >
            <span class="nv-mission-id">{m.mission_id}</span>
            <span class="nv-mission-title">{m.title}</span>
            <span class="nv-mission-meta">
              {tier && <span class={`nv-mission-tier nv-tier-${tier}`} title={t('hub.bestRun', t(`result.tier.${tier}`))}>◆</span>}
              <span class="nv-mission-xp">{done ? '✓' : `+${m.xp_reward}`}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function GuideTab(p: { query: string; onQuery: (q: string) => void }) {
  const cats = filterCheatsheet(CHEATSHEET, p.query);
  return (
    <div class="nv-guide">
      {/* Controlled on purpose (unlike CipherChat's draft): the query state lives in
          main.ts so the filter survives tab switches, and the onInput→repaint
          round-trip is synchronous, so typing never fights the 500ms tick. */}
      <input
        class="nv-guide-search"
        type="search"
        placeholder={t('hub.guide.search')}
        value={p.query}
        onInput={(e) => p.onQuery(e.currentTarget.value)}
      />
      {cats.length === 0 && <div class="nv-guide-empty">{t('hub.guide.empty')}</div>}
      {cats.map((cat) => (
        <div class="nv-guide-cat">
          <h3 class="nv-guide-cat-title">{cat.label}</h3>
          {cat.groups.map((g) => (
            <Fragment>
              <div class="nv-guide-group">{g.label}</div>
              {g.keys.map((k) => (
                <div class="nv-guide-row">
                  <span class="nv-guide-key">{k.key}</span>
                  <span class="nv-guide-desc">{k.description}</span>
                </div>
              ))}
            </Fragment>
          ))}
        </div>
      ))}
    </div>
  );
}

function ArchiveTab(p: HubProps) {
  const sections = buildArchive(LORE, p.data.unlocked);
  return (
    <div class="nv-archive">
      {sections.map((s) => {
        const key = `archive:${s.kind}`;
        // Default is open: what the player unlocked should be visible without a
        // click. Only an explicit collapse is remembered.
        const isCollapsed = p.collapsed[key] === true;
        return (
          <div class="nv-archive-group">
            <button
              class="nv-archive-label"
              aria-expanded={!isCollapsed}
              onClick={() => p.onToggleCollapsed(key)}
            >
              <span class="nv-archive-caret">{isCollapsed ? '▸' : '▾'}</span>
              <span class="nv-archive-label-text">{s.label}</span>
              {/* The count stays visible when collapsed, so the header keeps
                  reporting progress instead of hiding it behind a click. */}
              <span class="nv-archive-count">
                {s.openCount}/{s.total}
              </span>
            </button>
            {!isCollapsed &&
              s.entries.map((e) =>
                e.locked ? (
                  <div class="nv-card is-locked" aria-disabled="true">
                    <span class="nv-card-title">🔒 {e.title}</span>
                    <span class="nv-card-badge">{t('hub.archive.badge', e.unlockLevel ?? '')}</span>
                    <span class="nv-card-summary">
                      {t('hub.archive.locked', e.unlockLevel ?? '')}
                    </span>
                  </div>
                ) : (
                  <button class="nv-card" onClick={() => p.onOpenLore(e.id, e.title)}>
                    <span class="nv-card-title">{e.title}</span>
                    {e.unlockLevel != null && <span class="nv-card-badge">{t('hub.archive.badge', e.unlockLevel)}</span>}
                    {e.summary && <span class="nv-card-summary">{e.summary}</span>}
                  </button>
                ),
              )}
          </div>
        );
      })}
    </div>
  );
}

function Hub(p: HubProps) {
  const tab = effectiveTab(p.activeTab, p.cipher !== null);
  return (
    <div class="nv-nexus">
      {p.control && <MissionHud {...p.control} />}
      <h2 class="nv-title">{t('hub.tab.nexus')}</h2>
      <TabBar active={tab} uplinkVisible={p.cipher !== null} onSelect={p.onSelectTab} />
      {tab === 'nexus' && <NexusTab {...p} />}
      {tab === 'missions' && <MissionsTab {...p} />}
      {tab === 'archive' && <ArchiveTab {...p} />}
      {tab === 'guide' && <GuideTab key="guide" query={p.guideQuery} onQuery={p.onGuideQuery} />}
      {tab === 'uplink' && p.cipher && <CipherChat key="cipher-chat" {...p.cipher} />}
    </div>
  );
}

export class HubView extends ItemView {
  private props: HubProps | null = null;

  constructor(leaf: WorkspaceLeaf) { super(leaf); }
  getViewType(): string { return VIEW_TYPE_NEUROVIM; }
  getDisplayText(): string { return 'NeuroVim'; }
  getIcon(): string { return 'terminal'; }

  onOpen(): Promise<void> { return new Promise((resolve) => { this.paint(); resolve(); }); }
  onClose(): Promise<void> { return new Promise((resolve) => { render(null, this.contentEl); resolve(); }); }

  setProps(props: HubProps): void {
    this.props = props;
    this.paint();
  }

  private paint(): void {
    if (!this.props) return;
    render(h('div', { class: `nv-root nv-${this.props.scheme}` }, h(Hub, this.props)), this.contentEl);
  }
}
