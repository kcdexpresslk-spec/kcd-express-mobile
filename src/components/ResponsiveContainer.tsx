import React from "react";
import {
  LayoutChangeEvent,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";

interface ResponsiveContainerProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onLayout?: (width: number) => void;
}

export function ResponsiveContainer({ children, style, onLayout }: ResponsiveContainerProps) {
  const { containerPadding, containerMaxWidth } = useResponsiveLayout();
  const handleLayout = (event: LayoutChangeEvent) => {
    onLayout?.(event.nativeEvent.layout.width);
  };

  return (
    <View
      onLayout={handleLayout}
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
