import { renderFog, renderGlow, renderLeaf, renderLightRays, renderVignette } from './backdrop.ts';
import {
  renderGroundPlants,
  renderLushBush,
  renderLushDistance,
  renderLushFarForest,
  renderLushFrond,
  renderLushMidForest,
  renderLushNearForest,
  renderLushSky,
} from './lushBackdrop.ts';
import { renderTerrain } from './terrain.ts';
import {
  renderBlockShard,
  renderCrackedBlock,
  renderGem,
  renderBolt,
  renderHeart,
  renderSparkOrb,
  renderGate,
  renderPortalCore,
  renderPotion,
  renderRelic,
  renderRuneBlock,
  renderSpentBlock,
  renderTotem,
} from './items.ts';
import type { ArtAsset, ForestPalette } from './layout.ts';

export interface ForestAssets {
  readonly assets: readonly ArtAsset[];
  readonly manifest: string;
}

export const renderForest = (palette: ForestPalette): ForestAssets => {
  const assets = [
    renderTerrain(),
    renderLushSky(),
    renderLushDistance(),
    renderLushFarForest(),
    renderLushMidForest(),
    renderLushNearForest(),
    renderLushBush('bushWide', 5, 150, 460, 240),
    renderLushBush('bushTall', 9, 190, 420, 280),
    renderLushBush('bushSmall', 13, 110, 300, 170),
    renderLushFrond('frondA', 3),
    renderLushFrond('frondB', 8),
    ...renderGroundPlants(),
    renderLightRays(palette),
    renderVignette(palette),
    renderFog(palette),
    renderLeaf(palette),
    renderGlow(),
    renderGem(),
    renderRuneBlock(),
    renderSpentBlock(),
    renderCrackedBlock(),
    renderBlockShard(),
    renderPotion(),
    renderTotem(palette, false),
    renderTotem(palette, true),
    renderGate(palette),
    renderPortalCore(palette),
    renderRelic(),
    renderHeart(),
    renderSparkOrb(),
    renderBolt(),
  ];
  const manifest = Object.fromEntries(assets.map(({ name, width, height }) => [name, { width, height }]));
  return { assets, manifest: `${JSON.stringify(manifest, null, 2)}\n` };
};
