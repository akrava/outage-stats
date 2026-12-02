const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'outages.html'), 'utf8');

function section(start, end) {
    const from = html.indexOf(start);
    const to = html.indexOf(end, from);
    assert.ok(from !== -1 && to !== -1, `Missing dashboard section: ${start}`);
    return html.slice(from, to);
}

function createDashboard() {
    let stored = {};
    const context = vm.createContext({
        getLastSchedules: () => stored,
        dtekState: { status: 'ok' },
        formatDateTime: () => 'test time'
    });
    const count = html.match(/const DTEK_EXPECTED_GROUP_COUNT = \d+;/);
    assert.ok(count, 'Missing expected group count');
    vm.runInContext([
        count[0],
        section('function getSavedSchedule(', '// ---- DTEK schedule'),
        section("const KYIV_TIME_ZONE =", 'function mirrorAttentionText('),
        section('function describeDtek(', "// The panel's text")
    ].join('\n'), context);
    return { context, setStored: value => { stored = value; } };
}

function makeMirror() {
    const hours = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i + 1, 'yes']));
    const groups = Object.fromEntries(
        Array.from({ length: 60 }, (_, i) => [`GPV${i + 1}.1`, { ...hours }])
    );
    return {
        regionId: 'kyiv',
        fact: { update: '02.12.2026 21:46', data: { 1796248800: groups } }
    };
}

test('complete DTEK groups do not produce a partial coverage warning', () => {
    const { context } = createDashboard();
    const entry = Object.values(context.convertDtekMirror(makeMirror()))[0];

    assert.equal(entry.coverage.groupCount, 60);
    assert.equal(entry.coverage.missingGroupCount, 0);
    assert.doesNotMatch(context.describeDtek({ dtek: { ...entry, live: true } }), /partial coverage/);
});

test('missing expected groups are counted even when other groups are present', () => {
    const { context } = createDashboard();
    const mirror = makeMirror();
    const groups = mirror.fact.data[1796248800];
    groups['GPV61.1'] = groups['GPV60.1'];
    groups['GPV60.1'] = { 1: 'yes' };
    const entry = Object.values(context.convertDtekMirror(mirror))[0];
    const description = context.describeDtek({ dtek: { ...entry, live: true } });

    assert.equal(entry.coverage.groupCount, 60);
    assert.equal(entry.coverage.missingGroupCount, 1);
    assert.equal(entry.coverage.invalidGroupCount, 1);
    assert.match(description, /partial coverage: 59\/60 groups/);
    assert.match(description, /1 invalid group records omitted/);
});

test('saved DTEK coverage is recalculated from its groups', () => {
    const { context, setStored } = createDashboard();
    const entry = Object.values(context.convertDtekMirror(makeMirror()))[0];
    entry.coverage.missingGroupCount = 30;
    setStored({ '2026-12-03': { DTEK: entry } });

    const saved = context.getSavedSchedule('2026-12-03', 'DTEK');
    assert.equal(saved.coverage.missingGroupCount, 0);
    assert.doesNotMatch(context.describeDtek({ dtek: saved }), /partial coverage/);

    delete entry.data['60.1'];
    delete entry.coverage;
    const partial = context.getSavedSchedule('2026-12-03', 'DTEK');
    assert.equal(partial.coverage.missingGroupCount, 1);
    assert.match(context.describeDtek({ dtek: partial }), /partial coverage: 59\/60 groups/);
});
