import React, { useState } from "react";
import {
  Alert,
  Keyboard,
  Pressable,
  Platform,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Linking from "expo-linking";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/theme/tokens";

export default function AppSuggestionScreen() {
  const router = useRouter();
  const [suggestion, setSuggestion] = useState("");
  const [sharing, setSharing] = useState(false);

  const shareSuggestion = async () => {
    const message = suggestion.trim();
    if (!message) {
      Alert.alert("Suggestion", "Write a suggestion before sharing it.");
      return;
    }

    Keyboard.dismiss();
    setSharing(true);
    try {
      const title = "KCD Express app suggestion";
      const sharedMessage = `Suggestion for KCD Express:\n\n${message}`;
      if (Platform.OS === "web" && typeof window !== "undefined") {
        if (typeof navigator.share === "function") {
          await navigator.share({ title, text: sharedMessage });
        } else if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(sharedMessage);
          Alert.alert("Copied", "Your suggestion was copied. Paste it into a message to share.");
        } else {
          await Linking.openURL(
            `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(sharedMessage)}`
          );
        }
        setSuggestion("");
        return;
      }

      const result = await Share.share({ title, message: sharedMessage });
      if (result.action === Share.sharedAction) setSuggestion("");
    } catch (error: unknown) {
      if (error instanceof Error && error.name === "AbortError") return;
      Alert.alert(
        "Suggestion",
        error instanceof Error ? error.message : "Unable to open the share menu."
      );
    } finally {
      setSharing(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>App Suggestion</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.content}>
        <Text style={styles.heading}>Help improve KCD Express</Text>
        <Text style={styles.description}>
          Write your idea, then choose an app to share it with. Your suggestion is not sent
          automatically.
        </Text>
        <TextInput
          style={styles.input}
          value={suggestion}
          onChangeText={setSuggestion}
          placeholder="What would you like us to improve?"
          placeholderTextColor={COLORS.inkLight}
          multiline
          maxLength={2000}
          textAlignVertical="top"
          accessibilityLabel="Your app suggestion"
        />
        <Text style={styles.counter}>{suggestion.length}/2000</Text>
        <Pressable
          style={[styles.shareButton, (!suggestion.trim() || sharing) && styles.disabledButton]}
          onPress={() => void shareSuggestion()}
          disabled={!suggestion.trim() || sharing}
          accessibilityRole="button"
        >
          <Ionicons name="share-outline" size={18} color="#FFFFFF" />
          <Text style={styles.shareButtonText}>{sharing ? "Opening..." : "Share suggestion"}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    backgroundColor: COLORS.surface,
  },
  headerTitle: { color: COLORS.ink, fontSize: 18, fontWeight: "800" },
  headerSpacer: { width: 24 },
  content: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    padding: 16,
    gap: 12,
  },
  heading: { color: COLORS.ink, fontSize: 20, fontWeight: "900" },
  description: { color: COLORS.inkMuted, fontSize: 14, lineHeight: 21 },
  input: {
    minHeight: 180,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    backgroundColor: COLORS.surface,
    color: COLORS.ink,
    fontSize: 14,
  },
  counter: { alignSelf: "flex-end", color: COLORS.inkSubtle, fontSize: 12 },
  shareButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 999,
    backgroundColor: COLORS.brandRed,
  },
  disabledButton: { opacity: 0.5 },
  shareButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
});
