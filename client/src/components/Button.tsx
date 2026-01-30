import React from "react";
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
} from "react-native";
import type { ThemeColors } from "../theme/colors";

type ButtonProps = {
  title: string;
  onPress: () => void;
  colors: ThemeColors;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  testID?: string;
};

export function Button({
  title,
  onPress,
  colors,
  loading,
  disabled,
  style,
  testID,
}: ButtonProps) {
  return (
    <TouchableOpacity
      testID={testID}
      style={[
        styles.btn,
        {
          backgroundColor: colors.primary,
          opacity: disabled ? 0.6 : 1,
        },
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={colors.primaryText} />
      ) : (
        <Text style={[styles.text, { color: colors.primaryText }]}>
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  text: { fontSize: 16, fontWeight: "600" },
});
