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
  Select,
  Badge,
  Checkbox,
  Radio,
  Switch,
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
  Tooltip,
} from "@chakra-ui/react";
import {
  FiFilter,
  FiRefreshCw,
  FiX,
  FiPlus,
  FiEye,
  FiList,
  FiGrid,
  FiMapPin,
  FiInfo,
} from "react-icons/fi";
import Preloader from "../../Components/Preloader";
import ShowToast from "../../Components/ToastNotification";
import Pagination from "../../Components/Pagination";
import {
  getAllSponsorStudentsApi,
  AddStudentToScholarshipApi,
} from "../../Utils/ApiCall";
import {
  SPONSOR_COLORS,
  GREEN_CHECKBOX_SX,
  GREEN_SWITCH_SX,
  GREEN_RADIO_SX,
  loadSponsorPortalBundle,
  cacheStudentMetadata,
  saveScholarshipOverride,
  getScholarshipOverrides,
  recordSponsorActivity,
  formatNaira,
  getInitials,
} from "../../Utils/sponsorPortalService";

const PAGE_SIZE = 10;

const parseScore = (val) => {
  if (val === null || val === undefined) return 0;
  const num = parseFloat(String(val).replace("%", "").trim());
  return Number.isNaN(num) ? 0 : num;
};

const normalizeDiscoverStudent = (item) => {
  const schoolObj = item?.school || item?.School || {};
  const location =
    item?.location ||
    item?.state ||
    schoolObj?.state ||
    [schoolObj?.city, schoolObj?.state].filter(Boolean).join(", ") ||
    "Lagos";

  const aspiration =
    item?.intended_field_of_study ||
    item?.aspiration ||
    item?.field_of_interest?.[0] ||
    item?.fund_request_reason ||
    "General Studies";

  return {
    request_id: item?.request_id || item?.id,
    student_id: item?.student_id || item?.id,
    full_name: item?.student_full_name || item?.full_name || "Student",
    class_level: item?.class_level || item?.class || "—",
    aspiration,
    school_name: item?.school_name || schoolObj?.school_name || schoolObj?.name || "Partner School",
    location,
    essay_score: parseScore(item?.essay_score ?? item?.essay_rating ?? 0),
    essay_score_label: `${parseScore(item?.essay_score ?? item?.essay_rating ?? 0)}%`,
    amount: Number(item?.total_amount_requested ?? item?.amount ?? item?.amount_needed ?? 0) || 0,
    fund_request_reason: item?.fund_request_reason || "Tuition & Stationery",
    raw: item,
  };
};

