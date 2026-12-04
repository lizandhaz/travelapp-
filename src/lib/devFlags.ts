/**
 * Developer tools: the test-account switcher (owner, 4 Dec 2026). **Only in the preview app the owner tests in Expo Go.**
 *
 * EXPO_PUBLIC_DEV_TOOLS=1 is set in the Expo project's "preview" environment and nowhere else (never in "production").
 * Expo writes EXPO_PUBLIC_* values into the code when the app is bundled, so in any other build this line becomes
 * `undefined === '1'`, i.e. false. Screens load the switcher with `process.env.EXPO_PUBLIC_DEV_TOOLS === '1' ?
 * require(...) : null`, written out in the screen itself (the bundler only drops code for a check in the same file), so a
 * store build doesn't contain the switcher, the test accounts or their key at all (checked with `npx expo export`).
 */
export const DEV_TOOLS = process.env.EXPO_PUBLIC_DEV_TOOLS === '1';
