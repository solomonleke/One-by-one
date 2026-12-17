import { Button as ButtonBox } from "@chakra-ui/button";
import React from "react";
import { useNavigate } from "react-router-dom";

export default function Button({
  children,
  onClick = () => {},
  isLoading = false,
  link = false,
  isSubmit = false,
  size = "md",
  disabled = false,
  full = false,
  background = "#39996B",
  color = "#FFFFFF",
  hColor,
  border = "1px solid rgba(2, 122, 72, 0.16)",
  w = "100%",
  leftIcon,
  rightIcon,
  href,
  mt,
  mb,
  px = "24px",
  loadingText = "Please wait...",
  py = "10px",
  ...rest
}) {
  const history = useNavigate();
  const isDefaultGreen =
    background === "greenn.greenn400" ||
    background === "#39996B" ||
    background === "#34996B";
  const isTransparent = background === "transparent" || background === "none";
  const hoverTextColor = hColor && hColor !== "black"
    ? hColor
    : isTransparent
    ? "#FFFFFF"
    : color;
  const hoverBg = isDefaultGreen ? "#027A48" : isTransparent ? "#39996B" : background;
  const activeBg = isDefaultGreen ? "#14532D" : isTransparent ? "#027A48" : background;

  return (
    <ButtonBox
      fontFamily="'Inter', sans-serif"
      fontSize={size === "xs" ? "12px" : size === "sm" ? "13px" : "14px"}
      fontWeight="600"
      letterSpacing="-0.01em"
      color={color}
      bg={background}
      border={border}
      rounded="10px"
      minH={size === "xs" ? "30px" : size === "sm" ? "36px" : "42px"}
      boxShadow={
        isTransparent
          ? "none"
          : "0 1px 2px rgba(16, 24, 40, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.14)"
      }
      transition="all 160ms cubic-bezier(0.22, 1, 0.36, 1)"
      _hover={{
        bg: hoverBg,
        borderColor: isTransparent ? "#39996B" : undefined,
        color: hoverTextColor,
        transform: "translateY(-1px)",
        boxShadow:
          isDefaultGreen || isTransparent
            ? "0 6px 16px rgba(57, 153, 107, 0.24)"
            : "0 4px 12px rgba(16, 24, 40, 0.10)",
      }}
      _active={{
        bg: activeBg,
        borderColor: isTransparent ? "#027A48" : undefined,
        color: hoverTextColor,
        transform: "translateY(0) scale(0.985)",
        boxShadow: "0 1px 2px rgba(16, 24, 40, 0.08)",
      }}
      _focus={{
        boxShadow: "none",
        outline: "none",
      }}
      _focusVisible={{
        boxShadow: "none",
        outline: "none",
      }}
      _disabled={{
        opacity: 0.55,
        cursor: "not-allowed",
        transform: "none",
        boxShadow: "none",
      }}
      size={size}
      as={href ? "a" : "button"}
      href={href || undefined}
      onClick={() => {
        if (link) {
          history(link);
        } else {
          onClick();
        }
      }}
      isLoading={isLoading}
      loadingText={loadingText}
      type={href ? undefined : isSubmit ? "submit" : "button"}
      isDisabled={isLoading || disabled}
      w={full ? "100%" : w}
      px={px}
      py={py}
      leftIcon={leftIcon}
      rightIcon={rightIcon}
      mt={mt}
      mb={mb}
      {...rest}
    >
      {children}
    </ButtonBox>
  );
}
