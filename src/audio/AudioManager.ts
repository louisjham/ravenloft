import { useGameStore } from '../store/gameStore';
import audioManifest from '../data/audioManifest.json';
import { DUMMY_MODE } from '../utils/modelLoader';
import { GothicAudioEngine } from './GothicAudioEngine';

export class AudioManager {
  private static instance: AudioManager;
  private musicAudio: HTMLAudioElement | null = null;
  private combatAudio: HTMLAudioElement | null = null;
  private ambientAudio: HTMLAudioElement | null = null;
  private currentTrackId: string | null = null;
  private isCombatActive: boolean = false;
  private synth: GothicAudioEngine;

  private constructor() {
    this.synth = GothicAudioEngine.getInstance();
  }

  public static getInstance(): AudioManager {
    if (!this.instance) {
      this.instance = new AudioManager();
    }
    return this.instance;
  }

  public getAmbientAudio(): HTMLAudioElement | null {
    return this.ambientAudio;
  }

  public getMusicAudio(): HTMLAudioElement | null {
    return this.musicAudio;
  }

  /**
   * Resumes Web Audio context and unblocks HTML5 audio elements on the first user interaction.
   */
  public resumeAll() {
    if (typeof window === 'undefined') return;

    // Resume Web Audio context
    this.synth.getContext();

    // Resume ambient if paused
    if (this.ambientAudio && this.ambientAudio.paused) {
      const ambient = (audioManifest.ambient as Record<string, { src: string; volume: number }>)['dungeon_loop'];
      if (ambient) {
        this.ambientAudio.volume = ambient.volume * this.getSFXVolume();
      }
      this.ambientAudio.play().catch((e) => console.warn('[AudioManager] Ambient resume failed:', e));
    }

    // Resume music if paused
    if (this.musicAudio && this.musicAudio.paused) {
      this.musicAudio.play().catch((e) => console.warn('[AudioManager] Music resume failed:', e));
    }
  }

  public resumeAmbient() {
    this.resumeAll();
  }

  /**
   * Plays a background music track (loops continuously).
   * If the requested track is already playing, smoothly adjusts target volume rather than restarting.
   */
  public playMusic(trackId: string, fadeTime: number = 1000, volumeMultiplier: number = 1.0) {
    if (typeof Audio === 'undefined') return;
    const track = (audioManifest.music as Record<string, { src: string; loop: boolean }>)[trackId];
    if (!track) return;

    const targetVolume = this.getMusicVolume() * volumeMultiplier;

    // If already playing this track, smoothly update volume and return
    if (this.currentTrackId === trackId && this.musicAudio && !this.musicAudio.paused) {
      this.fadeAudio(this.musicAudio, targetVolume, fadeTime);
      return;
    }

    this.currentTrackId = trackId;

    if (this.musicAudio) {
      this.stopMusic(fadeTime / 2);
    }

    this.musicAudio = new Audio(track.src);
    this.musicAudio.loop = track.loop;
    this.musicAudio.volume = 0; // Fade in

    if (DUMMY_MODE) {
      console.log(`[Audio Dummy] Playing music: ${trackId}`);
    } else {
      this.musicAudio.play().catch((e) => console.warn('[AudioManager] Music play failed:', e));
    }

    this.fadeAudio(this.musicAudio, targetVolume, fadeTime);
  }

  public stopMusic(fadeTime: number = 1000) {
    if (typeof Audio === 'undefined') return;
    if (this.musicAudio) {
      const prevAudio = this.musicAudio;
      this.currentTrackId = null;
      this.fadeAudio(prevAudio, 0, fadeTime, () => {
        prevAudio.pause();
        if (this.musicAudio === prevAudio) {
          this.musicAudio = null;
        }
      });
    }
  }

  /**
   * Starts active, exciting, aggressive combat music (boss_theme).
   * Smoothly ducks background music and fades combat battle theme up.
   */
  public startCombatMusic(fadeTime: number = 400) {
    if (typeof Audio === 'undefined') return;
    if (this.isCombatActive) return;
    this.isCombatActive = true;

    // Duck background exploration music down to 15%
    if (this.musicAudio) {
      this.fadeAudio(this.musicAudio, this.getMusicVolume() * 0.15, fadeTime);
    }

    const bossTrack = (audioManifest.music as Record<string, { src: string; loop: boolean }>)['boss_theme'];
    if (!bossTrack) return;

    if (this.combatAudio) {
      this.combatAudio.pause();
    }

    this.combatAudio = new Audio(bossTrack.src);
    this.combatAudio.loop = true;
    this.combatAudio.volume = 0;

    if (!DUMMY_MODE) {
      this.combatAudio.play().catch((e) => console.warn('[AudioManager] Combat music play failed:', e));
    }

    this.fadeAudio(this.combatAudio, this.getMusicVolume() * 0.75, fadeTime);
  }

  /**
   * Stops combat music and smoothly restores background exploration music.
   */
  public stopCombatMusic(fadeTime: number = 1200) {
    if (typeof Audio === 'undefined') return;
    if (!this.isCombatActive) return;
    this.isCombatActive = false;

    if (this.combatAudio) {
      const activeCombat = this.combatAudio;
      this.fadeAudio(activeCombat, 0, fadeTime, () => {
        activeCombat.pause();
        if (this.combatAudio === activeCombat) {
          this.combatAudio = null;
        }
      });
    }

    // Restore background exploration music to standard ambient volume (0.45)
    if (this.musicAudio) {
      this.fadeAudio(this.musicAudio, this.getMusicVolume() * 0.45, fadeTime);
    } else {
      this.playMusic('main_theme', fadeTime, 0.45);
    }
  }

