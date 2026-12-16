import React, { useEffect, useRef, useState } from "react";
import { Animated, Platform, StyleSheet } from "react-native";
import { KExpressLogo } from "@/components/KExpressLogo";
import { COLORS } from "@/theme/tokens";

export function SplashOverlay() {
  const [visible, setVisible] = useState(true);
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 380,
        useNativeDriver: Platform.OS !== "web",
      }).start(() => setVisible(false));
    }, 1100);

    return () => clearTimeout(timer);
  }, [opacity]);

  if (!visible) {
    return null;
  }

  return (
    <Animated.View pointerEvents="none" style={[styles.container, { opacity }]}>
      <KExpressLogo variant="splash" />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.brandRed,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999,
  },
});
