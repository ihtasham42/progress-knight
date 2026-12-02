import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
    AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Clipboard, Download, FileUp, Moon, Trash2 } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type SubmitEvent } from 'react';
import discord from '../assets/discord.svg';
import type { GameView } from '../game/useGame.ts';

interface SettingsProps {
    game: GameView;
    dark: boolean;
    onDarkChange: (dark: boolean) => void;
    onReturnToJobs: () => void;
}

export function Settings({ game, dark, onDarkChange, onReturnToJobs }: SettingsProps) {
    const [saveText, setSaveText] = useState('');
    const [feedback, setFeedback] = useState<{ text: string; error?: boolean }>();
    const codeField = useRef<HTMLTextAreaElement>(null);
    const fileField = useRef<HTMLInputElement>(null);

    function handleImport(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!saveText.trim()) return;
        try {
            game.importProgress(saveText);
            setSaveText('');
            setFeedback({ text: 'Save imported. Your progress is ready.' });
        } catch (error) {
            setFeedback({ text: 'Import failed. ' + (error instanceof Error ? error.message : String(error)), error: true });
        }
    }

    async function copyCode() {
        try {
            await navigator.clipboard.writeText(saveText.trim());
            setFeedback({ text: 'Save code copied.' });
        } catch {
            codeField.current?.focus();
            codeField.current?.select();
            setFeedback({ text: 'Use your device’s Copy command to copy the selected code.' });
        }
    }

    function downloadSave() {
        const url = URL.createObjectURL(new Blob([game.exportProgress()], { type: 'text/plain;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'progress-knight-save.txt';
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setFeedback({ text: 'Save file prepared for download.' });
    }

    async function loadFile(event: ChangeEvent<HTMLInputElement>) {
        const input = event.currentTarget;
        const file = input.files?.[0];
        input.value = '';
        if (!file) return;
        try {
            const text = (await file.text()).trim();
            if (!text) {
                setFeedback({ text: 'This save file is empty.', error: true });
                return;
            }
            setSaveText(text);
            setFeedback({ text: 'File loaded. Select Import to restore its progress.' });
        } catch {
            setFeedback({ text: 'The save file could not be read.', error: true });
        }
    }

    return (
        <ul className="divide-y divide-border px-2 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-medium [&_li]:py-4">
            <li>
                <h2>Save and restore</h2>
                <form onSubmit={handleImport} className="space-y-3">
                    <p className="text-sm text-muted-foreground">Export your current progress, or paste a save code and select Import.</p>
                    <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" className="h-10" onClick={() => {
                            setSaveText(game.exportProgress());
                            setFeedback({ text: 'Save code generated.' });
                        }}>Export</Button>
                        <Button type="button" variant="outline" className="h-10" disabled={!saveText.trim()} onClick={copyCode}>
                            <Clipboard aria-hidden="true" />Copy code
                        </Button>
                        <Button type="button" variant="outline" className="h-10" onClick={downloadSave}>
                            <Download aria-hidden="true" />Download
                        </Button>
                    </div>
                    <div className="space-y-1.5">
                        <label htmlFor="importExportBox" className="block text-sm font-medium">Save code</label>
                        <Textarea id="importExportBox" ref={codeField} spellCheck={false} value={saveText}
                            className="min-h-24 resize-y font-mono"
                            onChange={(event) => {
                                setSaveText(event.target.value);
                                setFeedback(undefined);
                            }} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button type="submit" className="h-10" disabled={!saveText.trim()}>Import</Button>
                        <Button type="button" variant="outline" className="h-10" onClick={() => fileField.current?.click()}>
                            <FileUp aria-hidden="true" />Open save file
                        </Button>
                        <Input ref={fileField} type="file" className="hidden" accept=".txt,text/plain" onChange={loadFile} />
                    </div>
                    {feedback && <p className={feedback.error ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'} role="status">
                        {feedback.text}
                    </p>}
                </form>
            </li>
            <li>
                <h2>Appearance</h2>
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-3 text-sm">
                    <Moon className="size-4 text-muted-foreground" aria-hidden="true" />Dark mode
                    <Switch checked={dark} onCheckedChange={onDarkChange} />
                </label>
            </li>
            <li>
                <h2>Community</h2>
                <Button asChild className="h-10 bg-[#5865f2] text-white hover:bg-[#4653d6]">
                    <a href="https://discord.gg/fTRS4pHGka" target="_blank" rel="noreferrer">
                        <img src={discord} alt="" className="h-4 w-5 object-contain" />Join Discord
                    </a>
                </Button>
            </li>
            <li>
                <h2>Hard reset</h2>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="outline" className="h-10 text-destructive hover:text-destructive">
                            <Trash2 aria-hidden="true" />Reset game
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent size="sm">
                        <AlertDialogHeader>
                            <AlertDialogTitle>Reset all progress?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This permanently erases this browser’s Progress Knight save and starts a new game.
                                Download a save first if you want a backup.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction className="bg-red-700 text-white hover:bg-red-800" onClick={() => {
                                if (game.reset()) onReturnToJobs();
                            }}>Reset progress</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </li>
        </ul>
    );
}
