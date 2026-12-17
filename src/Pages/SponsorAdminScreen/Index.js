import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../../DashboardLayout";
import {
  Box,
  Flex,
  Grid,
  HStack,
  VStack,
  Stack,
  Text,
  Progress,
  Badge,
  Image,
  Icon,
  Tooltip,
  Button as ChakraButton,
} from "@chakra-ui/react";
import {
  FiArrowRight,
  FiCalendar,
  FiClock,
  FiInfo,
  FiPlusCircle,
  FiUsers,
  FiCreditCard,
  FiVideo,
} from "react-icons/fi";
import { PiStudent, PiWallet } from "react-icons/pi";
import { RiStackLine } from "react-icons/ri";
import { HiOutlineAcademicCap } from "react-icons/hi";
import Preloader from "../../Components/Preloader";
import studentBannerImg from "../../Asset/studentImg.png";
import {
  SPONSOR_COLORS,
  loadSponsorPortalBundle,
  loadSponsorMentorships,
  formatNaira,
  formatDateTime,
} from "../../Utils/sponsorPortalService";

const JOURNEY_STEPS = [
  { num: 1, label: "Create a scholarship" },
  { num: 2, label: "Discover and add student" },
  { num: 3, label: "Fund the scholarship" },
  { num: 4, label: "Provide mentorship" },
  { num: 5, label: "Track result" },
];

