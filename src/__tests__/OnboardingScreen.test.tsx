import React from "react";
import { Alert } from "react-native";
import {
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react-native";
import OnboardingScreen from "../screens/OnboardingScreen";
import * as api from "../api/client";

jest.mock("../context/ThemeContext", () => ({
  useTheme: () => ({ colors: require("../theme/colors").lightColors }),
}));

jest.mock("../api/client", () => {
  const actual = jest.requireActual("../api/client");
  return { ...actual, submitOnboarding: jest.fn() };
});

const mockGoBack = jest.fn();
const mockNavigation = { goBack: mockGoBack };

const defaultProps = {
  navigation: mockNavigation,
  route: {} as any,
};

describe("KYC submission form", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders all form sections and fields", () => {
    render(<OnboardingScreen {...defaultProps} />);

    expect(screen.getByText("Profile")).toBeOnTheScreen();
    expect(screen.getByText("Document")).toBeOnTheScreen();
    expect(screen.getByText("Address")).toBeOnTheScreen();
    expect(screen.getByPlaceholderText("Jane Doe")).toBeOnTheScreen();
    expect(screen.getByPlaceholderText("1990-05-15")).toBeOnTheScreen();
    expect(screen.getAllByPlaceholderText("US").length).toBeGreaterThanOrEqual(
      2,
    );
    expect(screen.getByPlaceholderText("PASSPORT")).toBeOnTheScreen();
    expect(screen.getByPlaceholderText("P12345678")).toBeOnTheScreen();
    expect(screen.getByPlaceholderText("123 Main St")).toBeOnTheScreen();
    expect(screen.getByPlaceholderText("Springfield")).toBeOnTheScreen();
    expect(
      screen.getByText("I accept the terms and conditions"),
    ).toBeOnTheScreen();
    expect(screen.getByTestId("submit-kyc")).toBeOnTheScreen();
  });

  it("builds and submits correct draft when all fields and terms are filled", async () => {
    (api.submitOnboarding as jest.Mock).mockResolvedValue(undefined);
    const alertSpy = jest.spyOn(Alert, "alert");

    render(<OnboardingScreen {...defaultProps} />);

    fireEvent.changeText(screen.getByPlaceholderText("Jane Doe"), "Jane Doe");
    fireEvent.changeText(
      screen.getByPlaceholderText("1990-05-15"),
      "1990-05-15",
    );
    const usInputs = screen.getAllByPlaceholderText("US");
    fireEvent.changeText(usInputs[0], "US");
    fireEvent.changeText(usInputs[1], "US");
    fireEvent.changeText(screen.getByPlaceholderText("P12345678"), "P12345678");
    fireEvent.changeText(
      screen.getByPlaceholderText("123 Main St"),
      "123 Main St",
    );
    fireEvent.changeText(
      screen.getByPlaceholderText("Springfield"),
      "Springfield",
    );
    fireEvent.press(screen.getByTestId("terms-checkbox"));

    fireEvent.press(screen.getByTestId("submit-kyc"));

    await waitFor(() => {
      expect(api.submitOnboarding).toHaveBeenCalledTimes(1);
    });

    expect(api.submitOnboarding).toHaveBeenCalledWith({
      profile: {
        fullName: "Jane Doe",
        dateOfBirth: "1990-05-15",
        nationality: "US",
      },
      document: {
        documentType: "PASSPORT",
        documentNumber: "P12345678",
      },
      address: {
        addressLine1: "123 Main St",
        city: "Springfield",
        country: "US",
      },
      consents: { termsAccepted: true },
    });

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        "Success",
        "KYC submitted successfully.",
        expect.any(Array),
      );
    });

    const okButton = alertSpy.mock.calls[0][2]?.[0];
    expect(okButton?.text).toBe("OK");
    okButton?.onPress?.();
    expect(mockGoBack).toHaveBeenCalled();
  });

  it("shows validation alert and sets field errors when submit returns ApiError with fieldErrors", async () => {
    (api.submitOnboarding as jest.Mock).mockRejectedValue(
      new api.ApiError(400, "VALIDATION_ERROR", "Invalid input", {
        fieldErrors: {
          "draft.profile.fullName": "Required",
          "draft.consents.termsAccepted": "Must be true",
        },
      }),
    );
    const alertSpy = jest.spyOn(Alert, "alert");

    render(<OnboardingScreen {...defaultProps} />);

    fireEvent.press(screen.getByTestId("submit-kyc"));

    await waitFor(() => {
      expect(api.submitOnboarding).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        "Validation error",
        "Invalid input",
      );
    });
  });

  it("shows generic error alert when submit fails with non-ApiError", async () => {
    (api.submitOnboarding as jest.Mock).mockRejectedValue(
      new Error("Network error"),
    );
    const alertSpy = jest.spyOn(Alert, "alert");

    render(<OnboardingScreen {...defaultProps} />);

    fireEvent.press(screen.getByTestId("submit-kyc"));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith("Error", "Network error");
    });
  });

  it("trims whitespace from text fields in draft", async () => {
    (api.submitOnboarding as jest.Mock).mockResolvedValue(undefined);

    render(<OnboardingScreen {...defaultProps} />);

    fireEvent.changeText(
      screen.getByPlaceholderText("Jane Doe"),
      "  Jane Doe  ",
    );
    fireEvent.changeText(
      screen.getByPlaceholderText("1990-05-15"),
      "1990-05-15",
    );
    const usInputs = screen.getAllByPlaceholderText("US");
    fireEvent.changeText(usInputs[0], "US");
    fireEvent.changeText(usInputs[1], "US");
    fireEvent.changeText(screen.getByPlaceholderText("P12345678"), "P12345678");
    fireEvent.changeText(
      screen.getByPlaceholderText("123 Main St"),
      "123 Main St",
    );
    fireEvent.changeText(
      screen.getByPlaceholderText("Springfield"),
      "Springfield",
    );
    fireEvent.press(screen.getByTestId("terms-checkbox"));

    fireEvent.press(screen.getByTestId("submit-kyc"));

    await waitFor(() => {
      expect(api.submitOnboarding).toHaveBeenCalledWith(
        expect.objectContaining({
          profile: expect.objectContaining({ fullName: "Jane Doe" }),
        }),
      );
    });
  });
});
