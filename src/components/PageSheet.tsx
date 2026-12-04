import { useRef, type ComponentRef, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";

import { colors, GUTTER } from "@/constants/theme";
import { useKeyboardOverlap } from "@/lib/keyboard";
import { Text } from "./Text";
import { RevealProvider, useFieldReveal } from "./ui";

/**
 * A page that slides up over the screen (an iOS page sheet): a heading with one close link on the right, then content
 * that scrolls. Used by the board sheets (members, invite, notes, "Add a place") and Report or block.
 *
 * Keyboard (owner, 4 Dec 2026): KeyboardAvoidingView gets the overlap wrong inside an iOS page sheet, so the sheet
 * measures the keyboard itself (useKeyboardOverlap) and a focused box scrolls up to just under the heading
 * (useFieldReveal), leaving room under it for its suggestions.
 */
export function PageSheet({
  visible,
  title,
  onClose,
  closeLabel = "Done",
  closeAccessibilityLabel,
  gap = 14,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  closeLabel?: string;
  closeAccessibilityLabel?: string;
  gap?: number;
  children: ReactNode;
}) {
  const root = useRef<ComponentRef<typeof View>>(null);
  const overlap = useKeyboardOverlap(root);
  const { scrollRef, contentRef, reveal } = useFieldReveal();
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View
        ref={root}
        style={{ flex: 1, backgroundColor: colors.bg, paddingBottom: overlap }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            paddingHorizontal: GUTTER,
            paddingTop: 18,
            paddingBottom: 10,
          }}
        >
          <Text
            variant="heading"
            accessibilityRole="header"
            style={{ flex: 1 }}
          >
            {title}
          </Text>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={closeAccessibilityLabel}
            hitSlop={10}
            style={{ minHeight: 44, justifyContent: "center" }}
          >
            <Text variant="link">{closeLabel}</Text>
          </Pressable>
        </View>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{
            paddingHorizontal: GUTTER,
            paddingBottom: 32,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <RevealProvider reveal={reveal} content={contentRef}>
            <View style={{ gap }}>{children}</View>
          </RevealProvider>
        </ScrollView>
      </View>
    </Modal>
  );
}
