import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/theme/tokens";

type LegalDocumentId = "terms" | "privacy" | "returns";

const LEGAL_DOCUMENTS: Record<
  LegalDocumentId,
  { title: string; sections: { heading: string; body: string }[] }
> = {
  terms: {
    title: "Terms & Conditions",
    sections: [
      {
        heading: "Using KCD Express",
        body: "These draft terms describe use of the KCD Express marketplace. Creating an account or placing an order requires accurate information and compliance with applicable Sri Lankan law.",
      },
      {
        heading: "Accounts and security",
        body: "Keep your sign-in details secure and tell KCD Express if you believe someone has accessed your account without permission. You are responsible for activity carried out through your account, subject to applicable law.",
      },
      {
        heading: "Products, prices and orders",
        body: "Product details, availability, seller information, discounts and delivery estimates are shown in the app and may change. The final price and order details are presented at checkout. An order is subject to confirmation by the platform and the relevant seller.",
      },
      {
        heading: "Payments and delivery",
        body: "Cash on Delivery is the payment method currently available in this app. Other methods marked “Coming soon” cannot be used to pay. Delivery charges and estimates are shown during checkout and may depend on the destination and seller.",
      },
      {
        heading: "Returns, refunds and sellers",
        body: "Return and refund eligibility depends on the item, order details and applicable consumer law. Sellers are responsible for the accuracy of their listings and fulfilling accepted orders. The return/refund process must be finalized and published by KCD Express before public launch.",
      },
      {
        heading: "Changes and contact",
        body: "These terms may be updated as the service develops. The official business contact and complaint-handling process must be published before public launch.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    sections: [
      {
        heading: "Information used by the app",
        body: "The app may process account information such as your email, delivery contact details (name, phone number and address), cart contents, order details and authentication information to provide marketplace features.",
      },
      {
        heading: "How information is stored",
        body: "Cart information is stored on your device. Shipping addresses and sign-in tokens use platform storage; storage protections differ between iOS, Android and web. Account and order operations are handled through the configured Base44 service.",
      },
      {
        heading: "Payments",
        body: "Cash on Delivery is currently available. Card, PayPal and Apple Pay are marked “Coming soon”; this app does not currently collect card details for those methods.",
      },
      {
        heading: "How information may be used or shared",
        body: "Information is used to sign you in, maintain your cart and address, process orders and support marketplace operations. Information needed to fulfill an order may be shared with the relevant seller or delivery provider when those services are engaged.",
      },
      {
        heading: "Retention and your choices",
        body: "You can update saved addresses in the app and sign out of your account. The final retention periods, account-deletion process, privacy contact and procedures for exercising data rights must be confirmed by KCD Express before public launch.",
      },
      {
        heading: "Policy updates",
        body: "This draft should be updated whenever data use, service providers or app features change. It is not a substitute for review by a Sri Lankan privacy and legal professional.",
      },
    ],
  },
  returns: {
    title: "Returns & Refunds",
    sections: [
      {
        heading: "Draft status",
        body: "A final return and refund policy has not yet been approved. The policy must be reviewed against applicable Sri Lankan consumer-protection requirements before orders are accepted publicly.",
      },
      {
        heading: "Item eligibility",
        body: "Eligibility can depend on the item, its condition, seller terms and applicable law. Check the product and order information for any item-specific return details.",
      },
      {
        heading: "Requesting help",
        body: "A complete return-request workflow and official customer-support contact still need to be provided by KCD Express. This draft does not promise a return window, refund timeline or refund method.",
      },
    ],
  },
};

function isLegalDocumentId(value: string | undefined): value is LegalDocumentId {
  return value === "terms" || value === "privacy" || value === "returns";
}

export default function LegalDocumentScreen() {
  const router = useRouter();
  const { document } = useLocalSearchParams<{ document?: string }>();
  const selectedDocument = isLegalDocumentId(document) ? document : null;
  const page = selectedDocument ? LEGAL_DOCUMENTS[selectedDocument] : null;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8} accessibilityLabel="Go back">
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Legal & Policies</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        horizontal
        style={styles.tabScroll}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabs}
      >
        {([
          ["terms", "Terms"],
          ["privacy", "Privacy"],
          ["returns", "Returns"],
        ] as const).map(([id, label]) => {
          const active = selectedDocument === id;
          return (
            <Pressable
              key={id}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => router.replace(`/legal/${id}`)}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {page ? (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>{page.title}</Text>
          <View style={styles.draftNotice}>
            <Ionicons name="information-circle-outline" size={18} color="#92400E" />
            <Text style={styles.draftText}>
              Draft for review — not final legal advice. A Sri Lankan legal professional must
              approve this text before public launch.
            </Text>
          </View>
          {page.sections.map((section) => (
            <View key={section.heading} style={styles.section}>
              <Text style={styles.sectionHeading}>{section.heading}</Text>
              <Text style={styles.sectionBody}>{section.body}</Text>
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.invalidState}>
          <Text style={styles.sectionBody}>This policy page could not be found.</Text>
          <Pressable style={styles.backButton} onPress={() => router.replace("/legal/terms")}>
            <Text style={styles.backButtonText}>View Terms & Conditions</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  header: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 17, fontWeight: "800", color: COLORS.ink },
  headerSpacer: { width: 24 },
  tabScroll: { flexGrow: 0, flexShrink: 0 },
  tabs: {
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
  },
  tab: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 38,
    justifyContent: "center",
  },
  tabActive: { backgroundColor: COLORS.brandRed, borderColor: COLORS.brandRed },
  tabText: { color: COLORS.inkMuted, fontSize: 13, fontWeight: "700" },
  tabTextActive: { color: COLORS.surface },
  content: { width: "100%", maxWidth: 760, alignSelf: "center", padding: 18, gap: 16 },
  title: { color: COLORS.ink, fontSize: 23, fontWeight: "900" },
  draftNotice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 10,
    backgroundColor: "#FEF3C7",
    padding: 12,
  },
  draftText: { flex: 1, color: "#78350F", fontSize: 12.5, lineHeight: 18, fontWeight: "600" },
  section: { gap: 6 },
  sectionHeading: { color: COLORS.ink, fontSize: 15, fontWeight: "800" },
  sectionBody: { color: COLORS.inkMuted, fontSize: 14, lineHeight: 21 },
  invalidState: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 14 },
  backButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.brandRed,
    borderRadius: 999,
  },
  backButtonText: { color: COLORS.surface, fontWeight: "800" },
});
