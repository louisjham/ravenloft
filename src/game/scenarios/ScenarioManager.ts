import { GameState, Scenario, Tile, TokenType } from '../types';
import { ObjectiveTracker } from './Objectives';
import { DataLoader } from '../dataLoader';
import { addLogEntry } from '../engine/LogUtils';
import { TileSystem } from '../engine/TileSystem';

export class ScenarioManager {

  /**
   * Process special rules after a tile is placed.
   * Returns a new GameState with any modifications applied.
   */
  public static processPostExplore(gameState: GameState, placedTile: Tile): GameState {
    let state = { ...gameState };
    const rules = state.activeScenario.specialRules || [];

    // Check for time track advancement (sunset mechanics)
    const timeTrack = state.timeTrack;
    if (timeTrack && placedTile.encounterType === 'white') {
      const newCurrent = timeTrack.current + 1;
      state = addLogEntry(
        {
          ...state,
          timeTrack: { ...timeTrack, current: newCurrent }
        },
        `☀️ Time advances: ${newCurrent}/${timeTrack.max} (${placedTile.name} explored)`,
        'system'
      );

      // Check if time track is exhausted
      if (newCurrent >= timeTrack.max && !state.strahdAwakened) {
        state = ScenarioManager.triggerStrahdAwakening(state);
      }
    }

    // Check for lair tile reveals (Adventure 7)
    if (state.activeScenario.villainLairPairings) {
      const lairPairing = state.activeScenario.villainLairPairings.find(
        p => placedTile.id.startsWith(p.lairTileId)
      );
      if (lairPairing) {
        state = ScenarioManager.spawnLairVillain(state, lairPairing);
      }
    }

    // Check for Arcane Circle reveal (Adventure 6)
    const hasArcaneRule = rules.some(r => String(r.id ?? '') === 'arcane_circle_spawns');
    if (hasArcaneRule && placedTile.id.startsWith('named_arcane_circle') && placedTile.isRevealed) {
      state = ScenarioManager.handleArcaneCircleReveal(state);
    }

    // Check for Chapel reveal (Adventure 2)
    if (placedTile.id.startsWith('named_chapel') && placedTile.isRevealed) {
      state = addLogEntry(
        {
          ...state,
          chapelRevealed: true
        },
        '⛪ The Chapel of Ravenloft has been discovered!',
        'system'
      );
    }

    return state;
  }

  public static triggerStrahdAwakening(state: GameState): GameState {
    const strahdMonster = DataLoader.getInstance().getMonsterById('monster_strahd');

    if (!strahdMonster) {
      console.warn('[ScenarioManager] Cannot spawn Strahd: monster data not found');
      return state;
    }

    let newState = { ...state };
    const strahdUniqueId = `monster_strahd_${newState.logIdCounter ?? 0}`;
    newState.logIdCounter = (newState.logIdCounter ?? 0) + 1;

    const newMonster = {
      ...strahdMonster,
      id: strahdUniqueId,
      position: { x: 0, z: 0, sqX: 0, sqZ: 0 },
      hp: strahdMonster.maxHp || strahdMonster.hp,
      conditions: [],
      usedPowers: [],
      ownedByHeroId: null,
      isBoss: true
    };

    // Place Strahd on the start tile's bone pile
    const startTile = newState.tiles.find(t => t.isStart);
    if (startTile) {
      const spawnPos = TileSystem.getBoneSquareOrEmpty(startTile, newState);
      newMonster.position = {
        x: startTile.x,
        z: startTile.z,
        sqX: spawnPos.sqX,
        sqZ: spawnPos.sqZ
      };

      return addLogEntry(
        {
          ...newState,
          monsters: [...newState.monsters, newMonster as any],
          strahdAwakened: true,
          villainPhaseQueue: [...newState.villainPhaseQueue, newMonster.id]
        },
        '🧛 Count Strahd has AWAKENED and entered the crypts!',
        'system'
      );
    }

    return { ...newState, strahdAwakened: true };
  }

