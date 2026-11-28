import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

/**
 * Which postcard design the friends feed uses while the owner chooses (owner, Nov 2026: "build all 3 so I can switch
 * between them"): A photo front, B flip, C pinboard. A temporary toggle on Home; remembered on this phone.
 * Remove this file and the toggle once one is chosen.
 */
export type FeedStyle = 'a' | 'b' | 'c';
const KEY = 'cova-feed-style';
let current: FeedStyle = 'a';
const listeners = new Set<(s: FeedStyle) => void>();

export function useFeedStyle(): [FeedStyle, (s: FeedStyle) => void] {
  const [style, setStyle] = useState<FeedStyle>(current);
  useEffect(() => {
    const on = (s: FeedStyle) => setStyle(s);
    listeners.add(on);
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === 'a' || v === 'b' || v === 'c') {
          current = v;
          setStyle(v);
        }
      })
      .catch(() => {});
    return () => {
      listeners.delete(on);
    };
  }, []);
  const set = (s: FeedStyle) => {
    current = s;
    listeners.forEach((l) => l(s));
    AsyncStorage.setItem(KEY, s).catch(() => {});
  };
  return [style, set];
}
