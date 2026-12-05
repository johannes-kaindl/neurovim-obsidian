// vendored from obsidian-kit@0.130.0, src/apps/neurovim/obsidian/CipherChat.tsx — do not hand-edit; re-vendor via tools/sync-kit.sh
import { useEffect, useRef } from 'preact/hooks';
import type { ChatEntry } from '@neurovim/core';
import { t } from '../core/i18n';
import { mountModelBarHost, type ModelBarHost, type ModelBarHostOptions } from './modelBarHost';

export interface CipherChatProps {
  entries: readonly ChatEntry[];
  /** Live assistant answer while a stream runs, else null. */
  streaming: string | null;
  busy: boolean;
  /** Active mission title, shown as the channel's context tag. */
  missionTitle: string | null;
  onAsk: (q: string) => void;
  onAbort: () => void;
  onReset: () => void;
  /** What the model row needs; null leaves the row out. */
  modelBar: ModelBarHostOptions | null;
}

/** The kit's model row inside the Preact pane. `buildModelBar` builds imperative DOM and holds state (an open
 *  dropdown, the loading spinner, the announcement), and the pane repaints every 500 ms, so the row is built ONCE
 *  into a host element that has no vdom children (Preact leaves a foreign child of such an element alone) and torn
 *  down when the tab goes away. The effect has an EMPTY dependency list on purpose: the options are new objects on
 *  every repaint and must not rebuild the row; the host reads the latest ones through the ref. */
function ModelRow(p: { options: ModelBarHostOptions }) {
  const el = useRef<HTMLDivElement>(null);
  const latest = useRef(p.options);
  latest.current = p.options;
  const host = useRef<ModelBarHost | null>(null);
  useEffect(() => {
    if (!el.current) return;
    host.current = mountModelBarHost(el.current, () => latest.current);
    return () => { host.current?.destroy(); host.current = null; };
  }, []);
  // After every repaint: the host redraws only if what the row shows has changed (model, thinking level, busy).
  useEffect(() => { host.current?.update(); });
  return <div class="nv-uplink-model" ref={el} />;
}

/** UPLINK // CIPHER — chat area inside the hub pane. Stateless: history and the
 *  streaming answer live in the plugin's ChatSession; the input is uncontrolled
 *  so the draft survives the pane's periodic repaints. */
export function CipherChat(p: CipherChatProps) {
  const send = (input: HTMLInputElement): void => {
    const q = input.value.trim();
    if (!q || p.busy) return;
    input.value = '';
    p.onAsk(q);
  };
  return (
    <div class="nv-uplink">
      <h2 class="nv-title">{t('chat.title')}</h2>
      {p.missionTitle && <div class="nv-uplink-context">{t('chat.channel', p.missionTitle)}</div>}
      {p.modelBar && <ModelRow options={p.modelBar} />}
      <div class="nv-uplink-log">
        {p.entries.map((e) => (
          <div class={`nv-uplink-line nv-uplink-${e.role}`}>
            <span class="nv-uplink-prefix">{e.role === 'user' ? t('chat.you') : t('chat.cipher')}</span>
            <span class="nv-uplink-text">{e.text}</span>
            {e.detail && <div class="nv-uplink-detail">{e.detail}</div>}
          </div>
        ))}
        {p.streaming !== null && (
          <div class="nv-uplink-line nv-uplink-assistant">
            <span class="nv-uplink-prefix">{t('chat.cipher')}</span>
            <span class="nv-uplink-text">{p.streaming}<span class="nv-uplink-cursor">▮</span></span>
          </div>
        )}
      </div>
      <div class="nv-uplink-input-row">
        <input
          class="nv-uplink-input"
          type="text"
          placeholder={t('chat.placeholder')}
          disabled={p.busy}
          onKeyDown={(e) => { if (e.key === 'Enter') send(e.currentTarget); }}
        />
        {p.busy
          ? <button class="nv-btn nv-btn-abort" onClick={p.onAbort}>{t('chat.cut')}</button>
          : <button class="nv-btn nv-btn-submit" onClick={(e) => {
              const input = (e.currentTarget as HTMLElement).parentElement?.querySelector('input');
              if (input) send(input);
            }}>{t('chat.send')}</button>}
        <button class="nv-btn nv-btn-reset" title={t('chat.resetTip')} onClick={p.onReset}>{t('chat.reset')}</button>
      </div>
    </div>
  );
}
