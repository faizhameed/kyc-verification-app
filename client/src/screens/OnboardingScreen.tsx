import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TouchableOpacity,
} from "react-native";
import { useTheme } from "../context/ThemeContext";
import { Input } from "../components/Input";
import { Button } from "../components/Button";
import * as api from "../api/client";
import type { OnboardingDraft } from "../api/types";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { MainStackParamList } from "../navigation/types";

type OnboardingScreenProps = NativeStackScreenProps<
  MainStackParamList,
  "Onboarding"
>;

function generateUUID(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function OnboardingScreen({
  navigation,
}: OnboardingScreenProps) {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [idempotencyKey, setIdempotencyKey] = useState<string>("");

  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [nationality, setNationality] = useState("");
  const [documentType, setDocumentType] = useState("PASSPORT");
  const [documentNumber, setDocumentNumber] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const prefilledRef = useRef(false);

  useEffect(() => {
    setIdempotencyKey(generateUUID());
  }, []);

  useEffect(() => {
    if (prefilledRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const draft = await api.getOnboarding();
        if (cancelled || !draft) return;
        prefilledRef.current = true;
        setFullName(draft.profile.fullName ?? "");
        setDateOfBirth(draft.profile.dateOfBirth ?? "");
        setNationality(draft.profile.nationality ?? "");
        setDocumentType(draft.document.documentType ?? "PASSPORT");
        setDocumentNumber(draft.document.documentNumber ?? "");
        setAddressLine1(draft.address.addressLine1 ?? "");
        setCity(draft.address.city ?? "");
        setCountry(draft.address.country ?? "");
        setTermsAccepted(draft.consents.termsAccepted === true);
      } catch {
        // ignore; form stays empty
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async () => {
    setFieldErrors({});
    setLoading(true);
    const draft: OnboardingDraft = {
      profile: {
        fullName: fullName.trim(),
        dateOfBirth: dateOfBirth.trim(),
        nationality: nationality.trim(),
      },
      document: {
        documentType: documentType.trim(),
        documentNumber: documentNumber.trim(),
      },
      address: {
        addressLine1: addressLine1.trim(),
        city: city.trim(),
        country: country.trim(),
      },
      consents: { termsAccepted },
    };
    try {
      await api.submitOnboarding(draft, idempotencyKey);
      setIdempotencyKey(generateUUID());
      Alert.alert("Success", "KYC submitted successfully.", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      if (e instanceof api.ApiError) {
        if (e.code === "CONFLICT") {
          Alert.alert(
            "Already processing",
            "Your submission is being processed. Please wait.",
          );
        } else if (e.fieldErrors) {
          setFieldErrors(e.fieldErrors);
          if (e.message) Alert.alert("Validation error", e.message);
        } else {
          Alert.alert("Error", e.message || "Submit failed");
        }
      } else {
        Alert.alert("Error", e instanceof Error ? e.message : "Submit failed");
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
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Profile
        </Text>
        <Input
          label="Full name"
          value={fullName}
          onChangeText={setFullName}
          placeholder="Jane Doe"
          error={fieldErrors["draft.profile.fullName"]}
          colors={colors}
        />
        <Input
          label="Date of birth (YYYY-MM-DD)"
          value={dateOfBirth}
          onChangeText={setDateOfBirth}
          placeholder="1990-05-15"
          error={fieldErrors["draft.profile.dateOfBirth"]}
          colors={colors}
        />
        <Input
          label="Nationality"
          value={nationality}
          onChangeText={setNationality}
          placeholder="US"
          error={fieldErrors["draft.profile.nationality"]}
          colors={colors}
        />

        <Text
          style={[styles.sectionTitle, { color: colors.text, marginTop: 8 }]}
        >
          Document
        </Text>
        <Input
          label="Document type"
          value={documentType}
          onChangeText={setDocumentType}
          placeholder="PASSPORT"
          error={fieldErrors["draft.document.documentType"]}
          colors={colors}
        />
        <Input
          label="Document number"
          value={documentNumber}
          onChangeText={setDocumentNumber}
          placeholder="P12345678"
          error={fieldErrors["draft.document.documentNumber"]}
          colors={colors}
        />

        <Text
          style={[styles.sectionTitle, { color: colors.text, marginTop: 8 }]}
        >
          Address
        </Text>
        <Input
          label="Address line 1"
          value={addressLine1}
          onChangeText={setAddressLine1}
          placeholder="123 Main St"
          error={fieldErrors["draft.address.addressLine1"]}
          colors={colors}
        />
        <Input
          label="City"
          value={city}
          onChangeText={setCity}
          placeholder="Springfield"
          error={fieldErrors["draft.address.city"]}
          colors={colors}
        />
        <Input
          label="Country"
          value={country}
          onChangeText={setCountry}
          placeholder="US"
          error={fieldErrors["draft.address.country"]}
          colors={colors}
        />

        <View style={[styles.consentRow, { borderColor: colors.border }]}>
          <TouchableOpacity
            testID="terms-checkbox"
            style={[
              styles.checkbox,
              termsAccepted && { backgroundColor: colors.primary },
            ]}
            onPress={() => setTermsAccepted(!termsAccepted)}
          >
            {termsAccepted ? (
              <Text style={[styles.check, { color: colors.primaryText }]}>
                ✓
              </Text>
            ) : null}
          </TouchableOpacity>
          <Text style={[styles.consentText, { color: colors.text }]}>
            I accept the terms and conditions
          </Text>
        </View>
        {fieldErrors["draft.consents.termsAccepted"] ? (
          <Text style={[styles.consentError, { color: colors.error }]}>
            {fieldErrors["draft.consents.termsAccepted"]}
          </Text>
        ) : null}

        <Button
          testID="submit-kyc"
          title="Submit KYC"
          onPress={handleSubmit}
          colors={colors}
          loading={loading}
          style={styles.submit}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 24, paddingBottom: 48 },
  sectionTitle: { fontSize: 16, fontWeight: "600", marginBottom: 12 },
  consentRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: "#888",
    marginRight: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  check: { fontSize: 14, fontWeight: "bold" },
  consentText: { flex: 1, fontSize: 14 },
  consentError: { fontSize: 12, marginBottom: 8 },
  submit: { marginTop: 24 },
});
