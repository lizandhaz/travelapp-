import Svg, { Circle, Path } from 'react-native-svg';

/**
 * Small line drawings for each taste (owner, 1 Dec 2026: "simple, consistent line illustrations… no emojis or clip
 * art"), on a 24-point grid, drawn with one rounded stroke so they sit together like a set. A taste without its own
 * drawing gets the compass.
 */
type Drawing = { d: string[]; dots?: [number, number, number][] };

const DRAWINGS: Record<string, Drawing> = {
  // A parasol on the sand.
  beach: { d: ['M4 11a8 8 0 0 1 16 0z', 'M12 11v9', 'M9 11c0-3 1-5.5 3-7.5', 'M15 11c0-3-1-5.5-3-7.5', 'M3 20.5h18'] },
  // A palm on a small island, a wave in front.
  island: { d: ['M4 18.5c3-2.4 13-2.4 16 0', 'M12.5 17.6c0-4 .4-7.2 1.8-10', 'M14.3 7.6c-1.8-2-4.8-2.2-7-.6', 'M14.3 7.6c1.4-2.2 4.4-2.8 6.6-1.4', 'M14.3 7.6c.8 2 2.6 3.2 4.6 3.4', 'M2.5 21.5c2-1 4-1 6 0s4 1 6 0 4-1 6.5 0'] },
  // Three buildings.
  city: { d: ['M3 21h18', 'M5 21V11h4v10', 'M9 21V5h5v16', 'M14 21v-8h5v8', 'M11 8h1M11 11h1M11 14h1M6.5 14h1M16 16h1'] },
  // A classical front: pediment and columns.
  culture: { d: ['M4 9l8-5 8 5z', 'M7 10.5v7M10.3 10.5v7M13.7 10.5v7M17 10.5v7', 'M4.5 19h15', 'M3 21h18'] },
  // A fork and a wine glass.
  food: { d: ['M5 3v5a2 2 0 0 0 4 0V3', 'M7 3v18', 'M14.5 3h5l-.4 4.2a2.1 2.1 0 0 1-4.2 0z', 'M17 9.3V19', 'M14.5 20.5h5'] },
  // A peak reflected in still water.
  lakes: { d: ['M3 14l5.5-7 3.5 4 2.5-3 6.5 6z', 'M4 17.5h16', 'M7 20.5h10'] },
  // A snow-capped range.
  mountains: { d: ['M2 20l7-12 4 6.5 3-4.5 6 10z', 'M6.8 11.8l2.2 1.4 1.7-1.2'] },
  // Skis and poles.
  ski: { d: ['M4 18.5l15-5.5', 'M5 21.5l15-5.5', 'M19 13c1.2-.5 1.8.4 1.4 1', 'M20 16c1.2-.5 1.8.4 1.4 1', 'M9 4l2.5 10', 'M14 3.5l.5 9.5'] },
  // A rucksack.
  hiking: { d: ['M7.5 9a4.5 4.5 0 0 1 9 0v10a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z', 'M10 4.5h4', 'M9.5 14h5v3h-5z', 'M7.5 12h9'] },
  // Nature (owner, 3 Dec 2026): a leaf with its veins.
  outdoors: { d: ['M4.5 19.5C4.5 10.5 10.5 4.5 19.5 4.5c0 9-6 15-15 15z', 'M4.5 19.5L16 8', 'M8.5 15.5h4', 'M8.5 15.5v-4', 'M12 12h3.6', 'M12 12V8.4'] },
  // A hammock between two posts.
  slow: { d: ['M4 6v15', 'M20 6v15', 'M4 9c4 5 12 5 16 0', 'M3 21h18'] },
  // A lighthouse.
  coast: { d: ['M10 21l1-11h2l1 11z', 'M9.5 10h5', 'M10.5 6h3v4h-3z', 'M12 3.5v2.5', 'M15.5 7l3.5-1.5', 'M15.5 9l3.5 1.5', 'M3 21h18'] },
  // A lotus.
  wellness: { d: ['M12 19c-4 0-7.5-2.5-8-6.5 3 0 5.5 1.3 8 3.8 2.5-2.5 5-3.8 8-3.8-.5 4-4 6.5-8 6.5z', 'M12 16.3c-2-2.5-2-6.3 0-10.3 2 4 2 7.8 0 10.3z'] },
  // A cocktail and a star.
  nightlife: { d: ['M4.5 5h13l-6.5 7.5z', 'M11 12.5V20', 'M7.5 20.5h7', 'M14 5l3-3', 'M19.5 9.5l.8 1.6 1.7.3-1.2 1.2.3 1.7-1.6-.8-1.5.8.3-1.7-1.2-1.2 1.7-.3z'] },
  // Rolling hills and a tree.
  countryside: { d: ['M2 18c4-4 8-4 11 0s6 2 9 0', 'M3 21h18', 'M17 14V9.5'], dots: [[17, 7.5, 2.6]] },
  // A castle.
  history: { d: ['M4 21V9h3V6h2v3h2.5V6h1v3H15V6h2v3h3v12z', 'M10 21v-4a2 2 0 0 1 4 0v4', 'M7 13h1.5M15.5 13H17'] },
  // A big wheel.
  themeparks: { d: ['M12 3.5v13', 'M5.5 10h13', 'M7.4 5.4l9.2 9.2', 'M16.6 5.4l-9.2 9.2', 'M9 21l3-4.5 3 4.5', 'M7 21h10'], dots: [[12, 10, 6.5]] },
  // A kite on a breeze.
  family: { d: ['M12 3l5 6-5 8-5-8z', 'M12 3v14', 'M7 9h10', 'M12 17c-1.5 1.3 1.5 2.4 0 3.8', 'M10 19.5l-1.5.5M14 21l1.5.4'] },
  // A paw print.
  wildlife: { d: ['M12 20.5c-3 0-5-1.8-5-3.8s2.2-3.7 5-3.7 5 1.7 5 3.7-2 3.8-5 3.8z'], dots: [[6.5, 10.5, 1.6], [9.7, 7.3, 1.6], [14.3, 7.3, 1.6], [17.5, 10.5, 1.6]] },
  // A cut gem.
  luxury: { d: ['M6.5 4.5h11l3.5 5-9 10.5L3 9.5z', 'M3 9.5h18', 'M9.5 4.5L12 20l2.5-15.5'] },
  // A palm and a low sun.
  tropical: { d: ['M3 20h18', 'M9 20c0-4.5.5-8 2-11', 'M11 9c-1.8-2-4.8-2.2-7-.7', 'M11 9c1.5-2.2 4.5-2.8 6.7-1.3', 'M11 9c-1 1.8-1.4 3.8-1.2 6'], dots: [[18, 15.5, 2.2]] },
  // Romance (owner, 3 Dec 2026): two glasses clinking, a little sparkle where they meet.
  romance: { d: ['M4.5 6h5l-.4 3.6a2.1 2.1 0 0 1-4.2 0z', 'M7 11.7v7.3', 'M5 19.5h4', 'M14.5 6h5l-.4 3.6a2.1 2.1 0 0 1-4.2 0z', 'M17 11.7v7.3', 'M15 19.5h4', 'M12 2.5v1.8', 'M10.3 3.2l.8 1.3', 'M13.7 3.2l-.8 1.3'] },
  // Adventure (owner, 3 Dec 2026): a hot-air balloon.
  adventure: { d: ['M12 3a6.5 6.5 0 0 0-6.5 6.5c0 3 2.6 5.2 4.6 7h3.8c2-1.8 4.6-4 4.6-7A6.5 6.5 0 0 0 12 3z', 'M12 3c-2.2 2.2-2.7 9.5-1.9 13.5', 'M12 3c2.2 2.2 2.7 9.5 1.9 13.5', 'M10.1 16.5l.3 2.5', 'M13.9 16.5l-.3 2.5', 'M10 19h4v2.5h-4z'] },
  // A suitcase.
  shortbreak: { d: ['M4 8h16v11H4z', 'M9 8V5.5h6V8', 'M4 13h16', 'M8 8v11M16 8v11'] },
};

/** The fallback: a compass. */
const COMPASS: Drawing = { d: ['M15.5 8.5l-2 5-5 2 2-5z'], dots: [[12, 12, 9]] };

export const hasTasteDrawing = (tag: string) => !!DRAWINGS[tag];

export function TasteIcon({ tag, size = 24, color, strokeWidth = 1.6 }: { tag: string; size?: number; color: string; strokeWidth?: number }) {
  const g = DRAWINGS[tag] ?? COMPASS;
  const line = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {g.d.map((d, i) => (
        <Path key={i} d={d} {...line} />
      ))}
      {(g.dots ?? []).map(([cx, cy, r], i) => (
        <Circle key={`c${i}`} cx={cx} cy={cy} r={r} {...line} />
      ))}
    </Svg>
  );
}
