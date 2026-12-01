import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// Source-contract regression only: do not import the lab (it starts a server,
// migrates PostgreSQL and issues a session). This is not a browser or DB E2E.
const lab = readFileSync(new URL('./isolated-report-lab.mjs', import.meta.url), 'utf8');
const schema = readFileSync(new URL('../src/database/organizations.ts', import.meta.url), 'utf8');

function assertSyntheticMemberships(source) {
  const inserts = [...source.matchAll(/db\.insert\(memberships\)\.values\(\[([\s\S]*?)\]\)/g)];
  assert.equal(inserts.length, 1, 'Expected one synthetic membership insert');
  const rows = [...inserts[0][1].matchAll(/\{([^{}]*)\}/g)].map((match) => match[1]);
  assert.equal(rows.length, 2, 'Expected two isolated membership rows');
  for (const [suffix, role] of [['A', 'MEMBER'], ['B', 'TECHNICIAN']]) {
    const row = rows.find((value) => new RegExp('\\bid:\\s*ids\\.member' + suffix + '\\b').test(value));
    assert.ok(row, 'Missing synthetic membership ' + suffix);
    assert.match(row, new RegExp('\\buserId:\\s*ids\\.user' + suffix + '\\b'));
    assert.match(row, new RegExp('\\borganizationId:\\s*ids\\.org' + suffix + '\\b'));
    assert.match(row, new RegExp("\\brole:\\s*'" + role + "'"));
    assert.deepEqual([...row.matchAll(/\bstatus:\s*'([^']+)'/g)].map((match) => match[1]),
      ['ACTIVE'], 'Synthetic membership ' + suffix + ' must explicitly be ACTIVE');
  }
}

test('schema remains fail-closed by default', () => {
  assert.match(schema, /status:\s*membershipStatus\('status'\)\.notNull\(\)\.default\('SUSPENDED'\)/);
});

test('both synthetic tenants explicitly activate only their own membership', () => {
  assertSyntheticMemberships(lab);
});

test('source check detects omitted or suspended membership status in either row', () => {
  for (const suffix of ['A', 'B']) {
    const pattern = new RegExp('(id: ids\\.member' + suffix + '[^{}]*?), status: \'ACTIVE\'');
    assert.match(lab, pattern);
    assert.throws(() => assertSyntheticMemberships(lab.replace(pattern, '$1')), /must explicitly be ACTIVE/);
    assert.throws(() => assertSyntheticMemberships(lab.replace(pattern, "$1, status: 'SUSPENDED'")), /must explicitly be ACTIVE/);
  }
});
