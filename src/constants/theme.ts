import { Dimensions } from 'react-native';

/**
 * Brand tokens, from the owner's palette (Oat Milk, Blush Petal, Terracotta Clay, Sage Whisper, Misty Sky, Olive Grove).
 * Use these, never raw hex values, in components. Toned down slightly (owner, Nov 2026: "slightly less colourful"):
 * the accents are 20% less saturated and the soft fills sit 35% closer to the oat-milk background.
 */
export const colors = {
  bg: '#ffffff', // page background: white (owner, Nov 2026; was oat milk #f2ede2)
  card: '#faf5eb', // cards, inputs, stamp frames, buttons: off-white cream on the white page (owner, Nov 2026)
  line: '#e2dacb', // borders, dividers
  sand: '#e6dccb', // quiet fills, placeholders
  mapLand: '#b9c3ad', // dotted land on the travel map: light sage
  ink: '#353b2c', // main text, dark buttons, selected chips/tabs: deep olive charcoal
  muted: '#646858', // secondary text, labels
  tabIdle: '#9a9686', // inactive tab-bar icons: a soft taupe (icons only; their labels stay `muted` so they're easy to read)
  stamp: '#e2bdb7', // the "+" on the Add button, gem tags: blush petal
  stampPaper: '#dfe3d4', // inside score stamps: soft sage paper (owner Nov 2026: not pink)
  stampInk: '#4f5741', // the number on a score stamp: deep olive
  stampPaperStrong: '#cdd6bd', // a taste stamp that matches your own taste: a shade stronger sage (owner, 3 Dec 2026)
  sage: '#a7b39e', // soft tags (e.g. stay type): sage whisper
  sky: '#bac6d3', // misty sky: the quieter months in the best-time chart
  accent: '#ba7e66', // terracotta clay: swash under italic words, star, slider fill, shapes, large text
  accentDeep: '#9e624a', // deep terracotta for small touches: hearts, avatar shades, "Want to go" in setup (white text passes)
  action: '#636b51', // olive (owner, Nov 2026: "not sure I love the orange boxes"): the + button, selected chips and switches, filled buttons like "I've been", Follow
  accentText: '#905640', // small terracotta text: links, taglines, labels (passes contrast)
  olive: '#636b51', // olive grove (a shade deeper so small text passes): stay score stamp, stay pins, saved
  blushSoft: '#f5e5de', // soft blush fill for cards and bands
  sageSoft: '#e8eadd', // soft sage fill for cards and bands
  skySoft: '#e7eaeb', // soft misty-sky fill for cards and bands
  cream: '#faf5eb', // the "Your score" card on place pages (owner Nov 2026: cream, not pink)
  champagneSoft: '#f3ecde', // soft champagne: the fourth card colour for place pages' hotels and restaurants
  skyDeep: '#5b7389', // misty sky, deep enough for white initials
  gold: '#b9975b', // hidden-gem pins on place maps
  onDark: '#faf7f0', // text on photos and dark buttons
  tabBar: 'rgba(242,237,226,0.97)', // the tab bar: the old oat milk, almost solid (kept when the pages turned white)
} as const;

/** Font family names, loaded in src/app/_layout.tsx. */
export const fonts = {
  display: 'Fraunces-SemiBold',
  displayBold: 'Fraunces-Bold',
  displayRegular: 'Fraunces-Regular',
  displayItalic: 'Fraunces-Italic',
  sans: 'DMSans-Regular',
  sansMedium: 'DMSans-Medium',
  sansSemiBold: 'DMSans-SemiBold',
  sansBold: 'DMSans-Bold',
} as const;

export const radius = { sm: 8, md: 16, lg: 20, xl: 24, pill: 999 } as const;

/** A soft shadow under white text on a photo, so it stays readable on bright skies and sand. */
export const PHOTO_TEXT_SHADOW = { textShadowColor: 'rgba(0, 0, 0, 0.35)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 10 } as const;

/** Side padding for every screen. */
export const GUTTER = 20;
/** The tab bar's height above the phone's bottom safe area (TabBar.tsx: 1 border + 8 padding + 50 tab). Pages leave this much room. */
export const TAB_BAR_HEIGHT = 59;

/**
 * The app is one centred column at most this wide, on iPad and computers too (owner Nov 2026: iPad
 * testing). Screens size photos and grids from appWidth(), never the raw screen width.
 */
export const MAX_WIDTH = 600;
/**
 * Home and Explore use more of an iPad's width (owner, 8 Dec 2026: "use the extra width well"): up to this wide, with a
 * two-column feed and wider grids. Every other page stays in the MAX_WIDTH column. Phones are narrower than both.
 */
export const WIDE_MAX_WIDTH = 1000;
/** The width a screen lays out in: the window, at most MAX_WIDTH (or WIDE_MAX_WIDTH for Home and Explore). */
export const appWidth = (wide = false) => Math.min(Dimensions.get('window').width, wide ? WIDE_MAX_WIDTH : MAX_WIDTH);
/** True when a wide screen has room for two columns (iPad; never a phone). */
export const isWide = () => appWidth(true) >= 700;
