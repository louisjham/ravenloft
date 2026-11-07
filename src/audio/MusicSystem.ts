import { AudioManager } from './AudioManager';
import { GamePhase } from '../game/types';

export class MusicSystem {
  private lastPhase: GamePhase | null = null;
  private isCombat: boolean = false;

  public setCombatActive(active: boolean) {
    if (this.isCombat === active) return;
    this.isCombat = active;
    const manager = AudioManager.getInstance();
    if (active) {
      manager.startCombatMusic(400);
    } else {
      manager.stopCombatMusic(1200);
    }
  }

  public updateMusicForState(phase: GamePhase, _isBossActive: boolean) {
    const manager = AudioManager.getInstance();

    if (phase === 'defeat') {
      manager.playPartyDeathTheme();
      this.lastPhase = phase;
      return;
    }

    if (phase === 'victory') {
      manager.playCombatWinFanfare();
      this.lastPhase = phase;
      return;
    }

    if (this.isCombat) {
      // Combat music is currently active
      return;
    }

    if (this.lastPhase === phase) return;
    this.lastPhase = phase;

    switch (phase) {
      case 'setup':
        // Opening Title - Spooky gothic orchestral
        manager.playMusic('main_theme', 1000, 0.7);
        break;
      case 'hero':
      case 'exploration':
      case 'villain':
      default:
        // Exploration phase - background theme music constantly in the background
        manager.playMusic('main_theme', 1500, 0.45);
        break;
      case 'end':
        manager.stopMusic(2000);
        break;
    }
  }

  public triggerStinger(type: 'critical' | 'spawn' | 'victory' | 'defeat') {
    const manager = AudioManager.getInstance();
    switch (type) {
      case 'critical':
        manager.playSound('spell_cast');
        break;
      case 'victory':
        manager.playCombatWinFanfare();
        break;
      case 'defeat':
        manager.playPartyDeathTheme();
        break;
    }
  }
}
