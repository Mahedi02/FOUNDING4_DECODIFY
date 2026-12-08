# Decodify: Decode December Online Preliminary Starter

Decodify is a 2D Phaser 3 + TypeScript winter platformer for the **Decode December: Online Preliminary Hackathon** (5 hours, top 50 teams qualify for the Onsite Final).

Six levels, three lives, coins, shards, stompable enemies, springs, moving platforms, NPCs with dialogue, checkpoints, skill shrines, a Frost Golem boss, a level validator, and a live physics tuning panel are playable.

## Prerequisites and quickstart

Install **Node 22.12+ LTS** before the hackathon starts (`node -v` to verify).

```bash
npm install
npm run dev
```

On Windows PowerShell, if `npm` fails with a script execution policy error, run `npm.cmd` (or use Command Prompt or Git Bash). Open the printed URL, press Enter twice, and play.

## Keep the name

The game must remain named **Decodify** across the title screen, browser tab (`index.html`), this README heading, and `package.json`. Change the levels, hero, story, mechanics, art, and audio, but keep the name so judging compares every team against the same baseline.

## Controls

| Action | Keys |
| :--- | :--- |
| Move | `A` / `D` or Left / Right |
| Jump | `Space`, `W`, `Z`, or Up |
| Throw snowball (after unlock) | `X` |
| Ice dash (after unlock) | `Shift` |
| Pause | `Esc` or `P` |
| Restart level | `R` |
| How to Play guide | `H` in the title, Level Select, or pause menu |
| Unlock all levels (Level Select) | `U` |
| Tuning panel | `~` (backtick) |
| Erase saved progress | `R` twice on the title screen |

Touch devices get on-screen controls automatically. Gameplay feedback uses short synthesized tones; there are no external audio files or runtime AI calls.

## Hackathon rules and judging

- **Time and cutoff:** 5 hours. The top 50 teams qualify for the Onsite Final.
- **AI coding assistants:** Cursor, Copilot, Claude, Codex, and similar tools are allowed. Test and understand every change you submit.
- **Originality rule:** Copying tutorial examples from [docs/CHALLENGES.md](docs/CHALLENGES.md) (`Bouncer`, `Gem`, `npc.keeper`) unchanged only meets the minimum `R3`/`R4` baseline. High Creativity scores require original mechanics, enemies, level design, or visual identity.
- **Deliverables:** Your GitHub repository (or project folder), a **2 to 5 minute demo or explanatory video** showing your changes and gameplay, and a short change summary in your README (plus offline AI proof if you implement the AI track; a live URL is optional).

### Scoring rubric (100% Base + Up to 15% Bonus)

| Criterion | Weight | What judges look for |
| :--- | :---: | :--- |
| Gameplay and Fun | 30% | Playable, readable, fair progression, enjoyable for a first-time player |
| Technical Execution | 25% | Clean data-driven code, zero console errors, passes `npm run check` |
| Creativity and Identity | 25% | Original mechanics, enemies, level ideas, art, or theme |
| Craft and Polish | 20% | Controls, visual readability, juice, feedback, audio |
| AI Integration (Optional Bonus) | Up to +15% | Runtime AI feature (dialogue, levels, cast) with graceful offline fallback |

A strong non-AI game competes at full 100% weight. If you add AI, the game must still boot and finish with the AI gateway switched off.

## What is in the box

- **Levels:** 1-1 "First Steps", 1-2 "The Toolkit", 1-3 "Snowy Village", 1-4 "Frozen Cliffs", 1-5 "Ice Cave", and 1-6 "Frost Golem's Keep".
- **Checkpoints** save a respawn position for the current level; `R` still restarts from the level entrance.
- **Skill shrines** grant and persist typed skills across deaths, restarts, and reloads. Level JSON can declare `requiredSkills` so direct level selection grants what is needed.
- **Snowball** (`X`) freezes enemies, has limited ammo, and can break ice blocks. **Ice Dash** (`Shift`) dashes through danger with a cooldown and limited air use.
- **Winter enemies:** Frost Stalkers telegraph and charge; Chillwings telegraph and dive. Icicles show a danger marker before falling. The Ice Cave includes slippery floors, a breakable block, and a switch-operated gate.
- **Stats and polish:** the HUD tracks level time, falls, shards, ammo, and unlocked skills. Results show time, shards, deaths, and a simple star rating. Procedural particles, camera feedback, and synthesized tones provide feedback without external asset dependencies.
- **How to Play:** open the multi-page guide from the title, Level Select, or pause menu (press `H`); it explains controls, progress, every winter mechanic, enemies, and menus.
- **AI:** runtime AI is not enabled; the game makes no AI requests and works fully offline without environment variables.
- **Procedural canvas art** in `src/core/textures.ts`, plus ready-to-load PNG examples in `public/assets/`.
- **Live tuning panel** (`~`) to adjust gravity, jump height, and acceleration during play.
- **Level validator** (`npm run validate`) checking ragged maps, unknown legend characters, spawns inside walls, and missing goals.
- **Unit and E2E tests** via Vitest and Playwright (`tests/`).
- **Optional AI seam** in `src/ai/client.ts` (`ask`, `askJson`, `askLines`, `25 s` timeout) wired through Vite's `/llm` dev proxy for FreeLLMAPI or any OpenAI-compatible `/v1` endpoint. Read [docs/AI.md](docs/AI.md) before using it.

