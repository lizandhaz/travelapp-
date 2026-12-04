import { useEffect, useState, type ComponentRef, type RefObject } from 'react';
import { Keyboard, LayoutAnimation, Platform, type View } from 'react-native';

/**
 * How far the keyboard covers this view, in points (0 when it's closed), so a page can make room for it.
 *
 * Not KeyboardAvoidingView: that works out the overlap from where the view sits inside its own page, and an iOS page
 * sheet starts lower down the screen (and floats in the middle on iPad), so it got the overlap wrong and left the
 * bottom of the sheet under the keyboard (owner, 4 Dec 2026: the hotel box hid while typing). This measures where the
 * view ends on the screen and where the keyboard starts, which is right in sheets, full screens and on iPad.
 */
export function useKeyboardOverlap(ref: RefObject<ComponentRef<typeof View> | null>): number {
  const [overlap, setOverlap] = useState(0);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillChangeFrame' : 'keyboardDidShow', (e) => {
      ref.current?.measureInWindow((_x, y, _w, h) => {
        if (ios) LayoutAnimation.configureNext(LayoutAnimation.create(e.duration || 250, 'keyboard', 'opacity'));
        setOverlap(Math.max(0, y + h - e.endCoordinates.screenY));
      });
    });
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', (e) => {
      if (ios) LayoutAnimation.configureNext(LayoutAnimation.create(e.duration || 250, 'keyboard', 'opacity'));
      setOverlap(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [ref]);
  return overlap;
}
