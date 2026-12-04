import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { AuthFrame } from '@/components/AuthFrame';
import { Text } from '@/components/Text';
import { Button } from '@/components/ui';
import { APP_NAME } from '@/constants/brand';
import { colors } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { savePendingInvite } from '@/lib/boardInviteLink';
import { looksLikeCode } from '@/lib/boardPeople';
import { joinBoardWithCode } from '@/lib/boardSharing';

/**
 * Where a board invite link lands (lib/boardInviteLink.ts). Signed in: joins and opens the board straight away.
 * Signed out: keeps the invite and asks you to join (or log in) first; the board opens once you're in.
 * Readable signed in or out (outside Stack.Protected in _layout.tsx).
 */
export default function JoinBoard() {
  const { code: raw } = useLocalSearchParams<{ code: string }>();
  const code = String(raw ?? '');
  const { loading, session } = useAuth();
  const signedIn = !!session;
  const valid = looksLikeCode(code);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading || !valid) return;
    if (!signedIn) {
      savePendingInvite(code);
      return;
    }
    let live = true;
    joinBoardWithCode(code)
      .then((id) => live && router.replace(`/list/${id}`))
      .catch((e) => live && setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.'));
    return () => {
      live = false;
    };
  }, [loading, signedIn, code, valid]);

  const problem = !valid ? 'This invite link isn’t complete. Ask whoever sent it for a new one.' : error;

  if (problem) {
    return (
      <AuthFrame>
        <Text variant="title" style={{ marginTop: 36, textAlign: 'center' }}>
          Couldn’t open the board
        </Text>
        <Text variant="bodySoft" style={{ marginTop: 8, textAlign: 'center' }} accessibilityRole="alert">
          {problem}
        </Text>
        <Button title={signedIn ? 'Go to Saved' : 'Go to the start'} kind="outline" style={{ marginTop: 28 }} onPress={() => router.replace(signedIn ? '/saved' : '/welcome')} />
      </AuthFrame>
    );
  }

  if (loading || signedIn) {
    return (
      <AuthFrame>
        <View style={{ marginTop: 48, alignItems: 'center', gap: 14 }}>
          <ActivityIndicator color={colors.accent} />
          <Text variant="bodySoft">Opening the board…</Text>
        </View>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame>
      <Text variant="title" style={{ marginTop: 36, textAlign: 'center' }}>
        You’re invited to a board
      </Text>
      <Text variant="bodySoft" style={{ marginTop: 8, textAlign: 'center' }}>
        Join {APP_NAME} to see it and add to it. It opens as soon as you’re in.
      </Text>
      <Button title={`Join ${APP_NAME}`} size="lg" style={{ marginTop: 28 }} onPress={() => router.replace('/signup')} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 24, gap: 6 }}>
        <Text variant="small">Already on {APP_NAME}?</Text>
        <Link href="/login" replace asChild>
          <Pressable accessibilityRole="link">
            <Text variant="link">Log in</Text>
          </Pressable>
        </Link>
      </View>
    </AuthFrame>
  );
}
