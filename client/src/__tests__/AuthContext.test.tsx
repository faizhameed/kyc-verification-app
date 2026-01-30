import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { render, waitFor, act, fireEvent } from "@testing-library/react-native";
import { AuthProvider, useAuth } from "../context/AuthContext";
import * as SecureStore from "expo-secure-store";
import * as api from "../api/client";

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock("../api/client", () => ({
  login: jest.fn(),
  register: jest.fn(),
  getMe: jest.fn(),
  refresh: jest.fn(),
  setAccessToken: jest.fn(),
  setUnauthorizedHandler: jest.fn(),
}));

function TestConsumer() {
  const auth = useAuth();
  return (
    <View>
      <Text testID="user">
        {auth.user ? JSON.stringify(auth.user) : "null"}
      </Text>
      <Text testID="loading">{String(auth.isLoading)}</Text>
      <Text testID="sessionExpired">
        {auth.sessionExpiredMessage ?? "null"}
      </Text>
      <TouchableOpacity
        testID="login"
        onPress={() => auth.login("a@b.com", "pass")}
      >
        <Text>Login</Text>
      </TouchableOpacity>
      <TouchableOpacity
        testID="register"
        onPress={() => auth.register("a@b.com", "pass", "Alice")}
      >
        <Text>Register</Text>
      </TouchableOpacity>
      <TouchableOpacity testID="logout" onPress={() => auth.logout()}>
        <Text>Logout</Text>
      </TouchableOpacity>
      <TouchableOpacity
        testID="clearMessage"
        onPress={() => auth.clearSessionExpiredMessage()}
      >
        <Text>Clear message</Text>
      </TouchableOpacity>
      <TouchableOpacity testID="refreshUser" onPress={() => auth.refreshUser()}>
        <Text>Refresh user</Text>
      </TouchableOpacity>
    </View>
  );
}

function getTestUI() {
  const tree = render(
    <AuthProvider>
      <TestConsumer />
    </AuthProvider>,
  );
  const getState = () => ({
    user: tree.getByTestId("user").props.children,
    loading: tree.getByTestId("loading").props.children,
    sessionExpired: tree.getByTestId("sessionExpired").props.children,
  });
  const login = () =>
    act(async () => {
      fireEvent.press(tree.getByTestId("login"));
    });
  const register = () =>
    act(async () => {
      fireEvent.press(tree.getByTestId("register"));
    });
  const logout = () =>
    act(async () => {
      fireEvent.press(tree.getByTestId("logout"));
    });
  const clearMessage = () =>
    act(() => {
      fireEvent.press(tree.getByTestId("clearMessage"));
    });
  const refreshUser = () =>
    act(async () => {
      fireEvent.press(tree.getByTestId("refreshUser"));
    });
  return { tree, getState, login, register, logout, clearMessage, refreshUser };
}

