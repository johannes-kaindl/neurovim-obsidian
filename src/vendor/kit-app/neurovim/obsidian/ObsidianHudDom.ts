// vendored from obsidian-kit@0.145.0, src/apps/neurovim/obsidian/ObsidianHudDom.ts — do not hand-edit; re-vendor via tools/sync-kit.sh
import { App, MarkdownView } from 'obsidian';
import { render, h } from 'preact';
import { MissionHud } from '../core/MissionHud';
import type { HudDom, HudHandle, HudRenderProps } from '../core/HudMount';

/**
 * Real HudDom over the Obsidian workspace. Finds the CM editor of the mission note
 * and mounts a Preact HUD container onto it. Thin adapter — verified via the Obsidian
 * smoke test, not unit-tested (no DOM in the vitest node env).
 */
export class ObsidianHudDom implements HudDom {
  constructor(private readonly app: App) {}

  editorElFor(notePath: string): HTMLElement | null {
    for (const leaf of this.app.workspace.getLeavesOfType('markdown')) {
      const view = leaf.view;
      if (view instanceof MarkdownView && view.file?.path === notePath) {
        // `.cm-editor` is CodeMirror's own HTML element; no instance check needed (`instanceOf` is deprecated since Obsidian 1.16.0).
        const el = view.contentEl.querySelector<HTMLElement>('.cm-editor');
        if (el) return el;
      }
    }
    return null;
  }

  create(editorEl: unknown): HudHandle {
    const host = editorEl as HTMLElement;
    // Parent-bound helper: creates, classes and appends in one call, and inherits the host's
    // document — so a HUD in a pop-out window lands in that window, not in whichever one
    // happens to be active.
    const container = host.createDiv({ cls: 'nv-float-hud-container' });
    return {
      render: (props: HudRenderProps) => render(h(MissionHud, props), container),
      destroy: () => { render(null, container); container.remove(); },
    };
  }
}
