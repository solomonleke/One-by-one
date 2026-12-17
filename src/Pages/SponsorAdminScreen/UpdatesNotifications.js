import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../../DashboardLayout";
import {
  Box,
  Flex,
  HStack,
  VStack,
  Text,
  Badge,
  Button as ChakraButton,
  Tabs,
  TabList,
  Tab,
  TabIndicator,
  Icon,
} from "@chakra-ui/react";
import { FiBell, FiCheckCircle, FiCreditCard, FiUsers, FiAward } from "react-icons/fi";
import Preloader from "../../Components/Preloader";
import ShowToast from "../../Components/ToastNotification";
import {
  SPONSOR_COLORS,
  loadSponsorPortalBundle,
  loadSponsorNotifications,
  markSponsorNotificationRead,
  markAllSponsorNotificationsRead,
  formatDateTime,
} from "../../Utils/sponsorPortalService";

export default function UpdatesNotifications() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [tabIndex, setTabIndex] = useState(0);
  const [showToast, setShowToast] = useState({ show: false, message: "", status: "" });

  const fetchNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const bundle = await loadSponsorPortalBundle({
        includeActiveScholarships: false,
        includeAllScholarships: true,
        includeHistory: true,
        includeActivities: true,
      });
      const res = await loadSponsorNotifications(bundle.activities);
      setNotifications(res.notifications || []);
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visibleList = tabIndex === 1 ? notifications.filter((n) => !n.read) : notifications;

  const handleMarkRead = async (item) => {
    if (!item.read) {
      await markSponsorNotificationRead(item.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
      );
    }
    if (item.type === "payment") {
      navigate("/sponsor-admin/fundinghistory");
    } else if (item.type === "mentorship") {
      navigate("/sponsor-admin/mentorship");
    } else if (item.type === "scholarship" || item.type === "student") {
      navigate("/sponsor-admin/myscholarships");
    }
  };

  const handleMarkAllRead = async () => {
    const ids = notifications.map((n) => n.id);
    await markAllSponsorNotificationsRead(ids);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setShowToast({
      show: true,
      message: "All notifications marked as read.",
      status: "success",
    });
    setTimeout(() => setShowToast({ show: false, message: "", status: "" }), 3000);
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case "payment":
        return FiCreditCard;
      case "mentorship":
        return FiUsers;
      case "scholarship":
      case "student":
        return FiAward;
      default:
        return FiBell;
    }
  };

  return (
    <MainLayout>
      {isLoading && <Preloader />}
      {showToast.show && (
        <ShowToast message={showToast.message} status={showToast.status} show={showToast.show} />
      )}

      <Flex
        justify="space-between"
        align={{ base: "flex-start", md: "center" }}
        direction={{ base: "column", md: "row" }}
        gap={3}
        mb={5}
      >
        <Box>
          <Text fontSize={{ base: "20px", md: "22px" }} fontWeight="700" color={SPONSOR_COLORS.textHeading}>
            Updates & Notifications
          </Text>
          <Text mt={1} fontSize="14px" color={SPONSOR_COLORS.textMuted}>
            Stay up to date with scholarship activity, student additions, payment confirmations, and mentorship schedules.
          </Text>
        </Box>

        <ChakraButton
          size="sm"
          variant="outline"
          borderColor={SPONSOR_COLORS.primary}
          color={SPONSOR_COLORS.primary}
          leftIcon={<FiCheckCircle />}
          isDisabled={unreadCount === 0}
          _hover={{ bg: SPONSOR_COLORS.primaryLight }}
          onClick={handleMarkAllRead}
          w={{ base: "100%", md: "auto" }}
        >
          Mark All as Read
        </ChakraButton>
      </Flex>

      <Box
        bg={SPONSOR_COLORS.bgCard}
        border="1px solid"
        borderColor={SPONSOR_COLORS.border}
        rounded="12px"
        p={{ base: 3, md: 5 }}
      >
        <Tabs index={tabIndex} onChange={setTabIndex} mb={4}>
          <TabList borderBottomColor={SPONSOR_COLORS.border}>
            <Tab
              fontSize="13px"
              fontWeight="600"
              _selected={{ color: SPONSOR_COLORS.primaryDark }}
              _focus={{ outline: "none" }}
            >
              All ({notifications.length})
            </Tab>
            <Tab
              fontSize="13px"
              fontWeight="600"
              _selected={{ color: SPONSOR_COLORS.primaryDark }}
              _focus={{ outline: "none" }}
            >
              Unread ({unreadCount})
            </Tab>
          </TabList>
          <TabIndicator mt="-1.5px" height="2px" bg={SPONSOR_COLORS.primary} borderRadius="1px" />
        </Tabs>

        {visibleList.length === 0 ? (
          <VStack py={10} spacing={2}>
            <Box p={3} rounded="full" bg={SPONSOR_COLORS.primaryLight} color={SPONSOR_COLORS.primary}>
              <Icon as={FiBell} boxSize={5} />
            </Box>
            <Text fontWeight="600" fontSize="14px" color={SPONSOR_COLORS.textHeading}>
              No notifications yet
            </Text>
            <Text fontSize="13px" color={SPONSOR_COLORS.textMuted} textAlign="center">
              Activity alerts for scholarships, payments, and mentorship sessions will appear here.
            </Text>
          </VStack>
        ) : (
          <VStack spacing={3} align="stretch">
            {visibleList.map((item) => {
              const ItemIcon = getTypeIcon(item.type);
              return (
                <Flex
                  key={item.id}
                  onClick={() => handleMarkRead(item)}
                  cursor="pointer"
                  justify="space-between"
                  align={{ base: "flex-start", sm: "center" }}
                  direction={{ base: "column", sm: "row" }}
                  gap={3}
                  p={4}
                  rounded="10px"
                  border="1px solid"
                  borderColor={item.read ? SPONSOR_COLORS.border : SPONSOR_COLORS.primaryBorder}
                  bg={item.read ? SPONSOR_COLORS.bgCard : SPONSOR_COLORS.primaryLight}
                  _hover={{ borderColor: SPONSOR_COLORS.primary }}
                  transition="all 0.2s"
                >
                  <HStack align="flex-start" spacing={3}>
                    <Flex
                      w="36px"
                      h="36px"
                      rounded="full"
                      align="center"
                      justify="center"
                      flexShrink={0}
                      bg={item.read ? SPONSOR_COLORS.bgSubtle : SPONSOR_COLORS.bgCard}
                      color={SPONSOR_COLORS.primary}
                      border="1px solid"
                      borderColor={SPONSOR_COLORS.border}
                    >
                      <Icon as={ItemIcon} boxSize={4} />
                    </Flex>
                    <Box>
                      <HStack spacing={2} flexWrap="wrap">
                        <Text fontSize="14px" fontWeight="600" color={SPONSOR_COLORS.textPrimary}>
                          {item.message}
                        </Text>
                        {!item.read && (
                          <Box w="8px" h="8px" rounded="full" bg={SPONSOR_COLORS.primary} />
                        )}
                      </HStack>
                      <Text fontSize="12px" color={SPONSOR_COLORS.textMuted} mt={0.5}>
                        {formatDateTime(item.createdAt)}
                      </Text>
                    </Box>
                  </HStack>

                  <Badge
                    px={3}
                    py={1}
                    rounded="full"
                    fontSize="11px"
                    fontWeight="500"
                    textTransform="none"
                    bg={item.read ? SPONSOR_COLORS.bgSubtle : SPONSOR_COLORS.bgCard}
                    border="1px solid"
                    borderColor={SPONSOR_COLORS.border}
                    color={SPONSOR_COLORS.textSecondary}
                    alignSelf={{ base: "flex-start", sm: "center" }}
                  >
                    {item.title}
                  </Badge>
                </Flex>
              );
            })}
          </VStack>
        )}
      </Box>
    </MainLayout>
  );
}

