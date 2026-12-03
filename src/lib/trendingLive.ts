import { useEffect, useState } from 'react';

import { supabase } from './supabase';
import { trendingList, type TrendingCounts, type TrendingItem } from './trending';

/**
 * Explore's trending list (lib/trending.ts ranks it): the database works the counts out once a day
 * (trending_counts(), supabase/migrations/20261211120000_trending.sql), and the phone keeps them for the day, so
 * opening Explore again doesn't ask again. Until the counts arrive, or if that database update hasn't run, the
 * seasonal list shows straight away.
 */
let cached: { day: string; today: TrendingCounts | null; weekAgo: TrendingCounts | null } | null = null;

async function loadCounts(day: string): Promise<{ today: TrendingCounts | null; weekAgo: TrendingCounts | null }> {
  if (cached?.day === day) return cached;
  const { data, error } = await supabase.rpc('trending_counts');
  const got = error || !data ? { today: null, weekAgo: null } : { today: (data as { today: TrendingCounts | null }).today ?? null, weekAgo: (data as { week_ago: TrendingCounts | null }).week_ago ?? null };
  if (!error) cached = { day, ...got };
  return got;
}

export function useTrending(): { items: TrendingItem[]; month: number; source: 'activity' | 'seasonal' } {
  const [now] = useState(() => new Date());
  const month = now.getMonth();
  const [list, setList] = useState(() => trendingList(cached?.today ?? null, cached?.weekAgo ?? null, month));
  useEffect(() => {
    let live = true;
    loadCounts(now.toISOString().slice(0, 10))
      .then(({ today, weekAgo }) => live && setList(trendingList(today, weekAgo, month)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [now, month]);
  return { ...list, month };
}
