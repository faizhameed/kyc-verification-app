import React, { useState } from "react";
import {
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { Input } from "../components/Input";
import { Button } from "../components/Button";
import * as api from "../api/client";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AuthStackParamList } from "../navigation/types";

type Props = NativeStackScreenProps<AuthStackParamList, "Register">;

export default function RegisterScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleRegister = async () => {
    setFieldErrors({});
    setLoading(true);
    try {
      await register(email.trim(), password, fullName.trim());
    } catch (e) {
      if (e instanceof api.ApiError && e.fieldErrors) {
        setFieldErrors(e.fieldErrors);
      } else {
        Alert.alert(
          "Error",
          e instanceof Error ? e.message : "Registration failed",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Input
          label="Full name"
          value={fullName}
          onChangeText={setFullName}
          placeholder="Jane Doe"
          error={fieldErrors.fullName}
          colors={colors}
        />
        <Input
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="jane@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          error={fieldErrors.email}
          colors={colors}
        />
        <Input
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          secureTextEntry
          error={fieldErrors.password}
          colors={colors}
        />
        <Button
          title="Register"
          onPress={handleRegister}
          colors={colors}
          loading={loading}
        />
        <TouchableOpacity
          style={styles.linkWrap}
          onPress={() => navigation.goBack()}
        >
          <Text style={[styles.link, { color: colors.primary }]}>
            Already have an account? Login
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function RegisterHeaderRight() {
  const { colors, theme, toggleTheme } = useTheme();
  return (
    <TouchableOpacity
      onPress={toggleTheme}
      style={styles.themeBtn}
      hitSlop={12}
    >
      <MaterialIcons
        name={theme === "dark" ? "light-mode" : "dark-mode"}
        size={24}
        color={colors.text}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 8,
  },
  linkWrap: { marginTop: 24, alignItems: "center" },
  link: { fontSize: 14 },
  themeBtn: { marginRight: 8, padding: 4 },
});
