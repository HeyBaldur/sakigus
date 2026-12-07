# 0005. Logical resolution 1280 × 720 with 64 px tiles

- Status: Accepted
- Date: 2026-12-04

## Context

The art style is vector shapes with soft volume, not pixel art, so it benefits from a higher logical resolution. The view must show enough level ahead of the player for fair jumps.

## Decision

Render at a fixed logical size of 1280 × 720 (16:9) using `Phaser.Scale.FIT` with centered letterboxing. Use 64 × 64 px tiles, giving a view of 20 × 11.25 tiles. Rasterize generated SVG art at 2× for high density screens.

## Consequences

Layout and level design use a single coordinate system on every screen. Very tall or very wide windows show letterbox bars. Texture memory is higher than with pixel art, which the performance budget accounts for.

## Update: fill the window

The owner asked for the game to fill the whole window with no bars. The scale mode is now `Phaser.Scale.EXPAND` with the same 1280 × 720 base: the view stays 720 px tall, wider windows show more of the level to the sides, and windows narrower than 16:9 zoom the camera so the height is still filled. Nothing is stretched, and level design still uses the 720 px tall coordinate system.