export default function Index() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [firstName, setFirstName] = useState("Sponsor");
  const [metrics, setMetrics] = useState({
    scholarshipCount: 0,
    studentsSponsored: 0,
    totalCommitment: 0,
    totalFunded: 0,
    pendingCommitment: 0,
  });
  const [scholarships, setScholarships] = useState([]);
  const [mentorships, setMentorships] = useState([]);
  const [activities, setActivities] = useState([]);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    try {
      const bundle = await loadSponsorPortalBundle({
        includeMetrics: true,
        includeActiveScholarships: true,
        includeAllScholarships: true,
        includeHistory: true,
        includeActivities: true,
      });
      let storedFirstName = "Sponsor";
      try {
        const localUser = JSON.parse(localStorage.getItem("onlineUser") || "{}");
        storedFirstName = localUser?.firstName || localUser?.first_name || "Sponsor";
      } catch {
        storedFirstName = "Sponsor";
      }
      setFirstName(storedFirstName);
      setMetrics(bundle.metrics);
      setScholarships(bundle.scholarships);
      setActivities(bundle.activities);

      const mRes = await loadSponsorMentorships(bundle.scholarships);
      const upcoming = (mRes.engagements || []).filter(
        (m) => m.status === "Confirmed" || m.status === "Pending School Confirmation"
      );
      setMentorships(upcoming);
    } catch (err) {
      console.error("Failed to load sponsor overview:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const getActivityIcon = (type) => {
    switch (type) {
      case "payment":
        return FiCreditCard;
      case "mentorship":
        return FiVideo;
      case "student":
        return FiPlusCircle;
      default:
        return HiOutlineAcademicCap;
    }
  };

  return (
    <MainLayout>
      {isLoading && <Preloader />}

      {/* Greeting */}
      <Box mb={5}>
        <Text fontSize={{ base: "20px", md: "24px" }} fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
          Welcome Back, {firstName}.
        </Text>
        <Text mt={1} fontSize={{ base: "13px", md: "15px" }} color={SPONSOR_COLORS.textMuted}>
          Manage your scholarships, track funding commitments and stay engaged with the students you support.
        </Text>
      </Box>

      {/* Five-step Sponsor Journey Banner */}
      <Box
        bg={SPONSOR_COLORS.bgCard}
        border="1px solid"
        borderColor={SPONSOR_COLORS.border}
        rounded="14px"
        overflow="hidden"
        mb={5}
      >
        <Flex direction={{ base: "column", lg: "row" }} align="stretch">
          <Box
            flex="1"
            p={{ base: 4, md: 6 }}
            bg={SPONSOR_COLORS.bannerGradient}
          >
            <Grid
              templateColumns={{ base: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" }}
              gap={3}
              mb={5}
            >
              {JOURNEY_STEPS.map((step) => (
                <HStack key={step.num} spacing={2.5} align="center">
                  <Flex
                    w="24px"
                    h="24px"
                    rounded="full"
                    border="1.5px solid"
                    borderColor={SPONSOR_COLORS.primary}
                    color={SPONSOR_COLORS.primary}
                    fontSize="12px"
                    fontWeight="600"
                    align="center"
                    justify="center"
                    flexShrink={0}
                    bg={SPONSOR_COLORS.bgCard}
                  >
                    {step.num}
                  </Flex>
                  <Text fontSize="13px" fontWeight="500" color={SPONSOR_COLORS.textHeading}>
                    {step.label}
                  </Text>
                </HStack>
              ))}
            </Grid>

            <ChakraButton
              bg={SPONSOR_COLORS.primary}
              color="#FFFFFF"
              _hover={{ bg: SPONSOR_COLORS.primaryDark }}
              rightIcon={<FiArrowRight />}
              size="md"
              px={6}
              rounded="8px"
              fontSize="14px"
              fontWeight="600"
              onClick={() => navigate("/sponsor-admin/myscholarships?create=true")}
              w={{ base: "100%", sm: "auto" }}
            >
              Create Scholarship
            </ChakraButton>
          </Box>

          <Box
            display={{ base: "none", lg: "block" }}
            w={{ lg: "280px", xl: "330px" }}
            position="relative"
            bg={SPONSOR_COLORS.bannerPhotoGradient}
            flexShrink={0}
          >
            <Image
              src={studentBannerImg}
              alt="OneByOne Students"
              w="100%"
              h="100%"
              maxH="185px"
              objectFit="cover"
              objectPosition="center top"
            />
          </Box>
        </Flex>
      </Box>

      {/* 4 KPI Metric Cards */}
      <Grid
        templateColumns={{ base: "1fr", sm: "repeat(2, 1fr)", xl: "repeat(4, 1fr)" }}
        gap={4}
        mb={5}
      >
        <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
          <HStack spacing={3}>
            <Flex
              w="40px"
              h="40px"
              rounded="10px"
              bg={SPONSOR_COLORS.primaryLight}
              color={SPONSOR_COLORS.primary}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon as={RiStackLine} boxSize={5} />
            </Flex>
            <Box>
              <Text fontSize="13px" color={SPONSOR_COLORS.textSecondary}>
                My Scholarships
              </Text>
              <Text fontSize="22px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                {metrics.scholarshipCount}
              </Text>
            </Box>
          </HStack>
        </Box>

        <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
          <HStack spacing={3}>
            <Flex
              w="40px"
              h="40px"
              rounded="10px"
              bg={SPONSOR_COLORS.primaryLight}
              color={SPONSOR_COLORS.primary}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon as={PiStudent} boxSize={5} />
            </Flex>
            <Box>
              <Text fontSize="13px" color={SPONSOR_COLORS.textSecondary}>
                Students Sponsored
              </Text>
              <Text fontSize="22px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                {metrics.studentsSponsored}
              </Text>
            </Box>
          </HStack>
        </Box>

        <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
          <HStack spacing={3}>
            <Flex
              w="40px"
              h="40px"
              rounded="10px"
              bg={SPONSOR_COLORS.primaryLight}
              color={SPONSOR_COLORS.primary}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon as={PiWallet} boxSize={5} />
            </Flex>
            <Box>
              <HStack spacing={1.5}>
                <Text fontSize="13px" color={SPONSOR_COLORS.textSecondary}>
                  Total Commitment
                </Text>
                <Tooltip
                  label="Total scholarship amount funded across your active scholarships."
                  hasArrow
                  placement="top"
                >
                  <Box as="span" color={SPONSOR_COLORS.textMuted} cursor="pointer">
                    <FiInfo size={13} />
                  </Box>
                </Tooltip>
              </HStack>
              <Text fontSize="22px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                {formatNaira(metrics.totalFunded)}
              </Text>
            </Box>
          </HStack>
        </Box>

        <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
          <HStack spacing={3}>
            <Flex
              w="40px"
              h="40px"
              rounded="10px"
              bg="#F3F4F6"
              color={SPONSOR_COLORS.textSecondary}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon as={FiClock} boxSize={5} />
            </Flex>
            <Box>
              <Text fontSize="13px" color={SPONSOR_COLORS.textSecondary}>
                Pending Commitment
              </Text>
              <Text fontSize="22px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                {formatNaira(metrics.pendingCommitment)}
              </Text>
            </Box>
          </HStack>
        </Box>
      </Grid>

      {/* Main Content Split: My Scholarships + Upcoming Mentorship */}
      <Grid templateColumns={{ base: "1fr", lg: "1.35fr 1fr" }} gap={4} mb={5}>
        {/* My Scholarships Card */}
        <Box
          bg={SPONSOR_COLORS.bgCard}
          border="1px solid"
          borderColor={SPONSOR_COLORS.border}
          rounded="12px"
          p={{ base: 4, md: 5 }}
        >
          <HStack justify="space-between" mb={4}>
            <Text fontSize="16px" fontWeight="700" color={SPONSOR_COLORS.textHeading}>
              My Scholarships ({scholarships.length})
            </Text>
            <Text
              fontSize="13px"
              fontWeight="600"
              color={SPONSOR_COLORS.primary}
              cursor="pointer"
              _hover={{ textDecoration: "underline" }}
              onClick={() => navigate("/sponsor-admin/myscholarships")}
            >
              See All
            </Text>
          </HStack>

          {scholarships.length === 0 ? (
            <VStack py={8} spacing={2} border="1px dashed" borderColor={SPONSOR_COLORS.border} rounded="10px">
              <Text fontWeight="600" fontSize="14px" color={SPONSOR_COLORS.textHeading}>
                No scholarships created yet
              </Text>
              <Text fontSize="13px" color={SPONSOR_COLORS.textMuted} textAlign="center" px={4}>
                Create your first scholarship to begin discovering and sponsoring students.
              </Text>
              <ChakraButton
                mt={2}
                size="sm"
                bg={SPONSOR_COLORS.primary}
                color="#FFFFFF"
                _hover={{ bg: SPONSOR_COLORS.primaryDark }}
                onClick={() => navigate("/sponsor-admin/myscholarships?create=true")}
              >
                Create Scholarship
              </ChakraButton>
            </VStack>
          ) : (
            <VStack spacing={3} align="stretch">
              {scholarships.slice(0, 3).map((sch) => {
                const isPendingFunding = sch.pendingAmount > 0 || sch.amountFunded === 0;
                return (
                  <Box
                    key={sch.id}
                    border="1px solid"
                    borderColor={SPONSOR_COLORS.border}
                    rounded="10px"
                    p={4}
                  >
                    <Flex justify="space-between" align="flex-start" gap={2} mb={3} flexWrap="wrap">
                      <HStack spacing={3}>
                        <Box w="4px" h="36px" bg={SPONSOR_COLORS.primary} rounded="full" />
                        <Box>
                          <Text fontSize="15px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                            {sch.name}
                          </Text>
                          <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                            {sch.typeLabel}
                          </Text>
                        </Box>
                      </HStack>

                      <Badge
                        px={3}
                        py={1}
                        rounded="full"
                        fontSize="11px"
                        fontWeight="600"
                        textTransform="none"
                        bg={isPendingFunding ? SPONSOR_COLORS.warningBg : SPONSOR_COLORS.primaryLight}
                        color={isPendingFunding ? SPONSOR_COLORS.warningText : SPONSOR_COLORS.primaryDark}
                      >
                        {isPendingFunding && sch.amountFunded === 0
                          ? "Funding Pending"
                          : isPendingFunding
                          ? "Partially Funded"
                          : "Funded"}
                      </Badge>
                    </Flex>

                    <Flex
                      justify="space-between"
                      align={{ base: "flex-start", sm: "center" }}
                      direction={{ base: "column", sm: "row" }}
                      gap={3}
                    >
                      <HStack spacing={5} flexWrap="wrap">
                        <HStack spacing={2}>
                          <Icon as={FiUsers} color={SPONSOR_COLORS.primary} />
                          <Box>
                            <Text fontSize="14px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                              {sch.totalStudents}
                            </Text>
                            <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                              Students
                            </Text>
                          </Box>
                        </HStack>

                        <HStack spacing={2}>
                          <Icon as={RiStackLine} color={SPONSOR_COLORS.primary} />
                          <Box>
                            <Text fontSize="14px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                              {formatNaira(sch.totalCommitment)}
                            </Text>
                            <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                              Total Commitment
                            </Text>
                          </Box>
                        </HStack>
                      </HStack>

                      <Box flex="1" maxW={{ base: "100%", sm: "210px" }} w="100%">
                        <Progress
                          value={sch.progressPercent}
                          size="sm"
                          rounded="full"
                          bg="#E5E7EB"
                          sx={{ "& > div": { background: SPONSOR_COLORS.primary } }}
                          mb={1.5}
                        />
                        <Text fontSize="11px" fontWeight="600" color={SPONSOR_COLORS.textHeading}>
                          {formatNaira(sch.amountFunded)} of {formatNaira(sch.totalCommitment)} paid
                        </Text>
                      </Box>

                      <ChakraButton
                        size="sm"
                        bg={SPONSOR_COLORS.primary}
                        color="#FFFFFF"
                        _hover={{ bg: SPONSOR_COLORS.primaryDark }}
                        rounded="6px"
                        fontSize="12px"
                        px={4}
                        w={{ base: "100%", sm: "auto" }}
                        onClick={() => navigate(`/sponsor-admin/myscholarships?manage=${sch.id}`)}
                      >
                        View Details
                      </ChakraButton>
                    </Flex>
                  </Box>
                );
              })}
            </VStack>
          )}
        </Box>

        {/* Upcoming Mentorship Card */}
        <Box
          bg={SPONSOR_COLORS.bgCard}
          border="1px solid"
          borderColor={SPONSOR_COLORS.border}
          rounded="12px"
          p={{ base: 4, md: 5 }}
          display="flex"
          flexDirection="column"
        >
          <HStack justify="space-between" mb={4}>
            <Text fontSize="16px" fontWeight="700" color={SPONSOR_COLORS.textHeading}>
              Upcoming Mentorship ({mentorships.length})
            </Text>
            <Text
              fontSize="13px"
              fontWeight="600"
              color={SPONSOR_COLORS.primary}
              cursor="pointer"
              _hover={{ textDecoration: "underline" }}
              onClick={() => navigate("/sponsor-admin/mentorship")}
            >
              See All
            </Text>
          </HStack>

          {mentorships.length === 0 ? (
            <VStack flex="1" justify="center" py={8} spacing={2} textAlign="center">
              <Flex
                w="44px"
                h="44px"
                rounded="10px"
                bg={SPONSOR_COLORS.primaryLight}
                color={SPONSOR_COLORS.primary}
                align="center"
                justify="center"
              >
                <Icon as={FiCalendar} boxSize={5} />
              </Flex>
              <Text fontSize="15px" fontWeight="700" color={SPONSOR_COLORS.textPrimary} mt={1}>
                No upcoming sessions
              </Text>
              <Text fontSize="12px" color={SPONSOR_COLORS.textMuted} maxW="240px">
                Mentorship calls for your sponsored students will appear here.
              </Text>
            </VStack>
          ) : (
            <VStack spacing={3} align="stretch">
              {mentorships.slice(0, 3).map((session) => (
                <Box
                  key={session.id}
                  p={3}
                  rounded="10px"
                  border="1px solid"
                  borderColor={SPONSOR_COLORS.border}
                >
                  <HStack justify="space-between" align="flex-start" mb={1}>
                    <Text fontSize="13px" fontWeight="600" color={SPONSOR_COLORS.textPrimary}>
                      {session.schoolName}
                    </Text>
                    <Badge
                      rounded="full"
                      px={2.5}
                      py={0.5}
                      fontSize="10px"
                      textTransform="none"
                      bg={
                        session.status === "Confirmed"
                          ? SPONSOR_COLORS.primaryLight
                          : SPONSOR_COLORS.infoBg
                      }
                      color={
                        session.status === "Confirmed"
                          ? SPONSOR_COLORS.primaryDark
                          : SPONSOR_COLORS.infoText
                      }
                    >
                      {session.status}
                    </Badge>
                  </HStack>
                  <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                    {session.nextEngagement || "Date pending"} {session.timeWindow ? `• ${session.timeWindow}` : ""}
                  </Text>
                  {session.meetLink && (
                    <Text
                      as="a"
                      href={session.meetLink}
                      target="_blank"
                      rel="noreferrer"
                      fontSize="12px"
                      fontWeight="600"
                      color={SPONSOR_COLORS.primary}
                      display="inline-block"
                      mt={1}
                    >
                      Join Google Meet →
                    </Text>
                  )}
                </Box>
              ))}
            </VStack>
          )}
        </Box>
      </Grid>

      {/* Recent Activity Section */}
      <Box
        bg={SPONSOR_COLORS.bgCard}
        border="1px solid"
        borderColor={SPONSOR_COLORS.border}
        rounded="12px"
        p={{ base: 4, md: 5 }}
      >
        <HStack justify="space-between" mb={4}>
          <Text fontSize="16px" fontWeight="700" color={SPONSOR_COLORS.textHeading}>
            Recent Activity
          </Text>
          <Text
            fontSize="13px"
            fontWeight="600"
            color={SPONSOR_COLORS.primary}
            cursor="pointer"
            _hover={{ textDecoration: "underline" }}
            onClick={() => navigate("/sponsor-admin/notifications")}
          >
            See All
          </Text>
        </HStack>

        {activities.length === 0 ? (
          <Text fontSize="13px" color={SPONSOR_COLORS.textMuted} py={4} textAlign="center">
            No recent activity recorded yet.
          </Text>
        ) : (
          <Stack spacing={0}>
            {activities.slice(0, 5).map((act, idx) => {
              const ActIcon = getActivityIcon(act.type);
              return (
                <Flex
                  key={act.id}
                  py={3}
                  justify="space-between"
                  align={{ base: "flex-start", sm: "center" }}
                  direction={{ base: "column", sm: "row" }}
                  gap={2}
                  borderTop={idx === 0 ? "none" : "1px solid"}
                  borderColor={SPONSOR_COLORS.border}
                >
                  <HStack spacing={3}>
                    <Flex
                      w="34px"
                      h="34px"
                      rounded="full"
                      bg={SPONSOR_COLORS.primaryLight}
                      color={SPONSOR_COLORS.primary}
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon as={ActIcon} boxSize={4} />
                    </Flex>
                    <Box>
                      <Text fontSize="13px" fontWeight="600" color={SPONSOR_COLORS.textPrimary}>
                        {act.title}
                      </Text>
                      <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                        {formatDateTime(act.timestamp)}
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
                    bg="#F3F4F6"
                    color={SPONSOR_COLORS.textSecondary}
                    alignSelf={{ base: "flex-start", sm: "center" }}
                  >
                    {act.tag}
                  </Badge>
                </Flex>
              );
            })}
          </Stack>
        )}
      </Box>
    </MainLayout>
  );
}
