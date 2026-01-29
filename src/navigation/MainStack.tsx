import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { MainStackParamList } from "./types";
import HomeScreen, { HomeHeaderRight } from "../screens/HomeScreen";
import OnboardingScreen from "../screens/OnboardingScreen";

const Stack = createNativeStackNavigator<MainStackParamList>();

export function MainStack() {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: true, contentStyle: { flex: 1 } }}
    >
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: "KYC", headerRight: () => <HomeHeaderRight /> }}
      />
      <Stack.Screen
        name="Onboarding"
        component={OnboardingScreen}
        options={{ title: "Complete KYC" }}
      />
    </Stack.Navigator>
  );
}
