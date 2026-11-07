---
name: gameplay-defect-prevention
description: >-
  Audits, diagnoses, and prevents game loop failure modes across any game project:
  disconnected state read/write loops, entity ID drift, dual-state vitality desynchronization,
  unbounded action economies, hardcoded UI copy, phase sequencing bleed, and unbudgeted asset preloading.
  Use whenever writing game loop mechanics, adding scenario objectives, designing combat systems,
  or performing a codebase-wide defect sweep.
---

# Gameplay Defect Prevention & Codebase Audit Skill

This skill provides the architectural laws, diagnostic sweep protocols, and prompt-engineering patterns to prevent and eliminate the most common game-loop defects in digital board games, RPGs, and strategy games:

1. **Disconnected Read/Write Loops** (state properties read in victory/progression checks that are never written to)
2. **String-ID Decoupling** (scenario spawners looking up IDs that do not match the entity database)
3. **Dual-State Vitality Drift** (numerical HP and boolean status flags like `isDefeated` diverging)
4. **Unbounded Action Economies** (players moving or acting infinitely due to missing compound guards)
5. **Hardcoded UI Metadata** (view layers embedding inline copy, stats, or typos instead of reading the catalog)
6. **Phase Sequencing Bleed** (triggering Phase N+1 actions like exploration/monster spawning inside Phase N movement)
7. **Unbudgeted Synchronous Asset Preload Bombs** (dumping dozens of 3D meshes/textures on boot, choking mobile/XR chipsets)
8. **Secondary Scenario Prop Blindness** (scenarios checking for items/tokens without registering spawns or catalog entries)
9. **Combat-to-Progression Event Gating** (dice-dependent progression flags never written by combat resolvers)

---

## The Invariant Laws of Game State

Every game feature must satisfy these invariant laws before being declared complete:

### 1. The Law of Closed Lifecycle Loops
> **"No state property may be evaluated in a condition without an explicit event emitter mutating it."**
- If `gameState.defeatedVillainIds` or `gameState.keysCollected` is read to trigger victory or unlock a door, there MUST be an explicit, automated test asserting that the defeating/collecting action appends to that array.
- Avoid "write-less" fields: if a property is initialized in state and read in an objective, audit every action site that should modify it.

### 2. The Law of Strict Entity Catalog Keys
> **"No naked string literals for entity IDs in game logic."**
- All monster, item, tile, ability, and hero identifiers must be validated against the data catalog (`monsters.json`, `items.json`, etc.) or typed as strict string unions (`type MonsterId = 'monster_skeleton' | ...`).
- Scenario spawners must assert existence at load time:
  ```typescript
  const entity = DataLoader.getEntityById(id);
  if (!entity) throw new Error(`[ScenarioEngine] Referenced missing entity ID: "${id}"`);
  ```
- Any scenario with secondary objectives (e.g., destroy a phylactery, find a key) must declare them in an explicit spawn manifest loaded alongside the boss.

### 3. The Law of Single-Authority Vitality
> **"Vitality numbers and mortality flags must never be mutated independently."**
- Do NOT scatter `hero.hp = newHp` or `monster.isDefeated = true` across UI buttons, card effects, and event handlers.
- All vitality changes must pass through pure transition functions (e.g. `CombatSystem.applyDamage` and `CombatSystem.applyHealing`).
- Invariant:
  ```typescript
  // In both applyDamage and applyHealing:
  const isDefeated = newHp <= 0;
  return { ...entity, hp: newHp, isDefeated };
  ```
- Any healing or revival action (healing surges, potions, revivify spells) MUST explicitly restore `isDefeated: false`.

### 4. The Law of Budgeted Action Tokens
> **"Turn actions must be modeled as a finite budget or state machine, never loose independent booleans."**
- Do not rely on isolated flags like `isExhausted` and `hasAttacked` without an entry guard that checks their combination.
- Actions must check compound availability:
  ```typescript
  // At the start of moveHero:
  if (hero.isExhausted && state.hasAttackedThisTurn) return;
  ```
- Visual cues (reachable tiles, target highlights, drag colliders) must derive directly from the action budget: if no actions remain, reachable squares must immediately collapse to `[]`.

