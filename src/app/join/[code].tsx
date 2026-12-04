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
 * Where a board invite link lands (lib/boardInviteLink.ts). Signed in: asks once ("Join this board?"), then joins and
 * opens the board. A link can come from anyone, so joining (which shows your name and face to the board's people) is
 * never done without a tap (overnight audit 2, Dec 2026). Signed out: keeps the invite and asks you to join (or log in)
 * first; this page comes back once you're in.
 * Readable signed in or out (outside Stack.Protected in _layout.tsx).
 */
export default function JoinBoard() {
  const { code: raw } = useLocalSearchParams<{ code: string }>();
  const code = String(raw ?? '');
  const { loading, session } = useAuth();
  const signedIn = !!session;
  const valid = looksLikeCode(code);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (loading || !valid || signedIn) return;
    savePendingInvite(code);
  }, [loading, signedIn, code, valid]);

  async function join() {
    setJoining(true);
    try {
      const id = await joinBoardWithCode(code);
      router.replace(`/list/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
      setJoining(false);
    }
  }

  const problem = !valid ? 'This invite link isn’t complete. Ask whoever sent it for a new one.' : error;

  if (problem) {
    return (
      <AuthFrame>
        <Text variant="title" accessibilityRole="header" style={{ marginTop: 36, textAlign: 'center' }}>
          Couldn’t open the board
        </Text>
        <Text variant="bodySoft" style={{ marginTop: 8, textAlign: 'center' }} accessibilityRole="alert">
          {problem}
        </Text>
        <Button title={signedIn ? 'Go to Saved' : 'Go to the start'} kind="outline" style={{ marginTop: 28 }} onPress={() => router.replace(signedIn ? '/saved' : '/welcome')} />
      </AuthFrame>
    );
  }

  if (loading) {
    return (
      <AuthFrame>
        <View style={{ marginTop: 48, alignItems: 'center' }}>
          <ActivityIndicator color={colors.accent} accessibilityLabel="Loading" />
        </View>
      </AuthFrame>
    );
  }

  if (signedIn) {
    return (
      <AuthFrame>
        <Text variant="title" accessibilityRole="header" style={{ marginTop: 36, textAlign: 'center' }}>
          Join this board?
        </Text>
        <Text variant="bodySoft" style={{ marginTop: 8, textAlign: 'center' }}>
          You’ll be able to see it and add to it, and the people on it will see your name.
        </Text>
        <Button title={joining ? 'Opening the board…' : 'Join the board'} size="lg" style={{ marginTop: 28 }} disabled={joining} onPress={join} />
        <Button title="Not now" kind="outline" style={{ marginTop: 12 }} disabled={joining} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </AuthFrame>
    );
  }

  return (
    <AuthFrame>
      <Text variant="title" accessibilityRole="header" style={{ marginTop: 36, textAlign: 'center' }}>
        You’re invited to a board
      </Text>
      <Text variant="bodySoft" style={{ marginTop: 8, textAlign: 'center' }}>
        Join {APP_NAME} to see it and add to it. You can join the board as soon as you’re in.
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