export default function DiscoverStudents() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedScholarshipId = searchParams.get("scholarshipId");

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [students, setStudents] = useState([]);
  const [scholarships, setScholarships] = useState([]);
  const [preferences, setPreferences] = useState({
    location: "",
    primaryAspiration: "",
  });

  // Backend preference toggles (sent to GET /sponsor-admin/all-students)
  const [isLocationFiltered, setIsLocationFiltered] = useState(true);
  const [isAspirationFiltered, setIsAspirationFiltered] = useState(true);

  // Filters
  const [locationFilter, setLocationFilter] = useState("All");
  const [aspirationFilter, setAspirationFilter] = useState("All");
  const [classFilter, setClassFilter] = useState("All");
  const [schoolFilter, setSchoolFilter] = useState("All");
  const [essayFilter, setEssayFilter] = useState("All");
  const [sortBy, setSortBy] = useState("essay_desc");
  const [viewMode, setViewMode] = useState("table");
  const [currentPage, setCurrentPage] = useState(1);

  // Selection & Modal
  const [selectedRequestIds, setSelectedRequestIds] = useState([]);
  const [modalRequestIds, setModalRequestIds] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [targetScholarshipId, setTargetScholarshipId] = useState("");

  const [showToast, setShowToast] = useState({ show: false, message: "", status: "" });

  const triggerToast = (message, status = "success") => {
    setShowToast({ show: true, message, status });
    setTimeout(() => setShowToast({ show: false, message: "", status: "" }), 3500);
  };

  const loadPageData = useCallback(async () => {
    setIsLoading(true);
    try {
      const bundle = await loadSponsorPortalBundle({
        includePreferences: true,
        includeActiveScholarships: true,
        includeAllScholarships: true,
      });
      setScholarships(bundle.scholarships);
      setPreferences(bundle.preferences || {});

      const initialSch =
        (preselectedScholarshipId &&
          bundle.scholarships.find((s) => String(s.id) === String(preselectedScholarshipId))) ||
        bundle.scholarships[0] ||
        null;

      if (initialSch) {
        setTargetScholarshipId(initialSch.id);
      }

      const schIdForApi = initialSch?.id || "";
      const apiRes = await getAllSponsorStudentsApi(
        1,
        100,
        isLocationFiltered ? "true" : "false",
        "false",
        isAspirationFiltered ? "true" : "false",
        schIdForApi
      );

      const rawList = apiRes?.data?.students || apiRes?.students || [];
      const normalized = rawList.map(normalizeDiscoverStudent);
      cacheStudentMetadata(normalized);
      setStudents(normalized);
    } catch (err) {
      console.error("Failed to load discover students:", err);
      triggerToast(err?.message || "Failed to load approved students.", "error");
    } finally {
      setIsLoading(false);
    }
  }, [preselectedScholarshipId, isLocationFiltered, isAspirationFiltered]);

  useEffect(() => {
    loadPageData();
  }, [loadPageData]);

  // Dynamic dropdown options from live data
  const locationOptions = useMemo(() => {
    const set = new Set(students.map((s) => s.location).filter(Boolean));
    if (locationFilter !== "All") set.add(locationFilter);
    return ["All", ...Array.from(set)];
  }, [students, locationFilter]);

  const aspirationOptions = useMemo(() => {
    const set = new Set(students.map((s) => s.aspiration).filter(Boolean));
    if (aspirationFilter !== "All") set.add(aspirationFilter);
    return ["All", ...Array.from(set)];
  }, [students, aspirationFilter]);

  const classOptions = useMemo(() => {
    const set = new Set(students.map((s) => s.class_level).filter((v) => v && v !== "—"));
    return ["All", ...Array.from(set)];
  }, [students]);

  const schoolOptions = useMemo(() => {
    const set = new Set(students.map((s) => s.school_name).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [students]);

  const filteredAndSortedStudents = useMemo(() => {
    const filtered = students.filter((st) => {
      if (
        locationFilter !== "All" &&
        !st.location.toLowerCase().includes(locationFilter.toLowerCase())
      ) {
        return false;
      }
      if (
        aspirationFilter !== "All" &&
        !st.aspiration.toLowerCase().includes(aspirationFilter.toLowerCase())
      ) {
        return false;
      }
      if (classFilter !== "All" && st.class_level !== classFilter) {
        return false;
      }
      if (schoolFilter !== "All" && st.school_name !== schoolFilter) {
        return false;
      }
      if (essayFilter !== "All") {
        const minScore = Number(essayFilter);
        if (st.essay_score < minScore) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    if (sortBy === "essay_desc") sorted.sort((a, b) => b.essay_score - a.essay_score);
    if (sortBy === "amount_asc") sorted.sort((a, b) => a.amount - b.amount);
    if (sortBy === "amount_desc") sorted.sort((a, b) => b.amount - a.amount);
    if (sortBy === "name_asc") sorted.sort((a, b) => a.full_name.localeCompare(b.full_name));

    return sorted;
  }, [
    students,
    locationFilter,
    aspirationFilter,
    classFilter,
    schoolFilter,
    essayFilter,
    sortBy,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [locationFilter, aspirationFilter, classFilter, schoolFilter, essayFilter, sortBy]);

  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredAndSortedStudents.slice(start, start + PAGE_SIZE);
  }, [filteredAndSortedStudents, currentPage]);

  const activeFilters = useMemo(() => {
    const chips = [];
    if (locationFilter !== "All") {
      chips.push({ key: "location", label: `Location: ${locationFilter}`, clear: () => setLocationFilter("All") });
    }
    if (aspirationFilter !== "All") {
      chips.push({ key: "aspiration", label: `Aspiration: ${aspirationFilter}`, clear: () => setAspirationFilter("All") });
    }
    if (classFilter !== "All") {
      chips.push({ key: "class", label: `Class: ${classFilter}`, clear: () => setClassFilter("All") });
    }
    if (schoolFilter !== "All") {
      chips.push({ key: "school", label: `School: ${schoolFilter}`, clear: () => setSchoolFilter("All") });
    }
    if (essayFilter !== "All") {
      chips.push({ key: "essay", label: `Essay Score: ${essayFilter}%+`, clear: () => setEssayFilter("All") });
    }
    return chips;
  }, [locationFilter, aspirationFilter, classFilter, schoolFilter, essayFilter]);

  const resetFilters = () => {
    setIsLocationFiltered(true);
    setIsAspirationFiltered(true);
    setLocationFilter("All");
    setAspirationFilter("All");
    setClassFilter("All");
    setSchoolFilter("All");
    setEssayFilter("All");
  };

  const toggleSelectOne = (requestId) => {
    setSelectedRequestIds((prev) =>
      prev.includes(requestId)
        ? prev.filter((id) => id !== requestId)
        : [...prev, requestId]
    );
  };

  const toggleSelectPage = (checked) => {
    const pageIds = paginatedStudents.map((s) => s.request_id);
    if (checked) {
      setSelectedRequestIds((prev) => [...new Set([...prev, ...pageIds])]);
    } else {
      setSelectedRequestIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    }
  };

  const openAddModalFor = (requestIds) => {
    if (!requestIds || requestIds.length === 0) return;
    setModalRequestIds(requestIds);
    if (!targetScholarshipId && scholarships.length > 0) {
      setTargetScholarshipId(scholarships[0].id);
    }
    setIsModalOpen(true);
  };

  const selectedModalStudents = useMemo(
    () => students.filter((s) => modalRequestIds.includes(s.request_id)),
    [students, modalRequestIds]
  );

  const addedAmountSum = useMemo(
    () => selectedModalStudents.reduce((acc, s) => acc + (Number(s.amount) || 0), 0),
    [selectedModalStudents]
  );

  const handleConfirmAdd = async () => {
    if (!targetScholarshipId) {
      triggerToast("Please select a scholarship first.", "warning");
      return;
    }
    if (modalRequestIds.length === 0) {
      triggerToast("No student selected.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      await AddStudentToScholarshipApi(targetScholarshipId, modalRequestIds);

      // Persist added students locally too so scholarship total & student list immediately reflect additions
      const existingOverrides = getScholarshipOverrides()[targetScholarshipId] || {};
      const prevAdded = Array.isArray(existingOverrides.addedStudents)
        ? existingOverrides.addedStudents
        : [];
      const removedIds = (existingOverrides.removedRequestIds || []).filter(
        (id) => !modalRequestIds.includes(id)
      );

      const mergedMap = new Map();
      prevAdded.forEach((s) => mergedMap.set(s.request_id, s));
      selectedModalStudents.forEach((s) =>
        mergedMap.set(s.request_id, {
          id: s.student_id,
          request_id: s.request_id,
          student_id: s.student_id,
          full_name: s.full_name,
          class_level: s.class_level,
          intended_field_of_study: s.aspiration,
          school_name: s.school_name,
          school_location: s.location,
          amount: s.amount,
          is_funded: false,
        })
      );

      saveScholarshipOverride(targetScholarshipId, {
        addedStudents: Array.from(mergedMap.values()),
        removedRequestIds: removedIds,
      });

      const targetSch = scholarships.find((s) => String(s.id) === String(targetScholarshipId));
      recordSponsorActivity({
        title: `${modalRequestIds.length} student${modalRequestIds.length > 1 ? "s" : ""} added to "${targetSch?.name || "Scholarship"}"`,
        tag: "Students Added",
        type: "student",
        scholarshipId: targetScholarshipId,
      });

      triggerToast(
        `${modalRequestIds.length} student${modalRequestIds.length > 1 ? "s" : ""} added! Scholarship total updated.`,
        "success"
      );

      setIsModalOpen(false);
      setSelectedRequestIds([]);
      setTimeout(() => {
        navigate(`/sponsor-admin/myscholarships?manage=${targetScholarshipId}`);
      }, 900);
    } catch (err) {
      triggerToast(
        err?.response?.data?.message || err?.message || "Failed to add student(s) to scholarship.",
        "error"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const allPageSelected =
    paginatedStudents.length > 0 &&
    paginatedStudents.every((s) => selectedRequestIds.includes(s.request_id));

  const startNum = filteredAndSortedStudents.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endNum = Math.min(currentPage * PAGE_SIZE, filteredAndSortedStudents.length);

  return (
    <MainLayout>
      {isLoading && <Preloader />}
      {showToast.show && (
        <ShowToast message={showToast.message} status={showToast.status} show={showToast.show} />
      )}

      {/* Page Header */}
      <Box mb={5}>
        <Text fontSize={{ base: "20px", md: "23px" }} fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
          Discover Students{" "}
          <Box as="span" fontWeight="400" color={SPONSOR_COLORS.textMuted}>
            ({students.length})
          </Box>
        </Text>
        <Text mt={1} fontSize="14px" color={SPONSOR_COLORS.textMuted}>
          Find and support talented students. We've pre-set the filters to your scholarship preference, but you can adjust them to explore other great students.
        </Text>
      </Box>

      {/* Filter Students Card */}
      <Box
        bg={SPONSOR_COLORS.bgCard}
        border="1px solid"
        borderColor={SPONSOR_COLORS.border}
        rounded="12px"
        p={{ base: 4, md: 5 }}
        mb={5}
      >
        <Flex
          justify="space-between"
          align={{ base: "flex-start", lg: "center" }}
          direction={{ base: "column", lg: "row" }}
          gap={3}
          mb={4}
        >
          <HStack spacing={3} flexWrap="wrap">
            <HStack spacing={2}>
              <Icon as={FiFilter} color={SPONSOR_COLORS.primary} />
              <Text fontSize="15px" fontWeight="700" color={SPONSOR_COLORS.textHeading}>
                Filter Students
              </Text>
            </HStack>

            {(isLocationFiltered || isAspirationFiltered || preferences?.state || preselectedScholarshipId) && (
              <Badge
                px={3}
                py={1}
                rounded="full"
                fontSize="11px"
                fontWeight="600"
                textTransform="none"
                bg={SPONSOR_COLORS.primaryLight}
                color={SPONSOR_COLORS.primaryDark}
              >
                ★ Matching your Scholarship Preference
              </Badge>
            )}
          </HStack>

          <HStack spacing={3} flexWrap="wrap">
            <HStack spacing={1.5} fontSize="12px" color={SPONSOR_COLORS.textMuted}>
              <Icon as={FiInfo} />
              <Text>You can adjust the filters to view students outside your original preference.</Text>
            </HStack>

            <ChakraButton
              size="xs"
              variant="outline"
              borderColor={SPONSOR_COLORS.border}
              leftIcon={<FiRefreshCw />}
              onClick={resetFilters}
            >
              Reset Filters
            </ChakraButton>
          </HStack>
        </Flex>

        {/* Backend Preference Matching Bar */}
        <Grid templateColumns={{ base: "1fr", md: "1fr 1fr" }} gap={3} mb={4}>
          <Flex
            align="center"
            justify="space-between"
            gap={3}
            px={3.5}
            py={2.5}
            rounded="10px"
            border="1px solid"
            borderColor={isLocationFiltered ? SPONSOR_COLORS.primaryBorder : SPONSOR_COLORS.border}
            bg={isLocationFiltered ? SPONSOR_COLORS.primaryLight : SPONSOR_COLORS.bgSubtle}
          >
            <HStack spacing={2.5} align="flex-start">
              <Icon
                as={FiInfo}
                color={isLocationFiltered ? SPONSOR_COLORS.primaryDark : SPONSOR_COLORS.textMuted}
                boxSize={4}
                mt={0.5}
                flexShrink={0}
              />
              <Box>
                <Text fontSize="12px" fontWeight="600" color={SPONSOR_COLORS.textHeading}>
                  Match My Location Preference
                </Text>
                <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                  {isLocationFiltered
                    ? "Showing students matching your preferred location. Toggle off to view all locations."
                    : "Showing students across all locations."}
                </Text>
              </Box>
            </HStack>
            <Switch
              size="sm"
              isChecked={isLocationFiltered}
              onChange={() => setIsLocationFiltered((prev) => !prev)}
              sx={GREEN_SWITCH_SX}
              flexShrink={0}
            />
          </Flex>

          <Flex
            align="center"
            justify="space-between"
            gap={3}
            px={3.5}
            py={2.5}
            rounded="10px"
            border="1px solid"
            borderColor={isAspirationFiltered ? SPONSOR_COLORS.primaryBorder : SPONSOR_COLORS.border}
            bg={isAspirationFiltered ? SPONSOR_COLORS.primaryLight : SPONSOR_COLORS.bgSubtle}
          >
            <HStack spacing={2.5} align="flex-start">
              <Icon
                as={FiInfo}
                color={isAspirationFiltered ? SPONSOR_COLORS.primaryDark : SPONSOR_COLORS.textMuted}
                boxSize={4}
                mt={0.5}
                flexShrink={0}
              />
              <Box>
                <Text fontSize="12px" fontWeight="600" color={SPONSOR_COLORS.textHeading}>
                  Match My Academic Aspirations
                </Text>
                <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                  {isAspirationFiltered
                    ? "Filtering students by your academic aspirations. Toggle off to include all fields."
                    : "Showing students across all academic aspirations."}
                </Text>
              </Box>
            </HStack>
            <Switch
              size="sm"
              isChecked={isAspirationFiltered}
              onChange={() => setIsAspirationFiltered((prev) => !prev)}
              sx={GREEN_SWITCH_SX}
              flexShrink={0}
            />
          </Flex>
        </Grid>

        <Grid templateColumns={{ base: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(5, 1fr)" }} gap={3}>
          <Box>
            <Text fontSize="11px" fontWeight="600" color={SPONSOR_COLORS.textMuted} mb={1}>
              Location
            </Text>
            <Select
              size="sm"
              rounded="8px"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
            >
              {locationOptions.map((loc) => (
                <option key={loc} value={loc}>
                  {loc === "All" ? "All Locations" : loc}
                </option>
              ))}
            </Select>
          </Box>

          <Box>
            <Text fontSize="11px" fontWeight="600" color={SPONSOR_COLORS.textMuted} mb={1}>
              Aspiration / Field of Interest
            </Text>
            <Select
              size="sm"
              rounded="8px"
              value={aspirationFilter}
              onChange={(e) => setAspirationFilter(e.target.value)}
            >
              {aspirationOptions.map((asp) => (
                <option key={asp} value={asp}>
                  {asp === "All" ? "All Aspirations" : asp}
                </option>
              ))}
            </Select>
          </Box>

          <Box>
            <Text fontSize="11px" fontWeight="600" color={SPONSOR_COLORS.textMuted} mb={1}>
              Class Level
            </Text>
            <Select
              size="sm"
              rounded="8px"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            >
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>
                  {cls === "All" ? "All Levels" : cls}
                </option>
              ))}
            </Select>
          </Box>

          <Box>
            <Text fontSize="11px" fontWeight="600" color={SPONSOR_COLORS.textMuted} mb={1}>
              School
            </Text>
            <Select
              size="sm"
              rounded="8px"
              value={schoolFilter}
              onChange={(e) => setSchoolFilter(e.target.value)}
            >
              {schoolOptions.map((sch) => (
                <option key={sch} value={sch}>
                  {sch === "All" ? "All Schools" : sch}
                </option>
              ))}
            </Select>
          </Box>

          <Box>
            <Text fontSize="11px" fontWeight="600" color={SPONSOR_COLORS.textMuted} mb={1}>
              Essay Score
            </Text>
            <Select
              size="sm"
              rounded="8px"
              value={essayFilter}
              onChange={(e) => setEssayFilter(e.target.value)}
            >
              <option value="All">Any</option>
              <option value="80">80% and above</option>
              <option value="70">70% and above</option>
              <option value="60">60% and above</option>
            </Select>
          </Box>
        </Grid>

        {activeFilters.length > 0 && (
          <HStack spacing={2} mt={3} flexWrap="wrap">
            <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
              Active Filters:
            </Text>
            {activeFilters.map((chip) => (
              <HStack
                key={chip.key}
                spacing={1.5}
                px={2.5}
                py={1}
                rounded="full"
                bg={SPONSOR_COLORS.primaryLight}
                color={SPONSOR_COLORS.primaryDark}
                fontSize="12px"
                fontWeight="500"
              >
                <Text>{chip.label}</Text>
                <Box as="button" onClick={chip.clear} aria-label={`Remove ${chip.key}`}>
                  <FiX size={13} />
                </Box>
              </HStack>
            ))}
          </HStack>
        )}
      </Box>

      {/* Students Table / Grid Card */}
      <Box
        bg={SPONSOR_COLORS.bgCard}
        border="1px solid"
        borderColor={SPONSOR_COLORS.border}
        rounded="12px"
        p={{ base: 4, md: 5 }}
      >
        <Flex
          justify="space-between"
          align={{ base: "stretch", md: "center" }}
          direction={{ base: "column", md: "row" }}
          gap={3}
          mb={4}
        >
          <Text fontSize="17px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
            Students{" "}
            <Box as="span" fontWeight="400" color={SPONSOR_COLORS.textMuted}>
              ({filteredAndSortedStudents.length})
            </Box>
          </Text>

          <HStack spacing={2.5} flexWrap="wrap">
            <HStack spacing={1.5}>
              <Text fontSize="12px" color={SPONSOR_COLORS.textMuted} whiteSpace="nowrap">
                Sort by:
              </Text>
              <Select
                size="sm"
                rounded="8px"
                w={{ base: "180px", sm: "210px" }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="essay_desc">Essay Score (High to Low)</option>
                <option value="amount_asc">Funding Need (Low to High)</option>
                <option value="amount_desc">Funding Need (High to Low)</option>
                <option value="name_asc">Name (A - Z)</option>
              </Select>
            </HStack>

            <HStack spacing={1} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="8px" p={0.5}>
              <IconButton
                aria-label="Table view"
                icon={<FiList />}
                size="xs"
                bg={viewMode === "table" ? SPONSOR_COLORS.primaryLight : "transparent"}
                color={viewMode === "table" ? SPONSOR_COLORS.primaryDark : SPONSOR_COLORS.textMuted}
                onClick={() => setViewMode("table")}
              />
              <IconButton
                aria-label="Grid view"
                icon={<FiGrid />}
                size="xs"
                bg={viewMode === "grid" ? SPONSOR_COLORS.primaryLight : "transparent"}
                color={viewMode === "grid" ? SPONSOR_COLORS.primaryDark : SPONSOR_COLORS.textMuted}
                onClick={() => setViewMode("grid")}
              />
            </HStack>

            <ChakraButton
              size="sm"
              bg={selectedRequestIds.length > 0 ? SPONSOR_COLORS.primary : "#E5E7EB"}
              color={selectedRequestIds.length > 0 ? "#FFFFFF" : "#9CA3AF"}
              _hover={{
                bg: selectedRequestIds.length > 0 ? SPONSOR_COLORS.primaryDark : "#E5E7EB",
              }}
              leftIcon={<FiPlus />}
              isDisabled={selectedRequestIds.length === 0}
              onClick={() => openAddModalFor(selectedRequestIds)}
              w={{ base: "100%", sm: "auto" }}
            >
              Add to Scholarship
              {selectedRequestIds.length > 0 ? ` (${selectedRequestIds.length})` : ""}
            </ChakraButton>
          </HStack>
        </Flex>

        {filteredAndSortedStudents.length === 0 ? (
          <VStack py={12} spacing={2} textAlign="center">
            <Text fontSize="15px" fontWeight="600" color={SPONSOR_COLORS.textHeading}>
              No approved students match these filters
            </Text>
            <Text fontSize="13px" color={SPONSOR_COLORS.textMuted}>
              Try resetting or broadening your Location, Aspiration, or Essay Score filters.
            </Text>
            <ChakraButton size="sm" mt={2} variant="outline" onClick={resetFilters}>
              Reset Filters
            </ChakraButton>
          </VStack>
        ) : viewMode === "table" ? (
          <TableContainer border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px">
            <Table size="sm" variant="simple">
              <Thead bg="#F9FAFB">
                <Tr>
                  <Th w="36px">
                    <Checkbox
                      iconColor="#FFFFFF"
                      sx={GREEN_CHECKBOX_SX}
                      isChecked={allPageSelected}
                      onChange={(e) => toggleSelectPage(e.target.checked)}
                    />
                  </Th>
                  <Th fontSize="12px" textTransform="none">Student</Th>
                  <Th fontSize="12px" textTransform="none">Class Level</Th>
                  <Th fontSize="12px" textTransform="none">Aspiration / Field of Interest</Th>
                  <Th fontSize="12px" textTransform="none">School</Th>
                  <Th fontSize="12px" textTransform="none">Location</Th>
                  <Th fontSize="12px" textTransform="none">Essay Score</Th>
                  <Th fontSize="12px" textTransform="none">Funding Need</Th>
                  <Th fontSize="12px" textTransform="none" isNumeric>Actions</Th>
                </Tr>
              </Thead>
              <Tbody>
                {paginatedStudents.map((st) => (
                  <Tr key={st.request_id} _hover={{ bg: "#FAFAFA" }}>
                    <Td>
                      <Checkbox
                        iconColor="#FFFFFF"
                        sx={GREEN_CHECKBOX_SX}
                        isChecked={selectedRequestIds.includes(st.request_id)}
                        onChange={() => toggleSelectOne(st.request_id)}
                      />
                    </Td>
                    <Td>
                      <HStack
                        spacing={2.5}
                        cursor="pointer"
                        onClick={() =>
                          navigate(`/sponsor-admin/students/student-profile/${st.student_id}`)
                        }
                      >
                        <Flex
                          w="32px"
                          h="32px"
                          rounded="full"
                          bg={SPONSOR_COLORS.primaryTint}
                          color={SPONSOR_COLORS.primaryDark}
                          fontSize="11px"
                          fontWeight="700"
                          align="center"
                          justify="center"
                          flexShrink={0}
                        >
                          {getInitials(st.full_name)}
                        </Flex>
                        <Text fontSize="13px" fontWeight="600" color={SPONSOR_COLORS.textPrimary}>
                          {st.full_name}
                        </Text>
                      </HStack>
                    </Td>
                    <Td fontSize="12px" color={SPONSOR_COLORS.textSecondary}>{st.class_level}</Td>
                    <Td fontSize="12px" color={SPONSOR_COLORS.textSecondary}>{st.aspiration}</Td>
                    <Td fontSize="12px" color={SPONSOR_COLORS.textSecondary}>{st.school_name}</Td>
                    <Td fontSize="12px" color={SPONSOR_COLORS.textSecondary}>
                      <HStack spacing={1}>
                        <Icon as={FiMapPin} boxSize={3} color={SPONSOR_COLORS.textMuted} />
                        <Text>{st.location}</Text>
                      </HStack>
                    </Td>
                    <Td fontSize="13px" fontWeight="700" color={SPONSOR_COLORS.primaryDark}>
                      {st.essay_score_label}
                    </Td>
                    <Td fontSize="13px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                      {formatNaira(st.amount)}
                    </Td>
                    <Td isNumeric>
                      <HStack spacing={1.5} justify="flex-end">
                        <ChakraButton
                          size="xs"
                          variant="outline"
                          borderColor={SPONSOR_COLORS.primaryBorder}
                          color={SPONSOR_COLORS.primaryDark}
                          leftIcon={<FiPlus />}
                          _hover={{ bg: SPONSOR_COLORS.primaryLight }}
                          onClick={() => openAddModalFor([st.request_id])}
                        >
                          Add to Scholarship
                        </ChakraButton>
                        <Tooltip label="View Student Profile" hasArrow>
                          <IconButton
                            aria-label="View profile"
                            icon={<FiEye />}
                            size="xs"
                            variant="ghost"
                            onClick={() =>
                              navigate(`/sponsor-admin/students/student-profile/${st.student_id}`)
                            }
                          />
                        </Tooltip>
                      </HStack>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </TableContainer>
        ) : (
          <Grid templateColumns={{ base: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" }} gap={4}>
            {paginatedStudents.map((st) => (
              <Box
                key={st.request_id}
                border="1px solid"
                borderColor={
                  selectedRequestIds.includes(st.request_id)
                    ? SPONSOR_COLORS.primary
                    : SPONSOR_COLORS.border
                }
                rounded="12px"
                p={4}
              >
                <Flex justify="space-between" align="flex-start" mb={3}>
                  <HStack spacing={2.5}>
                    <Checkbox
                      iconColor="#FFFFFF"
                      sx={GREEN_CHECKBOX_SX}
                      isChecked={selectedRequestIds.includes(st.request_id)}
                      onChange={() => toggleSelectOne(st.request_id)}
                    />
                    <Box>
                      <Text fontSize="14px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                        {st.full_name}
                      </Text>
                      <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                        {st.class_level} • {st.school_name}
                      </Text>
                    </Box>
                  </HStack>
                  <Badge
                    rounded="full"
                    px={2}
                    py={0.5}
                    fontSize="11px"
                    bg={SPONSOR_COLORS.primaryLight}
                    color={SPONSOR_COLORS.primaryDark}
                  >
                    {st.essay_score_label}
                  </Badge>
                </Flex>

                <VStack align="flex-start" spacing={1} fontSize="12px" color={SPONSOR_COLORS.textSecondary} mb={3}>
                  <Text>Aspiration: {st.aspiration}</Text>
                  <Text>Location: {st.location}</Text>
                  <Text fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                    Funding Need: {formatNaira(st.amount)}
                  </Text>
                </VStack>

                <HStack spacing={2}>
                  <ChakraButton
                    flex="1"
                    size="xs"
                    bg={SPONSOR_COLORS.primary}
                    color="#FFFFFF"
                    _hover={{ bg: SPONSOR_COLORS.primaryDark }}
                    onClick={() => openAddModalFor([st.request_id])}
                  >
                    + Add to Scholarship
                  </ChakraButton>
                  <IconButton
                    aria-label="View profile"
                    icon={<FiEye />}
                    size="xs"
                    variant="outline"
                    onClick={() =>
                      navigate(`/sponsor-admin/students/student-profile/${st.student_id}`)
                    }
                  />
                </HStack>
              </Box>
            ))}
          </Grid>
        )}

        {/* Pagination Footer */}
        {filteredAndSortedStudents.length > 0 && (
          <Flex
            justify="space-between"
            align="center"
            mt={4}
            direction={{ base: "column", sm: "row" }}
            gap={2}
          >
            <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
              Showing {startNum} – {endNum} of {filteredAndSortedStudents.length} students
            </Text>
            <Pagination
              totalPosts={filteredAndSortedStudents.length}
              postsPerPage={PAGE_SIZE}
              currentPage={currentPage}
              paginate={setCurrentPage}
            />
          </Flex>
        )}
      </Box>

      {/* Add Student(s) to Scholarship Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} size="lg" isCentered>
        <ModalOverlay />
        <ModalContent rounded="14px" mx={3}>
          <ModalHeader pb={2}>
            <Text fontSize="18px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
              Add {selectedModalStudents.length > 1 ? `${selectedModalStudents.length} Students` : "Student"} to Scholarship
            </Text>
            <Text fontSize="13px" fontWeight="400" color={SPONSOR_COLORS.textMuted}>
              Choose a scholarship. Its total commitment will automatically include the selected student(s).
            </Text>
          </ModalHeader>
          <ModalCloseButton />

          <ModalBody>
            <Box
              bg={SPONSOR_COLORS.primaryLight}
              border="1px solid"
              borderColor={SPONSOR_COLORS.primaryBorder}
              rounded="10px"
              p={3}
              mb={4}
              fontSize="12px"
            >
              <Text fontWeight="700" color={SPONSOR_COLORS.primaryDeep}>
                Selected ({selectedModalStudents.length}): {formatNaira(addedAmountSum)}
              </Text>
              <Text color={SPONSOR_COLORS.primaryDark} mt={0.5}>
                {selectedModalStudents.map((s) => s.full_name).join(", ")}
              </Text>
            </Box>

            {scholarships.length === 0 ? (
              <VStack py={6} spacing={2}>
                <Text fontSize="14px" fontWeight="600" color={SPONSOR_COLORS.textHeading}>
                  No scholarships found
                </Text>
                <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                  Create a scholarship first before assigning students.
                </Text>
                <ChakraButton
                  size="sm"
                  bg={SPONSOR_COLORS.primary}
                  color="#FFFFFF"
                  onClick={() => navigate("/sponsor-admin/myscholarships?create=true")}
                >
                  Create Scholarship
                </ChakraButton>
              </VStack>
            ) : (
              <VStack spacing={3} align="stretch" maxH="320px" overflowY="auto">
                {scholarships.map((sch) => {
                  const isSelected = String(targetScholarshipId) === String(sch.id);
                  const updatedTotal = sch.totalCommitment + addedAmountSum;
                  return (
                    <Box
                      key={sch.id}
                      onClick={() => setTargetScholarshipId(sch.id)}
                      cursor="pointer"
                      p={3.5}
                      rounded="10px"
                      border="1.5px solid"
                      borderColor={isSelected ? SPONSOR_COLORS.primary : SPONSOR_COLORS.border}
                      bg={isSelected ? "#F9FEFB" : "#FFFFFF"}
                    >
                      <Flex justify="space-between" align="center" gap={2}>
                        <Box>
                          <Text fontSize="14px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                            {sch.name}
                          </Text>
                          <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                            {sch.totalStudents} current students • Current total: {formatNaira(sch.totalCommitment)}
                          </Text>
                          {isSelected && (
                            <Text fontSize="12px" fontWeight="600" color={SPONSOR_COLORS.primaryDark} mt={1}>
                              Updated commitment after adding: {formatNaira(updatedTotal)}
                            </Text>
                          )}
                        </Box>
                        <Radio sx={GREEN_RADIO_SX} isChecked={isSelected} onChange={() => setTargetScholarshipId(sch.id)} />
                      </Flex>
                    </Box>
                  );
                })}
              </VStack>
            )}
          </ModalBody>

          <ModalFooter gap={2}>
            <ChakraButton size="sm" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </ChakraButton>
            <ChakraButton
              size="sm"
              bg={SPONSOR_COLORS.primary}
              color="#FFFFFF"
              _hover={{ bg: SPONSOR_COLORS.primaryDark }}
              isLoading={isSubmitting}
              isDisabled={scholarships.length === 0 || !targetScholarshipId}
              onClick={handleConfirmAdd}
            >
              Confirm & Update Scholarship
            </ChakraButton>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </MainLayout>
  );
}
