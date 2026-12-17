import React, { useState, useEffect, useCallback, useMemo } from "react";
import MainLayout from "../../DashboardLayout";
import {
  Box,
  Flex,
  Grid,
  HStack,
  VStack,
  Text,
  Input,
  InputGroup,
  InputLeftElement,
  Select,
  Badge,
  Tabs,
  TabList,
  Tab,
  TabIndicator,
  Button as ChakraButton,
  Icon,
  IconButton,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  FormControl,
  FormLabel,
  Textarea,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
} from "@chakra-ui/react";
import {
  FiSearch,
  FiCalendar,
  FiEye,
  FiMoreVertical,
  FiMapPin,
  FiUsers,
  FiCheckCircle,
  FiClock,
  FiChevronRight,
  FiVideo,
  FiExternalLink,
} from "react-icons/fi";
import { RiBuilding2Line } from "react-icons/ri";
import Preloader from "../../Components/Preloader";
import ShowToast from "../../Components/ToastNotification";
import Pagination from "../../Components/Pagination";
import {
  SPONSOR_COLORS,
  loadSponsorPortalBundle,
  loadSponsorMentorships,
  proposeMentorshipEngagement,
  updateMentorshipEngagement,
  formatShortDate,
} from "../../Utils/sponsorPortalService";

const SCHOOL_HOUR_SLOTS = [
  "09:00 AM – 10:00 AM",
  "10:00 AM – 11:00 AM",
  "11:00 AM – 12:00 PM",
  "12:00 PM – 01:00 PM",
  "01:00 PM – 02:00 PM",
  "02:00 PM – 03:00 PM",
];

const PAGE_SIZE = 5;

