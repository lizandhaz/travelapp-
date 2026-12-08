import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { colors, fonts, GUTTER, radius } from '@/constants/theme';
import { fitLines, fitWordSize } from '@/lib/fit';
import { postcardPlace } from '@/lib/postcardPlace';
import { formatScore } from '@/lib/score';
import type { TopPick } from '@/lib/topPicks';
import { AccentTitle } from './AccentTitle';
import { Row } from './cards';
import { ChevronIcon } from './Icons';
import { PhotoFill, PhotoStamp } from './Photo';
import { ScoreStamp } from './ScoreStamp';
import { Text } from './Text';
import { SectionHeader } from './ui';

/**
 * Top picks (owner, 8 Dec 2026: Explore is for discovery, Home for your feed). `TopPicksSection` is the sideways row
 * of big photo stamps (Explore, and Home while you follow nobody); `TopPickCard` is the one slim card at the top of
 * Home's feed. Both open the place.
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

/**
 * One slim pick at the top of Home's feed: a small photo, the place and its country, the main reason it suits you
 * ("Like Venice, which you gave 9.0"), and the score stamp, with "More in Explore" above it.
 */
export function TopPickCard({ pick, personal }: { pick: TopPick; personal: boolean }) {
  const score = pick.r?.score ?? null;
  const { title, label } = postcardPlace({ place: pick.name, region: pick.sub });
  const reason = personal ? pick.r?.reasons[0] : null;
  return (
    <View style={{ paddingHorizontal: GUTTER, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="label" accessibilityRole="header">
          {personal ? 'Top pick for you' : 'Popular pick'}
        </Text>
        <Pressable onPress={() => router.navigate('/explore')} accessibilityRole="link" accessibilityLabel="More picks in Explore" hitSlop={10} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 3, opacity: pressed ? 0.6 : 1 })}>
          <Text variant="link" style={{ fontSize: 14 }}>
            More in Explore
          </Text>
          <ChevronIcon color={colors.accentText} size={12} strokeWidth={2.2} />
        </Pressable>
      </View>
      <Pressable
        onPress={() => router.push(`/place/${pick.slug}`)}
        accessibilityRole="link"
        accessibilityLabel={`${personal ? 'Top pick for you' : 'Popular pick'}: ${pick.name}, ${pick.sub}${score != null ? `, ${formatScore(score)} out of 10` : ''}${reason ? `. ${reason}` : ''}`}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          padding: 10,
          paddingRight: 14,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.card,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <View style={{ width: 76, height: 76, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.sand }}>
          <PhotoFill photo={pick.photo} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ fontFamily: fonts.displayBold, fontSize: 21, lineHeight: 26, color: colors.ink }}>
            {title}
          </Text>
          {!!label && (
            <Text variant="label" numberOfLines={1} style={{ fontSize: 10 }}>
              {label}
            </Text>
          )}
          {!!reason && (
            <Text variant="tiny" numberOfLines={1} style={{ color: colors.muted, marginTop: 2 }}>
              {reason}
            </Text>
          )}
        </View>
        {score != null && <ScoreStamp score={score} size="md" />}
      </Pressable>
    </View>
  );
}
