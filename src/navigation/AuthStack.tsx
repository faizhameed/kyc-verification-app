import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { AuthStackParamList } from "./types";
import LoginScreen, { LoginHeaderRight } from "../screens/LoginScreen";
import RegisterScreen, { RegisterHeaderRight } from "../screens/RegisterScreen";

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthStack() {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: true, contentStyle: { flex: 1 } }}
    >
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ title: "Login", headerRight: () => <LoginHeaderRight /> }}
      />
      <Stack.Screen
        name="Register"
        component={RegisterScreen}
        options={{
          title: "Register",
          headerRight: () => <RegisterHeaderRight />,
        }}
      />
    </Stack.Navigator>
  );
}