### 5. The Law of Bound Display Metadata
> **"View components are pure reflections of data catalogs, never authors of truth."**
- UI components (character sheets, card frames, level-up cards) must NEVER hardcode entity names, stats, or descriptions in JSX.
- All displays must receive their data from the catalog: `<CardTitle>{heroData.name}</CardTitle>`.

### 6. The Law of Discrete Turn Phase Transitions (Phase Bleed Prevention)
> **"Actions belonging to Phase N+1 must never execute inside the input handlers of Phase N."**
- **The Defect**: Auto-exploring and spawning a monster in the middle of a hero's movement (`phase: 'hero'`) allows the active hero to immediately attack the newly spawned monster on the same turn, violating board game rules.
- **The Invariant**: Movement completes within `phase: 'hero'`. Exploration (`phase: 'exploration'`) triggers only when the Hero Phase is concluded (via "End Turn" or explicit exploration confirmation). Newly spawned monsters can only activate in the subsequent `phase: 'villain'`.

### 7. The Law of Tiered Mobile Asset Ingestion (Anti-Stutter Rule)
> **"Never synchronously burst-load full 3D asset catalogs during initial application mount."**
- **The Defect**: Firing `useGLTF.preload()` across 39 models simultaneously locks the main thread for 400-800ms on Meta Quest / mobile chipsets, causing severe VR hitching and audio crackles.
- **The Invariant**:
  - **Tier 1 (Instant):** Load only the 5 player heroes and immediate title/setup textures on frame 0.
  - **Tier 2 (Staggered Queue):** Queue common exploration monsters and tokens using `window.requestIdleCallback` (with 80-120ms delays between items).
  - **Tier 3 (Deferred):** Load rare bosses and scenario props during setup idle time.

### 8. The Law of Scenario Prop Manifests
> **"Every scenario objective measuring an item must be backed by a registered catalog item and an authoritative grant hook."**
- If an objective requires collecting `item_crown_shard` or `item_key`, verify:
  1. The item ID exists in `treasures.json` or `items.json`.
  2. The item has an explicit grant trigger in `TreasureSystem.processDefeatedMonsters` or tile interaction logic.

### 9. The Law of Combat-to-Progression Event Bridges
> **"Any progression gate tied to a combat dice event must be written directly by the attack resolution authority."**
- If leveling up requires rolling a Natural 20 on an attack roll, the entity flag (`hasRolledNatural20ThisTurn = true`) must be set inside `CombatSystem.applyAttackResultEffects()` across all basic and power attack pipelines, not buried in an unrelated trap-disarm handler.

### 10. The Law of Phase Priority Queues (Villain Phase Hierarchy)
> **"Bosses and primary villains must always activate before subordinate minions in phase queues."**
- In Villain Phase queue assembly, boss villains must be placed at the head of the queue (`Step 2`), followed by regular monsters owned by the active hero, then same-named monsters from other owners, and finally environmental traps (`Step 3`).
- Subordinate minions must never act before the primary scenario antagonist.

### 11. The Law of Discrete Condition Timing & Flat Baselines
> **"Conditions must tick at exactly one phase boundary and respect fixed rulebook values."**
- **Single Tick Boundary:** Status effects like Poison that trigger "at the start of your turn" must be processed solely inside `processTurnStart()`. Never double-dip by reapplying condition ticks at `endTurn()`.
- **Flat Stat Overrides:** When rules dictate "Slowed = Speed 2", set the stat directly to `2`. Never substitute proportional formulas like `Math.floor(speed / 2)` which yield divergent values (e.g. Speed 6 becoming 3).

### 12. The Law of Turn-Start Defeat Evaluation
> **"Defeat for an individual hero at 0 HP occurs at their turn start, never at their turn end."**
- In cooperative games where a downed hero with 0 surges remaining loses the game, that check must evaluate only when that specific hero begins their turn (`isTurnStart = true`).
- Evaluating defeat at the end of the outgoing hero's turn prematurely ends the game, robbing teammates of their intervening turns to administer healing or revival.