  private static spawnLairVillain(
    state: GameState,
    pairing: { lairTileId: string; villainMonsterId: string; villainName: string }
  ): GameState {
    const villainData = DataLoader.getInstance().getMonsterById(pairing.villainMonsterId);
    if (!villainData) {
      console.warn(`[ScenarioManager] Cannot spawn villain ${pairing.villainName}: data not found`);
      return state;
    }

    let newState = { ...state };
    const villainUniqueId = `villain_${newState.logIdCounter ?? 0}`;
    newState.logIdCounter = (newState.logIdCounter ?? 0) + 1;

    const newVillain = {
      ...villainData,
      id: villainUniqueId,
      position: { x: 0, z: 0, sqX: 0, sqZ: 0 },
      hp: villainData.maxHp || villainData.hp,
      conditions: [],
      usedPowers: [],
      ownedByHeroId: null,
      isBoss: true
    };

    // Place villain on the lair tile's bone pile
    const lairTile = newState.tiles.find(t => t.id === pairing.lairTileId);
    if (lairTile) {
      const spawnPos = TileSystem.getBoneSquareOrEmpty(lairTile, newState);
      newVillain.position = {
        x: lairTile.x,
        z: lairTile.z,
        sqX: spawnPos.sqX,
        sqZ: spawnPos.sqZ
      };
    }

    return addLogEntry(
      {
        ...newState,
        monsters: [...newState.monsters, newVillain as any],
        villainPhaseQueue: [...newState.villainPhaseQueue, newVillain.id]
      },
      `👹 ${pairing.villainName} emerges from their lair!`,
      'system'
    );
  }

  private static handleArcaneCircleReveal(state: GameState): GameState {
    // Spawn Gravestorm on the Arcane Circle
    const gravestormData = DataLoader.getInstance().getMonsterById('monster_gravestorm');
    const stateWithGravestorm = gravestormData
      ? ScenarioManager.spawnLairVillain(state, {
          lairTileId: 'named_arcane_circle',
          villainMonsterId: gravestormData.id,
          villainName: 'Gravestorm the Dracolich'
        })
      : state;

    // Place the Laboratory tile 4+ tiles away from the Arcane Circle
    const arcaneTile = stateWithGravestorm.tiles.find(t => t.id === 'named_arcane_circle');
    const labTileTemplate = DataLoader.getInstance().getTileById('named_laboratory');

    if (arcaneTile && labTileTemplate) {
      // Place laboratory at a distance: 4 tiles east of the arcane circle
      const labX = arcaneTile.x + 4;
      const labZ = arcaneTile.z;

      const labTile: Tile = {
        ...labTileTemplate,
        x: labX,
        z: labZ,
        isRevealed: true,
        isStart: false,
        isExit: false,
        rotation: 0,
        monsters: [],
        heroes: [],
        items: [],
        blocksLineOfSight: false
      };

      let tempState = addLogEntry(
        {
          ...stateWithGravestorm,
          tiles: [...stateWithGravestorm.tiles, labTile],
          monsters: (() => {
            const p = DataLoader.getInstance().getMonsterById('monster_gravestorms_phylactery');
            if (!p) return stateWithGravestorm.monsters;
            return [
              ...stateWithGravestorm.monsters,
              {
                ...p,
                id: 'monster_gravestorms_phylactery',
                position: { x: labX, z: labZ, sqX: labTile.boneSquare?.sqX ?? 1, sqZ: labTile.boneSquare?.sqZ ?? 1 },
                isDefeated: false,
                ownedByHeroId: null,
                hasActivated: false,
              }
            ];
          })(),
          laboratoryRevealed: true
        },
        '🔮 The Arcane Circle pulses with energy! Gravestorm has been summoned!',
        'system'
      );

      return addLogEntry(
        tempState,
        '⚗️ The Laboratory manifests nearby, containing Gravestorm\'s Phylactery!',
        'system'
      );
    }

    return stateWithGravestorm;
  }

  public static checkVictory(gameState: GameState): boolean {
    const objectives = ObjectiveTracker.checkObjectives(gameState);
    return objectives.every(obj => obj.isCompleted);
  }

  public static checkDefeat(gameState: GameState, isTurnStart: boolean = false): boolean {
    const allNonEscapedDead = gameState.heroes.every(h => h.escaped || h.hp <= 0);
    const noSurges = gameState.healingSurges <= 0;
    
    // Bug 5: A hero starting their turn at 0 HP with 0 surges remaining loses the game for everyone
    const currentHero = gameState.heroes.find(h => h.id === gameState.currentHeroId);
    const currentHeroDeadNoSurges = isTurnStart && !!(currentHero && currentHero.hp <= 0 && noSurges);

    return (allNonEscapedDead && noSurges) || currentHeroDeadNoSurges;
  }
}
