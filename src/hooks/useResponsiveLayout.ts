import { Platform, useWindowDimensions } from "react-native";

export type LayoutBreakpoint = "mobile" | "tablet" | "desktop";

export interface ResponsiveLayout {
  width: number;
  height: number;
  breakpoint: LayoutBreakpoint;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  productColumns: number;
  containerPadding: number;
  containerMaxWidth: number;
}

export function getLayoutBreakpoint(width: number): LayoutBreakpoint {
  if (width >= 1024) return "desktop";
  if (width >= 600) return "tablet";
  return "mobile";
}

export function getProductGridColumns(width: number): number {
  if (width >= 1440) return 5;
  if (width >= 1024) return 4;
  if (width >= 600) return 3;
  return 2;
}

export function getGridItemWidth(containerWidth: number, columns: number, gap: number): number {
  return Math.max(0, (containerWidth - gap * (columns - 1)) / columns);
}

export function useResponsiveLayout(): ResponsiveLayout {
  const dimensions = useWindowDimensions();
  const webWidth =
    Platform.OS === "web" && typeof document !== "undefined"
      ? document.documentElement.clientWidth
      : 0;
  const width = webWidth > 0 ? Math.min(dimensions.width, webWidth) : dimensions.width;
  const { height } = dimensions;
  const breakpoint = getLayoutBreakpoint(width);

  return {
    width,
    height,
    breakpoint,
    isMobile: breakpoint === "mobile",
    isTablet: breakpoint === "tablet",
    isDesktop: breakpoint === "desktop",
    productColumns: getProductGridColumns(width),
    containerPadding: breakpoint === "desktop" ? 32 : breakpoint === "tablet" ? 20 : 12,
    containerMaxWidth: 1440,
  };
}