describe("Auth and Session state", () => {
  const mockUser = { id: "USR-1", email: "a@b.com", fullName: "Alice" };
  const mockSession = {
    accessToken: "access_abc",
    refreshToken: "refresh_def",
    expiresAt: "2026-01-16T10:30:00.000Z",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);
  });

  it("exposes initial state when no stored session", async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);

    const { getState } = getTestUI();

    await waitFor(
      () => {
        expect(getState().loading).toBe("false");
        expect(getState().user).toBe("null");
        expect(getState().sessionExpired).toBe("null");
      },
      { timeout: 3000 },
    );
  }, 10000);

  it("login sets user and stores session", async () => {
    (api.login as jest.Mock).mockResolvedValue(mockSession);
    (api.getMe as jest.Mock).mockResolvedValue(mockUser);

    const { getState, login } = getTestUI();

    await waitFor(() => {
      expect(getState().loading).toBe("false");
    });

    await login();

    await waitFor(() => {
      expect(api.login).toHaveBeenCalledWith("a@b.com", "pass");
      expect(api.setAccessToken).toHaveBeenCalledWith("access_abc");
      expect(SecureStore.setItemAsync).toHaveBeenCalled();
    });
    expect(getState().user).toBe(JSON.stringify(mockUser));
  });

  it("register sets user and stores session", async () => {
    (api.register as jest.Mock).mockResolvedValue(mockSession);
    (api.getMe as jest.Mock).mockResolvedValue(mockUser);

    const { getState, register } = getTestUI();

    await waitFor(() => {
      expect(getState().loading).toBe("false");
    });

    await register();

    await waitFor(() => {
      expect(api.register).toHaveBeenCalledWith("a@b.com", "pass", "Alice");
      expect(api.setAccessToken).toHaveBeenCalledWith("access_abc");
      expect(SecureStore.setItemAsync).toHaveBeenCalled();
    });
    expect(getState().user).toBe(JSON.stringify(mockUser));
  });

  it("logout clears user and session", async () => {
    (api.login as jest.Mock).mockResolvedValue(mockSession);
    (api.getMe as jest.Mock).mockResolvedValue(mockUser);

    const { getState, login, logout } = getTestUI();

    await waitFor(() => {
      expect(getState().loading).toBe("false");
    });
    await login();
    await waitFor(() => {
      expect(getState().user).toBe(JSON.stringify(mockUser));
    });

    await logout();

    await waitFor(() => {
      expect(SecureStore.deleteItemAsync).toHaveBeenCalled();
      expect(api.setAccessToken).toHaveBeenCalledWith(null);
    });
    expect(getState().user).toBe("null");
  });

  it("initial load with valid stored session sets user", async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(
      JSON.stringify(mockSession),
    );
    (api.getMe as jest.Mock).mockResolvedValue(mockUser);

    const { getState } = getTestUI();

    await waitFor(() => {
      expect(getState().loading).toBe("false");
      expect(getState().user).toBe(JSON.stringify(mockUser));
    });
    expect(api.getMe).toHaveBeenCalled();
  });

  it("initial load: getMe fails then refresh succeeds sets user", async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(
      JSON.stringify(mockSession),
    );
    (api.getMe as jest.Mock)
      .mockRejectedValueOnce(new Error("401"))
      .mockResolvedValue(mockUser);
    (api.refresh as jest.Mock).mockResolvedValue(mockSession);

    const { getState } = getTestUI();

    await waitFor(() => {
      expect(getState().loading).toBe("false");
      expect(getState().user).toBe(JSON.stringify(mockUser));
    });
    expect(api.refresh).toHaveBeenCalledTimes(1);
    expect(api.getMe).toHaveBeenCalled();
  });

  it("initial load: getMe fails then refresh fails sets sessionExpiredMessage and clears user", async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(
      JSON.stringify(mockSession),
    );
    (api.getMe as jest.Mock).mockRejectedValue(new Error("401"));
    (api.refresh as jest.Mock).mockRejectedValue(
      new Error("Invalid refresh token"),
    );

    const { getState } = getTestUI();

    await waitFor(() => {
      expect(getState().loading).toBe("false");
      expect(getState().user).toBe("null");
      expect(getState().sessionExpired).toContain("session has expired");
    });
    expect(api.refresh).toHaveBeenCalledTimes(1);
    expect(SecureStore.deleteItemAsync).toHaveBeenCalled();
  });

  it("refreshUser: no session clears user", async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);

    const { getState, refreshUser } = getTestUI();

    await waitFor(() => {
      expect(getState().loading).toBe("false");
    });

    await refreshUser();

    expect(getState().user).toBe("null");
  });

  it("refreshUser: getMe fails then refresh fails sets sessionExpiredMessage and clears user", async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(
      JSON.stringify(mockSession),
    );
    (api.getMe as jest.Mock).mockRejectedValue(new Error("401"));
    (api.refresh as jest.Mock).mockRejectedValue(
      new Error("Invalid refresh token"),
    );

    const { getState, refreshUser } = getTestUI();

    await waitFor(() => {
      expect(getState().loading).toBe("false");
    });

    await refreshUser();

    await waitFor(() => {
      expect(getState().user).toBe("null");
      expect(getState().sessionExpired).toContain("session has expired");
    });
    expect(api.refresh).toHaveBeenCalled();
  });

  it("clearSessionExpiredMessage clears sessionExpiredMessage", async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(
      JSON.stringify(mockSession),
    );
    (api.getMe as jest.Mock).mockRejectedValue(new Error("401"));
    (api.refresh as jest.Mock).mockRejectedValue(
      new Error("Invalid refresh token"),
    );

    const { getState, clearMessage } = getTestUI();

    await waitFor(() => {
      expect(getState().sessionExpired).toContain("session has expired");
    });

    clearMessage();

    expect(getState().sessionExpired).toBe("null");
  });

  it("registers unauthenticated handler on mount and clears on unmount", async () => {
    const { tree } = getTestUI();

    await waitFor(() => {
      expect(api.setUnauthorizedHandler).toHaveBeenCalledWith(
        expect.any(Function),
      );
    });

    tree.unmount();

    expect(api.setUnauthorizedHandler).toHaveBeenLastCalledWith(null);
  });
});
