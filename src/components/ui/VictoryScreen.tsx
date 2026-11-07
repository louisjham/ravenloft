import React, { useEffect } from 'react';
import { GameState } from '../../game/types';
import { SoundLibrary } from '../../audio/SoundLibrary';

interface Props {
  gameState: GameState;
  isVictory: boolean;
  onContinue: () => void;
  onQuit: () => void;
}

export const VictoryScreen: React.FC<Props> = ({ gameState, isVictory, onContinue, onQuit }) => {
  const scenario = gameState.activeScenario;

  useEffect(() => {
    if (isVictory) {
      SoundLibrary.Music.combatWin();
    } else {
      SoundLibrary.Music.partyDeath();
    }
  }, [isVictory]);

  const handleContinue = () => {
    SoundLibrary.UI.screenTransition();
    onContinue();
  };

  const handleQuit = () => {
    SoundLibrary.UI.screenTransition();
    onQuit();
  };

  return (
    <div className={`victory-overlay ${isVictory ? 'victory' : 'defeat'}`}>
      <div className="victory-content gothic-panel">
        <h1 className="gothic-title">
          {isVictory ? 'Victory!' : 'Defeat...'}
        </h1>
        
        <p className="narrative-text">
          {isVictory ? scenario.victoryText : scenario.defeatText}
        </p>

        <div className="stats-panel">
          <div className="stat">
            <span className="label">Turns Survived:</span>
            <span className="value">{gameState.turnCount || 0}</span>
          </div>
          <div className="stat">
            <span className="label">Monsters Defeated:</span>
            <span className="value">{gameState.log.filter(l => l.type === 'combat').length}</span>
          </div>
        </div>

        <div className="victory-actions">
          {isVictory ? (
            <button className="gothic-button screen-nav" onClick={handleContinue}>
              Next Scenario
            </button>
          ) : (
            <button className="gothic-button screen-nav" onClick={handleContinue}>
              Retry Scenario
            </button>
          )}
          <button className="gothic-button secondary screen-nav" onClick={handleQuit}>
            Return to Menu
          </button>
        </div>
      </div>
    </div>
  );
};