### 13. The Law of Spatial Boundary Verification & Transit vs Terminus
> **"Grid movement algorithms must enforce physical tile wall connections and separate transit squares from terminus squares."**
- **Edge Wall Enclosure:** Stepping between grid tiles must consult the tile connection graph. Both the exiting edge and entering edge must be open (`isOpen: true` and matched `connectedTileId`). Never allow units to walk through closed perimeter walls.
- **Diagonal Wall Pinch:** Diagonal movement between squares must verify that both orthogonal intermediate squares are not walls/blocked.
- **Transit vs Terminus:** In games where figures can "pass through an ally's square but not end there", ally squares are passable during pathfinding transit but must be excluded from valid destination squares (`unendableSquares`). Direct move commands must reject ending on an occupied ally square.

### 14. The Law of Downed Entity Filtering & Action Guards
> **"AI targeting heuristics and player action dispatchers must explicitly filter and guard against downed/defeated entities."**
- **AI Targeting:** Monster AI (`findClosestHero`, `selectTarget`) must filter candidate targets with `hp > 0 && !isDefeated && !escaped`. Targeting downed heroes causes AI stalls, skipped turns, or deadlocks where monsters swarm invalid targets.
- **Action Locks:** Dispatchers for hero movement (`moveHero`), attacks (`attackMonster`), and active powers (`usePower`) must reject calls if the initiating hero is at `hp <= 0` or `isDefeated: true`.

### 15. The Law of Full Objective Evaluator Coverage (Unwinnable Scenario Prevention)
> **"Every scenario objective schema declared in data must have a functional, tested evaluator with defensive fallbacks."**
- **Array Parameter Fallbacks:** Objectives specifying conditions like `clear_chapel_monsters` without explicit `targetIds` must evaluate board state (e.g. named tile revealed and free of living monsters), never return a default `false`.
- **Compound Quotas:** When an objective declares both required target IDs and a numerical quota (`count: 2`, `targetIds: ["monster_strahd"]`), the evaluator must verify both required targets are eliminated AND total quota is satisfied.
- **Harness Verification:** Every scenario objective in the game's catalog must be verified with an automated integrity test asserting it can transition to `isCompleted: true`.

### 16. The Law of WebXR AR-First Auto-Launch Prioritization
> **"In AR-first XR applications, automated session launch and UI selectors must explicitly target AR passthrough ahead of VR."**
- When auto-launching WebXR sessions from an installed PWA/TWA (gated on `getDigitalGoodsService in window`), never query an arbitrary button or default to VR.
- The session launcher must check `isARSupported` and trigger the dedicated `.ar-button`, falling back to `.vr-button` only when passthrough AR is unsupported on the client hardware.

### 17. The Law of Basic Attack Adjacency & Action Budget Guarding
> **"Basic attacks must enforce spatial adjacency, living entity status, and single-attack action economy."**
- **Spatial Adjacency:** Basic attacks require spatial adjacency (`TileSystem.isSquareAdjacent`: max Chebyshev distance 1 square, unobstructed by edge walls or diagonal corner wall pinches). Never allow basic attacks to strike across arbitrary board tiles or through closed perimeter walls.
- **Action Economy:** Hero attacks must be gated by `!hasAttackedThisTurn`. Executing an attack marks `hasAttackedThisTurn = true`. Subsequent attacks or moves beyond the standard action budget must be rejected with user feedback.

### 18. The Law of Progression Parameter Completeness
> **"Progression APIs declaring parameter choices must be backed by interactive selection UI in caller panels."**
- When an API accepts an optional progression selection (e.g. `levelUpHero(heroId, newDailyPowerId?)`), the UI caller must query eligible, unchosen catalog options for that entity class and provide an interactive selection element before committing the upgrade.

---

## The Codebase Sweep Protocol (Automated Diagnostic Procedure)

When instructed to perform a **Gameplay Invariant Sweep** on a codebase, execute the following phases sequentially:

### Phase 1: Read/Write Parity Sweep (Orphan State Detection)
1. Inspect all scenario objectives and phase conditions in `Objectives.ts`.
2. Grep for write operations across all store slices and engine systems. Flag properties with 0 mutation sites.

