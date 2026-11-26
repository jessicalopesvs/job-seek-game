# Help Jessica Get a Job

A 2D run-and-gun about the job hunt, built for the browser with Phaser 3 and Vite.
Health is **Motivation**, the dash meter is **Caffeine**, dying is **BURNED OUT**,
and clearing the stage stamps **APPROVED**.

- Design brief: [`game-design-js.md`](game-design-js.md)
- Development plan and decisions: [`docs/development-plan.md`](docs/development-plan.md)
- Art guide (characters, settings, sizes, prompts): [`docs/art-guide.md`](docs/art-guide.md)

## Controls

| Action | Key |
|---|---|
| Walk | A / D or ← / → |
| Jump | Space |
| Aim up (diagonal) | W or ↑, held with fire |
| Crouch / aim down in the air | S or ↓ |
| Fire | J (hold) |
| Special shot in boss fights, spends 1 KN (cite a source / send your CV / STAR answer) | K |
| Dash | L |
| Pause | Esc or P (also when the tab loses focus) |
| Retry | R, Enter, Space or click |

Keys can be remapped in Controls, from the title screen or the pause menu.

## Development

```bash
npm install
npm run dev              # dev server; add ?debug to the URL for hitboxes and an overlay
npm test                 # unit tests (Vitest)
npm run build            # validates the level, then builds dist/
npm run preview          # serve the build locally
```

Level and art tools:

```bash
npm run gen-level        # regenerate public/levels/stage1.txt (overwrites hand edits)
npm run validate-level   # check the level against the movement rules
npm run build-sprites    # src/art/Jessica -> public/sprites/jessica strips (needs Python + Pillow)
```

## Deploying

`dist/` is static files: drop it on any host.

- **GitHub Pages:** `.github/workflows/deploy.yml` tests, builds and publishes on
  every push to `main`. Turn it on once in Settings → Pages → Source: GitHub Actions.
- **itch.io:** zip the contents of `dist/` (not the folder itself) and upload it as
  an HTML game.

## Layout

```
src/
  config/      tuning numbers, draw order, art switch
  scenes/      Boot, Preload, Stage1 (run + boss arena), UI (HUD and end screens)
  entities/    Player, projectiles, pickups, enemies/, boss/
  systems/     Health, contact effects, death pop, cancellable sequences
  level/       text-map parser, validator, builder, spawn table, background
public/
  levels/      stage1.txt, one character per tile
  sprites/     generated animation strips
tools/         level generator and validator, sprite strip builder
```
