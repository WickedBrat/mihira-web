import { getOnboardingNavigation } from '@/lib/onboardingRouting';

// The app's tsconfig has no Node types; these run under Jest (Node).
declare const __dirname: string;
const { existsSync, readdirSync, readFileSync, statSync } = require('fs') as {
  existsSync: (p: string) => boolean;
  readdirSync: (p: string) => string[];
  readFileSync: (p: string, encoding: 'utf8') => string;
  statSync: (p: string) => { isDirectory: () => boolean };
};
const path = require('path') as { resolve: (...p: string[]) => string; join: (...p: string[]) => string };

const ROOT = path.resolve(__dirname, '../..');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (name === 'node_modules' || name.startsWith('.') || name === 'ios' || name === 'android') return [];
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

describe('legacy onboarding flow removed', () => {
  it('app/onboarding and lib/onboardingStore.ts no longer exist', () => {
    expect(existsSync(path.join(ROOT, 'app/onboarding'))).toBe(false);
    expect(existsSync(path.join(ROOT, 'lib/onboardingStore.ts'))).toBe(false);
  });

  it('nothing imports lib/onboardingStore', () => {
    const importers = ['app', 'features', 'lib', 'components']
      .flatMap((dir) => sourceFiles(path.join(ROOT, dir)))
      .filter((file) => /lib\/onboardingStore['"]/.test(readFileSync(file, 'utf8')));
    expect(importers).toEqual([]);
  });

  it('an old-flow path sends the user to the new flow (or the tabs once finished)', () => {
    expect(getOnboardingNavigation({ completed: false, step: null }, '/onboarding/step-5')).toEqual({
      type: 'replace',
      href: '/onboarding-new',
    });
    expect(getOnboardingNavigation({ completed: true, step: 'completed' }, '/onboarding/step-17')).toEqual({
      type: 'replace',
      href: '/(tabs)',
    });
  });
});
