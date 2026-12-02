import { CircleDot } from 'lucide-react';

const suffixes = ['', 'k', 'M', 'B', 'T', 'q', 'Q', 'Sx', 'Sp', 'Oc'];
const denominations = [
    { name: 'emerald', size: 100_000_000, color: 'text-emerald-800 dark:text-emerald-300' },
    { name: 'platinum', size: 1_000_000, color: 'text-cyan-800 dark:text-cyan-300' },
    { name: 'gold', size: 10_000, color: 'text-yellow-800 dark:text-yellow-300' },
    { name: 'silver', size: 100, color: 'text-slate-600 dark:text-slate-300' },
    { name: 'copper', size: 1, color: 'text-orange-800 dark:text-orange-300' },
] as const;

export function formatNumber(value: number) {
    if (value <= 0 || value < 1000) return value;
    const tier = Math.floor(Math.log10(value) / 3);
    return suffixes[tier] ? (value / Math.pow(1000, tier)).toFixed(1) + suffixes[tier] : value.toExponential(1);
}

export function Coins({ value }: { value: number }) {
    let remaining = Math.floor(value);
    return <span className="inline-flex max-w-full flex-wrap items-baseline gap-x-1.5">
        {denominations.map(({ name, size, color }) => {
            const amount = Math.floor(remaining / size);
            remaining %= size;
            if (amount === 0 && (size !== 1 || value >= 1)) return null;
            return <span key={name} title={name} data-denomination={name}
                className={color + ' inline-flex items-center gap-0.5 whitespace-nowrap'}>
                {formatNumber(amount)}
                <CircleDot aria-hidden="true" className="size-[0.85em] shrink-0 fill-current/15" />
                <span className="sr-only">{' ' + name + (amount === 1 ? ' coin' : ' coins')}</span>
            </span>;
        })}
    </span>;
}
