---
plugin: neurovim
bereich: how-to
summary: "Each entry starts with what you see — the wording is the plugin's own text — then the cause and what to do."
---

# Troubleshooting

Each entry starts with what you see — the wording is the plugin's own text — then the cause and what to do. If yours is not here, see [Getting help](#getting-help).

## Vim keys do nothing in the mission note

**Cause:** Obsidian's Vim mode is off. NeuroVim only switches it on for you when **Auto Vim mode** is enabled, and that is off by default.

**Fix:** turn on **Settings → Editor → Vim key bindings**, or enable **Auto Vim mode** under **Settings → NeuroVim → Missions**. The game still runs without Vim, but you then fix the transmission with ordinary editing, which misses the point.

## The mission stopped

> Mission paused — Vim restored.

**Cause:** the cursor left the mission note. The timer stops so that keystrokes elsewhere do not count. Your previous Vim setting is restored.

**Fix:** click back into the mission note. After five minutes a banner also offers **RETURN**, and **ABORT**, which ends the mission. **Paused reminder after** under **Settings → NeuroVim → Missions** sets the minutes; `0` turns the banner off. A paused mission also shows in the status bar, unless **Status bar** under **Appearance** is off. Phones have no status bar.

## Submit says lines differ

> 2 lines differ — keep going

**Cause:** the text does not match the solution yet. Wrong lines are highlighted and clear as you fix them.

**Fix:** press **HINT** to see what the first wrong line should be. Spaces count, except at the end of a line.

## A mission does not start

> NeuroVim: …

