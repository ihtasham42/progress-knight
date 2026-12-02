import { useState, type SubmitEvent } from 'react';
import type { GameView } from '../game/useGame.ts';

interface SettingsProps {
    game: GameView;
    toggleTheme: () => void;
    onReturnToJobs: () => void;
}

export function Settings({ game, toggleTheme, onReturnToJobs }: SettingsProps) {
    const [saveText, setSaveText] = useState('');
    const [feedback, setFeedback] = useState('');

    function handleImport(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        try {
            game.importProgress(saveText);
            onReturnToJobs();
        } catch (error) {
            setFeedback('Import failed. ' + (error instanceof Error ? error.message : String(error)));
        }
    }

    return (
        <ul className="settings-list">
            <li>
                <h2>Import/export save</h2>
                <form onSubmit={handleImport}>
                    <button type="submit" className="w3-button button">Import</button>{' '}
                    <button type="button" className="w3-button button" onClick={() => {
                        setSaveText(game.exportProgress());
                        setFeedback('Save exported.');
                    }}>Export</button>
                    <div className="save-input">
                        <input id="importExportBox" aria-label="Import or export save text" type="text" value={saveText}
                            onChange={(event) => setSaveText(event.target.value)} />
                    </div>
                    {feedback && <p role="status">{feedback}</p>}
                </form>
            </li>
            <li>
                <h2>Toggle light/dark mode</h2>
                <button className="w3-button button" onClick={toggleTheme}>Toggle</button>
            </li>
            <li>
                <h2>Join the discord community!</h2>
                <a href="https://discord.gg/fTRS4pHGka" target="_blank" rel="noreferrer">
                    <img src="https://cdn.icon-icons.com/icons2/2108/PNG/512/discord_icon_130958.png"
                        width="100" height="100" alt="Discord" />
                </a>
            </li>
            <li>
                <h2>Hard reset game</h2>
                <button className="w3-button button w3-red" onClick={() => {
                    if (window.confirm('Permanently reset your Progress Knight save in this browser?')) {
                        if (game.reset()) onReturnToJobs();
                    }
                }}>Reset</button>
            </li>
        </ul>
    );
}
