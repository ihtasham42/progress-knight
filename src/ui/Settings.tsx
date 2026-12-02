import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
        <ul className="divide-y divide-border px-2 [&_h2]:mb-3 [&_h2]:text-lg [&_h2]:font-medium [&_li]:py-4">
            <li>
                <h2>Import/export save</h2>
                <form onSubmit={handleImport} className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                        <Button type="submit" variant="outline">Import</Button>
                        <Button type="button" variant="outline" onClick={() => {
                            setSaveText(game.exportProgress());
                            setFeedback('Save exported.');
                        }}>Export</Button>
                    </div>
                    <Input id="importExportBox" aria-label="Import or export save text" type="text" value={saveText}
                        className="max-w-sm" onChange={(event) => setSaveText(event.target.value)} />
                    {feedback && <p className="text-sm text-muted-foreground" role="status">{feedback}</p>}
                </form>
            </li>
            <li>
                <h2>Toggle light/dark mode</h2>
                <Button variant="outline" onClick={toggleTheme}>Toggle</Button>
            </li>
            <li>
                <h2>Community</h2>
                <Button asChild variant="outline">
                    <a href="https://discord.gg/fTRS4pHGka" target="_blank" rel="noreferrer">Join Discord</a>
                </Button>
            </li>
            <li>
                <h2>Hard reset game</h2>
                <Button variant="destructive" className="dark:bg-red-900 dark:hover:bg-red-800" onClick={() => {
                    if (window.confirm('Permanently reset your Progress Knight save in this browser?')) {
                        if (game.reset()) onReturnToJobs();
                    }
                }}>Reset</Button>
            </li>
        </ul>
    );
}
