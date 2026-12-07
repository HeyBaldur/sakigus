# Art bible

This document is the contract that keeps every screen of Never surpass Elsor looking like the work of one hand. Each rule below was agreed with the project owner while reviewing World 1. If a new asset breaks a rule, change the asset, or change this document first in a reviewed pull request.

## 1. Style in one sentence

**A lush, dense, hand-drawn forest with a mystical and mysterious mood**: solid layered foliage with dark outlines, twisting trunks with spiral curls and big leaves, in dark greens under a teal haze, lit by soft moonlight and glowing spores.

Reference keywords: lush layered jungle platformers, storybook ink outlines, deep forest at dusk. Never pixel art, never photorealism, never a bright all-green daytime look.

## 2. Format and grid

| Property           | Value                                                                           |
| ------------------ | ------------------------------------------------------------------------------- |
| Logical resolution | 1280 × 720, scaled to fit                                                       |
| Tile               | 64 × 64 px                                                                      |
| Scenery source     | SVG built from code in `tools/assets/forest`, regenerated with `npm run assets` |
| Hero source        | Green-screen video sliced by `tools/vendor/heroVideo.ts`                        |
| Anchor             | Characters and props bottom center; tiles top left                              |

## 3. One style only

- Every piece of scenery comes from the generators in `tools/assets/forest` (`lush.ts`, `lushBackdrop.ts`, `terrain.ts`, `items.ts`). They share one leaf shape, one outline color family and one palette.
- Never mix in art from another source or an older style (stock packs, earlier dark-silhouette plants, blob bushes). If something new is needed, add a generator that uses the same primitives (`leaf`, `bush`, `twistedTree`, `spiralPath`).
- No flat untextured blobs or pure black silhouettes. Every shape that is not the sky gets shading and an outline.

## 4. Palette and mood

| Role                        | Value                                    | Notes                                          |
| --------------------------- | ---------------------------------------- | ---------------------------------------------- |
| Sky                         | `#06141a` to `#1a4844` to teal haze      | Dark at the top, moonlit haze near the horizon |
| Haze                        | `#2c6460`                                | Far layers are mixed towards it                |
| Foliage dark / base / light | `#10291a` / `#24572c` / `#4f8f3a`        | `LUSH_TONES` in `lush.ts`                      |
| Glint                       | `#9fd56a`                                | Rim lights on lit leaves only                  |
| Outline                     | `#07120b`                                | Every leaf, trunk and prop                     |
| Glow accents                | Spores `#c8ff9a`, moonlight `#e8f5b0`    | Small, soft, sparse                            |
| Stone                       | `#2f3b3b` to `#3e4a47`, mortar `#121a1a` | Terrain bricks, outline `#0b1111`              |

The owner rejected a brighter yellow-green version because the wizard and the slimes disappeared into it. Keep greens dark and moody.

## 5. Layers and readability

| Layer        | Content                                      | Scroll | Treatment                                |
| ------------ | -------------------------------------------- | ------ | ---------------------------------------- |
| `sky`        | Gradient, moon bloom, soft canopy blobs      | 0      | Blurred                                  |
| `mountains`  | Distant trunks and canopy                    | 0.06   | Mixed 55% into haze                      |
| `farForest`  | Twisted trees, bushes, spores                | 0.16   | 50% haze, 20% shadow                     |
| `rays`       | Light shafts                                 | 0.22   | Additive, pulsing slowly                 |
| `midForest`  | Big twisted trees, hanging fronds, bushes    | 0.34   | 22% haze, 35% shadow                     |
| `nearForest` | Dense bush row                               | 0.55   | 66% shadow                               |
| Level bushes | `bushWide`, `bushTall`, `bushSmall`          | 0.8    | 60% shadow, base below the screen bottom |
| Play layer   | Terrain, blocks, hero, enemies, items        | 1      | Highest contrast on screen               |
| Foreground   | `frondA`, `frondB` hanging from the top edge | 1.3    | Darkened, never covering the play area   |

Rules:

- Everything directly behind the actors must be darker and less saturated than the actors. The wizard and every enemy must pop at a glance.
- Background layers are opaque and dense. No washed-out transparent foliage, no thick fog over bushes.
- Each layer's bottom fades into near-black, so pits read as deep.

## 6. Ground, blocks and platforms

- **Terrain** is mossy ancient castle stonework (large offset bricks with moss and cracks), never dirt.
- **Tall grass** sits on every exposed top of terrain. It is part of the terrain tile, so it draws behind the actors.
- **Ground line**: the solid surface the actors stand on is the start of the green strip, `GROUND_INSET` (18 px) below the tile top. The hero's feet, enemies, the checkpoint stone and the goal all stand on that line, in front of the grass. Code: `FEET_DROP` in `Hero.ts`, `GROUND_INSET` in `levelDecor.ts`.
- **Blocks** (rune, spent, cracked) are full squares with no grass on top. The hero standing on a block rests exactly on its top edge (`BLOCK_FEET_DROP`).
- **Thin platforms** (a one-tile-high strip of terrain) are mossy logs with rounded end caps and grass on top, never a floating strip of grass. They are one-way platforms: jump up through them, land on top.
- **Open sides** of terrain have rounded corners and an outline.

## 7. Nothing floats

- Plants grow only on terrain tops with solid neighbours on both sides, never at a ledge edge or over a gap.
- Vines hang from the underside of a solid tile or a log, starting at its visible bottom.
- Foreground fronds hang from above the top of the screen.
- No clipped art: a leaf or prop is never cut by its own texture bounds. Only edges meant to leave the screen (a bush base, the top of a frond) may touch the canvas edge, and `tests/tooling/artBounds.test.ts` enforces it.
- Pits fade from transparent at the lower of their two ground lines into solid black. Nothing in a pit rises above the ground line.

## 8. Characters

- The hero is sliced from a green-screen video (`Assets/gemini_generated_video_*.mp4`) into `idle`, `run`, `runLegs`, `jump` and `attack` sheets. Frame ranges live in `HERO_VIDEO` in `tools/vendor/importPacks.ts`. It needs `ffmpeg` on the path.
- Run speed scales the run animation's time scale with the hero's speed.
- The attack plays the full swing when standing. While walking or running, only the upper body swings over the running legs (`runLegs`), so the wizard never looks like he stops.
- Enemies are sliced from green-screen videos the same way (`CREATURE_VIDEOS`). Use a strict key (`full 140, solid 90`) for green creatures so their moss stays opaque, lift brightness about 20%, and give each a soft tinted glow. Their feet sit on the wizard's line (`ACTOR_FEET`).
- The bolt appears at the crystal tip of the staff on the frame where the staff points forward.

## 9. Typography

All text uses **Grenze Gotisch**, self-hosted through `@fontsource-variable/grenze-gotisch` (SIL Open Font License, listed in `ASSETS_LICENSE.md`). No Google Fonts CDN. Avoid all-caps blackletter in the HUD.

## 10. React screens

Menus and overlays use the palette tokens in `tokens.css` and Tailwind utility classes. Focus states are always visible, and motion respects `prefers-reduced-motion`.

## 11. Performance

- Static scenery is baked into SVG textures once and scrolled as tile sprites. Nothing is redrawn every frame.
- Blurs and gradients live in the SVG, not in runtime filters.
- Glow sprites are small, reused, additive textures.

## 12. Originality

All scenery is drawn by this project's generators. Nothing is traced or copied from existing games or franchises; references only inform mood and density.
