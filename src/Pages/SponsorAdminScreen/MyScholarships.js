import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import MainLayout from "../../DashboardLayout";
import {
  Box,
  Flex,
  Grid,
  HStack,
  VStack,
  Text,
  Progress,
  Badge,
  Input,
  InputGroup,
  InputLeftElement,
  Select,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  TabIndicator,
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
  Button as ChakraButton,
  Icon,
  IconButton,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
} from "@chakra-ui/react";
import {
  FiPlus,
  FiSearch,
  FiMapPin,
  FiTarget,
  FiUserPlus,
  FiCreditCard,
  FiMoreVertical,
} from "react-icons/fi";
import { HiOutlineAcademicCap } from "react-icons/hi";
import Preloader from "../../Components/Preloader";
import ShowToast from "../../Components/ToastNotification";
import ManageScholarshipModal from "./ManageScholarshipModal";
import { createScholarshipApi } from "../../Utils/ApiCall";
import {
  SPONSOR_COLORS,
  loadSponsorPortalBundle,
  saveScholarshipOverride,
  recordSponsorActivity,
  formatNaira,
} from "../../Utils/sponsorPortalService";

export default function MyScholarships() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);

  const [scholarships, setScholarships] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [activities, setActivities] = useState([]);
  const [splitConfig, setSplitConfig] = useState({ feePercent: 5, schoolPercent: 95 });

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("All");
  const [aspirationFilter, setAspirationFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // Create modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    purpose: "",
    location: "",
    aspiration: "",
    motivation: "",
  });

  // Manage modal
  const [selectedScholarshipId, setSelectedScholarshipId] = useState(null);
  const [manageSection, setManageSection] = useState("details");
  const [isManageOpen, setIsManageOpen] = useState(false);

  const [showToast, setShowToast] = useState({ show: false, message: "", status: "" });

  const triggerToast = useCallback((message, status = "success") => {
    setShowToast({ show: true, message, status });
    setTimeout(() => setShowToast({ show: false, message: "", status: "" }), 3500);
  }, []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const bundle = await loadSponsorPortalBundle({
        includeActiveScholarships: true,
        includeAllScholarships: true,
        includeHistory: true,
      });
      setScholarships(bundle.scholarships);
      setTransactions(bundle.transactions);
      setActivities(bundle.activities);
      setSplitConfig(bundle.splitConfig);
    } catch (err) {
      console.error("Failed to load scholarships:", err);
      triggerToast(err?.message || "Failed to load scholarships.", "error");
    } finally {
      setIsLoading(false);
    }
  }, [triggerToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle deep links ?create=true or ?manage=<id>
  useEffect(() => {
    if (searchParams.get("create") === "true") {
      setIsCreateOpen(true);
      searchParams.delete("create");
      setSearchParams(searchParams, { replace: true });
    }
    const manageId = searchParams.get("manage");
    if (manageId && scholarships.length > 0) {
      const found = scholarships.find((s) => String(s.id) === String(manageId));
      if (found) {
        setSelectedScholarshipId(found.id);
        setManageSection(searchParams.get("section") || "details");
        setIsManageOpen(true);
        searchParams.delete("manage");
        searchParams.delete("section");
        setSearchParams(searchParams, { replace: true });
      }
    }
  }, [searchParams, setSearchParams, scholarships]);

  const selectedScholarship = useMemo(
    () => scholarships.find((s) => String(s.id) === String(selectedScholarshipId)) || null,
    [scholarships, selectedScholarshipId]
  );

  const locationOptions = useMemo(() => {
    const vals = [...new Set(scholarships.map((s) => s.location).filter(Boolean))];
    return ["All", ...vals];
  }, [scholarships]);

  const aspirationOptions = useMemo(() => {
    const vals = [...new Set(scholarships.map((s) => s.aspiration).filter(Boolean))];
    return ["All", ...vals];
  }, [scholarships]);

  const filteredScholarships = useMemo(() => {
    return scholarships.filter((sch) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = sch.name?.toLowerCase().includes(q);
        const matchesType = sch.typeLabel?.toLowerCase().includes(q);
        const matchesSchool = sch.primarySchool?.toLowerCase().includes(q);
        if (!matchesName && !matchesType && !matchesSchool) return false;
      }
      if (locationFilter !== "All" && sch.location !== locationFilter) return false;
      if (aspirationFilter !== "All" && sch.aspiration !== aspirationFilter) return false;
      if (statusFilter === "Active" && !(sch.amountFunded > 0 || sch.status === "active")) {
        return false;
      }
      if (statusFilter === "Awaiting Funding" && !sch.isAwaitingFunding) return false;
      if (statusFilter === "Fully Funded" && sch.progressPercent < 100) return false;
      return true;
    });
  }, [scholarships, searchQuery, locationFilter, aspirationFilter, statusFilter]);

  const activeScholarships = useMemo(
    () =>
      filteredScholarships.filter(
        (sch) => String(sch.status).toLowerCase() !== "inactive" || sch.amountFunded > 0
      ),
    [filteredScholarships]
  );

  const awaitingFundingScholarships = useMemo(
    () => filteredScholarships.filter((sch) => sch.isAwaitingFunding),
    [filteredScholarships]
  );

  const handleOpenManage = (scholarship, section = "details") => {
    setSelectedScholarshipId(scholarship.id);
    setManageSection(section);
    setIsManageOpen(true);
  };

  const handleCreateSubmit = async () => {
    if (!formData.name.trim() || !formData.purpose.trim() || !formData.motivation.trim()) {
      triggerToast("Please fill in Scholarship Name, Type, and Description/Motivation.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        purpose: formData.purpose,
        motivation: formData.motivation.trim(),
        amount: "0",
      };

      const res = await createScholarshipApi(payload);
      const createdId = res?.data?.id || res?.data?.scholarship?.id;

      if (createdId) {
        saveScholarshipOverride(createdId, {
          location: formData.location || "Lagos, Nigeria",
          aspiration: formData.aspiration || "Engineering & Technology",
          description: formData.motivation.trim(),
        });
      }

      recordSponsorActivity({
        title: `"${formData.name.trim()}" created`,
        tag: "Scholarship Created",
        type: "scholarship",
        scholarshipId: createdId || null,
      });

      triggerToast("Scholarship successfully created!", "success");
      setIsCreateOpen(false);
      setFormData({
        name: "",
        purpose: "",
        location: "",
        aspiration: "",
        motivation: "",
      });
      await loadData();
    } catch (err) {
      triggerToast(err?.message || "Failed to create scholarship.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setLocationFilter("All");
    setAspirationFilter("All");
    setStatusFilter("All");
  };

  const renderScholarshipCards = (list) => {
    if (list.length === 0) {
      return (
        <VStack
          py={12}
          spacing={2}
          border="1px dashed"
          borderColor={SPONSOR_COLORS.border}
          rounded="12px"
          textAlign="center"
        >
          <Text fontSize="15px" fontWeight="600" color={SPONSOR_COLORS.textHeading}>
            No scholarships match your current view
          </Text>
          <Text fontSize="13px" color={SPONSOR_COLORS.textMuted} maxW="360px">
            Create a new scholarship or clear your filters to view all scholarships.
          </Text>
        </VStack>
      );
    }

    return (
      <VStack spacing={4} align="stretch">
        {list.map((sch) => {
          const isActiveBadge = sch.amountFunded > 0 || String(sch.status).toLowerCase() === "active";
          return (
            <Box
              key={sch.id}
              bg={SPONSOR_COLORS.bgCard}
              border="1px solid"
              borderColor={SPONSOR_COLORS.border}
              rounded="12px"
              p={{ base: 4, md: 5 }}
              _hover={{ borderColor: SPONSOR_COLORS.primaryBorder }}
              transition="all 0.2s"
            >
              <Grid
                templateColumns={{ base: "1fr", lg: "1.6fr 0.7fr 0.9fr 1fr auto" }}
                gap={4}
                alignItems="center"
              >
                {/* Scholarship Title & Metadata */}
                <HStack align="flex-start" spacing={3.5}>
                  <Flex
                    w="46px"
                    h="46px"
                    rounded="10px"
                    bg={SPONSOR_COLORS.primaryLight}
                    color={SPONSOR_COLORS.primary}
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    <Icon as={HiOutlineAcademicCap} boxSize={6} />
                  </Flex>
                  <Box>
                    <Text fontSize="16px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                      {sch.name}
                    </Text>
                    <Text fontSize="13px" color={SPONSOR_COLORS.textMuted}>
                      {sch.typeLabel}
                    </Text>

                    <VStack align="flex-start" spacing={1} mt={2} fontSize="12px" color={SPONSOR_COLORS.textSecondary}>
                      <HStack spacing={1.5}>
                        <Icon as={FiMapPin} color={SPONSOR_COLORS.textMuted} boxSize={3.5} />
                        <Text>{sch.location || "Nigeria"}</Text>
                      </HStack>
                      <HStack spacing={1.5}>
                        <Icon as={FiTarget} color={SPONSOR_COLORS.textMuted} boxSize={3.5} />
                        <Text>{sch.aspiration || "All Aspirations"}</Text>
                      </HStack>
                    </VStack>

                    <Badge
                      mt={2.5}
                      px={3}
                      py={0.5}
                      rounded="full"
                      fontSize="11px"
                      fontWeight="600"
                      textTransform="none"
                      bg={isActiveBadge ? SPONSOR_COLORS.primaryLight : SPONSOR_COLORS.warningBg}
                      color={isActiveBadge ? SPONSOR_COLORS.primaryDark : SPONSOR_COLORS.warningText}
                    >
                      ● {isActiveBadge ? "Active" : "Awaiting Funding"}
                    </Badge>
                  </Box>
                </HStack>

                {/* Students Breakdown */}
                <Box>
                  <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                    Students
                  </Text>
                  <Text fontSize="20px" fontWeight="700" color={SPONSOR_COLORS.textPrimary} mb={1}>
                    {sch.totalStudents}
                  </Text>
                  <VStack align="flex-start" spacing={0.5} fontSize="12px">
                    <HStack spacing={1.5}>
                      <Box w="7px" h="7px" rounded="full" bg={SPONSOR_COLORS.primary} />
                      <Text color={SPONSOR_COLORS.textSecondary}>Funded: {sch.fundedCount}</Text>
                    </HStack>
                    <HStack spacing={1.5}>
                      <Box w="7px" h="7px" rounded="full" bg={SPONSOR_COLORS.warningDot} />
                      <Text color={SPONSOR_COLORS.textSecondary}>Pending: {sch.pendingCount}</Text>
                    </HStack>
                  </VStack>
                </Box>

                {/* Total Commitment & Amount Funded */}
                <Box>
                  <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                    Total Commitment
                  </Text>
                  <Text fontSize="17px" fontWeight="700" color={SPONSOR_COLORS.textPrimary} mb={2}>
                    {formatNaira(sch.totalCommitment)}
                  </Text>
                  <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                    Amount Funded
                  </Text>
                  <Text fontSize="15px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                    {formatNaira(sch.amountFunded)}
                  </Text>
                </Box>

                {/* Funding Progress */}
                <Box>
                  <Flex justify="space-between" align="center" mb={2}>
                    <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                      Funding Progress
                    </Text>
                    <Text fontSize="15px" fontWeight="700" color={SPONSOR_COLORS.primaryDark}>
                      {sch.progressPercent}%
                    </Text>
                  </Flex>
                  <Progress
                    value={sch.progressPercent}
                    size="sm"
                    rounded="full"
                    bg="#E5E7EB"
                    sx={{ "& > div": { background: SPONSOR_COLORS.primary } }}
                  />
                </Box>

                {/* Action Stack */}
                <Flex direction="column" gap={2} minW={{ base: "100%", lg: "190px" }}>
                  <HStack spacing={2}>
                    <ChakraButton
                      flex="1"
                      size="sm"
                      bg={SPONSOR_COLORS.primary}
                      color="#FFFFFF"
                      _hover={{ bg: SPONSOR_COLORS.primaryDark }}
                      fontSize="12px"
                      fontWeight="600"
                      onClick={() => handleOpenManage(sch, "details")}
                    >
                      Manage Scholarship
                    </ChakraButton>

                    <Menu isLazy>
                      <MenuButton
                        as={IconButton}
                        icon={<FiMoreVertical />}
                        size="sm"
                        variant="ghost"
                        aria-label="More options"
                      />
                      <MenuList fontSize="13px">
                        <MenuItem onClick={() => handleOpenManage(sch, "details")}>
                          Manage Details & Students
                        </MenuItem>
                        <MenuItem onClick={() => handleOpenManage(sch, "funding")}>
                          Funding & Split Breakdown
                        </MenuItem>
                        <MenuItem
                          onClick={() =>
                            navigate(`/sponsor-admin/funding-history/${sch.id}`)
                          }
                        >
                          View Funds History
                        </MenuItem>
                      </MenuList>
                    </Menu>
                  </HStack>

                  <ChakraButton
                    size="sm"
                    variant="outline"
                    borderColor={SPONSOR_COLORS.borderLight}
                    color={SPONSOR_COLORS.textHeading}
                    leftIcon={<FiUserPlus />}
                    fontSize="12px"
                    onClick={() =>
                      navigate(`/sponsor-admin/discoverstudents?scholarshipId=${sch.id}`)
                    }
                  >
                    Add Student
                  </ChakraButton>

                  <ChakraButton
                    size="sm"
                    variant="outline"
                    borderColor={SPONSOR_COLORS.primaryBorder}
                    color={SPONSOR_COLORS.primaryDark}
                    leftIcon={<FiCreditCard />}
                    fontSize="12px"
                    _hover={{ bg: SPONSOR_COLORS.primaryLight }}
                    onClick={() => handleOpenManage(sch, "funding")}
                  >
                    Fund Students
                  </ChakraButton>
                </Flex>
              </Grid>
            </Box>
          );
        })}
      </VStack>
    );
  };

  return (
    <MainLayout>
      {isLoading && <Preloader />}
      {showToast.show && (
        <ShowToast message={showToast.message} status={showToast.status} show={showToast.show} />
      )}

      {/* Header */}
      <Flex
        justify="space-between"
        align={{ base: "flex-start", md: "center" }}
        direction={{ base: "column", md: "row" }}
        gap={3}
        mb={5}
      >
        <Box>
          <Text fontSize={{ base: "20px", md: "23px" }} fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
            My Scholarships{" "}
            <Box as="span" fontWeight="400" color={SPONSOR_COLORS.textMuted}>
              ({scholarships.length})
            </Box>
          </Text>
          <Text mt={1} fontSize="14px" color={SPONSOR_COLORS.textMuted}>
            Manage your scholarships, add students, track funding and monitor progress.
          </Text>
        </Box>

        <ChakraButton
          bg={SPONSOR_COLORS.primary}
          color="#FFFFFF"
          _hover={{ bg: SPONSOR_COLORS.primaryDark }}
          leftIcon={<FiPlus />}
          size="md"
          px={5}
          rounded="8px"
          fontSize="14px"
          fontWeight="600"
          w={{ base: "100%", md: "auto" }}
          onClick={() => setIsCreateOpen(true)}
        >
          Create Scholarship
        </ChakraButton>
      </Flex>

      {/* Search & Filter Bar */}
      <Box
        bg={SPONSOR_COLORS.bgCard}
        border="1px solid"
        borderColor={SPONSOR_COLORS.border}
        rounded="12px"
        p={4}
        mb={5}
      >
        <Grid
          templateColumns={{ base: "1fr", sm: "1fr 1fr", lg: "2fr 1fr 1fr 1fr auto" }}
          gap={3}
          alignItems="center"
        >
          <InputGroup size="sm">
            <InputLeftElement pointerEvents="none">
              <FiSearch color="#9CA3AF" />
            </InputLeftElement>
            <Input
              placeholder="Search scholarships..."
              rounded="8px"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </InputGroup>

          <Select
            size="sm"
            rounded="8px"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
          >
            {locationOptions.map((loc) => (
              <option key={loc} value={loc}>
                Location: {loc}
              </option>
            ))}
          </Select>

          <Select
            size="sm"
            rounded="8px"
            value={aspirationFilter}
            onChange={(e) => setAspirationFilter(e.target.value)}
          >
            {aspirationOptions.map((asp) => (
              <option key={asp} value={asp}>
                Aspiration: {asp}
              </option>
            ))}
          </Select>

          <Select
            size="sm"
            rounded="8px"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">Status: All</option>
            <option value="Active">Status: Active</option>
            <option value="Awaiting Funding">Status: Awaiting Funding</option>
            <option value="Fully Funded">Status: Fully Funded</option>
          </Select>

          <ChakraButton
            size="sm"
            variant="ghost"
            color={SPONSOR_COLORS.primaryDark}
            fontWeight="600"
            onClick={clearFilters}
          >
            Clear Filters
          </ChakraButton>
        </Grid>
      </Box>

      {/* Tabs */}
      <Tabs index={tabIndex} onChange={setTabIndex}>
        <TabList borderBottomColor={SPONSOR_COLORS.border} overflowX="auto" overflowY="hidden">
          <Tab
            fontSize="14px"
            fontWeight="600"
            _selected={{ color: SPONSOR_COLORS.primaryDark }}
            _focus={{ outline: "none" }}
            whiteSpace="nowrap"
          >
            Active Scholarships ({activeScholarships.length})
          </Tab>
          <Tab
            fontSize="14px"
            fontWeight="600"
            _selected={{ color: SPONSOR_COLORS.primaryDark }}
            _focus={{ outline: "none" }}
            whiteSpace="nowrap"
          >
            Awaiting Funding ({awaitingFundingScholarships.length})
          </Tab>
        </TabList>
        <TabIndicator mt="-1.5px" height="2px" bg={SPONSOR_COLORS.primary} borderRadius="1px" />

        <TabPanels mt={4}>
          <TabPanel p={0}>{renderScholarshipCards(activeScholarships)}</TabPanel>
          <TabPanel p={0}>{renderScholarshipCards(awaitingFundingScholarships)}</TabPanel>
        </TabPanels>
      </Tabs>

      {/* Create Scholarship Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} size="lg" isCentered>
        <ModalOverlay />
        <ModalContent rounded="14px" mx={3}>
          <ModalHeader textAlign="center" pb={1}>
            <Text fontSize="19px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
              Create Scholarship
            </Text>
            <Text fontSize="13px" fontWeight="400" color={SPONSOR_COLORS.textMuted}>
              Create a named scholarship, then discover and add students to fund.
            </Text>
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody py={4}>
            <VStack spacing={4}>
              <FormControl isRequired>
                <FormLabel fontSize="13px" fontWeight="600">
                  Scholarship Name
                </FormLabel>
                <Input
                  size="sm"
                  rounded="8px"
                  placeholder="e.g. Elizabeth Adeleke Scholarship"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel fontSize="13px" fontWeight="600">
                  Scholarship Type / Purpose
                </FormLabel>
                <Select
                  size="sm"
                  rounded="8px"
                  placeholder="Select Scholarship Type"
                  value={formData.purpose}
                  onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                >
                  <option value="memorial">Memorial</option>
                  <option value="personal">Personal</option>
                  <option value="representing a group">Representing a group</option>
                  <option value="representing a place">Representing a place</option>
                  <option value="others">Others</option>
                </Select>
              </FormControl>

              <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap={3} w="100%">
                <FormControl>
                  <FormLabel fontSize="13px" fontWeight="600">
                    Target Location
                  </FormLabel>
                  <Select
                    size="sm"
                    rounded="8px"
                    placeholder="Select Location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  >
                    <option value="Lagos, Nigeria">Lagos, Nigeria</option>
                    <option value="Abuja (FCT), Nigeria">Abuja (FCT), Nigeria</option>
                    <option value="Oyo, Nigeria">Oyo, Nigeria</option>
                    <option value="Rivers, Nigeria">Rivers, Nigeria</option>
                    <option value="Ogun, Nigeria">Ogun, Nigeria</option>
                    <option value="All Locations">All Locations</option>
                  </Select>
                </FormControl>

                <FormControl>
                  <FormLabel fontSize="13px" fontWeight="600">
                    Aspiration / Field of Interest
                  </FormLabel>
                  <Select
                    size="sm"
                    rounded="8px"
                    placeholder="Select Field"
                    value={formData.aspiration}
                    onChange={(e) => setFormData({ ...formData, aspiration: e.target.value })}
                  >
                    <option value="Engineering & Technology">Engineering & Technology</option>
                    <option value="Medicine & Health Sciences">Medicine & Health Sciences</option>
                    <option value="Computer Science & AI">Computer Science & AI</option>
                    <option value="Business & Finance">Business & Finance</option>
                    <option value="Arts & Humanities">Arts & Humanities</option>
                    <option value="All Aspirations">All Aspirations</option>
                  </Select>
                </FormControl>
              </Grid>

              <FormControl isRequired>
                <FormLabel fontSize="13px" fontWeight="600">
                  Motivation / Description
                </FormLabel>
                <Textarea
                  size="sm"
                  rows={3}
                  rounded="8px"
                  placeholder="What motivates you to sponsor students?"
                  value={formData.motivation}
                  onChange={(e) => setFormData({ ...formData, motivation: e.target.value })}
                />
              </FormControl>
            </VStack>
          </ModalBody>

          <ModalFooter gap={2}>
            <ChakraButton size="sm" variant="outline" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </ChakraButton>
            <ChakraButton
              size="sm"
              bg={SPONSOR_COLORS.primary}
              color="#FFFFFF"
              _hover={{ bg: SPONSOR_COLORS.primaryDark }}
              isLoading={isSubmitting}
              onClick={handleCreateSubmit}
            >
              Create Scholarship
            </ChakraButton>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Manage Scholarship Modal (Pages 2a & 2b) */}
      <ManageScholarshipModal
        isOpen={isManageOpen}
        onClose={() => setIsManageOpen(false)}
        scholarship={selectedScholarship}
        transactions={transactions}
        activities={activities}
        splitConfig={splitConfig}
        initialSection={manageSection}
        onUpdated={loadData}
        onNotify={triggerToast}
      />
    </MainLayout>
  );
}
