import React, { useEffect, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import { useDiceStore } from '../store/diceStore';
import { MusicSystem } from './MusicSystem';
import { AudioManager } from './AudioManager';
import { SoundLibrary } from './SoundLibrary';

/**
 * Headless component that reacts to game state changes, dice events,
 * and user interactions to trigger audio.
 */
export const AudioReactComponent: React.FC = () => {
  const gameState = useGameStore((state) => state.gameState);
  const musicSystem = useRef(new MusicSystem());

  // React to game phase and monster state changes
  useEffect(() => {
    if (!gameState) {
      // In setup / title screen before game state is initialized
      musicSystem.current.updateMusicForState('setup', false);
      return;
    }

    const isBossActive = gameState.monsters.some(m => 
      m.monsterType.toLowerCase().includes('strahd') || 
      m.monsterType.toLowerCase().includes('vampire')
    );

    musicSystem.current.updateMusicForState(gameState.phase, isBossActive);
  }, [gameState?.phase, gameState?.monsters]);

  // React to active combat from diceStore (starts active combat music, returns to exploration on settle/dismiss)
  useEffect(() => {
    return useDiceStore.subscribe((state) => {
      const isRolling = state.phase !== 'idle' && state.phase !== 'dismissing';
      musicSystem.current.setCombatActive(isRolling);
    });
  }, []);

  // Initial ambient loop and title music on mount + unblock on first user gesture
  useEffect(() => {
    const audioMgr = AudioManager.getInstance();
    audioMgr.playAmbient('dungeon_loop');
    audioMgr.playMusic('main_theme', 1000, 0.7);

    const handleFirstGesture = () => {
      audioMgr.resumeAll();
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      window.removeEventListener('touchstart', handleFirstGesture);
    };

    window.addEventListener('pointerdown', handleFirstGesture);
    window.addEventListener('keydown', handleFirstGesture);
    window.addEventListener('touchstart', handleFirstGesture);

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      window.removeEventListener('touchstart', handleFirstGesture);
    };
  }, []);

  // Quick spooky keypress on keyboard interaction
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab'].includes(e.key)) return;
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) return;

      SoundLibrary.UI.keypress();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Document click and hover routing (distinguishes standard clicks from emphatic navigation transitions)
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const clickable = target?.closest(
        'button, [role="button"], .gothic-button, input[type="button"], input[type="submit"], input[type="checkbox"], input[type="radio"], select, .clickable, .menu-item'
      );
      if (!clickable) return;

      const text = (clickable.textContent || '').trim().toLowerCase();
      const id = clickable.id ? clickable.id.toLowerCase() : '';
      const isNav =
        clickable.classList.contains('screen-nav') ||
        clickable.getAttribute('data-nav') === 'true' ||
        id.includes('begin') ||
        id.includes('start') ||
        id.includes('adventure') ||
        id.includes('scenario') ||
        text.includes('begin') ||
        text.includes('start adventure') ||
        text.includes('quick start') ||
        text.includes('adventure setup') ||
        text.includes('next scenario') ||
        text.includes('retry') ||
        text.includes('return to menu') ||
        text.includes('main menu') ||
        text.includes('load journey') ||
        text.includes('hall of heroes') ||
        text.includes('unboxing') ||
        text.includes('options') ||
        text.includes('back to menu');

      if (isNav) {
        SoundLibrary.UI.screenTransition();
      } else {
        SoundLibrary.UI.click();
      }
    };

    let lastHovered: Element | null = null;
    const handleDocumentMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const hoverable = target?.closest('button, [role="button"], .gothic-button');
      if (hoverable && hoverable !== lastHovered) {
        lastHovered = hoverable;
        SoundLibrary.UI.hover();
      } else if (!hoverable) {
        lastHovered = null;
      }
    };

    document.addEventListener('click', handleDocumentClick, true);
    document.addEventListener('mouseover', handleDocumentMouseOver, true);

    return () => {
      document.removeEventListener('click', handleDocumentClick, true);
      document.removeEventListener('mouseover', handleDocumentMouseOver, true);
    };
  }, []);

  return null;
};