### Phase 2: Entity ID Integrity Sweep (Ghost Reference Detection)
1. Ingest all JSON/YAML catalogs (`monsters.json`, `heroes.json`, `treasures.json`).
2. Run `.agents/skills/gameplay-defect-prevention/scripts/audit_game_invariants.ts`.
3. Assert that 0 hardcoded strings fail to resolve against the master catalog.

### Phase 3: Vitality & Condition Sync Sweep (Zombie Detection)
1. Search for all direct writes to `.hp`. Ensure every write synchronizes `isDefeated: hp <= 0`.
2. Ensure every healing/resurrection site restores `isDefeated: false`.

### Phase 4: Action Economy Guard Sweep (Infinite Action Detection)
1. Audit all action dispatchers (`moveHero`, `attackMonster`).
2. Verify that compound guards prevent executing moves after action budgets are exhausted.

### Phase 5: Phase Transition & Hand-Off Sweep (Phase Bleed Detection)
1. Check movement handlers to ensure they do not trigger tile exploration or monster spawns before the Hero Phase ends.
2. Verify that `endTurn()` orchestrates: Hero Phase End -> Exploration Phase -> Villain Phase.

### Phase 6: Asset Ingestion Sweep (Mobile/XR Performance)
1. Search for `useGLTF.preload` and `TextureLoader.load`.
2. Ensure preloads are tiered and non-blocking via `requestIdleCallback`, never executed as a monolithic synchronous block on app mount.

---

## Prompt Engineering Templates for Future Game Projects

Copy and paste these prompt templates into your instructions when asking an AI assistant to implement new game mechanics.

### Template A: Prompting for Discrete Turn Phase Machines
```markdown
Implement the turn sequence transition from [Phase A] to [Phase B]:
1. DISCRETE PHASES:
   - Ensure Phase A input handlers do not trigger Phase B side effects (e.g. movement must not auto-spawn exploration monsters).
2. HAND-OFF CONTRACT:
   - When Phase A finishes, transition state explicitly:
     `phase: 'exploration' -> place tile -> spawn monster -> phase: 'villain'`.
   - Prevent entities spawned in Phase B from being targeted by Phase A actions on the same turn.
```

### Template B: Prompting for Mobile/XR Asset Preloaders
```markdown
Implement asset preloading for [Game Name]:
1. THREE-TIER PIPELINE:
   - Tier 1: Immediately preload only active heroes and first-frame UI textures.
   - Tier 2 & 3: Stagger common monsters and tokens one-by-one using `requestIdleCallback` with a 100ms yield between assets.
2. ANTI-JANK GUARANTEE:
   - Never call `useGLTF.preload` synchronously in a loop over full catalogs. Ensure main thread remains at 90 FPS on mobile XR chipsets.
```

### Template C: Prompting for Spatial Movement & Grid Invariants
```markdown
Implement unit movement for [Game Name]:
1. GRAPH-ENFORCED WALLS:
   - Stepping across tile boundaries must assert that both the source edge and target edge are open connections (`isOpen: true`).
2. DIAGONAL CORNER PINCH:
   - Units may move diagonally if neither orthogonal pinch corner is a wall/barrier.
3. TRANSIT VS TERMINUS:
   - Friendly units are passable during pathfinding steps, but cannot be the final destination square.
```

### Template D: Prompting for Entity Vitality Filtering & Action Guards
```markdown
Implement [AI Targeting / Player Action Dispatcher] for [Game Name]:
1. VITALITY TARGETING FILTER:
   - Filter candidate targets to living units only: `hp > 0 && !isDefeated && !escaped`.
   - Never allow AI routines to seek, path towards, or attack defeated/downed entities.
2. ACTION INITIATION GUARDS:
   - Dispatchers (`move`, `attack`, `useAbility`) must verify initiating entity has `hp > 0` and `!isDefeated`.
```

### Template E: Prompting for AR-First WebXR Session Management
```markdown
Implement WebXR session launching for [Game Name]:
1. AR PASSTHROUGH PRIORITY:
   - If both `immersive-ar` and `immersive-vr` are supported, prioritize entering `immersive-ar`.
2. STORE PWA AUTO-ENTER:
   - When launched in an installed Horizon Store PWA/TWA (`getDigitalGoodsService` in window), automatically trigger `.ar-button` entry. Fall back to `.vr-button` only if AR is unsupported.
```
