import React from "react";
import { Box, Flex, HStack, Text } from "@chakra-ui/react";
import { FiSun, FiMoon, FiMonitor } from "react-icons/fi";
import { useLocation } from "react-router-dom";
import { useThemeMode } from "../Utils/ThemeModeContext";

const AUTH_ROUTE_PREFIXES = [
  "/sign-in",
  "/sign-up",
  "/email-verification",
  "/role-selection",
  "/school-admin-signup",
  "/scholarship-admin-signup",
  "/sponsor",
  "/fund-admin-signup",
  "/profile-setup-complete",
  "/forgot-password",
  "/forgotten-password-email",
  "/reset-password",
  "/verify-2fa",
];

export function ThemeSwitcher({ showLabelsOn = "lg" }) {
  const { preference, isDark, setPreference } = useThemeMode();

  return (
    <HStack
      spacing={0.5}
      p="3px"
      rounded="full"
      bg={isDark ? "#1E293B" : "#F1F5F9"}
      border="1px solid"
      borderColor={isDark ? "#334155" : "#E2E8F0"}
      boxShadow={isDark ? "0 4px 14px rgba(0, 0, 0, 0.35)" : "0 2px 8px rgba(16, 24, 40, 0.06)"}
      role="group"
      aria-label="Theme mode switcher"
    >
      {[
        { id: "light", label: "Light", icon: FiSun },
        { id: "dark", label: "Dark", icon: FiMoon },
        { id: "system", label: "System", icon: FiMonitor },
      ].map((mode) => {
        const IconComp = mode.icon;
        const isSelected = preference === mode.id;
        return (
          <Flex
            key={mode.id}
            as="button"
            type="button"
            onClick={() => setPreference(mode.id)}
            align="center"
            gap={1.5}
            px={{ base: 2, [showLabelsOn]: 3 }}
            py={1.5}
            rounded="full"
            fontSize="12px"
            fontWeight={isSelected ? "600" : "500"}
            bg={isSelected ? "#39996B" : "transparent"}
            color={
              isSelected
                ? "#FFFFFF"
                : isDark
                ? "#94A3B8"
                : "#475569"
            }
            boxShadow={isSelected ? "0 2px 6px rgba(57, 153, 107, 0.28)" : "none"}
            _hover={{
              color: isSelected
                ? "#FFFFFF"
                : isDark
                ? "#F1F5F9"
                : "#101828",
            }}
            transition="all 150ms ease"
            aria-pressed={isSelected}
            title={`${mode.label} theme`}
          >
            <IconComp size={13} />
            <Text display={{ base: "none", [showLabelsOn]: "inline" }}>
              {mode.label}
            </Text>
          </Flex>
        );
      })}
    </HStack>
  );
}

export function AuthThemeSwitcher() {
  const { pathname } = useLocation();
  const isAuthPage = AUTH_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  // Avoid showing on /sponsor-admin/* dashboard routes (NavBar already has ThemeSwitcher)
  if (!isAuthPage || pathname.startsWith("/sponsor-admin")) {
    return null;
  }

  return (
    <Box position="fixed" top="16px" right="20px" zIndex="1200">
      <ThemeSwitcher showLabelsOn="sm" />
    </Box>
  );
}

