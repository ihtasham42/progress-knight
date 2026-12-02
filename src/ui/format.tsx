import { Coins as CoinsIcon } from 'lucide-react';

const suffixes = ['', 'k', 'M', 'B', 'T', 'q', 'Q', 'Sx', 'Sp', 'Oc'];
const denominations = [
    ['p', 1000000, '#79b9c7'],
    ['g', 10000, '#E5C100'],
    ['s', 100, '#a8a8a8'],
    ['c', 1, '#a15c2f'],
] as const;

export function formatNumber(value: number) {
    if (value <= 0 || value < 1000) return value;
    const tier = Math.floor(Math.log10(value) / 3);
    return suffixes[tier] ? (value / Math.pow(1000, tier)).toFixed(1) + suffixes[tier] : value.toExponential(1);
}

export function Coins({ value }: { value: number }) {
    let remaining = Math.floor(value);
    const amounts = denominations.map(([unit, size, color]) => {
        const amount = Math.floor(remaining / size);
        remaining %= size;
        if (!amount && (unit !== 'c' || remaining === 0 && value >= 1)) return null;
        return <span key={unit} style={{ color }}>{formatNumber(amount)}{unit}{unit !== 'c' && ' '}</span>;
    });
    return <span className="whitespace-nowrap">
        <CoinsIcon aria-hidden="true" className="mb-0.5 mr-1 inline size-[0.9em] align-middle text-amber-600 dark:text-amber-400" />
        {amounts}
    </span>;
}
