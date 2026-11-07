import { GameState, Hero, Monster, Tile, Objective } from '../types';

export class ObjectiveTracker {
  public static checkObjectives(gameState: GameState): Objective[] {
    return gameState.activeScenario.objectives.map(obj => {
      const updated = { ...obj };
      switch (obj.type) {
        case 'kill_boss':
          const boss = gameState.monsters.find(m => m.id === obj.targetId);
          if (boss && boss.hp <= 0) updated.isCompleted = true;
          break;
        case 'find_tile':
          const tile = gameState.tiles.find(t => t.id === obj.targetTileId && t.isRevealed);
          if (tile) updated.isCompleted = true;
          break;
        case 'all_at_position':
          const allAtPosition = gameState.heroes.every(h => 
            gameState.tiles.find(t => t.id === obj.targetTileId && t.x === h.position.x && t.z === h.position.z)
          );
          if (allAtPosition) updated.isCompleted = true;
          break;
        case 'escape_via_stairway':
          const currentHero = gameState.heroes.find(h => h.id === gameState.currentHeroId);
          if (currentHero) {
            const currentTile = gameState.tiles.find(
              t => t.x === currentHero.position.x && t.z === currentHero.position.z
            );
            if (currentTile && currentTile.id.startsWith('named_secret_stairway')) {
              updated.isCompleted = true;
            }
          }
          break;
        case 'possess_icon':
          const hasIcon = gameState.heroes.some(h => h.items.includes('treasure_icon_ravenloft'));
          if (hasIcon) updated.isCompleted = true;
          break;
        case 'clear_chapel_monsters': {
          const chapelTile = gameState.tiles.find(t => t.id.startsWith('named_chapel') && t.isRevealed);
          if (!chapelTile) {
            updated.isCompleted = false;
          } else if (obj.targetIds && obj.targetIds.length > 0) {
            const anyGuardsAlive = obj.targetIds.some((monsterId: string) => {
              const guard = gameState.monsters.find(m => m.id === monsterId);
              return guard && guard.hp > 0 && !guard.isDefeated;
            });
            updated.isCompleted = !anyGuardsAlive;
          } else {
            // Rulebook: Chapel revealed and cleared of all monsters
            const monstersOnChapel = (gameState.monsters || []).some(
              m => m.hp > 0 && !m.isDefeated && m.position.x === chapelTile.x && m.position.z === chapelTile.z
            );
            updated.isCompleted = !monstersOnChapel;
          }
          break;
        }
        case 'defeat_klak': {
          const klak = gameState.monsters.find(m => m.id.startsWith('monster_klak'));
          if (klak && klak.hp <= 0) updated.isCompleted = true;
          break;
        }
        case 'destroy_artifact': {
          const artifact = gameState.monsters.find(m => m.id.startsWith('monster_klaks_artifact'));
          if (artifact && artifact.hp <= 0) updated.isCompleted = true;
          break;
        }
        case 'escape_with_treasures': {
          const escapedHeroes = gameState.heroes.filter(h => h.escaped);
          const totalEscapedTreasures = escapedHeroes.reduce((sum, h) => {
            return sum + h.items.filter(itemId => itemId.startsWith('treasure_')).length;
          }, 0);
          
          updated.currentCount = totalEscapedTreasures;
          if (obj.count !== undefined && totalEscapedTreasures >= obj.count) {
            updated.isCompleted = true;
          }
          break;
        }
        case 'cure_kavan': {
          if (gameState.fountainTokens !== undefined) {
            updated.currentCount = Math.max(0, 5 - gameState.fountainTokens);
            updated.count = 5;
            if (gameState.fountainTokens === 0) {
              updated.isCompleted = true;
            }
          }
          break;
        }
        case 'defeat_gravestorm': {
          const gravestorm = gameState.monsters.find(m => m.id.startsWith('monster_gravestorm') || m.monsterType === 'Dracolich');
          if (gravestorm && gravestorm.hp <= 0) updated.isCompleted = true;
          break;
        }
        // Scenario 1 - Find Strahd's Coffin
        case 'find_coffin': {
          // Victory when Strahd's coffin token has been searched
          const strahdToken = gameState.strahdsCoffinTokenId
            ? gameState.tokens?.find(t => t.id === gameState.strahdsCoffinTokenId)
            : undefined;
          if (strahdToken?.isSearched && strahdToken?.metadata?.isStrahdsCoffin) {
            updated.isCompleted = true;
          }
          break;
        }
        // Interact objectives (Braziers, Ritual Time Tokens, Coffins)
        case 'interact': {
          if (obj.targetType === 'brazier') {
            const lit = (gameState.tokens || []).filter(
              t => t.type === 'brazier' && t.isSearched
            ).length;
            updated.currentCount = lit;
            if (obj.count !== undefined && lit >= obj.count) {
              updated.isCompleted = true;
            }
          } else if (obj.targetAttribute === 'time_token' || obj.id === 'remove_time_tokens') {
            // Adventure 8 - Horror of the Howling Hag (remove 5 time tokens from Arcane Circle)
            const removed = (gameState.tokens || []).filter(
              t => (t.type === 'time_token' || t.name === 'Time') && (t.isSearched || t.metadata?.removed)
            ).length || gameState.timeTokensRemoved || (gameState.tokens?.length === 0 ? obj.count || 5 : 0) || (obj.currentCount || 0);
            updated.currentCount = removed;
            if (obj.count !== undefined && removed >= obj.count) {
              updated.isCompleted = true;
            }
          } else if (obj.targetAttribute === 'coffin' || obj.id === 'destroy_all_coffins') {
            // Adventure 13 - Hunt for Nekrula Pt 2 (destroy 10 coffins)
            const destroyed = (gameState.tokens || []).filter(
              t => t.type === 'coffin' && (t.isSearched || t.metadata?.destroyed)
            ).length || obj.currentCount || 0;
            updated.currentCount = destroyed;
            if (obj.count !== undefined && destroyed >= obj.count) {
              updated.isCompleted = true;
            }
          }
          break;
        }
        // Scenario 4 - Hunt for the Crown (collect crown shards)
        case 'collect_items': {
          if (obj.targetAttribute === 'crown_shard') {
            const totalShards = gameState.heroes.reduce((sum, h) =>
              sum + h.items.filter(itemId => itemId.startsWith('item_crown_shard')).length, 0
            );
            updated.currentCount = totalShards;
            if (obj.count !== undefined && totalShards >= obj.count) {
              updated.isCompleted = true;
            }
          }
          break;
        }
        // Adventure 7 - Adventure Impossible (defeat villains)
        case 'defeat_villains': {
          const defeatedSet = new Set<string>(gameState.defeatedVillainIds || []);
          (gameState.monsters || []).forEach(m => {
            if (m.hp <= 0 || m.isDefeated) {
              const isVillain = Boolean(
                m.isBoss ||
                m.monsterType === 'Villain' ||
                m.id.startsWith('villain_') ||
                m.id.startsWith('boss_') ||
                ['monster_strahd', 'monster_klak', 'monster_werewolf', 'monster_flesh_golem', 'monster_zombie_dragon', 'monster_howling_hag', 'monster_young_vampire', 'monster_gravestorm'].some(v => m.id.startsWith(v))
              );
              if (isVillain) defeatedSet.add(m.id);
            }
          });
          const allDefeated = Array.from(defeatedSet);
          let defeated = allDefeated.length;
          let hasRequiredTargets = true;
          if (obj.targetIds && obj.targetIds.length > 0) {
            const matchedTargets = obj.targetIds.filter(t => allDefeated.some(id => id.includes(t) || id.startsWith(t)));
            if (matchedTargets.length < obj.targetIds.length) {
              hasRequiredTargets = false;
            }
            if (!obj.count || obj.count <= obj.targetIds.length) {
              defeated = matchedTargets.length;
            }
          }
          updated.currentCount = defeated;
          const targetCount = obj.count || (obj.targetIds ? obj.targetIds.length : 1);
          if (hasRequiredTargets && defeated >= targetCount) {
            updated.isCompleted = true;
          }
          break;
        }
        // Scenario 5 - Rescue the Adventurer (find torture chamber)
        case 'find_event': {
          const eventTile = gameState.tiles.find(
            t => (t.id === obj.targetTileId || t.id.includes(obj.targetTileId || 'torture')) && t.isRevealed
          );
          if (eventTile) updated.isCompleted = true;
          break;
        }
        case 'defeat_specific_monster': {
          // Adventure Tome of Strahd - Defeat the Guardian
          const guardian = (gameState.monsters || []).find(
            m => m.id === obj.targetId || (obj.targetId ? m.id.startsWith(obj.targetId) : false) || m.isBoss || m.name?.toLowerCase().includes('guardian')
          );
          const guardianDefeated = Boolean(
            (guardian && (guardian.hp <= 0 || guardian.isDefeated)) ||
            (gameState.defeatedVillainIds && gameState.defeatedVillainIds.length > 0)
          );
          if (guardianDefeated) updated.isCompleted = true;
          break;
        }
        case 'escort': {
          // Scenario 5 - Escort captive back to start tile
          const startTile = gameState.tiles.find(t => t.id === (obj.targetPositionId || 'start-tile'));
          const isAtStart = startTile && (
            (startTile.heroes || []).includes(obj.targetEntityId || 'npc_adventurer') ||
            (startTile.items || []).includes(obj.targetEntityId || 'npc_adventurer') ||
            gameState.adventurerEscorted === true
          );
          if (isAtStart) updated.isCompleted = true;
          break;
        }
      }
      return updated;
    });
  }
}
