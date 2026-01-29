export const lightColors = {
  background: "#f5f5f5",
  surface: "#ffffff",
  primary: "#1976d2",
  primaryText: "#ffffff",
  text: "#212121",
  textSecondary: "#757575",
  border: "#e0e0e0",
  error: "#d32f2f",
  success: "#388e3c",
} as const;

export const darkColors = {
  background: "#121212",
  surface: "#1e1e1e",
  primary: "#90caf9",
  primaryText: "#000000",
  text: "#ffffff",
  textSecondary: "#b0b0b0",
  border: "#333333",
  error: "#ef5350",
  success: "#66bb6a",
} as const;

export type ThemeColors = typeof lightColors | typeof darkColors;
