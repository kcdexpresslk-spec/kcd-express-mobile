import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ENTITY_NAMES } from "@/config/storefront";
import { useAuth } from "@/context/AuthContext";
import { fetchStoreProducts, getEntityClient } from "@/lib/base44";
import { getPlatformStorageItem, setPlatformStorageItem } from "@/lib/platformStorage";
import { COLORS } from "@/theme/tokens";

const SUPPLIER_STORAGE_KEY = "kcd_express_supplier_profile";

const CATEGORIES = [
  "Electronics",
  "Fashion",
  "Home & Kitchen",
  "Beauty & Health",
  "Sports & Outdoors",
  "Toys & Hobbies",
  "Automotive",
  "Groceries",
];

interface SupplierProfile {
  id?: string;
  store_name: string;
  owner_name: string;
  email: string;
  phone: string;
  category: string;
  district: string;
  business_reg?: string;
  description: string;
  status: "active" | "pending";
  created_at: string;
}

async function loadLocalSupplier(): Promise<SupplierProfile | null> {
  try {
    const raw = await getPlatformStorageItem(SUPPLIER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SupplierProfile) : null;
  } catch (error) {
    console.error("[Supplier storage] Could not load the saved supplier profile.", error);
    return null;
  }
}

async function saveLocalSupplier(profile: SupplierProfile): Promise<void> {
  const raw = JSON.stringify(profile);
  await setPlatformStorageItem(SUPPLIER_STORAGE_KEY, raw);
}