## Project map

```text
src/
  main.ts                 Phaser config + scene list
  types.ts                shared, Phaser-free data types
  ai/client.ts            optional OpenAI-compatible client (unused by default)
  config/                 game size, depth, physics tuning, themes
  core/                   event bus, entity registry, procedural art, animations
  content/                hero spec + custom entity registrations
  data/legend.ts          map character -> tile kind rules
  entities/               Player, winter enemies/boss, skills, checkpoints, hazards, puzzles
  levels/                 worlds.ts + world1/*.json
  scenes/                 Boot, Title, LevelSelect, Game, HUD, Pause, Result
  systems/                input, save, run state, level builder
  ui/                     Button, TuningPanel, TouchControls
  utils/                  math, level validation
public/
  assets/                 custom character PNGs
  audio/                  optional sound files (Challenge 11)
scripts/
  validate-levels.ts      level JSON validator
  verify-submission.ts    one-command pre-submission check (npm run check)
docs/                     CHALLENGES.md, CHARACTERS.md, AI.md, EXTENDING.md, LEVEL_FORMAT.md, TUNING.md, ASSETS.md, Decodify_Problem_Statement.pdf
```

## Common tasks

| I want to... | Do this |
| :--- | :--- |
| Draw a character | Put art in `public/assets/`, load in `PreloadScene`, point a texture key at it |
| Change the hero's look | Draw a 256x32 sheet and point `PLAYER_SPEC.texture` at it |
| Change how the hero moves | Subclass `Player` and return it from `createPlayer` |
| Add an NPC | Add `"type": "npc.keeper"` in level JSON, or register a type in `src/content/index.ts` |
| Add an enemy | Copy `Walker`, change `tick()`, register in `src/content/index.ts` |
| Add a level | Copy `_template.json`, import and add it in `src/levels/worlds.ts` |
| Add a checkpoint | Add `{ "type": "checkpoint", "x": 17, "y": 14 }` to a level's `objects` |
| Add a skill shrine | Add `{ "type": "shrine.skill", "skill": "snowball", "x": 11, "y": 14 }` to `objects` |
| Add falling icicles | Add `{ "type": "hazard.icicle", "x": 26, "y": 14, "delayMs": 900 }` to `objects` |
| Add an ice gate puzzle | Add matching `puzzle.gate` and `puzzle.switch` objects with a shared `gateId` |
| Change physics feel | Press `~` and tune live, then copy values into `src/config/physics.ts` |
| Add sound | Follow [CHALLENGES.md](docs/CHALLENGES.md#challenge-11--give-it-a-voice) |
| Add runtime AI (Bonus) | Follow [docs/AI.md](docs/AI.md) |

## Scripts and submission check

Run `npm run check` before submitting. It verifies that the `Decodify` name is intact, checks `src/` for hardcoded API keys, and runs `validate`, `typecheck`, `test`, and `build`.

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start Vite dev server with hot reload |
| `npm run check` | Run Decodify identity check, secret scan, `validate`, `typecheck`, `test`, and `build` |
| `npm run build` | Type-check and build static files into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright smoke test (`npx playwright install chromium` once) |
| `npm run validate` | Validate every level JSON |
| `npm run format` | Run Prettier across the project |

## Manual playtest checklist

- Start from the title screen, enter Level Select, and confirm `U` unlocks all six stages.
- Play 1-1 to the checkpoint, lose a life, and confirm respawn at the flag; press `R` and confirm a full-level restart.
- Collect a shrine skill, use `X` or `Shift`, reload the page, and confirm the unlock persists.
- In the Ice Cave, throw a snowball at the breakable block and activate the switch to open its matching gate.
- In the keep, watch the Frost Golem telegraph and change attacks, then defeat it and confirm the boss gates open.
- Pause/resume, complete a level, and confirm time, shards, deaths, and rating appear on the result screen.
- Check the browser console for runtime errors; the game should remain playable offline.

## 2–5 minute demo outline

1. **0:00–0:30 — Identity and progression:** show the title, Level Select, and the six-level winter sequence.
2. **0:30–1:15 — Core controls:** move, jump, collect a shard, activate a checkpoint, and demonstrate respawn.
3. **1:15–2:00 — Skills and puzzles:** show Snowball and Ice Dash, then break the ice block and open the switch gate.
4. **2:00–3:30 — Enemy/boss showcase:** demonstrate enemy telegraphs, Frost Golem phases, and the gate opening on defeat.
5. **3:30–4:15 — Craft and verification:** show the result stats, synthesized feedback, and `npm run check`; note that AI is optional and disabled.
6. **4:15–5:00 — Wrap-up:** summarize the original mechanics and point viewers to this README and the level-format docs.

## Deploying (optional)

`vite.config.ts` sets `base: './'`, so `dist/` works on Vercel, Netlify, or GitHub Pages. Never commit `.env.local` or put real provider keys in `VITE_` variables.

## Note for organizers and judges

Read [docs/Decodify_Problem_Statement.pdf](docs/Decodify_Problem_Statement.pdf) and [docs/CHALLENGES.md](docs/CHALLENGES.md) before kickoff. On Level Select, press **`U`** to unlock every level in a team's build immediately so you can reach custom levels in seconds.
