import type { Suggestion } from './suggest';
import { supabase } from './supabase';

/**
 * People to suggest in "Popular on COVA" (lib/suggest.ts ranks them): public adults from the database's
 * suggested_people() (supabase/migrations/20261209120000_suggested_people.sql). Until there are any (or before that
 * database update has run), Home shows the example friends instead (suggest.ts exampleSuggestions).
 */
export async function fetchSuggestedPeople(): Promise<Suggestion[]> {
  const { data, error } = await supabase.rpc('suggested_people', { p_limit: 40 });
  if (error || !Array.isArray(data)) return [];
  return (data as { id: string; name: string; handle: string; avatar_path: string | null; followers: number; trips: number; places: string[] | null; follows_you: boolean }[]).map((r) => ({
    id: r.id,
    name: r.name,
    handle: r.handle,
    avatarPath: r.avatar_path,
    followers: Number(r.followers) || 0,
    trips: Number(r.trips) || 0,
    places: r.places ?? [],
    followsYou: !!r.follows_you,
  }));
}
