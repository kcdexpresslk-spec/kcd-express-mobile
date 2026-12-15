import { useWindowDimensions } from "react-native";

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

export function useResponsiveLayout(): ResponsiveLayout {
  const { width, height } = useWindowDimensions();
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
