import React from "react";
import { Box, Center, Flex, Image, Text, VStack } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import favicon from "../Asset/favicon.svg";

const fadeIn = keyframes`
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
`;

const cardPop = keyframes`
  from {
    opacity: 0;
    transform: scale(0.96) translateY(6px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
`;

const spinClockwise = keyframes`
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
`;

const spinCounter = keyframes`
  0% {
    transform: rotate(360deg);
  }
  100% {
    transform: rotate(0deg);
  }
`;

const shimmerSlide = keyframes`
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(220%);
  }
`;

const Preloader = ({ message = "Loading..." }) => {
  return (
    <Box
      position="fixed"
      inset="0"
      w="100vw"
      h="100vh"
      bg="rgba(16, 24, 40, 0.28)"
      backdropFilter="blur(6px)"
      zIndex="9999"
      role="status"
      aria-live="polite"
      aria-busy="true"
      animation={`${fadeIn} 180ms ease-out forwards`}
    >
      <Center h="100%" w="100%" px={4}>
        <Box
          bg="var(--ob-bg-card, #FFFFFF)"
          border="1px solid"
          borderColor="var(--ob-border-light, #E5E7EB)"
          rounded="20px"
          boxShadow="0 20px 50px rgba(16, 24, 40, 0.14)"
          px={8}
          pt={7}
          pb={6}
          w="full"
          maxW="300px"
          position="relative"
          overflow="hidden"
          fontFamily="'Inter', sans-serif"
          animation={`${cardPop} 220ms cubic-bezier(0.22, 1, 0.36, 1) forwards`}
        >
          <VStack spacing={4}>
            {/* Dual-ring orbital brand spinner */}
            <Box position="relative" w="68px" h="68px">
              <Box
                position="absolute"
                inset="0"
                rounded="full"
                border="3px solid #ECFDF3"
                borderTopColor="#39996B"
                borderRightColor="#027A48"
                animation={`${spinClockwise} 0.95s cubic-bezier(0.55, 0.15, 0.45, 0.85) infinite`}
              />
              <Box
                position="absolute"
                inset="8px"
                rounded="full"
                border="2.5px solid transparent"
                borderBottomColor="#6CE9A6"
                borderLeftColor="#39996B"
                animation={`${spinCounter} 1.4s linear infinite`}
              />
              <Flex
                position="absolute"
                inset="15px"
                rounded="full"
                bg="#ECFDF3"
                border="1px solid #D1FADF"
                align="center"
                justify="center"
              >
                <Image
                  src={favicon}
                  alt="OneByOne"
                  w="20px"
                  h="20px"
                  objectFit="contain"
                />
              </Flex>
            </Box>

            <VStack spacing={1} textAlign="center">
              <Text
                fontSize="15px"
                fontWeight="600"
                color="var(--ob-text-primary, #101828)"
                letterSpacing="-0.01em"
              >
                {message}
              </Text>
              <Text fontSize="12px" fontWeight="500" color="var(--ob-text-muted, #667085)">
                Please wait a moment
              </Text>
            </VStack>
          </VStack>

          {/* Subtle bottom indeterminate progress bar */}
          <Box
            position="absolute"
            bottom="0"
            left="0"
            right="0"
            h="3px"
            bg="#ECFDF3"
            overflow="hidden"
          >
            <Box
              w="45%"
              h="100%"
              bgGradient="linear(to-r, #6CE9A6, #39996B, #027A48)"
              rounded="full"
              animation={`${shimmerSlide} 1.35s ease-in-out infinite`}
            />
          </Box>
        </Box>
      </Center>
    </Box>
  );
};

export default Preloader;
