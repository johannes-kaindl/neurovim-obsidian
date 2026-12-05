// NeuroVim — Einstieg. Das Plugin trägt nur Manifest, diese Verdrahtung, `styles.css` und den eigenen Abzug des Spielkerns (`src/vendor/neurovim`, aus neurovim-standalone);
// alles andere ist die App `neurovim` im obsidian-kit (`src/apps/neurovim`), hier vendort nach `src/vendor/kit-app/neurovim/`.
import { Plugin } from 'obsidian';
import { mountNeuroVim } from './vendor/kit-app/neurovim';

export default class NeuroVimPlugin extends Plugin {
  async onload(): Promise<void> {
    await mountNeuroVim(this);
  }
}
