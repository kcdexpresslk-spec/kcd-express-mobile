import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { formatLkr } from "@/config/storefront";
import { getPlatformStorageItem, setPlatformStorageItem } from "@/lib/platformStorage";
import { COLORS, RADII } from "@/theme/tokens";

interface ChatMessage {
  id: string;
  sender: "user" | "seller";
  text: string;
  time: string;
  productCard?: {
    title: string;
    price: number;
    image?: string;
  };
}

export default function SellerChatScreen() {
  const params = useLocalSearchParams<{
    store: string;
    productId?: string;
    productName?: string;
    productPrice?: string;
    productImage?: string;
  }>();
  const router = useRouter();
  const storeName = decodeURIComponent(String(params.store || "KCD Official Store"));
  const storageKey = `kcd_chat_${storeName.toLowerCase().replace(/\s+/g, "_")}`;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [collectedCoupon, setCollectedCoupon] = useState(false);
  const [followed, setFollowed] = useState(false);
  const [showAskCard, setShowAskCard] = useState(Boolean(params.productName));
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const raw = await getPlatformStorageItem(storageKey);
        if (!active) return;
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMessages(parsed as ChatMessage[]);
            return;
          }
        }
      } catch {
        // ignore
      }
      setMessages([
        {
          id: "welcome-1",
          sender: "seller",
          text: `Ayubowan! Welcome to ${storeName}. How can we help you today?`,
          time: "Now",
        },
      ]);
    };
    void load();
    return () => {
      active = false;
    };
  }, [storageKey, storeName]);

  const appendMessage = (msg: ChatMessage) => {
    setMessages((prev) => {
      const next = [...prev, msg];
      void setPlatformStorageItem(storageKey, JSON.stringify(next));
      return next;
    });
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const sendText = (textToSend?: string, productCard?: ChatMessage["productCard"]) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed && !productCard) return;

    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    appendMessage({
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
      time: now,
      productCard,
    });
    if (!textToSend) setInput("");

    setTimeout(() => {
      appendMessage({
        id: `s-${Date.now() + 1}`,
        sender: "seller",
        text: `Thanks for reaching out to ${storeName}! Our team has received your message and will confirm stock & delivery shortly.`,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
    }, 550);
  };

  const handleCollectCoupon = () => {
    setCollectedCoupon(true);
    Alert.alert("Store Coupon Collected", `Rs.300 off voucher from ${storeName} saved!`);
  };

  const askProductPrice = Number(params.productPrice || 0);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.storeTitle} numberOfLines={1}>
            {storeName}
          </Text>
          <Text style={styles.activeSub}>Live agent active · Fast reply</Text>
        </View>
        <Pressable
          onPress={() => router.push(`/store/${encodeURIComponent(storeName)}` as any)}
          hitSlop={8}
        >
          <Ionicons name="storefront-outline" size={22} color={COLORS.ink} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={styles.chatBody}
        >
          <View style={styles.couponCard}>
            <View style={styles.couponTop}>
              <Text style={styles.couponAmount}>Rs.300.00 OFF</Text>
              <Pressable
                style={[styles.collectBtn, collectedCoupon && styles.collectedBtn]}
                onPress={handleCollectCoupon}
              >
                <Text style={styles.collectText}>
                  {collectedCoupon ? "Collected ✓" : "Collect"}
                </Text>
              </Pressable>
            </View>
            <Text style={styles.couponSub}>
              Store coupon · For orders over Rs.1,500 at {storeName}
            </Text>
          </View>

          {messages.map((m) => {
            const isUser = m.sender === "user";
            return (
              <View
                key={m.id}
                style={[styles.bubbleWrap, isUser ? styles.bubbleRight : styles.bubbleLeft]}
              >
                <View style={[styles.bubble, isUser ? styles.userBubble : styles.sellerBubble]}>
                  {m.productCard ? (
                    <View style={styles.msgProduct}>
                      {m.productCard.image ? (
                        <Image source={{ uri: m.productCard.image }} style={styles.msgProdImg} />
                      ) : null}
                      <View style={{ flex: 1 }}>
                        <Text style={styles.msgProdTitle} numberOfLines={1}>
                          {m.productCard.title}
                        </Text>
                        <Text style={styles.msgProdPrice}>
                          {formatLkr(m.productCard.price)}
                        </Text>
                      </View>
                    </View>
                  ) : null}
                  {m.text ? (
                    <Text style={[styles.msgText, isUser && styles.userMsgText]}>
                      {m.text}
                    </Text>
                  ) : null}
                </View>
                <Text style={styles.timeText}>{m.time}</Text>
              </View>
            );
          })}
        </ScrollView>

        {showAskCard && params.productName ? (
          <View style={styles.askBanner}>
            <View style={styles.askHead}>
              <Text style={styles.askLabel}>Product you may ask</Text>
              <Pressable onPress={() => setShowAskCard(false)} hitSlop={8}>
                <Ionicons name="close" size={16} color={COLORS.inkSubtle} />
              </Pressable>
            </View>
            <Pressable
              style={styles.askRow}
              onPress={() => {
                sendText("Is this item in stock and ready for islandwide delivery?", {
                  title: String(params.productName),
                  price: askProductPrice,
                  image: params.productImage ? String(params.productImage) : undefined,
                });
                setShowAskCard(false);
              }}
            >
              {params.productImage ? (
                <Image source={{ uri: String(params.productImage) }} style={styles.askImg} />
              ) : null}
              <View style={{ flex: 1 }}>
                <Text style={styles.askTitle} numberOfLines={1}>
                  {String(params.productName)}
                </Text>
                <Text style={styles.askPrice}>{formatLkr(askProductPrice)}</Text>
              </View>
              <View style={styles.askSendPill}>
                <Text style={styles.askSendText}>Ask</Text>
              </View>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.quickChips}>
          <Pressable
            style={styles.quickChip}
            onPress={() => Alert.alert("Rate Seller", `You rated ${storeName} 5 stars!`)}
          >
            <Text style={styles.quickChipText}>Rate seller</Text>
          </Pressable>
          <Pressable
            style={[styles.quickChip, followed && styles.quickChipActive]}
            onPress={() => setFollowed((f) => !f)}
          >
            <Text style={[styles.quickChipText, followed && { color: COLORS.brandRed }]}>
              {followed ? "Following ✓" : "Follow Store"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Type your message..."
            placeholderTextColor={COLORS.inkLight}
            onSubmitEditing={() => sendText()}
            returnKeyType="send"
          />
          <Pressable style={styles.sendBtn} onPress={() => sendText()}>
            <Ionicons name="send" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  storeTitle: { fontSize: 16, fontWeight: "800", color: COLORS.ink },
  activeSub: { fontSize: 11.5, color: COLORS.commitmentGreen, fontWeight: "600" },
  chatBody: { padding: 14, gap: 12 },
  couponCard: {
    backgroundColor: "#FFF7ED",
    borderWidth: 1,
    borderColor: "#FED7AA",
    borderRadius: RADII.lg,
    padding: 12,
    gap: 4,
  },
  couponTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  couponAmount: { fontSize: 16, fontWeight: "900", color: "#C2410C" },
  collectBtn: {
    backgroundColor: "#EA580C",
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  collectedBtn: { backgroundColor: COLORS.commitmentGreen },
  collectText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  couponSub: { fontSize: 12, color: "#9A3412" },
  bubbleWrap: { maxWidth: "82%", gap: 2 },
  bubbleLeft: { alignSelf: "flex-start" },
  bubbleRight: { alignSelf: "flex-end", alignItems: "flex-end" },
  bubble: { borderRadius: 14, padding: 11, gap: 6 },
  sellerBubble: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  userBubble: { backgroundColor: COLORS.brandRed },
  msgText: { fontSize: 13.5, color: COLORS.ink, lineHeight: 19 },
  userMsgText: { color: "#FFFFFF" },
  timeText: { fontSize: 10, color: COLORS.inkLight, paddingHorizontal: 4 },
  msgProduct: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderRadius: 8,
    padding: 6,
  },
  msgProdImg: { width: 38, height: 38, borderRadius: 6 },
  msgProdTitle: { fontSize: 12, fontWeight: "700", color: COLORS.ink },
  msgProdPrice: { fontSize: 12, fontWeight: "800", color: COLORS.brandRed },
  askBanner: {
    backgroundColor: COLORS.surface,
    marginHorizontal: 12,
    marginBottom: 8,
    borderRadius: RADII.lg,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  askHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  askLabel: { fontSize: 11.5, fontWeight: "700", color: COLORS.inkSubtle },
  askRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  askImg: { width: 42, height: 42, borderRadius: 6 },
  askTitle: { fontSize: 13, fontWeight: "700", color: COLORS.ink },
  askPrice: { fontSize: 13, fontWeight: "800", color: COLORS.brandRed },
  askSendPill: {
    backgroundColor: COLORS.brandPinkBg,
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  askSendText: { color: COLORS.brandRed, fontSize: 12, fontWeight: "800" },
  quickChips: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 6,
  },
  quickChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  quickChipActive: { borderColor: COLORS.brandRed, backgroundColor: COLORS.brandPinkBg },
  quickChipText: { fontSize: 12, fontWeight: "600", color: COLORS.ink },
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.surfaceSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.ink,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.brandRed,
    alignItems: "center",
    justifyContent: "center",
  },
});
