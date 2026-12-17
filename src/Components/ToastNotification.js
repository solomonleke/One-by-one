import React, { useEffect, useRef, useState, useCallback } from "react";
import { Box, Flex, Text, Icon, CloseButton } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import {
  FiCheckCircle,
  FiAlertCircle,
  FiAlertTriangle,
  FiInfo,
} from "react-icons/fi";

/* ------------------------------------------------------------------ */
/* Global toast store                                                  */
/* ------------------------------------------------------------------ */

const DEFAULT_DURATION = 5000;
const MAX_VISIBLE = 4;

let toastQueue = [];
const listeners = new Set();
let lastPush = { key: "", at: 0 };

const emit = () => listeners.forEach((fn) => fn(toastQueue));

const STATUS_CONFIG = {
  success: {
    title: "Success",
    icon: FiCheckCircle,
    accent: "#39996B",
    iconBg: "#ECFDF3",
  },
  error: {
    title: "Something went wrong",
    icon: FiAlertCircle,
    accent: "#D92D20",
    iconBg: "#FEF3F2",
  },
  warning: {
    title: "Attention",
    icon: FiAlertTriangle,
    accent: "#F79009",
    iconBg: "#FFFAEB",
  },
  info: {
    title: "Information",
    icon: FiInfo,
    accent: "#0369A1",
    iconBg: "#F0F9FF",
  },
};

const normalizeStatus = (status) => {
  const s = String(status || "").toLowerCase();
  if (s === "success") return "success";
  if (s === "warning") return "warning";
  if (s === "info") return "info";
  return "error";
};

/**
 * Cleans raw backend messages, e.g.
 * "NotAcceptableException: Name already exists, kindly update with another name"
 * -> "Name already exists, kindly update with another name"
 */
export const cleanToastMessage = (message) => {
  if (message === null || message === undefined) return "";
  let text = Array.isArray(message) ? message.join(", ") : String(message);
  text = text.replace(/^\s*[A-Za-z]*Exception:\s*/, "").replace(/^Error:\s*/, "").trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
};

export const pushToast = ({ title, message, status = "info", duration = DEFAULT_DURATION } = {}) => {
  const cleaned = cleanToastMessage(message);
  if (!cleaned && !title) return null;

  const normalized = normalizeStatus(status);
  const key = `${normalized}|${cleaned}`;
  const now = Date.now();

  // De-duplicate identical toasts fired at the same moment (e.g. page + modal both render ShowToast)
  if (lastPush.key === key && now - lastPush.at < 1200) return null;
  lastPush = { key, at: now };

  const id = `toast_${now}_${Math.random().toString(36).slice(2, 7)}`;
  toastQueue = [
    ...toastQueue,
    {
      id,
      status: normalized,
      title: title || STATUS_CONFIG[normalized].title,
      message: cleaned,
      duration: Number(duration) > 0 ? Number(duration) : DEFAULT_DURATION,
    },
  ].slice(-MAX_VISIBLE);
  emit();
  return id;
};

export const dismissToast = (id) => {
  toastQueue = toastQueue.filter((t) => t.id !== id);
  emit();
};

export const notify = {
  success: (message, opts = {}) => pushToast({ ...opts, message, status: "success" }),
  error: (message, opts = {}) => pushToast({ ...opts, message, status: "error" }),
  warning: (message, opts = {}) => pushToast({ ...opts, message, status: "warning" }),
  info: (message, opts = {}) => pushToast({ ...opts, message, status: "info" }),
};

/* ------------------------------------------------------------------ */
/* Animations                                                          */
/* ------------------------------------------------------------------ */

const slideIn = keyframes`
  from { opacity: 0; transform: translateX(24px) scale(0.98); }
  to   { opacity: 1; transform: translateX(0) scale(1); }
`;

const shrink = keyframes`
  from { transform: scaleX(1); }
  to   { transform: scaleX(0); }
`;

/* ------------------------------------------------------------------ */
/* Single toast card                                                   */
/* ------------------------------------------------------------------ */

