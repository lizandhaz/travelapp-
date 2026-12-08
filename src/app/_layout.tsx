// Import each font style separately so only these 8 are bundled into the app.
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { Fraunces_400Regular } from '@expo-google-fonts/fraunces/400Regular';
import { Fraunces_400Regular_Italic } from '@expo-google-fonts/fraunces/400Regular_Italic';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { Fraunces_700Bold } from '@expo-google-fonts/fraunces/700Bold';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors, MAX_WIDTH, WIDE_MAX_WIDTH } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/lib/auth';
import { usePendingBoardInvite } from '@/lib/boardInviteLink';
import { TasteProvider } from '@/lib/taste';

SplashScreen.preventAutoHideAsync();

// The navigator's own background is white too, so the room beside a page on iPad isn't grey.
const NAV_THEME = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.bg, card: colors.bg } };

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    'Fraunces-Regular': Fraunces_400Regular,
    'Fraunces-Italic': Fraunces_400Regular_Italic,
    'Fraunces-SemiBold': Fraunces_600SemiBold,
    'Fraunces-Bold': Fraunces_700Bold,
    'DMSans-Regular': DMSans_400Regular,
    'DMSans-Medium': DMSans_500Medium,
    'DMSans-SemiBold': DMSans_600SemiBold,
    'DMSans-Bold': DMSans_700Bold,
  });

  return (
    // The phone's own gesture system, so drags like the best-time chart work reliably inside scrolling pages.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <TasteProvider>
            <StatusBar style="dark" />
            {fontsLoaded && <Navigator />}
          </TasteProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Signed in: the tabs and detail screens. Signed out: welcome, join and log in.
 * Switching happens automatically when you log in or out.
 */
function Navigator() {
  const { loading, session } = useAuth();
  const signedIn = !!session;
  // A board invite link tapped while signed out opens once you've joined or logged in.
  usePendingBoardInvite(loading ? null : (session?.user.id ?? null));

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* On iPad and computers every page is one centred column (MAX_WIDTH), except the tabs, which may use up to
          WIDE_MAX_WIDTH: Home and Explore spread out there, and Saved and You centre themselves (Screen). */}
      <ThemeProvider value={NAV_THEME}>
      <View style={{ flex: 1, width: '100%', maxWidth: WIDE_MAX_WIDTH, alignSelf: 'center' }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' } }}>
          <Stack.Protected guard={signedIn} redirectTo="/welcome">
            <Stack.Screen name="(tabs)" options={{ contentStyle: { backgroundColor: colors.bg, width: '100%', maxWidth: WIDE_MAX_WIDTH, alignSelf: 'center' } }} />
            {/* Add a trip slides up over the app (owner, Nov 2026: a clear way out). No swipe to dismiss: the score slider
                drags sideways, and leaving with unsaved work asks first. */}
            <Stack.Screen name="add" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="place/[slug]" />
            <Stack.Screen name="stay/[slug]" />
            <Stack.Screen name="stays/[slug]" />
            <Stack.Screen name="notifications" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="postcard-preview" />
            <Stack.Screen name="edit-profile" />
            <Stack.Screen name="departure-city" />
            <Stack.Screen name="hotels" />
            <Stack.Screen name="setup" options={{ gestureEnabled: false }} />
            <Stack.Screen name="trip/[id]/index" />
            {/* No swipe-back on the form: sliding the score to the right must not leave the page. */}
            <Stack.Screen name="trip/[id]/edit" options={{ gestureEnabled: false }} />
            <Stack.Screen name="list/new" />
            <Stack.Screen name="list/[id]" />
            <Stack.Screen name="save" />
            <Stack.Screen name="map" />
            <Stack.Screen name="collection/[id]" />
            <Stack.Screen name="taste/[tag]" />
            <Stack.Screen name="people" />
            <Stack.Screen name="find-friends" />
            <Stack.Screen name="year" />
            <Stack.Screen name="user/[id]" />
            <Stack.Screen name="person/[who]/index" />
            <Stack.Screen name="person/[who]/follows" />
            <Stack.Screen name="person/[who]/board" />
          </Stack.Protected>
          <Stack.Protected guard={!signedIn} redirectTo="/">
            <Stack.Screen name="welcome" />
            <Stack.Screen name="signup" />
            <Stack.Screen name="login" />
          </Stack.Protected>
          {/* Readable signed in or out (linked from Join and Settings). */}
          <Stack.Screen name="privacy" />
          {/* Board invite links land here, signed in or out (lib/boardInviteLink.ts). */}
          <Stack.Screen name="join/[code]" />
        </Stack>
      </View>
      </ThemeProvider>
    </View>
  );
}
