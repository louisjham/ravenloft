import { DataLoader } from '../game/dataLoader';
import { useGameStore } from '../store/gameStore';
import { ObjectiveTracker } from '../game/scenarios/Objectives';
import { GameState, Hero, Monster, Tile } from '../game/types';

export async function runAllScenarioTests() {
  console.log('=== RUNNING 18-SCENARIO INTEGRITY & OBJECTIVE TEST HARNESS ===');

  const dataLoader = DataLoader.getInstance();
  const scenarios = dataLoader.getScenarios();

  if (scenarios.length < 18) {
    throw new Error(`Expected at least 18 scenarios, found ${scenarios.length}`);
  }

  console.log(`Loaded ${scenarios.length} scenarios from dataLoader.`);

  for (const scenario of scenarios) {
    console.log(`\nVerifying Scenario: [${scenario.id}] "${scenario.name}"...`);

    // 1. Structural Manifest Validation
    const startTile = dataLoader.getTileById(scenario.startTileId);
    if (!startTile) {
      throw new Error(`Scenario [${scenario.id}] missing start tile template: "${scenario.startTileId}"`);
    }

    if (scenario.specialTilePlacements) {
      for (const sp of scenario.specialTilePlacements) {
        const t = dataLoader.getTileById(sp.tileId);
        if (!t) throw new Error(`Scenario [${scenario.id}] missing special tile: "${sp.tileId}"`);
      }
    }

    if (scenario.setAsideTileIds) {
      for (const tid of scenario.setAsideTileIds) {
        const t = dataLoader.getTileById(tid);
        if (!t) throw new Error(`Scenario [${scenario.id}] missing setAside tile: "${tid}"`);
      }
    }

    // 2. State Initialization Validation
    const store = useGameStore.getState();
    store.startNewGame(scenario.id, ['hero_alissa']);
    const initGameState = useGameStore.getState().gameState;

    if (!initGameState) {
      throw new Error(`Scenario [${scenario.id}] failed to initialize gameState`);
    }
    if (initGameState.tiles.length === 0) {
      throw new Error(`Scenario [${scenario.id}] initialized with 0 tiles`);
    }

    // 3. Objective Winnability Simulation
    let simulatedState: GameState = { ...initGameState };

    for (const obj of scenario.objectives) {
      switch (obj.type) {
        case 'kill_boss':
          if (obj.targetId) {
            simulatedState = {
              ...simulatedState,
              monsters: [
                ...simulatedState.monsters,
                { id: obj.targetId, name: 'Boss', hp: 0, isDefeated: true } as Monster
              ]
            };
          }
          break;

        case 'find_tile':
        case 'find_event':
          if (obj.targetTileId) {
            simulatedState = {
              ...simulatedState,
              tiles: [
                ...simulatedState.tiles,
                { id: obj.targetTileId, x: 2, z: 2, isRevealed: true } as Tile
              ]
            };
          }
          break;

        case 'all_at_position':
          if (obj.targetTileId) {
            simulatedState = {
              ...simulatedState,
              tiles: [
                ...simulatedState.tiles,
                { id: obj.targetTileId, x: 2, z: 2, isRevealed: true } as Tile
              ],
              heroes: simulatedState.heroes.map(h => ({
                ...h,
                position: { x: 2, z: 2, sqX: 1, sqZ: 1 }
              }))
            };
          }
          break;

        case 'escape_via_stairway':
          simulatedState = {
            ...simulatedState,
            tiles: [
              ...simulatedState.tiles,
              { id: 'named_secret_stairway_1', x: 2, z: 2, isRevealed: true } as Tile
            ],
            heroes: simulatedState.heroes.map(h => ({
              ...h,
              position: { x: 2, z: 2, sqX: 1, sqZ: 1 }
            }))
          };
          break;

        case 'possess_icon':
          simulatedState = {
            ...simulatedState,
            heroes: simulatedState.heroes.map((h, i) =>
              i === 0 ? { ...h, items: [...h.items, 'treasure_icon_ravenloft'] } : h
            )
          };
          break;

        case 'clear_chapel_monsters':
          simulatedState = {
            ...simulatedState,
            tiles: [
              ...simulatedState.tiles,
              { id: 'named_chapel_1', x: 2, z: 2, isRevealed: true } as Tile
            ],
            monsters: (obj.targetIds || []).map(id => ({
              id,
              name: 'Chapel Guard',
              hp: 0,
              isDefeated: true
            } as Monster))
          };
          break;

        case 'defeat_klak':
          simulatedState = {
            ...simulatedState,
            monsters: [
              ...simulatedState.monsters,
              { id: 'monster_klak_1', name: 'Klak', hp: 0, isDefeated: true } as Monster
            ]
          };
          break;

        case 'destroy_artifact':
          simulatedState = {
            ...simulatedState,
            monsters: [
              ...simulatedState.monsters,
              { id: 'monster_klaks_artifact_1', name: 'Artifact', hp: 0, isDefeated: true } as Monster
            ]
          };
          break;

        case 'escape_with_treasures':
          simulatedState = {
            ...simulatedState,
            heroes: simulatedState.heroes.map((h, i) =>
              i === 0 ? {
                ...h,
                escaped: true,
                items: Array.from({ length: obj.count || 12 }, (_, idx) => `treasure_item_${idx}`)
              } : h
            )
          };
          break;

        case 'cure_kavan':
          simulatedState = {
            ...simulatedState,
            fountainTokens: 0
          };
          break;

        case 'defeat_gravestorm':
          simulatedState = {
            ...simulatedState,
            monsters: [
              ...simulatedState.monsters,
              { id: 'monster_gravestorm_1', name: 'Gravestorm', hp: 0, isDefeated: true } as Monster
            ]
          };
          break;

        case 'find_coffin':
          simulatedState = {
            ...simulatedState,
            strahdsCoffinTokenId: 'token_coffin_strahd',
            tokens: [
              {
                id: 'token_coffin_strahd',
                type: 'coffin',
                isRevealed: true,
                isSearched: true,
                metadata: { isStrahdsCoffin: true }
              } as any
            ]
          };
          break;

        case 'interact':
          if (obj.targetType === 'brazier') {
            simulatedState = {
              ...simulatedState,
              tokens: Array.from({ length: obj.count || 4 }, (_, idx) => ({
                id: `token_brazier_${idx}`,
                type: 'brazier',
                isSearched: true
              } as any))
            };
          } else if (obj.targetAttribute === 'time_token' || obj.id === 'remove_time_tokens') {
            simulatedState = {
              ...simulatedState,
              tokens: Array.from({ length: obj.count || 5 }, (_, idx) => ({
                id: `token_time_${idx}`,
                type: 'time_token',
                name: 'Time',
                isSearched: true,
                metadata: { removed: true }
              } as any))
            };
          } else if (obj.targetAttribute === 'coffin' || obj.id === 'destroy_all_coffins') {
            simulatedState = {
              ...simulatedState,
              tokens: Array.from({ length: obj.count || 10 }, (_, idx) => ({
                id: `token_coffin_${idx}`,
                type: 'coffin',
                isSearched: true,
                metadata: { destroyed: true }
              } as any))
            };
          }
          break;

        case 'collect_items':
          if (obj.targetAttribute === 'crown_shard') {
            simulatedState = {
              ...simulatedState,
              heroes: simulatedState.heroes.map((h, i) =>
                i === 0 ? {
                  ...h,
                  items: Array.from({ length: obj.count || 3 }, (_, idx) => `item_crown_shard_${idx + 1}`)
                } : h
              )
            };
          }
          break;

        case 'defeat_villains': {
          const needed = obj.count || (obj.targetIds ? obj.targetIds.length : 1);
          const targetIds = obj.targetIds || [];
          const villains = [...targetIds];
          while (villains.length < needed) {
            villains.push(`monster_villain_${villains.length + 1}`);
          }

          simulatedState = {
            ...simulatedState,
            defeatedVillainIds: villains,
            monsters: villains.map(vid => ({
              id: vid,
              name: 'Villain',
              isBoss: true,
              hp: 0,
              isDefeated: true
            } as Monster))
          };
          break;
        }

        case 'defeat_specific_monster':
          simulatedState = {
            ...simulatedState,
            defeatedVillainIds: ['monster_guardian_tome'],
            monsters: [
              ...simulatedState.monsters,
              { id: 'monster_guardian_tome', name: 'Guardian', isBoss: true, hp: 0, isDefeated: true } as Monster
            ]
          };
          break;

        case 'escort':
          simulatedState = {
            ...simulatedState,
            adventurerEscorted: true,
            tiles: [
              ...simulatedState.tiles,
              { id: obj.targetPositionId || 'start-tile', x: 0, z: 0, isRevealed: true, heroes: [obj.targetEntityId || 'npc_adventurer'] } as Tile
            ]
          };
          break;
      }
    }

    // 4. Assert All Objectives Completed
    const checkedObjectives = ObjectiveTracker.checkObjectives(simulatedState);
    const incomplete = checkedObjectives.filter(o => !o.isCompleted);

    if (incomplete.length > 0) {
      throw new Error(
        `Scenario [${scenario.id}] has unfulfilled objectives: ${JSON.stringify(incomplete)}`
      );
    }

    console.log(`  ✓ All ${scenario.objectives.length} objectives verified completable for [${scenario.id}].`);
  }

  console.log('\nALL 18 SCENARIO INTEGRITY & OBJECTIVE TESTS PASSED SUCCESSFULLY!');
}
