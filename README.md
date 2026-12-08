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

## Game overview: features and how they work

Decodify is a six-stage, side-scrolling platform game. Explore, collect coins
and shards, avoid hazards, learn abilities, and reach each stage's exit. The
campaign starts with basic movement, introduces the abilities and winter
enemies, then combines slippery terrain and puzzles before the Frost Golem
fight.

### Campaign and longer routes

The stages are grouped into two worlds in Level Select:

1. **Meadow World:** 1-1 "First Steps", 1-2 "The Toolkit", 1-3 "Snowy Village".
2. **Winter World:** 1-4 "Frozen Cliffs", 1-5 "Ice Cave", 1-6 "Frost Golem's Keep".

The source JSON maps are expanded into longer campaign routes by
`src/levels/worlds.ts` when the game loads. Each built-in route is 96 tiles
wide, with an extended floor, reachable one-way ledges, extra encounters and
coin trails. The goal is at tile 90; checkpoints are placed at tiles 30 and 60.
This keeps the source maps editable while giving the playable campaign more
room to explore. See [docs/LEVEL_FORMAT.md](docs/LEVEL_FORMAT.md) for the map
format and the route extension details.

Level Select unlocks the next stage when you finish the current one. Press `U`
there to unlock every stage for judging or testing. Number keys `1`–`6` select
and start a stage when it is unlocked.

### Lives, checkpoints, and saved progress

- A new run starts with **three lives**. Enemy and hazard hits, or falling off
  the level, cost a life. If lives remain, you respawn at the latest checkpoint
  or skill shrine; otherwise the run ends.
- Checkpoints update your respawn location when touched. Pressing `R` restarts
  the stage from its entrance rather than from the latest checkpoint.
- Skill unlocks, completed-stage unlocks, and best coin/score records are saved
  in browser local storage. Skill unlocks survive reloads; run counters do not.
- Shards count once per stage per run, even if you die and respawn. Coins are
  worth 10 points and shards are worth 50.

### Abilities and combat

- **Skill shrines** unlock abilities and double as checkpoints. Snowball
  (`X`) throws a limited-ammo projectile that freezes regular enemies and breaks
  ice blocks. Ammo pickups replenish it. Ice Dash (`Shift`) is a short burst
  with a cooldown, brief protection from damage, and one use while airborne
  before landing.
- **Frost Stalkers** warn before charging; **Chillwings** warn before diving.
  Stomp ordinary enemies from above or freeze them with a snowball.
- **Frost Golem** is the final boss with nine health points across three
  phases. Its telegraphed attacks include a charge, icicle rain, and a ground
  slam. Snowballs damage it; charging into a wall stuns and damages it. Defeat
  it to open the keep gates.

### Terrain, hazards, and other level objects

- Ice tiles reduce traction, so the hero takes longer to accelerate and stop.
- Icicles mark their impact area before falling. Spikes damage on contact.
- In the Ice Cave, throw a snowball at the marked ice block and touch the
  switch to open the gate with the matching `gateId`.
- Springs launch the hero upward; one-way ledges can be jumped through from
  below; moving platforms support and carry the hero. NPCs display dialogue
  when approached.
- The physics bodies for enemies and platforms are separate from their artwork.
  Ground enemies spawn at floor height; the Frost Golem uses extra vertical
  clearance for its larger body. Platform collisions let the hero land on top
  instead of passing through.

### HUD, results, and guide

The HUD shows coins, score, lives, unlocked skills, snowball ammo, shards,
elapsed stage time, and falls. The Frost Golem stage also displays its health
and phase. Completing a stage shows time, shards, deaths, coins, score, lives,
and a simple rating; it also records personal coin and score bests.

Press `H` on the title screen, Level Select, or pause menu to open the
multi-page **How to Play** guide. It explains controls, objectives, abilities,
enemies, hazards, puzzles, and menus.

### Visuals, audio, tuning, and AI status

Most game art is generated as canvas textures in `src/core/textures.ts`;
example character PNGs are in `public/assets/`. Particles, camera feedback,
and short synthesized tones add feedback without external audio files. Press
`~` during play to adjust physics values such as gravity and jump height.

There is **no runtime AI gameplay feature**: dialogue and levels are authored
in the project, and the game makes no AI requests. An optional unused
OpenAI-compatible client and Vite `/llm` development proxy are present for
future experimentation; they are not required to run the game. See
[docs/AI.md](docs/AI.md) before connecting a provider.

### Validation and tests

`npm run validate` checks level map shape, legend characters, spawn locations,
and goals. `npm test` runs Vitest unit tests, `npm run test:e2e` runs the
Playwright browser smoke tests, and `npm run check` runs validation,
type-checking, unit tests, and a production build.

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
  scenes/                 Boot, Title, LevelSelect, Game, HUD, Pause, Result, HowToPlay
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

## Deploying (optional)

`vite.config.ts` sets `base: './'`, so `dist/` works on Vercel, Netlify, or GitHub Pages. Never commit `.env.local` or put real provider keys in `VITE_` variables.

## Note for organizers and judges

Read [docs/Decodify_Problem_Statement.pdf](docs/Decodify_Problem_Statement.pdf) and [docs/CHALLENGES.md](docs/CHALLENGES.md) before kickoff. On Level Select, press **`U`** to unlock every level in a team's build immediately so you can reach custom levels in seconds.
