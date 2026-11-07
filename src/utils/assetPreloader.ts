import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { isDev } from './devEnv';

/**
 * Tier 1: Critical Startup Assets (Loaded Immediately)
 * These assets are required for the 3D Setup screen, Hero selection, and Start tile.
 */
const TIER1_HERO_MODELS = [
  '/models/arjhan.glb',
  '/models/kat.glb',
  '/models/thorgrim.glb',
  '/models/immeril.glb',
  '/models/alissa.glb',
];

const TIER1_TEXTURES = [
  '/ui/shadowhold_bg.webp',
  '/ui/box_art.webp',
  '/assets/tiles/StartTile.png',
];

/**
 * Tier 2: Early Adventure Common Spawns (Staggered during Cinematic Mist / Setup)
 * Most frequent exploration monsters and core combat tokens.
 */
const TIER2_COMMON_MONSTERS = [
  '/models/burning_skeleton.glb',
  '/models/skeletonarcher.glb',
  '/models/zombie.glb',
  '/models/dire_wolf.glb',
  '/models/giantspider.glb',
  '/models/ghoul.glb',
  '/models/kobold.glb',
  '/models/gargoyle.glb',
];

const TIER2_TEXTURES = [
  '/assets/tiles/Tile_Back.png',
  '/assets/tokens/Token_Misc_HP1.png',
  '/assets/tokens/Token_Misc_HP1Back.png',
  '/assets/tokens/Token_Misc_HealingSurge.png',
];

/**
 * Tier 3: Bosses & Late Exploration (Deferred Idle Queue)
 * Heavier boss meshes and rare scenario-specific tokens.
 */
const TIER3_BOSS_MODELS = [
  '/models/strahd.glb',
  '/models/dracolich.glb',
  '/models/flesh_golem.glb',
  '/models/werewolf.glb',
  '/models/wraith.glb',
  '/models/youngvampire.glb',
  '/models/vampirelord.glb',
  '/models/zombiedragon.glb',
  '/models/mummy.glb',
  '/models/skulllord.glb',
  '/models/darkacolyte.glb',
  '/models/gravehound.glb',
];

const TIER3_TEXTURES = [
  '/assets/tiles/Crypt_StrahdsCrypt.png',
  '/assets/tiles/Named_Chapel.png',
  '/assets/tokens/Token_Misc_CoffinStrahd.png',
  '/assets/tokens/Token_Misc_CoffinBack.png',
];

let isPreloadingStarted = false;

/**
 * Safely schedules a callback during browser/headset idle time.
 * Falls back to setTimeout when requestIdleCallback is unavailable.
 */
function scheduleIdle(task: () => void, timeoutMs = 1500): void {
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    (window as any).requestIdleCallback(task, { timeout: timeoutMs });
  } else if (typeof window !== 'undefined') {
    setTimeout(task, 80);
  }
}

/**
 * Processes a queue of preload tasks progressively one-by-one.
 * Yields back to the browser/Quest render loop between each item to prevent frame drops.
 */
function processQueue(queue: Array<() => void>, delayBetweenMs = 100): void {
  if (queue.length === 0) return;
  const nextTask = queue.shift();
  if (nextTask) {
    scheduleIdle(() => {
      try {
        nextTask();
      } catch {
        // Safe ignore
      }
      if (queue.length > 0) {
        setTimeout(() => processQueue(queue, delayBetweenMs), delayBetweenMs);
      }
    });
  }
}

/**
 * Preloads 3D GLTF models and textures using prioritized, staggered scheduling
 * optimized for Meta Quest (Horizon OS) mobile chipsets.
 */
export function preloadAssets(): void {
  if (typeof window === 'undefined') return;
  if (isPreloadingStarted) return;
  isPreloadingStarted = true;

  if (isDev()) {
    console.log('[AssetPreloader] Initializing staggered asset preloading for Quest VR/AR...');
  }

  const textureLoader = new THREE.TextureLoader();

  // 1. TIER 1: Load Hero models and core setup textures immediately
  TIER1_HERO_MODELS.forEach((url) => {
    try {
      useGLTF.preload(url);
    } catch {
      // Safe fallback
    }
  });

  TIER1_TEXTURES.forEach((url) => {
    try {
      textureLoader.load(url, (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
      });
    } catch {
      // Safe fallback
    }
  });

  // 2. Build Staggered Queue for Tiers 2 & 3
  const backgroundQueue: Array<() => void> = [];

  // Queue common monsters
  TIER2_COMMON_MONSTERS.forEach((url) => {
    backgroundQueue.push(() => {
      useGLTF.preload(url);
    });
  });

  // Queue common tokens & tiles
  TIER2_TEXTURES.forEach((url) => {
    backgroundQueue.push(() => {
      textureLoader.load(url, (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
      });
    });
  });

  // Queue heavier boss models
  TIER3_BOSS_MODELS.forEach((url) => {
    backgroundQueue.push(() => {
      useGLTF.preload(url);
    });
  });

  // Queue scenario-specific tokens
  TIER3_TEXTURES.forEach((url) => {
    backgroundQueue.push(() => {
      textureLoader.load(url, (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
      });
    });
  });

  // 3. Kick off staggered processing after initial render frame (150ms delay)
  setTimeout(() => {
    if (isDev()) {
      console.log(`[AssetPreloader] Starting staggered background queue (${backgroundQueue.length} assets)...`);
    }
    processQueue(backgroundQueue, 100);
  }, 150);
}
