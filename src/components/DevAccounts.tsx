import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Avatar } from './Avatar';
import { Text } from './Text';
import { Card } from './ui';
import { colors } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { backToMyAccount, homeAccountEmail, isTestEmail, switchToTestAccount, TEST_ACCOUNTS } from '@/lib/devAccounts';

/**
 * "Developer · test accounts" (owner, 4 Dec 2026): tap a test account to become it straight away, and "Back to my
 * account" afterwards. Only in the preview app (lib/devFlags.ts): Settings and Log in load this file only when
 * DEV_TOOLS is on, so other builds don't contain it.
 */
export function DevAccounts() {
  const { session } = useAuth();
  const current = session?.user.email ?? null;
  const [home, setHome] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    homeAccountEmail().then(setHome);
  }, [current]);

  async function run(key: string, work: () => Promise<void>) {
    setBusy(key);
    setError(null);
    try {
      await work();
      // Signed in already: start again from Home as the new person (signed out, the app moves on by itself).
      if (session) {
        if (router.canDismiss()) router.dismissAll();
        router.replace('/');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(null);
    }
  }

  const showHome = !!home && (!current || isTestEmail(current));

  return (
    <View style={{ gap: 8 }}>
      <Text variant="label">Developer · test accounts</Text>
      <Card tone="sky">
        {TEST_ACCOUNTS.map((a, i) => {
          const on = current === a.email;
          return (
            <Pressable
              key={a.email}
              onPress={() => !on && !busy && run(a.email, () => switchToTestAccount(a.email))}
              disabled={on || !!busy}
              accessibilityRole="button"
              accessibilityLabel={on ? `${a.name}, signed in now` : `Switch to ${a.name}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}
            >
              <Avatar name={a.name} size={36} />
              <View style={{ flex: 1 }}>
                <Text variant="strong">{a.name}</Text>
                <Text variant="tiny">@{a.handle}</Text>
              </View>
              <Text variant={on ? 'tiny' : 'link'}>{on ? 'Signed in' : busy === a.email ? 'Switching…' : 'Switch'}</Text>
            </Pressable>
          );
        })}
        {showHome && (
          <Pressable
            onPress={() => !busy && run('home', backToMyAccount)}
            disabled={!!busy}
            accessibilityRole="button"
            accessibilityLabel={`Back to my account, ${home}`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: 1, borderTopColor: colors.line }}
          >
            <View style={{ flex: 1 }}>
              <Text variant="strong">Back to my account</Text>
              <Text variant="tiny" numberOfLines={1}>
                {home}
              </Text>
            </View>
            <Text variant="link">{busy === 'home' ? 'Switching…' : 'Switch'}</Text>
          </Pressable>
        )}
      </Card>
      {!!error && (
        <Text variant="small" style={{ color: colors.accentText }}>
          {error}
        </Text>
      )}
      <Text variant="tiny">Only in the preview app. They follow each other; Liz shares “Trips with Haz” with Haz (can edit) and Susan (can view).</Text>
    </View>
  );
}
