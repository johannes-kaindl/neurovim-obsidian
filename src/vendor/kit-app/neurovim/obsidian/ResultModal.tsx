// vendored from obsidian-kit@0.130.0, src/apps/neurovim/obsidian/ResultModal.tsx — do not hand-edit; re-vendor via tools/sync-kit.sh
import { App, Modal } from 'obsidian';
import { h, render } from 'preact';
import { useState, useRef, useEffect } from 'preact/hooks';
import type { ResultView, MetricRow } from '../core/resultView';
import type { ColorScheme } from '../core/settings';
import type { LlmResult } from '@neurovim/core';
import { t } from '../core/i18n';

/** Streams a CIPHER debrief for the just-completed run. Resolves to the final outcome;
 *  tokens arrive via onToken. Provided by main.ts (null when unconfigured/off). */
export type DebriefRunner = (
  onToken: (tok: string) => void,
  /** The text shown so far was not part of the answer (a model's thinking): drop it. */
  onReset: () => void,
  signal: AbortSignal,
) => Promise<LlmResult>;

function Row({ row }: { row: MetricRow }) {
  return (
    <div class="nv-result-row">
      <span class="nv-result-label">{row.label}</span>
      <span class="nv-result-value">{row.value}</span>
      {row.delta ? (
        <span class={`nv-result-delta ${row.delta.good ? 'is-good' : 'is-bad'}`}>
          {row.delta.arrow} {row.delta.magnitude}
        </span>
      ) : (
        <span class="nv-result-delta is-neutral">—</span>
      )}
      {row.newBest && <span class="nv-result-newbest">{t('result.newBest')}</span>}
    </div>
  );
}

function DebriefSection({ runDebrief }: { runDebrief: DebriefRunner }) {
  const [status, setStatus] = useState<'idle' | 'streaming' | 'done' | 'error'>('idle');
  const [text, setText] = useState('');
  const [detail, setDetail] = useState('');
  const ctrl = useRef<AbortController | null>(null);

  // Abort a live stream if the modal closes mid-debrief.
  useEffect(() => () => ctrl.current?.abort(), []);

  const start = async () => {
    setStatus('streaming');
    setText('');
    setDetail('');
    const c = new AbortController();
    ctrl.current = c;
    let acc = '';
    const outcome = await runDebrief((tok) => {
      if (c.signal.aborted) return;   // modal closed mid-stream — don't setState after unmount
      acc += tok;
      setText(acc);
    }, () => {
      if (c.signal.aborted) return;
      acc = '';
      setText('');
    }, c.signal);
    if (c.signal.aborted) return;
    if (outcome.ok) {
      setStatus('done');
    } else if (outcome.kind === 'aborted') {
      setStatus('idle');
    } else {
      setDetail(outcome.detail);
      // A partial answer is still useful — show it as done, else surface the error.
      setStatus(outcome.partial ? 'done' : 'error');
    }
  };

  return (
    <div class="nv-result-debrief">
      {status === 'idle' && (
        <button class="nv-btn nv-btn-debrief" onClick={() => void start()}>{t('result.debrief.request')}</button>
      )}
      {status === 'streaming' && (
        <div class="nv-debrief-stream">{text || t('result.debrief.working')}</div>
      )}
      {status === 'done' && <div class="nv-debrief-stream">{text}</div>}
      {status === 'error' && (
        <div class="nv-debrief-error">
          {t('result.debrief.error')}
          {detail && <span class="nv-debrief-detail">{detail}</span>}
          <button class="nv-btn nv-btn-debrief" onClick={() => void start()}>{t('result.debrief.retry')}</button>
        </div>
      )}
    </div>
  );
}

function ResultApp({ view, runDebrief, onClose }: { view: ResultView; runDebrief: DebriefRunner | null; onClose: () => void }) {
  return (
    <div class="nv-result-body">
      <div class="nv-result-title">{t('result.complete')}</div>
      <div class="nv-result-mission">{view.title}</div>
      <div class="nv-result-xp">+{view.xp} XP</div>
      <div class="nv-result-metrics">
        {view.rows.map((row) => (
          <Row row={row} />
        ))}
      </div>
      {view.tier && (
        <div class={`nv-result-tier nv-tier-${view.tier}`}>
          {t('result.tier', t(`result.tier.${view.tier}`), view.par ?? '')}
        </div>
      )}
      {!view.tier && view.par !== null && (
        <div class="nv-result-par">{t('result.par', view.par)}</div>
      )}
      {view.unverified && (
        <div class="nv-result-unverified">
          {t('result.unverified')}
        </div>
      )}
      {runDebrief && <DebriefSection runDebrief={runDebrief} />}
      <div class="nv-result-actions">
        <button class="nv-btn nv-btn-nexus" onClick={onClose}>{t('result.back')}</button>
      </div>
    </div>
  );
}

/** Informational modal shown after a successful submit. All state already persisted upstream. */
export class ResultModal extends Modal {
  constructor(
    app: App,
    private view: ResultView,
    private scheme: ColorScheme,
    private runDebrief: DebriefRunner | null = null,
  ) {
    super(app);
  }

  onOpen(): void {
    // Scheme class on the modal frame (modalEl) so --nv-* vars are in scope for the
    // whole modal — including its background — not just the inner content.
    this.modalEl.addClass('nv-result-modal', `nv-${this.scheme}`);
    this.contentEl.addClass('nv-result');
    render(
      h(ResultApp, { view: this.view, runDebrief: this.runDebrief, onClose: () => this.close() }),
      this.contentEl,
    );
  }

  onClose(): void {
    render(null, this.contentEl);
    this.contentEl.empty();
  }
}