**Cause:** this notice comes when you open or begin a mission, and the text after the colon names the reason, for example that the mission note could not be created. Notices about the settings file also begin with "NeuroVim:"; see [NeuroVim does not start](#neurovim-does-not-start) and [Settings are not saved](#settings-are-not-saved).

**Fix:** check that **Mission folder** is a valid folder name inside the vault and is not blocked by another file with the same name. Deleting the folder loses no progress; the next mission creates it again.

## NeuroVim does not start

> NeuroVim has not started, because its settings file cannot be read (…).

**Cause:** the plugin's `data.json` is damaged, only half synced or held by another program. Until it can be read, the pane, the settings page and the mission commands are missing. The file stays as it is. If you closed the notice, **NeuroVim: Check settings file** in the command palette shows it again.

**Fix:** if another program is using the file, let it finish. Otherwise restore the file from a backup or from the version history of Obsidian Sync. NeuroVim then starts by itself. The same file holds your XP, level and best scores, so try this first.

If there is no good version, press **Start over with default settings** in the notice. This also resets your progress. Your synced devices get the new settings and the reset progress too. The damaged file stays in the plugin folder as `data-unreadable-….json`. It can contain passwords or tokens, so delete it when you no longer need it.

> NeuroVim: The damaged settings file could not be renamed, so nothing was changed (…).

**Fix:** check whether the file is write-protected or in use by another program, then run **NeuroVim: Check settings file** and try again.

> NeuroVim did not start completely. Turn it off and on again under Settings → Community plugins.

**Fix:** do what the notice says. If it comes back, see [Getting help](#getting-help).

## Settings are not saved

> NeuroVim: The settings could not be saved (…). Your latest change is lost when Obsidian closes. Check the free disk space and whether the file is write-protected.

**Cause:** the disk is full, or the plugin's `data.json` is write-protected. Settings and progress share this file, so the latest change can also be the result of a mission.

**Fix:** free some disk space or remove the write protection, then change any setting once so that the file is written again.

> NeuroVim: The settings file has been locked for a minute (…), so it is unclear whether your latest change was saved. Another program may be using the file.

**Fix:** let the other program finish, for example a backup or a sync client, then change any setting once so that the file is written again.

> NeuroVim: Settings have arrived from another device and replaced your latest change on this device. Please make it again.

**Fix:** make the change again.

## A mission is greyed out

**Cause:** it is locked. Missions unlock as you level up.

**Fix:** finish more missions.

## The mission HUD is in the way

**Fix:** move it with **HUD placement** under **Settings → NeuroVim → Appearance**, or dismiss the floating box for this mission with its × button.

## The UPLINK tab is missing

**Cause:** CIPHER is off. Without the LLM Endpoint Manager it is on only when your list has at least one endpoint and every endpoint in it has a model. A single row without a model hides the tab. The **CIPHER** button in the mission HUD depends on it too.

**Fix:** add an address under **Settings → NeuroVim → Connection → Endpoints**, for example `http://localhost:1234` for LM Studio, and choose a model in the same row. Then choose a model in every other row, or remove the row. "— (server picks)" counts as no model, and so does **Automatic** in the model row of the UPLINK tab. Setting up a local server is covered in the [local LLM setup guide](https://jkaindl.de/uplink/llm-setup/).

## CIPHER answers "Signal lost"

> Signal lost. Check your uplink.

**Cause:** the request failed. A grey line under the message says why:

| Detail | Meaning |
|---|---|
| CIPHER uplink not configured | No endpoint is set, or one of them has no model. |
| no endpoint reachable | None of the addresses answered. |
| no model set for the endpoint | The endpoint has no default model and you chose none. |
| A sentence about the LLM Endpoint Manager | The endpoint you chose is gone, switched off or has no key, or the manager did not answer. The sentence says what to do. |

**Fix:** open **Settings → NeuroVim → Connection**. If your endpoints come from the LLM Endpoint Manager, press **Open manager settings** and check them there. Otherwise press **Test connection**. Every endpoint shows its own status:

| Status | Meaning |
|---|---|
| Connection refused — server not running or wrong port. | The server is off, or the port is wrong. |
| Unknown host — typo in the address? | The host name does not resolve. |
| Timeout — network unreachable (wrong network / VPN off?). | You are on a network that cannot reach the server. |
| Responds, but is not an OpenAI-compatible endpoint — wrong path/service? | Something else answers there. Check the address, the port and which service runs on it. |
| Access denied — API key missing or invalid. | Enter the key. |

Also choose a model in the row of the endpoint. The dropdown is filled from that endpoint. If the endpoint answers without a list, you type the name. While it is unreachable, the field is locked: start the server, then press **Refresh models** next to it.

## No request goes to a model

> The chosen endpoint belongs to the LLM Endpoint Manager, which is not active. No request goes to a model until you enable the manager or remove the choice.

**Cause:** you chose an endpoint of the LLM Endpoint Manager, and the manager is off. NeuroVim then sends nothing to your local list either.

**Fix:** turn the manager on, or press **Remove choice** to use your local list.

> The LLM Endpoint Manager is turned on, but its settings file cannot be read. No request goes to a model until it can. Your choice stays saved.

**Fix:** repair the settings file of the manager. CIPHER works again as soon as the manager can read it.

## A CIPHER answer ends with "signal cut"

**Cause:** you pressed **CUT** while the answer was still streaming. The part that arrived is kept.

## No debrief after a mission

**Cause:** the debrief needs both a CIPHER endpoint and **Record run traces**, because CIPHER analyses your recorded keystrokes.

**Fix:** set up CIPHER as described under [The UPLINK tab is missing](#the-uplink-tab-is-missing), and check that **Record run traces** (on by default) under **Settings → NeuroVim → Missions** has not been switched off. See *Run traces & privacy* in the README for what is stored.

## The cheatsheet finds nothing

> No matches. CORP scrubbed that page.

**Fix:** search for a key or a word from its description, for example `delete`, `ciw` or `:%s`.

## Getting help

Open an issue at [github.com/johannes-kaindl/neurovim-obsidian/issues](https://github.com/johannes-kaindl/neurovim-obsidian/issues). Include the exact message, the Obsidian version and whether Vim key bindings were on.
