import React, { useEffect } from "react";
import { Alert } from "react-native";
import { useAuth } from "../context/AuthContext";

/**
 * Shows an alert when the user was logged out due to expired session (refresh failed).
 */
export function SessionExpiredAlert() {
  const { sessionExpiredMessage, clearSessionExpiredMessage } = useAuth();

  useEffect(() => {
    if (!sessionExpiredMessage) return;
    Alert.alert("Session expired", sessionExpiredMessage, [
      { text: "OK", onPress: clearSessionExpiredMessage },
    ]);
  }, [sessionExpiredMessage, clearSessionExpiredMessage]);

  return null;
}
