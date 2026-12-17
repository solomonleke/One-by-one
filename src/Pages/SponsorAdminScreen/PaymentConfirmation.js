import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import MainLayout from "../../DashboardLayout";
import {
  Box,
  Text,
  VStack,
  HStack,
  Icon,
  Divider,
  Heading,
  Badge,
  Spinner,
  Button as ChakraButton,
} from "@chakra-ui/react";
import { IoCheckmarkCircle, IoAlertCircle } from "react-icons/io5";
import { VerifySponsorPaymentApi } from "../../Utils/ApiCall";
import {
  SPONSOR_COLORS,
  fetchPlatformSplitConfig,
  calculateFundSplit,
  formatNaira,
  formatDateTime,
  recordSponsorActivity,
} from "../../Utils/sponsorPortalService";

export default function PaymentConfirmation() {
  const location = useLocation();
  const navigate = useNavigate();

  const queryParams = new URLSearchParams(location.search);
  const reference = queryParams.get("reference") || queryParams.get("trxref") || "N/A";

  const [verifying, setVerifying] = useState(true);
  const [verificationData, setVerificationData] = useState(null);
  const [verificationNote, setVerificationNote] = useState("");
  const [splitConfig, setSplitConfig] = useState({ feePercent: 5, schoolPercent: 95 });

  useEffect(() => {
    let active = true;
    const verify = async () => {
      try {
        const cfg = await fetchPlatformSplitConfig();
        if (active) setSplitConfig(cfg);

        if (reference && reference !== "N/A") {
          const res = await VerifySponsorPaymentApi(reference);
          const data = res?.data || res;
          if (active) {
            setVerificationData(data);
            recordSponsorActivity({
              title: `Payment verified (${reference})`,
              tag: "Payment Confirmed",
              type: "payment",
            });
          }
        }
      } catch {
        if (active) {
          setVerificationNote(
            "Payment reference received. Email confirmation and settlement details sync once Paystack webhook completes."
          );
        }
      } finally {
        if (active) setVerifying(false);
      }
    };

    verify();
    return () => {
      active = false;
    };
  }, [reference]);

  const paidAmount = Number(verificationData?.amount ?? verificationData?.total_amount ?? 0) || 0;
  const split = calculateFundSplit(paidAmount, splitConfig.feePercent);
  const schoolAmount = Number(verificationData?.school_amount ?? split.schoolShare) || 0;
  const oneByOneAmount = Number(verificationData?.platform_fee_amount ?? split.oneByOneShare) || 0;
  const statusLabel = verificationData?.status || "Successful";

  return (
    <MainLayout>
      <Box
        maxW="lg"
        mx="auto"
        mt={{ base: 4, md: 8 }}
        bg="var(--ob-bg-card, #FFFFFF)"
        border="1px solid"
        borderColor={SPONSOR_COLORS.border}
        borderRadius="16px"
        boxShadow="sm"
        p={{ base: 5, md: 8 }}
        textAlign="center"
      >
        {verifying ? (
          <VStack spacing={4} py={8}>
            <Spinner size="lg" color={SPONSOR_COLORS.primary} />
            <Text fontSize="14px" color={SPONSOR_COLORS.textMuted}>
              Verifying payment and allocation breakdown...
            </Text>
          </VStack>
        ) : (
          <VStack spacing={5}>
            <Icon
              as={statusLabel.toLowerCase().includes("fail") ? IoAlertCircle : IoCheckmarkCircle}
              w={16}
              h={16}
              color={
                statusLabel.toLowerCase().includes("fail")
                  ? SPONSOR_COLORS.dangerText
                  : SPONSOR_COLORS.primary
              }
            />

            <VStack spacing={1.5}>
              <Heading size="md" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                Payment Successful
              </Heading>
              <Text color={SPONSOR_COLORS.textMuted} fontSize="13px">
                Your scholarship payment has been processed. A confirmation email and receipt are triggered for your account.
              </Text>
            </VStack>

            {verificationNote && (
              <Box
                w="full"
                bg={SPONSOR_COLORS.primaryLight}
                border="1px solid"
                borderColor={SPONSOR_COLORS.primaryBorder}
                rounded="10px"
                p={3}
                fontSize="12px"
                color={SPONSOR_COLORS.primaryDark}
              >
                {verificationNote}
              </Box>
            )}

            <Divider />

            <VStack w="full" spacing={3} align="stretch" fontSize="13px">
              <HStack justify="space-between" align="start">
                <Text color={SPONSOR_COLORS.textMuted}>Transaction Reference</Text>
                <Text fontWeight="700" fontFamily="mono" color={SPONSOR_COLORS.textPrimary} wordBreak="break-all" textAlign="right">
                  {reference}
                </Text>
              </HStack>

              <HStack justify="space-between">
                <Text color={SPONSOR_COLORS.textMuted}>Status</Text>
                <Badge
                  px={2.5}
                  py={0.5}
                  rounded="full"
                  textTransform="none"
                  bg={SPONSOR_COLORS.primaryLight}
                  color={SPONSOR_COLORS.primaryDark}
                >
                  ● {statusLabel}
                </Badge>
              </HStack>

              {paidAmount > 0 && (
                <>
                  <HStack justify="space-between">
                    <Text color={SPONSOR_COLORS.textMuted}>Total Amount Paid</Text>
                    <Text fontWeight="700">{formatNaira(paidAmount)}</Text>
                  </HStack>
                  <HStack justify="space-between">
                    <Text color={SPONSOR_COLORS.textMuted}>
                      To School ({splitConfig.schoolPercent}%)
                    </Text>
                    <Text fontWeight="700" color={SPONSOR_COLORS.primaryDark}>
                      {formatNaira(schoolAmount)}
                    </Text>
                  </HStack>
                  <HStack justify="space-between">
                    <Text color={SPONSOR_COLORS.textMuted}>
                      To OneByOne ({splitConfig.feePercent}%)
                    </Text>
                    <Text fontWeight="600">{formatNaira(oneByOneAmount)}</Text>
                  </HStack>
                </>
              )}

              <HStack justify="space-between">
                <Text color={SPONSOR_COLORS.textMuted}>Payment Gateway</Text>
                <Text fontWeight="600" color={SPONSOR_COLORS.textPrimary}>
                  Paystack
                </Text>
              </HStack>

              <HStack justify="space-between">
                <Text color={SPONSOR_COLORS.textMuted}>Date & Time</Text>
                <Text fontWeight="600" color={SPONSOR_COLORS.textPrimary}>
                  {formatDateTime(verificationData?.paid_at || new Date())}
                </Text>
              </HStack>
            </VStack>

            <Divider />

            <HStack w="full" spacing={3} direction={{ base: "column", sm: "row" }} flexWrap="wrap">
              <ChakraButton
                flex="1"
                size="md"
                variant="outline"
                borderColor={SPONSOR_COLORS.border}
                onClick={() => navigate("/sponsor-admin/fundinghistory")}
              >
                View Funding History
              </ChakraButton>
              <ChakraButton
                flex="1"
                size="md"
                bg={SPONSOR_COLORS.primary}
                color="#FFFFFF"
                _hover={{ bg: SPONSOR_COLORS.primaryDark }}
                onClick={() => navigate("/sponsor-admin/myscholarships")}
              >
                Go to My Scholarships
              </ChakraButton>
            </HStack>
          </VStack>
        )}
      </Box>
    </MainLayout>
  );
}
