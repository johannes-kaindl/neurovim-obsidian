// vendored from obsidian-kit@0.172.0, src/apps/neurovim/obsidian/modelBarHost.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
import type { App } from 'obsidian';
import { buildModelBar, type ModelBar, type ModelBarConnection } from '../../../kit-obsidian/model-bar';
import { thinkingLevelTexts, thinkingOffTexts, type ThinkingControlOptions, type ThinkingControlStrings } from '../../../kit-obsidian/thinking-control';
import { getLang, t } from '../core/i18n';

/** Texts of the thinking control in the row, in the UI language. A function, not a constant: the language is set in
 *  `onload`, after this module is loaded. The levels, the dropdown's name and the cost note are the kit's
 *  (`thinkingLevelTexts`), "off is not possible" is the kit's too; the button and the picker label are the plugin's. */
export function thinkingStrings(): ThinkingControlStrings {
  const lang = getLang();
  const levels = thinkingLevelTexts(lang);
  return {
    button: (level) => (level !== 'off' ? t('chat.think.on', levels.level(level)) : t('chat.think.off')),
    offNotPossible: thinkingOffTexts(lang),
    pickerLabel: t('chat.think.pickerLabel'),
    ...levels,
  };
}

export interface ModelBarHostOptions {
  app: App;
  /** The methods of `LlmConnection` the row needs (`plugin.llm`; the kit's `ModelBarConnection`, six more since 0.87.0). */
  llm: ModelBarConnection;
  /** Name of the task, shown before the dropdown and in its `aria-label`. */
  label: string;
  /** Nothing is sent without a model name: without the manager the row offers no "Automatic", which would empty the model of the endpoint. */
  needsModel?: boolean;
  thinking: Omit<ThinkingControlOptions, 'containerEl'>;
  /** CIPHER is answering: the row is locked. */
  busy: () => boolean;
  /** Identifies the endpoint the row talks to (source, list, choice). When it changes, the model list is reloaded: the row loads it only at
   *  mount otherwise. */
  listKey?: () => string;
  onError?: (error: unknown) => void;
}

export interface ModelBarHost {
  /** Redraws the row if (and only if) what it shows has changed since the last draw. */
  update(): void;
  /** Reloads the model list (the endpoint changed). */
  refresh(): Promise<void>;
  destroy(): void;
}

/** Builds the kit's model row ONCE into `el` and keeps it. The hub pane repaints every 500 ms and hands
 *  over fresh option objects each time, so everything the row reads goes through `source()` (the latest
 *  options), never through what was current at mount. `update()` is cheap and called after every
 *  repaint: it redraws only when the state the row shows changed, because a redraw rebuilds the
 *  dropdown's entries, and an open dropdown must survive the timer. */
export function mountModelBarHost(el: HTMLElement, source: () => ModelBarHostOptions): ModelBarHost {
  const stamp = (): string => {
    const o = source();
    const src = o.llm.source();
    return [o.busy(), o.llm.modelInUse(), o.thinking.current(), o.thinking.levelPicker(), o.thinking.family(), o.thinking.backend?.(), src.defaultModel ?? ''].join('|');
  };
  const first = source();
  let seen = stamp();
  let listKey = first.listKey?.() ?? '';
  let destroyed = false;
  const build = (): ModelBar => buildModelBar({
    app: first.app,
    containerEl: el,
    llm: {
      models: (o) => source().llm.models(o),
      setModel: (m) => source().llm.setModel(m),
      modelInUse: () => source().llm.modelInUse(),
      source: () => source().llm.source(),
      // Seit kit 0.87.0 Pflicht: Gruppen je Endpunkt, verwaiste Wahl, Selbst-Abo. Alles durchreichen — `llm` ist die
      // LlmConnection des Plugins und liefert sie; ein `[]` für endpoints() wäre eine Umgehung.
      endpoints: () => source().llm.endpoints(),
      activeEndpointId: () => source().llm.activeEndpointId(),
      modelsOf: (id, o) => source().llm.modelsOf(id, o),
      choice: () => source().llm.choice(),
      setChoice: (c) => source().llm.setChoice(c),
      subscribe: (cb) => source().llm.subscribe(cb),
    },
    label: first.label,
    ...(first.needsModel === undefined ? {} : { needsModel: first.needsModel }),
    strings: { lang: getLang() },
    thinking: {
      family: () => source().thinking.family(),
      backend: () => source().thinking.backend?.(),
      current: () => source().thinking.current(),
      onLevel: () => source().thinking.onLevel(),
      setLevel: (l) => source().thinking.setLevel(l),
      levelPicker: () => source().thinking.levelPicker(),
      strings: first.thinking.strings,
    },
    disabled: () => source().busy(),
    onError: (e) => source().onError?.(e),
  });
  const bar = build();
  return {
    update(): void {
      if (destroyed) return;
      const key = source().listKey?.() ?? '';
      if (key !== listKey) {
        // Another endpoint: its models are not the ones on show. `refresh` redraws when the list is in.
        listKey = key;
        seen = stamp();
        void bar.refresh();
        return;
      }
      const now = stamp();
      if (now === seen) return;
      seen = now;
      bar.update();
    },
    refresh: () => (destroyed ? Promise.resolve() : bar.refresh()),
    destroy(): void { destroyed = true; bar.destroy(); },
  };
}