  public playSound(soundId: string) {
    if (typeof Audio === 'undefined') return;
    const sfx = (audioManifest.sfx as Record<string, { src: string; volume: number }>)[soundId];
    if (!sfx) return;

    const audio = new Audio(sfx.src);
    audio.volume = sfx.volume * this.getSFXVolume();

    if (DUMMY_MODE) {
      console.log(`[Audio Dummy] Playing SFX: ${soundId}`);
    } else {
      audio.play().catch((e) => console.warn(`[AudioManager] SFX '${soundId}' play failed:`, e));
    }
  }

  public playAmbient(ambientId: string) {
    if (typeof Audio === 'undefined') return;
    const ambient = (audioManifest.ambient as Record<string, { src: string; volume: number }>)[ambientId];
    if (!ambient) return;

    if (this.ambientAudio) {
      this.ambientAudio.pause();
    }

    this.ambientAudio = new Audio(ambient.src);
    this.ambientAudio.loop = true;
    this.ambientAudio.volume = ambient.volume * this.getSFXVolume();

    if (DUMMY_MODE) {
      console.log(`[Audio Dummy] Playing Ambient: ${ambientId}`);
    } else {
      this.ambientAudio.play().catch((e) => console.warn('[AudioManager] Ambient play failed:', e));
    }
  }

  // =========================================================================
  // CONTEXTUAL SOUNDS & GOTHIC PROCEDURAL DISPATCH
  // =========================================================================

  public playClick() {
    this.playSound('click');
  }

  public playGothicKeypress() {
    this.synth.playQuickKeypress(this.getSFXVolume());
  }

  public playNavigationChime() {
    this.synth.playEmphaticNavigation(this.getSFXVolume());
  }

  public playMetalWeaponHit() {
    this.playSound('sword_hit');
    this.synth.playMetalWeaponHit(this.getSFXVolume());
  }

  public playHit(weaponType?: string) {
    if (weaponType === 'blunt') {
      this.playSound('hero_hurt');
    } else {
      this.playMetalWeaponHit();
    }
  }

  public playSpell(spellNameOrId?: string) {
    const term = (spellNameOrId || '').toLowerCase();
    if (term.includes('fire') || term.includes('flame') || term.includes('scorch') || term.includes('burn') || term.includes('dragon')) {
      this.synth.playFireSpell(this.getSFXVolume());
    } else if (term.includes('lightning') || term.includes('thunder') || term.includes('shock')) {
      this.synth.playLightningSpell(this.getSFXVolume());
    } else if (term.includes('heal') || term.includes('holy') || term.includes('radiant') || term.includes('divine') || term.includes('bless') || term.includes('faith') || term.includes('beacon')) {
      this.synth.playHolySpell(this.getSFXVolume());
    } else if (term.includes('ice') || term.includes('cold') || term.includes('frost') || term.includes('freeze')) {
      this.synth.playColdSpell(this.getSFXVolume());
    } else {
      this.playSound('spell_cast');
    }
  }

  public playMonsterDeath(monsterTypeOrName?: string) {
    const name = (monsterTypeOrName || '').toLowerCase();
    if (name.includes('skeleton') || name.includes('skull') || name.includes('bone')) {
      this.synth.playSkeletonDeath(this.getSFXVolume());
    } else if (name.includes('zombie') || name.includes('golem') || name.includes('flesh') || name.includes('mummy') || name.includes('ghoul')) {
      this.synth.playZombieDeath(this.getSFXVolume());
    } else if (name.includes('wolf') || name.includes('hound') || name.includes('werewolf') || name.includes('beast')) {
      this.synth.playWolfDeath(this.getSFXVolume());
    } else if (name.includes('ghost') || name.includes('wraith') || name.includes('phantom') || name.includes('specter')) {
      this.synth.playGhostDeath(this.getSFXVolume());
    } else if (name.includes('spider') || name.includes('rat') || name.includes('swarm') || name.includes('vermin')) {
      this.synth.playSpiderDeath(this.getSFXVolume());
    } else if (name.includes('gargoyle') || name.includes('stone')) {
      this.synth.playStoneCrumble(this.getSFXVolume());
    } else {
      this.playSound('monster_die');
    }
  }

  public playCombatWinFanfare() {
    this.synth.playCombatWinFanfare(this.getMusicVolume());
  }

  public playPartyDeathTheme() {
    this.stopMusic(400);
    this.stopCombatMusic(400);
    this.synth.playPartyDeathTheme(this.getMusicVolume());
  }

  public setMasterVolume(_v: number) {
    // Volume updates are handled dynamically via store subscriptions
  }

  public getMusicVolume(): number {
    const settings = useGameStore.getState().settings;
    return (settings?.musicVolume ?? 0.6) * (settings?.masterVolume ?? 0.8);
  }

  public getSFXVolume(): number {
    const settings = useGameStore.getState().settings;
    return (settings?.sfxVolume ?? 1.0) * (settings?.masterVolume ?? 0.8);
  }

  private fadeAudio(audio: HTMLAudioElement, targetVolume: number, duration: number, onComplete?: () => void) {
    const startVolume = audio.volume;
    const startTime = performance.now();

    const update = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / Math.max(duration, 1), 1);

      audio.volume = Math.max(0, Math.min(1, startVolume + (targetVolume - startVolume) * progress));

      if (progress < 1) {
        requestAnimationFrame(update);
      } else if (onComplete) {
        onComplete();
      }
    };

    requestAnimationFrame(update);
  }
}
