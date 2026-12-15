import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/theme/tokens";

interface KExpressLogoProps {
  variant?: "splash" | "header";
}

export function KExpressLogo({ variant = "header" }: KExpressLogoProps) {
  if (variant === "splash") {
    return (
      <View style={styles.splashWrap}>
        <View style={styles.cubeOuter}>
          <View style={styles.cubeTop}>
            <View style={styles.cubeSlot} />
          </View>
          <View style={styles.cubeFrontRow}>
            <View style={styles.cubeLeftFace}>
              <Text style={styles.cubeK}>K</Text>
            </View>
            <View style={styles.cubeRightFace}>
              <Ionicons name="flash" size={34} color={COLORS.brandYellow} />
            </View>
          </View>
        </View>
        <Text style={styles.splashWordmark}>Express</Text>
      </View>
    );
  }

  return (
    <View style={styles.headerWrap}>
      <View style={styles.miniBox}>
        <Text style={styles.miniK}>K</Text>
        <Ionicons name="flash" size={12} color={COLORS.brandYellow} />
      </View>
      <Text style={styles.headerTitle}>
        <Text style={styles.headerK}>KCD </Text>
        <Text style={styles.headerExpress}>Express</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  splashWrap: {
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
  cubeOuter: {
    width: 106,
    alignItems: "center",
  },
  cubeTop: {
    width: 98,
    height: 22,
    backgroundColor: "#6D28D9",
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ scaleX: 0.94 }],
  },
  cubeSlot: {
    width: 22,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#A78BFA",
  },
  cubeFrontRow: {
    flexDirection: "row",
    width: 104,
    height: 70,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  cubeLeftFace: {
    flex: 1,
    backgroundColor: "#3B0764",
    alignItems: "center",
    justifyContent: "center",
  },
  cubeRightFace: {
    flex: 1,
    backgroundColor: "#4C1D95",
    alignItems: "center",
    justifyContent: "center",
  },
  cubeK: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "900",
  },
  splashWordmark: {
    color: "#FFFFFF",
    fontSize: 38,
    fontWeight: "900",
    fontStyle: "italic",
    letterSpacing: -0.8,
  },
  headerWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  miniBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.brandPurple,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 7,
    gap: 1,
  },
  miniK: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  headerK: {
    color: COLORS.brandRed,
  },
  headerExpress: {
    color: COLORS.ink,
  },
});
