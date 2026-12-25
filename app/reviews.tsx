import React, { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import {
  getPlatformStorageItem,
  getUserScopedStorageKey,
  setPlatformStorageItem,
} from "@/lib/platformStorage";
import { COLORS, RADII } from "@/theme/tokens";

interface ReviewEntry {
  id: string;
  productName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

const REVIEWS_KEY = "kcd_express_my_reviews";

export default function ReviewsScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const storageKey = getUserScopedStorageKey(REVIEWS_KEY, user?.id);

  const [reviews, setReviews] = useState<ReviewEntry[]>([]);
  const [productName, setProductName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    const load = async () => {
      try {
        const raw = await getPlatformStorageItem(storageKey);
        if (!active || !raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setReviews(parsed as ReviewEntry[]);
      } catch {
        // ignore
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [authLoading, storageKey]);

  const submitReview = async () => {
    if (!productName.trim() || !comment.trim()) {
      Alert.alert("Required", "Please enter the product name and your review.");
      return;
    }
    const entry: ReviewEntry = {
      id: `REV-${Date.now().toString().slice(-6)}`,
      productName: productName.trim(),
      rating,
      comment: comment.trim(),
      createdAt: new Date().toLocaleDateString(),
    };
    const next = [entry, ...reviews];
    setReviews(next);
    await setPlatformStorageItem(storageKey, JSON.stringify(next));
    setProductName("");
    setComment("");
    Alert.alert("Review Submitted", "Thank you for reviewing your purchase!");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>My Reviews</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Write a Product Review</Text>
          <TextInput
            style={styles.input}
            value={productName}
            onChangeText={setProductName}
            placeholder="Product name"
            placeholderTextColor={COLORS.inkLight}
          />
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Pressable key={star} onPress={() => setRating(star)} hitSlop={6}>
                <Ionicons
                  name={star <= rating ? "star" : "star-outline"}
                  size={26}
                  color="#F59E0B"
                />
              </Pressable>
            ))}
            <Text style={styles.ratingLabel}>{rating}.0 / 5.0</Text>
          </View>
          <TextInput
            style={[styles.input, { minHeight: 80 }]}
            value={comment}
            onChangeText={setComment}
            placeholder="Share your experience with quality & delivery..."
            placeholderTextColor={COLORS.inkLight}
            multiline
            textAlignVertical="top"
          />
          <Pressable style={styles.submitBtn} onPress={() => void submitReview()}>
            <Text style={styles.submitText}>Submit Review</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Submitted Reviews ({reviews.length})</Text>
          {reviews.length === 0 ? (
            <Text style={styles.emptyText}>No reviews submitted yet.</Text>
          ) : (
            reviews.map((r) => (
              <View key={r.id} style={styles.reviewRow}>
                <View style={styles.reviewTop}>
                  <Text style={styles.prodName}>{r.productName}</Text>
                  <Text style={styles.starsText}>{"★".repeat(r.rating)}</Text>
                </View>
                <Text style={styles.commentText}>{r.comment}</Text>
                <Text style={styles.dateText}>{r.createdAt}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 17, fontWeight: "800", color: COLORS.ink },
  content: { padding: 14, gap: 12 },
  card: { backgroundColor: COLORS.surface, borderRadius: RADII.lg, padding: 16, gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: COLORS.ink },
  input: {
    backgroundColor: COLORS.surfaceSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
  },
  starsRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  ratingLabel: { fontSize: 13, fontWeight: "700", color: COLORS.inkMuted, marginLeft: 6 },
  submitBtn: {
    backgroundColor: COLORS.brandRed,
    borderRadius: RADII.pill,
    paddingVertical: 12,
    alignItems: "center",
  },
  submitText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  emptyText: { fontSize: 13, color: COLORS.inkSubtle },
  reviewRow: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    padding: 12,
    gap: 4,
  },
  reviewTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  prodName: { fontSize: 13.5, fontWeight: "800", color: COLORS.ink },
  starsText: { fontSize: 13, color: "#F59E0B" },
  commentText: { fontSize: 12.5, color: COLORS.inkMuted },
  dateText: { fontSize: 11, color: COLORS.inkSubtle },
});
