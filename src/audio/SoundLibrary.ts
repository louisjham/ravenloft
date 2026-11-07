import { AudioManager } from './AudioManager';

export const SoundLibrary = {
  UI: {
    click: () => AudioManager.getInstance().playClick(),
    keypress: () => AudioManager.getInstance().playGothicKeypress(),
    screenTransition: () => AudioManager.getInstance().playNavigationChime(),
    hover: () => AudioManager.getInstance().playSound('hover'),
    error: () => AudioManager.getInstance().playSound('hover'),
  },
  Game: {
    tilePlace: () => AudioManager.getInstance().playSound('tile_place'),
    diceRoll: () => AudioManager.getInstance().playSound('dice_roll'),
    cardDraw: () => AudioManager.getInstance().playSound('card_draw'),
    cardPlay: () => AudioManager.getInstance().playSound('card_play'),
  },
  Combat: {
    metalWeaponHit: () => AudioManager.getInstance().playMetalWeaponHit(),
    hit: (weaponType?: string) => AudioManager.getInstance().playHit(weaponType),
    spell: (spellNameOrId?: string) => AudioManager.getInstance().playSpell(spellNameOrId),
    hurt: () => AudioManager.getInstance().playSound('hero_hurt'),
    death: (monsterTypeOrName?: string) => AudioManager.getInstance().playMonsterDeath(monsterTypeOrName),
  },
  Music: {
    startCombat: () => AudioManager.getInstance().startCombatMusic(),
    endCombat: () => AudioManager.getInstance().stopCombatMusic(),
    combatWin: () => AudioManager.getInstance().playCombatWinFanfare(),
    partyDeath: () => AudioManager.getInstance().playPartyDeathTheme(),
    ensureExploration: () => AudioManager.getInstance().playMusic('main_theme', 1500, 0.45),
  }
};
