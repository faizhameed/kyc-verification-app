import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { Button } from "../components/Button";
import * as api from "../api/client";
import type { VerificationStatus, VerificationStatusValue } from "../api/types";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { MainStackParamList } from "../navigation/types";

type Props = NativeStackScreenProps<MainStackParamList, "Home">;

const STATUS_LABELS: Record<VerificationStatusValue, string> = {
  NOT_STARTED: "Not started",
  IN_PROGRESS: "In progress",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  MANUAL_REVIEW: "Manual review",
};

export default function HomeScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { user, logout, refreshUser } = useAuth();
  const [status, setStatus] = useState<VerificationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const data = await api.getVerificationStatus();
      setStatus(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load status");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchStatus();
  }, [fetchStatus]);

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", style: "destructive", onPress: logout },
    ]);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.scroll}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
        />
      }
    >
      {user ? (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Account
          </Text>
          <Text style={[styles.value, { color: colors.text }]}>
            {user.fullName}
          </Text>
          <Text style={[styles.valueSmall, { color: colors.textSecondary }]}>
            {user.email}
          </Text>
        </View>
      ) : null}

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.label, { color: colors.textSecondary }]}>
          Verification status
        </Text>
        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : error ? (
          <Text style={[styles.error, { color: colors.error }]}>{error}</Text>
        ) : status ? (
          <>
            <Text style={[styles.status, { color: colors.primary }]}>
              {STATUS_LABELS[status.status]}
            </Text>
            <Text style={[styles.updated, { color: colors.textSecondary }]}>
              Updated: {new Date(status.updatedAt).toLocaleString()}
            </Text>
          </>
        ) : null}
      </View>

      {status?.status === "NOT_STARTED" || status?.status === "REJECTED" ? (
        <Button
          title="Complete KYC"
          onPress={() => navigation.navigate("Onboarding")}
          colors={colors}
          style={styles.cta}
        />
      ) : status?.status === "IN_PROGRESS" ||
        status?.status === "MANUAL_REVIEW" ? (
        <Button
          title="View / Update KYC"
          onPress={() => navigation.navigate("Onboarding")}
          colors={colors}
          style={styles.cta}
        />
      ) : null}

      <TouchableOpacity style={styles.logoutWrap} onPress={handleLogout}>
        <MaterialIcons name="logout" size={20} color={colors.error} />
        <Text style={[styles.logout, { color: colors.error }]}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

export function HomeHeaderRight() {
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
  scroll: { padding: 24, paddingBottom: 48 },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  label: { fontSize: 12, marginBottom: 4, textTransform: "uppercase" },
  value: { fontSize: 18, fontWeight: "600" },
  valueSmall: { fontSize: 14, marginTop: 2 },
  status: { fontSize: 18, fontWeight: "600" },
  updated: { fontSize: 12, marginTop: 4 },
  loader: { marginVertical: 8 },
  error: { fontSize: 14 },
  cta: { marginTop: 8 },
  logoutWrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 32,
    gap: 8,
  },
  logout: { fontSize: 14 },
  themeBtn: { marginRight: 8, padding: 4 },
});
