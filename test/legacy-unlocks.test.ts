import assert from 'node:assert/strict';
import { test } from 'node:test';
import { importSave } from '../src/game/save.ts';

function legacyExport(requirements: Record<string, unknown>) {
    return btoa(JSON.stringify({
        coins: 123.25,
        days: 22 * 365,
        currentJob: { name: 'Beggar' },
        currentSkill: { name: 'Concentration' },
        currentProperty: { name: 'Homeless' },
        currentMisc: [],
        taskData: { Beggar: { level: 3, xp: 9 } },
        requirements,
    }));
}

test('carries the old Behelit unlock into the Amulet tab', () => {
    const { unlocked } = importSave(legacyExport({ Behelit: { type: 'age', completed: true } }));
    assert.deepEqual(unlocked, { 'Rebirth tab': true });
});

test('carries Time warping unlocks earned using the old Evil requirement', () => {
    const { unlocked } = importSave(legacyExport({
        'Time warping': { type: 'evil', completed: true },
        'Time warping info': { type: 'evil', completed: true },
        Immortality: { type: 'evil', completed: true },
    }));
    assert.deepEqual(unlocked, { 'Time warping info': true, 'Time warping': true });
});