function ToastItem({ toast }) {
  const cfg = STATUS_CONFIG[toast.status];
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(toast.duration);
  const startRef = useRef(Date.now());
  const timerRef = useRef(null);

  const startTimer = useCallback(() => {
    clearTimeout(timerRef.current);
    startRef.current = Date.now();
    timerRef.current = setTimeout(() => dismissToast(toast.id), Math.max(0, remainingRef.current));
  }, [toast.id]);

  useEffect(() => {
    startTimer();
    return () => clearTimeout(timerRef.current);
  }, [startTimer]);

  const handleMouseEnter = () => {
    clearTimeout(timerRef.current);
    remainingRef.current -= Date.now() - startRef.current;
    setPaused(true);
  };

  const handleMouseLeave = () => {
    setPaused(false);
    startTimer();
  };

  return (
    <Box
      role={toast.status === "error" ? "alert" : "status"}
      aria-live={toast.status === "error" ? "assertive" : "polite"}
      pointerEvents="auto"
      position="relative"
      overflow="hidden"
      bg="var(--ob-bg-card, #FFFFFF)"
      border="1px solid"
      borderColor="var(--ob-border-light, #EAECF0)"
      borderLeft={`4px solid ${cfg.accent}`}
      rounded="12px"
      boxShadow="0 12px 32px -8px rgba(16, 24, 40, 0.18), 0 4px 10px -4px rgba(16, 24, 40, 0.08)"
      w="100%"
      animation={`${slideIn} 0.28s cubic-bezier(0.21, 1.02, 0.73, 1) forwards`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      fontFamily="'Inter', sans-serif"
    >
      <Flex align="flex-start" gap={3} px={4} pt={3.5} pb={4}>
        <Flex
          w="34px"
          h="34px"
          rounded="full"
          bg={cfg.iconBg}
          color={cfg.accent}
          align="center"
          justify="center"
          flexShrink={0}
        >
          <Icon as={cfg.icon} boxSize={4.5} />
        </Flex>

        <Box flex="1" minW={0} pt="1px">
          <Text fontSize="14px" fontWeight="600" color="var(--ob-text-primary, #101828)" lineHeight="20px">
            {toast.title}
          </Text>
          {toast.message && (
            <Text fontSize="13px" color="var(--ob-text-secondary, #475467)" lineHeight="19px" mt={0.5} wordBreak="break-word">
              {toast.message}
            </Text>
          )}
          {paused && (
            <Text fontSize="11px" color="#98A2B3" mt={1}>
              Paused — move away to resume
            </Text>
          )}
        </Box>

        <CloseButton
          size="sm"
          color="#98A2B3"
          _hover={{ color: "#344054", bg: "#F2F4F7" }}
          onClick={() => dismissToast(toast.id)}
          aria-label="Dismiss notification"
          flexShrink={0}
        />
      </Flex>

      {/* Countdown progress bar (pauses on hover) */}
      <Box position="absolute" left={0} right={0} bottom={0} h="3px" bg="#F2F4F7">
        <Box
          h="100%"
          bg={cfg.accent}
          transformOrigin="left"
          animation={`${shrink} ${toast.duration}ms linear forwards`}
          sx={{ animationPlayState: paused ? "paused" : "running" }}
        />
      </Box>
    </Box>
  );
}

/* ------------------------------------------------------------------ */
/* Host — mount once at the app root                                   */
/* ------------------------------------------------------------------ */

export function ToastHost() {
  const [items, setItems] = useState(toastQueue);

  useEffect(() => {
    listeners.add(setItems);
    return () => listeners.delete(setItems);
  }, []);

  if (items.length === 0) return null;

  return (
    <Flex
      position="fixed"
      top={{ base: 3, md: 5 }}
      right={{ base: 3, md: 5 }}
      left={{ base: 3, md: "auto" }}
      w={{ base: "auto", md: "390px" }}
      direction="column"
      gap={3}
      zIndex={3000}
      pointerEvents="none"
    >
      {items.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </Flex>
  );
}

/* ------------------------------------------------------------------ */
/* Backwards-compatible <ShowToast /> API                              */
/* ------------------------------------------------------------------ */

function ShowToastBridge({ status, message, show = true, duration, title }) {
  useEffect(() => {
    if (show && message) {
      pushToast({ status, message, duration, title });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, message, status]);

  return null;
}

/**
 * Usage stays the same everywhere:
 *   <ShowToast message="..." status="success" show={true} />
 * Also supports imperative calls: ShowToast("Title", "Message", "error")
 */
export default function ShowToast(props, ...rest) {
  if (typeof props === "string") {
    pushToast({ title: props, message: rest[0], status: rest[1] });
    return null;
  }
  return <ShowToastBridge {...(props || {})} />;
}
