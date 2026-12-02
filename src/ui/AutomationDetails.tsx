import { InfoPopover } from './InfoPopover.tsx';

export function AutomationDetails({ option, label }: {
    option: 'autoPromote' | 'autoLearn';
    label: string;
}) {
    const promote = option === 'autoPromote';
    return <InfoPopover label={'About ' + label} className="size-9 text-muted-foreground lg:size-7">
        <h2 className="font-semibold">{label}</h2>
        <p className="mt-1 text-xs text-muted-foreground">
            {promote ? 'Takes the next job in your current career path as soon as it unlocks.' :
                'Each second, picks the lowest-level eligible skill. Skills marked Skip are excluded.'}
        </p>
    </InfoPopover>;
}
