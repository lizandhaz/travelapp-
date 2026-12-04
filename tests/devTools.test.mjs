// The developer account switcher must never reach a store build (owner, 4 Dec 2026). The bundler only leaves a file out
// when the screen loading it checks process.env.EXPO_PUBLIC_DEV_TOOLS itself, so: only Settings and Log in may load it,
// each behind that check, and nothing else may import the switcher or the test accounts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : /\.tsx?$/.test(f) ? [join(dir, f)] : []));
const GUARD = "process.env.EXPO_PUBLIC_DEV_TOOLS === '1' ? require('@/components/DevAccounts').DevAccounts : null";

test('only Settings and Log in load the switcher, behind the preview-only check', () => {
  const loaders = files('src').filter((f) => /components\/DevAccounts|lib\/devAccounts/.test(readFileSync(f, 'utf8')) && !f.endsWith('components/DevAccounts.tsx'));
  assert.deepEqual(loaders.sort(), ['src/app/login.tsx', 'src/app/settings.tsx']);
  for (const f of loaders) {
    const src = readFileSync(f, 'utf8');
    assert.ok(src.includes(GUARD), `${f} loads the switcher behind the check`);
    assert.ok(!/^import .*DevAccounts/m.test(src), `${f} has no plain import of the switcher`);
  }
});

test('the test accounts’ password is never in the repo', () => {
  for (const f of files('src')) assert.ok(!/TEST_ACCOUNTS_KEY\s*\?\?\s*'[^']/.test(readFileSync(f, 'utf8')), f);
});