export default function Mentorship() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);

  const [engagements, setEngagements] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [schoolFilter, setSchoolFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [termFilter, setTermFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);

  // Schedule modal
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    schoolName: "",
    proposedDate: "",
    timeWindow: "10:00 AM – 11:00 AM",
    term: "First Term",
    topic: "Academic & Career Mentorship",
    notes: "",
  });

  // Details modal
  const [selectedSession, setSelectedSession] = useState(null);
  const [showToast, setShowToast] = useState({ show: false, message: "", status: "" });

  const triggerToast = (message, status = "success") => {
    setShowToast({ show: true, message, status });
    setTimeout(() => setShowToast({ show: false, message: "", status: "" }), 3500);
  };

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const bundle = await loadSponsorPortalBundle({
        includeActiveScholarships: true,
        includeAllScholarships: true,
      });
      const res = await loadSponsorMentorships(bundle.scholarships);
      setEngagements(res.engagements || []);
    } catch (err) {
      console.error("Failed to load mentorships:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const schoolOptions = useMemo(() => {
    const set = new Set(engagements.map((e) => e.schoolName).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [engagements]);

  const filteredList = useMemo(() => {
    return engagements.filter((item) => {
      if (tabIndex === 1 && item.status !== "Completed") return false;
      if (tabIndex === 0 && item.status === "Completed") return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (
          !item.schoolName?.toLowerCase().includes(q) &&
          !item.location?.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (schoolFilter !== "All" && item.schoolName !== schoolFilter) return false;
      if (statusFilter !== "All" && item.status !== statusFilter) return false;
      if (termFilter !== "All" && item.term !== termFilter) return false;
      return true;
    });
  }, [engagements, tabIndex, searchQuery, schoolFilter, statusFilter, termFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [tabIndex, searchQuery, schoolFilter, statusFilter, termFilter]);

  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredList.slice(start, start + PAGE_SIZE);
  }, [filteredList, currentPage]);

  const stats = useMemo(() => {
    const schoolsCount = new Set(engagements.map((e) => e.schoolName)).size;
    const totalScheduled = engagements.filter((e) => e.status !== "Not Scheduled").length;
    const completed = engagements.filter((e) => e.status === "Completed").length;
    const upcoming = engagements.filter(
      (e) => e.status === "Confirmed" || e.status === "Pending School Confirmation"
    ).length;
    return { schoolsCount, totalScheduled, completed, upcoming };
  }, [engagements]);

  const openScheduleModal = (schoolName = "") => {
    const chosenSchool = schoolName || engagements[0]?.schoolName || "";
    setScheduleForm({
      schoolName: chosenSchool,
      proposedDate: "",
      timeWindow: "10:00 AM – 11:00 AM",
      term: "First Term",
      topic: "Academic & Career Mentorship",
      notes: "",
    });
    setIsScheduleOpen(true);
  };

  const handleSubmitSchedule = async () => {
    if (!scheduleForm.schoolName || !scheduleForm.proposedDate) {
      triggerToast("Please select a school and a preferred date during school hours.", "warning");
      return;
    }

    const schoolRow = engagements.find((e) => e.schoolName === scheduleForm.schoolName);
    setIsSaving(true);
    try {
      await proposeMentorshipEngagement({
        ...scheduleForm,
        schoolCode: schoolRow?.schoolCode,
        location: schoolRow?.location,
        studentsCount: schoolRow?.studentsCount || 1,
      });
      triggerToast(
        "Mentorship time proposed! Awaiting School Admin confirmation.",
        "success"
      );
      setIsScheduleOpen(false);
      await loadData();
    } catch (err) {
      triggerToast(err?.message || "Failed to propose mentorship session.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelProposal = async (session) => {
    setIsSaving(true);
    try {
      await updateMentorshipEngagement(session.id, {
        status: "Not Scheduled",
        nextEngagement: null,
        timeWindow: "",
        meetLink: "",
      });
      triggerToast("Engagement request cleared.", "success");
      await loadData();
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "Confirmed":
        return { bg: SPONSOR_COLORS.primaryLight, color: SPONSOR_COLORS.primaryDark };
      case "Pending School Confirmation":
        return { bg: SPONSOR_COLORS.infoBg, color: SPONSOR_COLORS.infoText };
      case "Completed":
        return { bg: SPONSOR_COLORS.primaryLight, color: SPONSOR_COLORS.primaryDeep };
      default:
        return { bg: "#F3F4F6", color: SPONSOR_COLORS.textSecondary };
    }
  };

  return (
    <MainLayout>
      {isLoading && <Preloader />}
      {showToast.show && (
        <ShowToast message={showToast.message} status={showToast.status} show={showToast.show} />
      )}

      {/* Header */}
      <Box mb={5}>
        <Text fontSize={{ base: "20px", md: "23px" }} fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
          Mentorship & Engagements
        </Text>
        <Text mt={1} fontSize="14px" color={SPONSOR_COLORS.textMuted}>
          Schedule and manage mentorship sessions with students through their schools. Engagements are school-wide and conducted during school hours.
        </Text>
      </Box>

      {/* 4 KPI Cards */}
      <Grid templateColumns={{ base: "1fr", sm: "repeat(2, 1fr)", xl: "repeat(4, 1fr)" }} gap={4} mb={5}>
        <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
          <HStack spacing={3}>
            <Flex w="40px" h="40px" rounded="10px" bg={SPONSOR_COLORS.primaryLight} color={SPONSOR_COLORS.primary} align="center" justify="center">
              <Icon as={FiUsers} boxSize={5} />
            </Flex>
            <Box>
              <Text fontSize="20px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                {stats.schoolsCount}
              </Text>
              <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                Schools with Sponsored Students
              </Text>
            </Box>
          </HStack>
        </Box>

        <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
          <HStack spacing={3}>
            <Flex w="40px" h="40px" rounded="10px" bg={SPONSOR_COLORS.primaryLight} color={SPONSOR_COLORS.primary} align="center" justify="center">
              <Icon as={FiCalendar} boxSize={5} />
            </Flex>
            <Box>
              <Text fontSize="20px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                {stats.totalScheduled}
              </Text>
              <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                Total Engagements
              </Text>
            </Box>
          </HStack>
        </Box>

        <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
          <HStack spacing={3}>
            <Flex w="40px" h="40px" rounded="10px" bg={SPONSOR_COLORS.primaryLight} color={SPONSOR_COLORS.primary} align="center" justify="center">
              <Icon as={FiCheckCircle} boxSize={5} />
            </Flex>
            <Box>
              <Text fontSize="20px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                {stats.completed}
              </Text>
              <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                Completed
              </Text>
            </Box>
          </HStack>
        </Box>

        <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
          <HStack spacing={3}>
            <Flex w="40px" h="40px" rounded="10px" bg={SPONSOR_COLORS.primaryLight} color={SPONSOR_COLORS.primary} align="center" justify="center">
              <Icon as={FiClock} boxSize={5} />
            </Flex>
            <Box>
              <Text fontSize="20px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                {stats.upcoming}
              </Text>
              <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                Upcoming
              </Text>
            </Box>
          </HStack>
        </Box>
      </Grid>

      {/* Main Layout: Table Left + Engagement Process Right */}
      <Grid templateColumns={{ base: "minmax(0, 1fr)", xl: "minmax(0, 2.1fr) minmax(0, 0.9fr)" }} gap={4} w="100%" alignItems="start">
        {/* Left Main Card */}
        <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={{ base: 4, md: 5 }} minW={0} w="100%">
          <Tabs index={tabIndex} onChange={setTabIndex} mb={4}>
            <TabList borderBottomColor={SPONSOR_COLORS.border} overflowX="auto" overflowY="hidden">
              <Tab fontSize="13px" fontWeight="600" _selected={{ color: SPONSOR_COLORS.primaryDark }} _focus={{ outline: "none" }} whiteSpace="nowrap">
                School Engagements ({engagements.filter((e) => e.status !== "Completed").length})
              </Tab>
              <Tab fontSize="13px" fontWeight="600" _selected={{ color: SPONSOR_COLORS.primaryDark }} _focus={{ outline: "none" }} whiteSpace="nowrap">
                Engagement History ({stats.completed})
              </Tab>
            </TabList>
            <TabIndicator mt="-1.5px" height="2px" bg={SPONSOR_COLORS.primary} borderRadius="1px" />
          </Tabs>

          {/* Search & Filters */}
          <Grid templateColumns={{ base: "1fr", sm: "1.6fr 1fr 1fr 1fr" }} gap={3} mb={4}>
            <InputGroup size="sm">
              <InputLeftElement pointerEvents="none">
                <FiSearch color="#9CA3AF" />
              </InputLeftElement>
              <Input
                placeholder="Search schools..."
                rounded="8px"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </InputGroup>

            <Select size="sm" rounded="8px" value={schoolFilter} onChange={(e) => setSchoolFilter(e.target.value)}>
              {schoolOptions.map((s) => (
                <option key={s} value={s}>
                  {s === "All" ? "All Schools" : s}
                </option>
              ))}
            </Select>

            <Select size="sm" rounded="8px" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Status</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Pending School Confirmation">Pending School Confirmation</option>
              <option value="Not Scheduled">Not Scheduled</option>
              <option value="Completed">Completed</option>
            </Select>

            <Select size="sm" rounded="8px" value={termFilter} onChange={(e) => setTermFilter(e.target.value)}>
              <option value="All">All Terms</option>
              <option value="First Term">First Term</option>
              <option value="Second Term">Second Term</option>
              <option value="Third Term">Third Term</option>
            </Select>
          </Grid>

          {filteredList.length === 0 ? (
            <VStack py={10} spacing={2} border="1px dashed" borderColor={SPONSOR_COLORS.border} rounded="10px" textAlign="center">
              <Text fontSize="14px" fontWeight="600" color={SPONSOR_COLORS.textHeading}>
                {engagements.length === 0
                  ? "No sponsored schools yet"
                  : "No engagements match your filters"}
              </Text>
              <Text fontSize="12px" color={SPONSOR_COLORS.textMuted} maxW="340px">
                {engagements.length === 0
                  ? "Once you add students to a scholarship, their schools will appear here for school-hours mentorship scheduling."
                  : "Adjust your search or status filter to view other schools."}
              </Text>
            </VStack>
          ) : (
            <TableContainer border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px">
              <Table size="sm" variant="simple">
                <Thead bg="#F9FAFB">
                  <Tr>
                    <Th fontSize="12px" textTransform="none">School</Th>
                    <Th fontSize="12px" textTransform="none">Location</Th>
                    <Th fontSize="12px" textTransform="none">Students</Th>
                    <Th fontSize="12px" textTransform="none">Next Engagement</Th>
                    <Th fontSize="12px" textTransform="none">Status</Th>
                    <Th fontSize="12px" textTransform="none" isNumeric>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {paginatedList.map((row) => {
                    const badgeStyle = getStatusBadge(row.status);
                    return (
                      <Tr key={row.id} _hover={{ bg: "#FAFAFA" }}>
                        <Td>
                          <HStack spacing={2.5}>
                            <Flex
                              w="34px"
                              h="34px"
                              rounded="8px"
                              bg={SPONSOR_COLORS.primaryLight}
                              color={SPONSOR_COLORS.primary}
                              align="center"
                              justify="center"
                              flexShrink={0}
                            >
                              <Icon as={RiBuilding2Line} boxSize={4} />
                            </Flex>
                            <Box>
                              <Text fontSize="13px" fontWeight="600" color={SPONSOR_COLORS.textPrimary}>
                                {row.schoolName}
                              </Text>
                              <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                                {row.schoolCode}
                              </Text>
                            </Box>
                          </HStack>
                        </Td>
                        <Td fontSize="12px" color={SPONSOR_COLORS.textSecondary}>
                          <HStack spacing={1}>
                            <Icon as={FiMapPin} boxSize={3} color={SPONSOR_COLORS.textMuted} />
                            <Text>{row.location}</Text>
                          </HStack>
                        </Td>
                        <Td fontSize="13px" fontWeight="600">
                          <HStack spacing={1}>
                            <Icon as={FiUsers} boxSize={3.5} color={SPONSOR_COLORS.textMuted} />
                            <Text>{row.studentsCount}</Text>
                          </HStack>
                        </Td>
                        <Td fontSize="12px">
                          {row.nextEngagement ? (
                            <HStack spacing={1.5} align="flex-start">
                              <Icon as={FiCalendar} boxSize={3.5} color={SPONSOR_COLORS.textMuted} mt={0.5} />
                              <Box>
                                <Text fontWeight="600" color={SPONSOR_COLORS.textPrimary}>
                                  {formatShortDate(row.nextEngagement)}
                                </Text>
                                {row.timeWindow && (
                                  <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                                    {row.timeWindow}
                                  </Text>
                                )}
                              </Box>
                            </HStack>
                          ) : (
                            <Text color={SPONSOR_COLORS.textMuted}>—</Text>
                          )}
                        </Td>
                        <Td>
                          <Badge
                            px={2.5}
                            py={1}
                            rounded="full"
                            fontSize="11px"
                            fontWeight="600"
                            textTransform="none"
                            bg={badgeStyle.bg}
                            color={badgeStyle.color}
                          >
                            {row.status}
                          </Badge>
                        </Td>
                        <Td isNumeric>
                          <HStack spacing={1} justify="flex-end">
                            <IconButton
                              aria-label="View engagement"
                              icon={<FiEye />}
                              size="xs"
                              variant="ghost"
                              onClick={() => setSelectedSession(row)}
                            />
                            <Menu isLazy>
                              <MenuButton
                                as={IconButton}
                                aria-label="Engagement actions"
                                icon={<FiMoreVertical />}
                                size="xs"
                                variant="ghost"
                              />
                              <MenuList fontSize="13px">
                                <MenuItem onClick={() => openScheduleModal(row.schoolName)}>
                                  {row.status === "Not Scheduled" ? "Schedule Engagement" : "Propose New Time"}
                                </MenuItem>
                                <MenuItem onClick={() => setSelectedSession(row)}>
                                  View Session Details
                                </MenuItem>
                                {row.status !== "Not Scheduled" && (
                                  <MenuItem color="red.600" onClick={() => handleCancelProposal(row)}>
                                    Cancel / Clear Proposal
                                  </MenuItem>
                                )}
                              </MenuList>
                            </Menu>
                          </HStack>
                        </Td>
                      </Tr>
                    );
                  })}
                </Tbody>
              </Table>
            </TableContainer>
          )}

          {filteredList.length > 0 && (
            <Flex justify="space-between" align="center" mt={4} flexWrap="wrap" gap={2}>
              <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                Showing {(currentPage - 1) * PAGE_SIZE + 1} – {Math.min(currentPage * PAGE_SIZE, filteredList.length)} of {filteredList.length} schools
              </Text>
              <Pagination
                totalPosts={filteredList.length}
                postsPerPage={PAGE_SIZE}
                currentPage={currentPage}
                paginate={setCurrentPage}
              />
            </Flex>
          )}
        </Box>

        {/* Right Rail: Engagement Process + Quick Actions */}
        <VStack spacing={4} align="stretch" minW={0} w="100%">
          <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={5}>
            <Text fontSize="15px" fontWeight="700" color={SPONSOR_COLORS.textHeading} mb={4}>
              Engagement Process
            </Text>

            <VStack spacing={3.5} align="stretch">
              {[
                "Select a preferred date & time (during school hours).",
                "School Admin reviews and confirms or suggests another time.",
                "Once confirmed, a Google Meet link is generated and shared with you.",
                "Join the session and mentor the students from the school.",
              ].map((stepText, idx) => (
                <HStack key={idx} align="flex-start" spacing={3}>
                  <Flex
                    w="24px"
                    h="24px"
                    rounded="full"
                    bg={SPONSOR_COLORS.primary}
                    color="#FFFFFF"
                    fontSize="12px"
                    fontWeight="700"
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    {idx + 1}
                  </Flex>
                  <Text fontSize="13px" color={SPONSOR_COLORS.textSecondary} lineHeight="1.5">
                    {stepText}
                  </Text>
                </HStack>
              ))}
            </VStack>
          </Box>

          <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={5}>
            <Text fontSize="15px" fontWeight="700" color={SPONSOR_COLORS.textHeading} mb={3}>
              Actions
            </Text>

            <VStack spacing={2.5} align="stretch">
              <Flex
                onClick={() => openScheduleModal()}
                cursor="pointer"
                p={3}
                rounded="8px"
                bg={SPONSOR_COLORS.primaryLight}
                border="1px solid"
                borderColor={SPONSOR_COLORS.primaryBorder}
                justify="space-between"
                align="center"
                _hover={{ bg: "#DCFCE7" }}
              >
                <HStack spacing={2.5}>
                  <Icon as={FiCalendar} color={SPONSOR_COLORS.primaryDark} />
                  <Text fontSize="13px" fontWeight="600" color={SPONSOR_COLORS.primaryDeep}>
                    Schedule Engagement
                  </Text>
                </HStack>
                <Icon as={FiChevronRight} color={SPONSOR_COLORS.primaryDark} />
              </Flex>

              <Flex
                onClick={() => setTabIndex(1)}
                cursor="pointer"
                p={3}
                rounded="8px"
                border="1px solid"
                borderColor={SPONSOR_COLORS.border}
                justify="space-between"
                align="center"
                _hover={{ bg: "#F9FAFB" }}
              >
                <HStack spacing={2.5}>
                  <Icon as={FiClock} color={SPONSOR_COLORS.textSecondary} />
                  <Text fontSize="13px" fontWeight="600" color={SPONSOR_COLORS.textHeading}>
                    View Engagement History
                  </Text>
                </HStack>
                <Icon as={FiChevronRight} color={SPONSOR_COLORS.textMuted} />
              </Flex>
            </VStack>
          </Box>
        </VStack>
      </Grid>

      {/* Schedule Engagement Modal */}
      <Modal isOpen={isScheduleOpen} onClose={() => setIsScheduleOpen(false)} size="md" isCentered>
        <ModalOverlay />
        <ModalContent rounded="14px" mx={3}>
          <ModalHeader pb={1}>
            <Text fontSize="18px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
              Schedule School Mentorship
            </Text>
            <Text fontSize="13px" fontWeight="400" color={SPONSOR_COLORS.textMuted}>
              Propose a school-hours session. The School Admin will confirm or suggest another slot.
            </Text>
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody py={4}>
            <VStack spacing={3.5}>
              <FormControl isRequired>
                <FormLabel fontSize="13px" fontWeight="600">School</FormLabel>
                <Select
                  size="sm"
                  rounded="8px"
                  value={scheduleForm.schoolName}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, schoolName: e.target.value })}
                >
                  {engagements.length === 0 ? (
                    <option value="">No sponsored schools available</option>
                  ) : (
                    engagements.map((e) => (
                      <option key={e.id} value={e.schoolName}>
                        {e.schoolName} ({e.studentsCount} student{e.studentsCount > 1 ? "s" : ""})
                      </option>
                    ))
                  )}
                </Select>
              </FormControl>

              <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap={3} w="100%">
                <FormControl isRequired>
                  <FormLabel fontSize="13px" fontWeight="600">Preferred Date</FormLabel>
                  <Input
                    size="sm"
                    rounded="8px"
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={scheduleForm.proposedDate}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, proposedDate: e.target.value })}
                  />
                </FormControl>

                <FormControl isRequired>
                  <FormLabel fontSize="13px" fontWeight="600">School Hours Slot</FormLabel>
                  <Select
                    size="sm"
                    rounded="8px"
                    value={scheduleForm.timeWindow}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, timeWindow: e.target.value })}
                  >
                    {SCHOOL_HOUR_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap={3} w="100%">
                <FormControl>
                  <FormLabel fontSize="13px" fontWeight="600">Term</FormLabel>
                  <Select
                    size="sm"
                    rounded="8px"
                    value={scheduleForm.term}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, term: e.target.value })}
                  >
                    <option value="First Term">First Term</option>
                    <option value="Second Term">Second Term</option>
                    <option value="Third Term">Third Term</option>
                  </Select>
                </FormControl>

                <FormControl>
                  <FormLabel fontSize="13px" fontWeight="600">Session Topic</FormLabel>
                  <Input
                    size="sm"
                    rounded="8px"
                    value={scheduleForm.topic}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, topic: e.target.value })}
                  />
                </FormControl>
              </Grid>

              <FormControl>
                <FormLabel fontSize="13px" fontWeight="600">Notes for School Admin</FormLabel>
                <Textarea
                  size="sm"
                  rows={2}
                  rounded="8px"
                  placeholder="Optional agenda or preparation notes..."
                  value={scheduleForm.notes}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, notes: e.target.value })}
                />
              </FormControl>
            </VStack>
          </ModalBody>
          <ModalFooter gap={2}>
            <ChakraButton size="sm" variant="outline" onClick={() => setIsScheduleOpen(false)}>
              Cancel
            </ChakraButton>
            <ChakraButton
              size="sm"
              bg={SPONSOR_COLORS.primary}
              color="#FFFFFF"
              _hover={{ bg: SPONSOR_COLORS.primaryDark }}
              isLoading={isSaving}
              isDisabled={engagements.length === 0}
              onClick={handleSubmitSchedule}
            >
              Submit Proposal
            </ChakraButton>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Session Details Modal */}
      <Modal isOpen={Boolean(selectedSession)} onClose={() => setSelectedSession(null)} size="md" isCentered>
        <ModalOverlay />
        <ModalContent rounded="14px" mx={3}>
          <ModalHeader pb={2}>
            <Text fontSize="17px" fontWeight="700">{selectedSession?.schoolName}</Text>
            <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
              School-mediated mentorship details
            </Text>
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={5} fontSize="13px">
            {selectedSession && (
              <VStack align="stretch" spacing={3}>
                <HStack justify="space-between">
                  <Text color={SPONSOR_COLORS.textMuted}>Status</Text>
                  <Badge
                    px={2.5}
                    py={0.5}
                    rounded="full"
                    textTransform="none"
                    bg={getStatusBadge(selectedSession.status).bg}
                    color={getStatusBadge(selectedSession.status).color}
                  >
                    {selectedSession.status}
                  </Badge>
                </HStack>
                <HStack justify="space-between">
                  <Text color={SPONSOR_COLORS.textMuted}>Sponsored Students</Text>
                  <Text fontWeight="600">{selectedSession.studentsCount}</Text>
                </HStack>
                <HStack justify="space-between">
                  <Text color={SPONSOR_COLORS.textMuted}>Proposed / Confirmed Slot</Text>
                  <Text fontWeight="600">
                    {selectedSession.nextEngagement
                      ? `${formatShortDate(selectedSession.nextEngagement)} (${selectedSession.timeWindow || "School Hours"})`
                      : "Not Scheduled"}
                  </Text>
                </HStack>
                {selectedSession.topic && (
                  <HStack justify="space-between">
                    <Text color={SPONSOR_COLORS.textMuted}>Topic</Text>
                    <Text fontWeight="600">{selectedSession.topic}</Text>
                  </HStack>
                )}

                {selectedSession.meetLink ? (
                  <Box p={3} rounded="10px" bg={SPONSOR_COLORS.primaryLight} border="1px solid" borderColor={SPONSOR_COLORS.primaryBorder}>
                    <HStack justify="space-between">
                      <HStack spacing={2}>
                        <Icon as={FiVideo} color={SPONSOR_COLORS.primaryDark} />
                        <Text fontWeight="700" color={SPONSOR_COLORS.primaryDeep}>
                          Google Meet Ready
                        </Text>
                      </HStack>
                      <ChakraButton
                        as="a"
                        href={selectedSession.meetLink}
                        target="_blank"
                        rel="noreferrer"
                        size="xs"
                        bg={SPONSOR_COLORS.primary}
                        color="#FFFFFF"
                        rightIcon={<FiExternalLink />}
                      >
                        Join Meet
                      </ChakraButton>
                    </HStack>
                  </Box>
                ) : (
                  <Box p={3} rounded="10px" bg="#F9FAFB" border="1px solid" borderColor={SPONSOR_COLORS.border}>
                    <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                      Once the School Admin confirms your proposed school-hours time, a Google Meet link will appear here automatically.
                    </Text>
                  </Box>
                )}
              </VStack>
            )}
          </ModalBody>
        </ModalContent>
      </Modal>
    </MainLayout>
  );
}

