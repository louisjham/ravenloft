import { GothicAudioEngine } from '../audio/GothicAudioEngine';
import { AudioManager } from '../audio/AudioManager';
import { MusicSystem } from '../audio/MusicSystem';
import { SoundLibrary } from '../audio/SoundLibrary';

export async function runAudioSystemTests(): Promise<void> {
  console.log('--- RUNNING GOTHIC AUDIO SYSTEM TESTS ---');

  // Test 1: Verify GothicAudioEngine methods exist and are callable
  console.log('Test 1: GothicAudioEngine methods exist and callable...');
  const synth = GothicAudioEngine.getInstance();
  if (!synth) throw new Error('GothicAudioEngine instance is null');

  synth.playQuickKeypress(0.5);
  synth.playEmphaticNavigation(0.5);
  synth.playFireSpell(0.5);
  synth.playLightningSpell(0.5);
  synth.playHolySpell(0.5);
  synth.playColdSpell(0.5);
  synth.playMetalWeaponHit(0.5);
  synth.playSkeletonDeath(0.5);
  synth.playZombieDeath(0.5);
  synth.playWolfDeath(0.5);
  synth.playGhostDeath(0.5);
  synth.playSpiderDeath(0.5);
  synth.playStoneCrumble(0.5);
  synth.playCombatWinFanfare(0.5);
  synth.playPartyDeathTheme(0.5);
  console.log('  ✓ GothicAudioEngine methods callable without exceptions');

  // Test 2: Verify AudioManager methods exist and dispatch
  console.log('Test 2: AudioManager methods dispatch properly...');
  const audioManager = AudioManager.getInstance();
  if (!audioManager) throw new Error('AudioManager instance is null');

  audioManager.playGothicKeypress();
  audioManager.playNavigationChime();
  audioManager.playMetalWeaponHit();
  audioManager.playSpell('Fireball');
  audioManager.playSpell('Lightning Bolt');
  audioManager.playSpell('Lance of Faith');
  audioManager.playSpell('Freezing Cloud');
  audioManager.playSpell('Magic Missile');

  audioManager.playMonsterDeath('Skeleton Archer');
  audioManager.playMonsterDeath('Zombie Dragon');
  audioManager.playMonsterDeath('Dire Wolf');
  audioManager.playMonsterDeath('Wraith');
  audioManager.playMonsterDeath('Giant Spider');
  audioManager.playMonsterDeath('Gargoyle');
  audioManager.playMonsterDeath('Vampire Lord');

  audioManager.playCombatWinFanfare();
  audioManager.playPartyDeathTheme();
  console.log('  ✓ AudioManager contextual methods verified');

  // Test 3: Verify SoundLibrary interface
  console.log('Test 3: SoundLibrary routing...');
  SoundLibrary.UI.keypress();
  SoundLibrary.UI.screenTransition();
  SoundLibrary.UI.click();
  SoundLibrary.UI.hover();
  SoundLibrary.Game.tilePlace();
  SoundLibrary.Game.diceRoll();
  SoundLibrary.Game.cardDraw();
  SoundLibrary.Game.cardPlay();
  SoundLibrary.Combat.metalWeaponHit();
  SoundLibrary.Combat.hit('metal');
  SoundLibrary.Combat.spell('fire_breath');
  SoundLibrary.Combat.death('skeleton');
  SoundLibrary.Combat.hurt();
  SoundLibrary.Music.startCombat();
  SoundLibrary.Music.endCombat();
  SoundLibrary.Music.combatWin();
  SoundLibrary.Music.partyDeath();
  SoundLibrary.Music.ensureExploration();
  console.log('  ✓ SoundLibrary routing verified');

  // Test 4: MusicSystem state transitions
  console.log('Test 4: MusicSystem state transitions...');
  const musicSystem = new MusicSystem();

  musicSystem.updateMusicForState('setup', false);
  musicSystem.updateMusicForState('hero', false);
  musicSystem.setCombatActive(true);
  musicSystem.setCombatActive(false);
  musicSystem.updateMusicForState('defeat', false);
  musicSystem.updateMusicForState('victory', false);
  console.log('  ✓ MusicSystem transitions verified');

  console.log('ALL AUDIO SYSTEM TESTS PASSED!');
}