export default function SupplierRegisterScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [mode, setMode] = useState<"register" | "add_product">("register");
  const [supplier, setSupplier] = useState<SupplierProfile | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Registration form
  const [storeName, setStoreName] = useState("");
  const [ownerName, setOwnerName] = useState(user?.full_name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [district, setDistrict] = useState("Colombo");
  const [businessReg, setBusinessReg] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Add Product form
  const [prodName, setProdName] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodOrigPrice, setProdOrigPrice] = useState("");
  const [prodCategory, setProdCategory] = useState(CATEGORIES[0]);
  const [prodImage, setProdImage] = useState("");
  const [prodDesc, setProdDesc] = useState("");
  const [addingProduct, setAddingProduct] = useState(false);

  useEffect(() => {
    (async () => {
      const saved = await loadLocalSupplier();
      if (saved) {
        setSupplier(saved);
        setMode(saved.status === "active" ? "add_product" : "register");
      }
      setLoadingInitial(false);
    })();
  }, []);

  const handleRegister = async () => {
    if (!storeName.trim() || !ownerName.trim() || !email.trim() || !phone.trim()) {
      Alert.alert("Missing Details", "Please fill in Store Name, Owner Name, Email, and Phone.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      Alert.alert("Invalid Email", "Please enter a valid business email address.");
      return;
    }
    if (!user) {
      Alert.alert("Sign In Required", "Please sign in before registering as a supplier.");
      router.push("/login");
      return;
    }

    setSubmitting(true);
    try {
      const profile: SupplierProfile = {
        store_name: storeName.trim(),
        owner_name: ownerName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        category,
        district: district.trim() || "Colombo",
        business_reg: businessReg.trim() || undefined,
        description: description.trim() || `${storeName.trim()} official store on KCD Express`,
        status: "pending",
        created_at: new Date().toISOString(),
      };

      try {
        const supplierEntity = getEntityClient<Record<string, unknown>>("Supplier");
        if (supplierEntity) {
          const created = await supplierEntity.create({
            ...profile,
            user_id: user?.id,
          });
          if (created && typeof created.id === "string") {
            profile.id = created.id;
          }
          if (created?.status === "active") {
            profile.status = "active";
          }
        }
      } catch (error) {
        console.error("[Supplier registration] Could not submit profile to Base44.", error);
      }

      try {
        await saveLocalSupplier(profile);
        setSupplier(profile);
        setMode(profile.status === "active" ? "add_product" : "register");
        Alert.alert(
          profile.status === "active" ? "Supplier Registered" : "Registration Pending",
          profile.status === "active"
            ? `Welcome ${profile.store_name}!`
            : "Your profile is saved. Product publishing will be available after supplier approval."
        );
      } catch (error) {
        console.error("[Supplier storage] Could not save supplier profile.", error);
        Alert.alert("Save Failed", "The supplier profile could not be saved on this device.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddProduct = async () => {
    if (!user) {
      Alert.alert("Sign In Required", "Please sign in before publishing products.");
      router.push("/login");
      return;
    }
    if (supplier?.status !== "active") {
      Alert.alert("Approval Required", "Wait for supplier approval before publishing products.");
      return;
    }
    if (!prodName.trim() || !prodPrice.trim()) {
      Alert.alert("Missing Details", "Please enter Product Name and Price (LKR).");
      return;
    }
    const priceNum = Number(prodPrice);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      Alert.alert("Invalid Price", "Please enter a valid price in LKR.");
      return;
    }

    setAddingProduct(true);
    try {
      const origNum = Number(prodOrigPrice);
      const productEntity = getEntityClient<Record<string, unknown>>(ENTITY_NAMES.Product);
      if (!productEntity) {
        throw new Error("The product catalog is unavailable. Check Base44 entity permissions.");
      }
      await productEntity.create({
        name: prodName.trim(),
        title: prodName.trim(),
        price: priceNum,
        original_price: Number.isFinite(origNum) && origNum > priceNum ? origNum : undefined,
        category: prodCategory,
        store_name: supplier?.store_name || "KCD Supplier",
        image_url:
          prodImage.trim() ||
          "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80",
        description: prodDesc.trim() || `${prodName.trim()} supplied by ${supplier?.store_name || "KCD Supplier"}`,
        in_stock: true,
        free_shipping: priceNum >= 3780,
        rating: 4.9,
        sold_count: 0,
      });

      await fetchStoreProducts(60, true);
      setProdName("");
      setProdPrice("");
      setProdOrigPrice("");
      setProdImage("");
      setProdDesc("");
      Alert.alert("Product Published!", "Your product is now live on KCD Express.");
    } catch (err) {
      Alert.alert(
        "Publish Notice",
        err instanceof Error
          ? err.message
          : "Could not publish to server right now. Please sign in and try again."
      );
    } finally {
      setAddingProduct(false);
    }
  };

  if (loadingInitial) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.brandRed} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={COLORS.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Supplier Portal</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.tabRow}>
        <Pressable
          style={[styles.tabBtn, mode === "register" && styles.tabBtnActive]}
          onPress={() => setMode("register")}
        >
          <Text style={[styles.tabText, mode === "register" && styles.tabTextActive]}>
            {supplier ? "Store Profile" : "Register Supplier"}
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tabBtn, mode === "add_product" && styles.tabBtnActive]}
          onPress={() => {
            if (!supplier) {
              Alert.alert("Register First", "Please complete supplier registration first.");
              return;
            }
            if (supplier.status !== "active") {
              Alert.alert("Approval Pending", "Product publishing will open after approval.");
              return;
            }
            setMode("add_product");
          }}
        >
          <Text style={[styles.tabText, mode === "add_product" && styles.tabTextActive]}>
            Add Product
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {mode === "register" ? (
          supplier ? (
            <View style={styles.card}>
              <View style={styles.verifiedBadge}>
                <Ionicons
                  name={supplier.status === "active" ? "checkmark-circle" : "time-outline"}
                  size={20}
                  color={supplier.status === "active" ? "#16A34A" : "#D97706"}
                />
                <Text style={styles.verifiedText}>
                  {supplier.status === "active" ? "Approved Supplier" : "Approval Pending"}
                </Text>
              </View>
              <Text style={styles.storeTitle}>{supplier.store_name}</Text>
              <Text style={styles.metaText}>Owner: {supplier.owner_name}</Text>
              <Text style={styles.metaText}>Email: {supplier.email}</Text>
              <Text style={styles.metaText}>Phone: {supplier.phone}</Text>
              <Text style={styles.metaText}>Category: {supplier.category}</Text>
              <Text style={styles.metaText}>District: {supplier.district}</Text>
              {supplier.status === "active" ? (
                <Pressable
                  style={styles.primaryBtn}
                  onPress={() => setMode("add_product")}
                >
                  <Text style={styles.primaryBtnText}>Add New Product</Text>
                </Pressable>
              ) : (
                <Text style={styles.sectionSub}>
                  Product publishing will be available after supplier approval.
                </Text>
              )}
            </View>
          ) : (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Become a KCD Express Supplier</Text>
              <Text style={styles.sectionSub}>
                Register your store to sell products across Sri Lanka on KCD Express.
              </Text>

              <Text style={styles.label}>Store / Business Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Lanka Tech Hub"
                value={storeName}
                onChangeText={setStoreName}
              />

              <Text style={styles.label}>Owner Full Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Kasun Perera"
                value={ownerName}
                onChangeText={setOwnerName}
              />

              <Text style={styles.label}>Business Email *</Text>
              <TextInput
                style={styles.input}
                placeholder="supplier@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />

              <Text style={styles.label}>Phone / WhatsApp *</Text>
              <TextInput
                style={styles.input}
                placeholder="077 123 4567"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
              />

              <Text style={styles.label}>Main Category</Text>
              <View style={styles.chipWrap}>
                {CATEGORIES.map((cat) => (
                  <Pressable
                    key={cat}
                    style={[styles.chip, category === cat && styles.chipActive]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text style={[styles.chipText, category === cat && styles.chipTextActive]}>
                      {cat}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.label}>District / City</Text>
              <TextInput
                style={styles.input}
                placeholder="Colombo"
                value={district}
                onChangeText={setDistrict}
              />

              <Text style={styles.label}>Business Reg / NIC (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="BRN or NIC number"
                value={businessReg}
                onChangeText={setBusinessReg}
              />

              <Text style={styles.label}>Store Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Tell shoppers what you sell..."
                multiline
                numberOfLines={3}
                value={description}
                onChangeText={setDescription}
              />

              <Pressable
                style={[styles.primaryBtn, submitting && styles.disabledBtn]}
                onPress={() => void handleRegister()}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Register Supplier Account</Text>
                )}
              </Pressable>
            </View>
          )
        ) : (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Publish a Product</Text>
            <Text style={styles.sectionSub}>
              Store: {supplier?.store_name}
            </Text>

            <Text style={styles.label}>Product Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Wireless Earbuds Pro"
              value={prodName}
              onChangeText={setProdName}
            />

            <Text style={styles.label}>Selling Price (LKR) *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 4500"
              keyboardType="numeric"
              value={prodPrice}
              onChangeText={setProdPrice}
            />

            <Text style={styles.label}>Original Price (LKR, Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 6000"
              keyboardType="numeric"
              value={prodOrigPrice}
              onChangeText={setProdOrigPrice}
            />

            <Text style={styles.label}>Category</Text>
            <View style={styles.chipWrap}>
              {CATEGORIES.map((cat) => (
                <Pressable
                  key={cat}
                  style={[styles.chip, prodCategory === cat && styles.chipActive]}
                  onPress={() => setProdCategory(cat)}
                >
                  <Text style={[styles.chipText, prodCategory === cat && styles.chipTextActive]}>
                    {cat}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Image URL (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="https://..."
              autoCapitalize="none"
              value={prodImage}
              onChangeText={setProdImage}
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Product features, warranty, specs..."
              multiline
              numberOfLines={3}
              value={prodDesc}
              onChangeText={setProdDesc}
            />

            <Pressable
              style={[styles.primaryBtn, addingProduct && styles.disabledBtn]}
              onPress={() => void handleAddProduct()}
              disabled={addingProduct}
            >
              {addingProduct ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Publish Product</Text>
              )}
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surfaceMuted },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.ink },
  tabRow: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 10,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: "center",
  },
  tabBtnActive: { backgroundColor: COLORS.brandRed },
  tabText: { fontSize: 13, fontWeight: "600", color: COLORS.inkMuted },
  tabTextActive: { color: "#FFFFFF" },
  content: { padding: 14, paddingBottom: 32 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    gap: 10,
  },
  sectionTitle: { fontSize: 18, fontWeight: "800", color: COLORS.ink },
  sectionSub: { fontSize: 13, color: COLORS.inkMuted, marginBottom: 4 },
  label: { fontSize: 13, fontWeight: "600", color: COLORS.ink, marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
    backgroundColor: "#FAFAFA",
  },
  textArea: { minHeight: 78, textAlignVertical: "top" },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#FFFFFF",
  },
  chipActive: { backgroundColor: COLORS.brandRed, borderColor: COLORS.brandRed },
  chipText: { fontSize: 12, color: COLORS.inkMuted, fontWeight: "600" },
  chipTextActive: { color: "#FFFFFF" },
  primaryBtn: {
    marginTop: 10,
    backgroundColor: COLORS.brandRed,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  disabledBtn: { opacity: 0.6 },
  primaryBtnText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#DCFCE7",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  verifiedText: { color: "#15803D", fontSize: 12, fontWeight: "700" },
  storeTitle: { fontSize: 20, fontWeight: "800", color: COLORS.ink, marginTop: 4 },
  metaText: { fontSize: 14, color: COLORS.inkMuted },
});
