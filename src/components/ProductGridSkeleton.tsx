import React, { useEffect, useRef } from "react";
import { Animated, Platform, StyleSheet, View } from "react-native";

interface ProductGridSkeletonProps {
  columns: number;
  rows?: number;
}

export function ProductGridSkeleton({ columns, rows = 3 }: ProductGridSkeletonProps) {
  const opacity = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 750,
          useNativeDriver: Platform.OS !== "web",
        }),
        Animated.timing(opacity, {
          toValue: 0.55,
          duration: 750,
          useNativeDriver: Platform.OS !== "web",
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return (
    <View
      style={styles.grid}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading products"
    >
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} style={styles.row}>
          {Array.from({ length: columns }, (_, column) => (
            <Animated.View key={column} style={[styles.card, { opacity }]}>
              <View style={styles.image} />
              <View style={styles.body}>
                <View style={styles.title} />
                <View style={styles.subtitle} />
                <View style={styles.price} />
              </View>
            </Animated.View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { padding: 12, gap: 10 },
  row: { flexDirection: "row", gap: 10 },
  card: {
    flex: 1,
    minWidth: 0,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
  },
  image: { width: "100%", aspectRatio: 1, backgroundColor: "#E5E7EB" },
  body: { padding: 8, gap: 7 },
  title: { width: "92%", height: 12, borderRadius: 6, backgroundColor: "#E5E7EB" },
  subtitle: { width: "68%", height: 10, borderRadius: 6, backgroundColor: "#E5E7EB" },
  price: { width: "54%", height: 15, borderRadius: 6, backgroundColor: "#E5E7EB" },
});
