import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { colors, fonts, GUTTER } from '@/constants/theme';
import { fitLines, fitWordSize } from '@/lib/fit';
import { postcardPlace } from '@/lib/postcardPlace';
import { formatScore } from '@/lib/score';
import type { TopPick } from '@/lib/topPicks';
import { AccentTitle } from './AccentTitle';
import { Row } from './cards';
import { PhotoStamp } from './Photo';
import { ScoreStamp } from './ScoreStamp';
import { Text } from './Text';
import { SectionHeader } from './ui';

/**
 * Top picks (owner, 8 Dec 2026: on Explore; Home's "Top picks" chip jumps there). `TopPicksSection` is the sideways
 * row of big photo stamps; each opens the place.
 */

/** "Top picks for you" (or "Popular picks" before we know your taste), then the stamps. `action` is a link on the right. */
export function TopPicksSection({ picks, personal, width, action }: { picks: TopPick[]; personal: boolean; width: number; action?: { label: string; onPress: () => void } }) {
  if (!picks.length) return null;
  // The cards are about three-quarters of a phone's width; on an iPad they stay that size rather than growing.
  const cardW = Math.min(Math.round((width - GUTTER * 2) * 0.78), 320);
  const cardH = Math.round(cardW * 1.22);
  return (
    <View>
      <SectionHeader action={action?.label} onAction={action?.onPress}>
        {personal ? <AccentTitle before="Top picks for" accent="you" variant="heading" /> : <AccentTitle before="Popular" accent="picks" variant="heading" />}
      </SectionHeader>
      <Row gap={14}>
        {picks.map((p) => {
          const score = p.r?.score ?? null;
          // The name shrinks so its longest word fits beside the score stamp (no "Zanziba / r").
          // Room beside the stamp: card minus frame and padding (about 44) minus the stamp and gap (68).
          const nameSize = fitWordSize(p.name, cardW - 44 - 68, 30, 18);
          const label = postcardPlace({ place: p.name, region: p.sub }).label;
          return (
            <Pressable
              key={p.slug}
              onPress={() => router.push(`/place/${p.slug}`)}
              accessibilityRole="link"
              accessibilityLabel={`${p.name}, ${p.sub}${score != null ? `, ${formatScore(score)} out of 10` : ''}`}
              style={{ width: cardW }}
            >
              <PhotoStamp photo={p.photo} width={cardW} height={cardH}>
                <View style={{ position: 'absolute', left: 20, right: 20, bottom: 20, flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text {...fitLines(p.name)} style={{ fontFamily: fonts.displayBold, fontSize: nameSize, lineHeight: Math.round(nameSize * 1.12), color: colors.onDark }}>
                      {p.name}
                    </Text>
                    {/* The country as the small label, as on every postcard (lib/postcardPlace.ts). */}
                    {!!label && (
                      <Text variant="label" style={{ color: colors.onDark, marginTop: 4 }} numberOfLines={1}>
                        {label}
                      </Text>
                    )}
                  </View>
                  {score != null && <ScoreStamp score={score} size="md" />}
                </View>
              </PhotoStamp>
            </Pressable>
          );
        })}
      </Row>
    </View>
  );
}
