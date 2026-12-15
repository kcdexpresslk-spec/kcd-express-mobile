import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";

interface ResponsiveContainerProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function ResponsiveContainer({ children, style }: ResponsiveContainerProps) {
  const { containerPadding, containerMaxWidth } = useResponsiveLayout();

  return (
    <View
      style={[
        styles.container,
        { paddingHorizontal: containerPadding, maxWidth: containerMaxWidth },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignSelf: "center",
  },
});
