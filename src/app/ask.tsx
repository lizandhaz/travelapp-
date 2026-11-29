import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AccentTitle } from '@/components/AccentTitle';
import { CloseIcon } from '@/components/Icons';
import { Text } from '@/components/Text';
import { Button, Chip, IconCircle, Input, PageTitle, Screen } from '@/components/ui';
import { APP_NAME } from '@/constants/brand';
import { colors, GUTTER } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { shareText } from '@/lib/share';

/** A few ways to start, so the box isn't blank. Tapping one fills it in. */
const STARTERS: [string, string][] = [
  ['Winter sun', 'Where should I go for some winter sun?'],
  ['A long weekend', 'Where’s good for a long weekend?'],
  ['A city break', 'Which city should I go to next?'],
  ['With kids', 'Where’s great for a holiday with kids?'],
  ['Somewhere special', 'Where should I go for a special occasion?'],
];

/**
 * "Ask your friends where to go" (owner, Nov 2026), opened from the bar at the top of Home's feed. A simple first
 * version: write a question (or tap a starter) and send it to friends through the phone's share sheet (Messages,
 * WhatsApp…), with your @handle so they can find you. Questions inside the feed itself would need a database table.
 */
export default function AskScreen() {
  const { profile } = useAuth();
  const [question, setQuestion] = useState('');
  const [copied, setCopied] = useState(false);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  async function send() {
    const q = question.trim();
    if (!q) return;
    const handle = profile?.handle ? `\n\nI’m @${profile.handle} on ${APP_NAME}.` : '';
    const result = await shareText('Where should I go?', `${q}${handle}`);
    if (result === 'shared') close();
    else if (result === 'copied') setCopied(true);
  }

  return (
    <Screen keyboardShouldPersistTaps="handled">
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, alignItems: 'flex-end' }}>
        <IconCircle label="Close" onPress={close}>
          <CloseIcon color={colors.ink} size={18} />
        </IconCircle>
      </View>
      <PageTitle label="Ask your friends">
        <AccentTitle before="Where should I" accent="go?" />
      </PageTitle>
      <View style={{ paddingHorizontal: GUTTER, gap: 16 }}>
        <Input
          value={question}
          onChangeText={(t) => {
            setQuestion(t);
            setCopied(false);
          }}
          placeholder="Where should I go for some winter sun?"
          accessibilityLabel="Your question for your friends"
          multiline
          maxLength={280}
          style={{ minHeight: 96, textAlignVertical: 'top' }}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {STARTERS.map(([label, text]) => (
            <Chip key={label} label={label} selected={question === text} onPress={() => setQuestion(text)} accessibilityLabel={`Start with: ${text}`} />
          ))}
        </View>
        <Button title="Ask friends" kind="accent" size="lg" disabled={!question.trim()} onPress={send} />
        <Text variant="tiny" style={{ textAlign: 'center' }}>
          {copied ? 'Copied. Paste it into a message to your friends.' : 'Opens your phone’s share sheet, so you can send it in Messages or WhatsApp.'}
        </Text>
      </View>
    </Screen>
  );
}
