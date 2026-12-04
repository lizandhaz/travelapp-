import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AccentTitle } from '@/components/AccentTitle';
import { Text } from '@/components/Text';
import { BackButton, Button, ErrorNotice, Field, Input, Screen } from '@/components/ui';
import { colors, fonts, GUTTER } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { handleProblem, tidyHandle, updateProfile } from '@/lib/profiles';

/**
 * Edit profile (owner, Nov 2026: "@lizaberdour4651 looks auto-generated. Let users choose their own handle"): your
 * name and your handle. The handle is checked as you type (3 to 30 letters, numbers or underscores) and the database
 * says if it's taken. Your picture is changed by tapping it on You; who can see what is in Settings.
 */
export default function EditProfile() {
  const { profile, refreshProfile } = useAuth();
  const [name, setName] = useState(profile?.name ?? '');
  const [handle, setHandle] = useState(profile?.handle ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleanName = name.trim();
  const cleanHandle = tidyHandle(handle);
  const nameChanged = cleanName !== (profile?.name ?? '');
  const handleChanged = cleanHandle !== (profile?.handle ?? '');
  const problem = handleChanged ? handleProblem(handle) : null;
  const canSave = !!profile && !busy && (nameChanged || handleChanged) && cleanName.length > 0 && cleanName.length <= 80 && !problem;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await updateProfile({ ...(nameChanged && { name: cleanName }), ...(handleChanged && { handle: cleanHandle }) });
      await refreshProfile();
      if (router.canGoBack()) router.back();
      else router.replace('/profile');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t save that. Try again in a moment.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen keyboard>
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 22 }}>
        <BackButton />
        <AccentTitle before="Edit" accent="profile" />

        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoCapitalize="words" autoCorrect={false} accessibilityLabel="Your name" returnKeyType="done" />
        </Field>

        <Field label="Handle" hint={problem ?? 'How friends find you. Letters, numbers and underscores.'}>
          <Input
            value={handle}
            onChangeText={(t) => setHandle(t.replace(/\s/g, ''))}
            maxLength={31}
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            accessibilityLabel="Your handle, without the at sign"
            returnKeyType="done"
            icon={<Text style={{ fontFamily: fonts.sansMedium, fontSize: 16, color: colors.muted }}>@</Text>}
          />
        </Field>

        <ErrorNotice error={error ? { message: error } : null} />

        <Button title={busy ? 'Saving…' : 'Save'} kind="accent" disabled={!canSave} onPress={save} />
      </View>
    </Screen>
  );
}
