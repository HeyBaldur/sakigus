# 0007. 2D generated art with a 3D feel, no 3D models for now

- Status: Proposed, to be confirmed after the Phase 1 vertical slice
- Date: 2026-12-04

## Context

The brief asks for 2D gameplay with animation that looks 3D. Options:

| Option                                                                                   | Look                                                                     | Cost                                                               | Risks                                                       |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------ | ----------------------------------------------------------- |
| A. Code generated SVG cutout rigs, parallax, Phaser 4 lighting and filters               | Stylized depth, volumetric motion through squash, turn swaps and shading | Lowest; everything stays in one pipeline                           | Turns and rotations can look flat if not designed carefully |
| B. Prerendered sprites from 3D models made in code (for example Three.js offline render) | True 3D shading and rotation                                             | High: a second pipeline, many frames per animation, large textures | Harder to keep consistent; heavier download                 |
| C. Real-time 3D characters (Three.js in the game)                                        | Real 3D                                                                  | Highest: two renderers or a 3D engine, physics and camera mismatch | Breaks the Phaser-only render model and performance target  |

## Decision

Start with option A, as defined in the art bible. Build the Phase 1 player rig and judge the result in the vertical slice. If it does not deliver the intended feel, report the comparison to the project owner before switching to B or C; this decision is not taken unilaterally.

## Consequences

One reproducible pipeline and small downloads. The vertical slice is the checkpoint for the visual bar.
