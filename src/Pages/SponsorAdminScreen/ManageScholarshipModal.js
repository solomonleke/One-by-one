import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalBody,
  ModalFooter,
  Box,
  Flex,
  Grid,
  HStack,
  VStack,
  Stack,
  Text,
  Input,
  Textarea,
  Select,
  Badge,
  Checkbox,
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
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Divider,
  Tooltip,
  InputGroup,
  InputLeftElement,
} from "@chakra-ui/react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import {
  FiX,
  FiEdit2,
  FiSearch,
  FiPlus,
  FiEye,
  FiTrash2,
  FiPhone,
  FiMail,
  FiMapPin,
  FiInfo,
  FiClock,
  FiCreditCard,
  FiUsers,
  FiCheckCircle,
  FiMoreVertical,
} from "react-icons/fi";
import { HiOutlineAcademicCap } from "react-icons/hi";
import { RiBuilding2Line, RiStackLine } from "react-icons/ri";
import {
  SPONSOR_COLORS,
  GREEN_CHECKBOX_SX,
  formatNaira,
  formatShortDate,
  formatDateTime,
  getInitials,
  calculateFundSplit,
  saveScholarshipDetails,
  removeStudentFromScholarship,
} from "../../Utils/sponsorPortalService";
import { fundScholarshipApi } from "../../Utils/ApiCall";

const SCHOLARSHIP_TYPE_OPTIONS = [
  { value: "memorial", label: "Memorial Scholarship" },
  { value: "personal", label: "Personal Scholarship" },
  { value: "representing a group", label: "Representing a Group" },
  { value: "representing a place", label: "Representing a Place" },
  { value: "others", label: "General / Others" },
];

const ASPIRATION_OPTIONS = [
  "Engineering & Technology",
  "Medicine & Health Sciences",
  "Computer Science & AI",
  "Business & Finance",
  "Law & Social Sciences",
  "Arts & Humanities",
  "Pure Sciences",
  "All Aspirations",
];

const LOCATION_OPTIONS = [
  "Lagos, Nigeria",
  "Abuja (FCT), Nigeria",
  "Oyo, Nigeria",
  "Rivers, Nigeria",
  "Kano, Nigeria",
  "Ogun, Nigeria",
  "Enugu, Nigeria",
  "All Locations",
];

export default function ManageScholarshipModal({
  isOpen,
  onClose,
  scholarship,
  transactions = [],
  activities = [],
  splitConfig = { feePercent: 5, schoolPercent: 95 },
  initialSection = "details",
  onUpdated,
  onNotify,
}) {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState(initialSection);
  const [paymentSubTab, setPaymentSubTab] = useState("payments");
  const [isEditing, setIsEditing] = useState(false);
  const [studentSearch, setStudentSearch] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [showPayConfirm, setShowPayConfirm] = useState(false);
  const [selectedReceiptTx, setSelectedReceiptTx] = useState(null);

  const [formState, setFormState] = useState({
    name: "",
    purpose: "memorial",
    location: "",
    aspiration: "",
    description: "",
  });

  useEffect(() => {
    setActiveSection(initialSection || "details");
  }, [initialSection, isOpen]);

  useEffect(() => {
    if (scholarship) {
      setFormState({
        name: scholarship.name || "",
        purpose: scholarship.purpose || "memorial",
        location: scholarship.location || "Lagos, Nigeria",
        aspiration: scholarship.aspiration || "Engineering & Technology",
        description: scholarship.description || scholarship.motivation || "",
      });
      setIsEditing(false);
      setStudentSearch("");
      setSelectedStudentIds([]);
      setShowPayConfirm(false);
    }
  }, [scholarship]);

  const schTransactions = useMemo(() => {
    if (!scholarship) return [];
    return transactions.filter(
      (t) => String(t.scholarshipId) === String(scholarship.id)
    );
  }, [transactions, scholarship]);

  const schActivities = useMemo(() => {
    if (!scholarship) return [];
    return activities.filter(
      (a) =>
        String(a.scholarshipId) === String(scholarship.id) ||
        (a.title && a.title.toLowerCase().includes((scholarship.name || "").toLowerCase()))
    );
  }, [activities, scholarship]);

  if (!scholarship) return null;

  const filteredStudents = (scholarship.students || []).filter((st) => {
    if (!studentSearch.trim()) return true;
    const q = studentSearch.toLowerCase();
    return (
      st.full_name?.toLowerCase().includes(q) ||
      st.school_name?.toLowerCase().includes(q) ||
      st.statusLabel?.toLowerCase().includes(q)
    );
  });

  const feePercent = splitConfig?.feePercent ?? 5;
  const schoolPercent = splitConfig?.schoolPercent ?? 95;
  const paidSplit = calculateFundSplit(scholarship.amountFunded, feePercent);
  const pendingSplit = calculateFundSplit(scholarship.pendingAmount, feePercent);
  const payTargetAmount =
    scholarship.pendingAmount > 0
      ? scholarship.pendingAmount
      : scholarship.totalCommitment;
  const payPreviewSplit = calculateFundSplit(payTargetAmount, feePercent);

  const donutData =
    paidSplit.total > 0
      ? [
          { name: `School (${schoolPercent}%)`, value: paidSplit.schoolShare, color: "#34996B" },
          { name: `OneByOne (${feePercent}%)`, value: paidSplit.oneByOneShare, color: "#86EFAC" },
        ]
      : [
          { name: `School (${schoolPercent}%)`, value: schoolPercent, color: "#34996B" },
          { name: `OneByOne (${feePercent}%)`, value: feePercent, color: "#86EFAC" },
        ];

  const handleToggleStudent = (requestId) => {
    setSelectedStudentIds((prev) =>
      prev.includes(requestId)
        ? prev.filter((id) => id !== requestId)
        : [...prev, requestId]
    );
  };

  const handleSaveChanges = async () => {
    if (!formState.name.trim()) {
      onNotify?.("Scholarship name is required.", "warning");
      return;
    }

    const norm = (v) => String(v ?? "").trim();
    const original = {
      name: scholarship.name,
      purpose: scholarship.purpose,
      motivation: scholarship.description || scholarship.motivation || "",
      location: scholarship.location,
      aspiration: scholarship.aspiration,
    };

    const hasChanges =
      norm(formState.name) !== norm(original.name) ||
      norm(formState.purpose) !== norm(original.purpose) ||
      norm(formState.description) !== norm(original.motivation) ||
      norm(formState.location) !== norm(original.location) ||
      norm(formState.aspiration) !== norm(original.aspiration);

    if (!hasChanges) {
      onNotify?.("There are no changes to save.", "info");
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    try {
      const res = await saveScholarshipDetails(
        scholarship.id,
        {
          name: norm(formState.name),
          purpose: formState.purpose,
          location: formState.location,
          aspiration: formState.aspiration,
          description: norm(formState.description),
          motivation: norm(formState.description),
        },
        original
      );

      if (res.synced) {
        onNotify?.("Scholarship details updated successfully.", "success");
      } else {
        onNotify?.(
          "The server could not be reached. Your changes are saved on this device and will need to be re-submitted.",
          "warning"
        );
      }
      setIsEditing(false);
      await onUpdated?.();
    } catch (err) {
      // Backend validation errors (e.g. "Name already exists") land here — nothing is saved.
      onNotify?.(err?.message || "Failed to update scholarship.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveStudent = async (student) => {
    if (student.isFunded) {
      onNotify?.("Funded students cannot be removed from a scholarship.", "warning");
      return;
    }
    setIsSaving(true);
    try {
      await removeStudentFromScholarship(scholarship.id, student);
      onNotify?.(`${student.full_name} removed from scholarship.`, "success");
      await onUpdated?.();
    } catch (err) {
      onNotify?.(err?.message || "Failed to remove student.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleProceedToPaystack = async () => {
    if (!scholarship?.id) return;
    if (payTargetAmount <= 0) {
      onNotify?.("Add at least one pending student before initiating payment.", "warning");
      return;
    }
    setIsPaying(true);
    try {
      const pendingRequestIds = (scholarship.students || [])
        .filter((s) => !s.isFunded)
        .map((s) => s.request_id)
        .filter(Boolean);

      const response = await fundScholarshipApi(scholarship.id, {
        requestIds: pendingRequestIds,
        expectedSplit: {
          schoolPercent,
          oneByOnePercent: feePercent,
          schoolAmount: payPreviewSplit.schoolShare,
          oneByOneAmount: payPreviewSplit.oneByOneShare,
        },
      });

      if (response?.status === true && response?.data?.authorization_url) {
        onNotify?.("Redirecting to Paystack payment gateway...", "success");
        window.location.href = response.data.authorization_url;
      } else {
        throw new Error(response?.message || "Failed to initialize Paystack checkout.");
      }
    } catch (err) {
      onNotify?.(
        err?.response?.data?.message || err?.message || "Failed to initiate Paystack payment.",
        "error"
      );
    } finally {
      setIsPaying(false);
    }
  };

  const navItems = [
    { key: "details", label: "Scholarship Details", icon: HiOutlineAcademicCap },
    { key: "funding", label: "Funding & Payments", icon: FiCreditCard },
    { key: "activity", label: "Activity & History", icon: FiClock },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="6xl" scrollBehavior="inside">
      <ModalOverlay bg="blackAlpha.500" backdropFilter="blur(2px)" />
      <ModalContent
        maxW={{ base: "96vw", lg: "1060px" }}
        rounded="14px"
        overflow="hidden"
        bg={SPONSOR_COLORS.bgCard}
      >
        {/* Top Modal Header */}
        <Flex
          px={{ base: 4, md: 6 }}
          py={4}
          borderBottom="1px solid"
          borderColor={SPONSOR_COLORS.border}
          justify="space-between"
          align="center"
        >
          <Box>
            <Text fontSize={{ base: "17px", md: "20px" }} fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
              Manage Scholarship
            </Text>
            <Text fontSize="13px" color={SPONSOR_COLORS.textMuted}>
              View and update scholarship details, manage students, funding and progress.
            </Text>
          </Box>
          <IconButton
            aria-label="Close modal"
            icon={<FiX />}
            variant="ghost"
            size="sm"
            onClick={onClose}
          />
        </Flex>

        <ModalBody p={0}>
          <Flex direction={{ base: "column", md: "row" }} minH="540px">
            {/* Internal 3-item side panel (Page 2a rule) */}
            <Box
              w={{ base: "100%", md: "225px" }}
              borderRight={{ base: "none", md: "1px solid" }}
              borderBottom={{ base: "1px solid", md: "none" }}
              borderColor={SPONSOR_COLORS.border}
              p={3}
              bg="#FCFCFD"
              flexShrink={0}
            >
              <Stack direction={{ base: "row", md: "column" }} spacing={1.5} overflowX="auto">
                {navItems.map((item) => {
                  const isSelected = activeSection === item.key;
                  return (
                    <HStack
                      key={item.key}
                      onClick={() => setActiveSection(item.key)}
                      cursor="pointer"
                      px={3}
                      py={2.5}
                      rounded="8px"
                      bg={isSelected ? SPONSOR_COLORS.primaryLight : "transparent"}
                      color={isSelected ? SPONSOR_COLORS.primaryDark : SPONSOR_COLORS.textSecondary}
                      fontWeight={isSelected ? "600" : "500"}
                      fontSize="13px"
                      flexShrink={0}
                      _hover={{ bg: SPONSOR_COLORS.primaryLight, color: SPONSOR_COLORS.primaryDark }}
                      transition="all 0.15s"
                    >
                      <Icon as={item.icon} boxSize={4} />
                      <Text whiteSpace="nowrap">{item.label}</Text>
                    </HStack>
                  );
                })}
              </Stack>
            </Box>

            {/* Main Panel Content */}
            <Box flex="1" p={{ base: 4, md: 6 }} overflowX="hidden">
              {/* Shared Scholarship Header */}
              <Flex
                justify="space-between"
                align={{ base: "flex-start", sm: "center" }}
                direction={{ base: "column", sm: "row" }}
                gap={3}
                pb={4}
                mb={4}
                borderBottom="1px solid"
                borderColor={SPONSOR_COLORS.border}
              >
                <HStack spacing={3}>
                  <Flex
                    w="44px"
                    h="44px"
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
                    <Text fontSize="17px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                      {scholarship.name}
                    </Text>
                    <Text fontSize="13px" color={SPONSOR_COLORS.textMuted}>
                      {scholarship.typeLabel}
                    </Text>
                  </Box>
                </HStack>

                <HStack spacing={2}>
                  <Badge
                    px={3}
                    py={1}
                    rounded="full"
                    fontSize="12px"
                    fontWeight="600"
                    textTransform="none"
                    bg={
                      scholarship.amountFunded > 0
                        ? SPONSOR_COLORS.primaryLight
                        : SPONSOR_COLORS.warningBg
                    }
                    color={
                      scholarship.amountFunded > 0
                        ? SPONSOR_COLORS.primaryDark
                        : SPONSOR_COLORS.warningText
                    }
                  >
                    ● {scholarship.amountFunded > 0 ? "Active" : "Awaiting Funding"}
                  </Badge>
                  <Menu isLazy>
                    <MenuButton
                      as={IconButton}
                      icon={<FiMoreVertical />}
                      variant="outline"
                      size="sm"
                      borderColor={SPONSOR_COLORS.border}
                      aria-label="Scholarship options"
                    />
                    <MenuList fontSize="13px">
                      <MenuItem
                        onClick={() => {
                          onClose();
                          navigate(`/sponsor-admin/discoverstudents?scholarshipId=${scholarship.id}`);
                        }}
                      >
                        Add Students
                      </MenuItem>
                      <MenuItem onClick={() => setActiveSection("funding")}>
                        View Funding & Split
                      </MenuItem>
                      <MenuItem
                        onClick={() => {
                          onClose();
                          navigate(`/sponsor-admin/funding-history/${scholarship.id}`);
                        }}
                      >
                        Open Full Funding History
                      </MenuItem>
                    </MenuList>
                  </Menu>
                </HStack>
              </Flex>

              {/* ================= SECTION 2A: SCHOLARSHIP DETAILS ================= */}
              {activeSection === "details" && (
                <VStack spacing={5} align="stretch">
                  {/* 4 KPI Strip */}
                  <Grid templateColumns={{ base: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" }} gap={3}>
                    <Box p={3} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px">
                      <HStack spacing={2.5}>
                        <Icon as={FiUsers} color={SPONSOR_COLORS.primary} boxSize={5} />
                        <Box>
                          <Text fontSize="17px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                            {scholarship.totalStudents}
                          </Text>
                          <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                            Total Students
                          </Text>
                        </Box>
                      </HStack>
                    </Box>

                    <Box p={3} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px">
                      <HStack spacing={2.5}>
                        <Icon as={FiCheckCircle} color={SPONSOR_COLORS.primary} boxSize={5} />
                        <Box>
                          <Text fontSize="17px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                            {scholarship.fundedCount}
                          </Text>
                          <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                            Funded
                          </Text>
                        </Box>
                      </HStack>
                    </Box>

                    <Box p={3} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px">
                      <HStack spacing={2.5}>
                        <Icon as={FiClock} color={SPONSOR_COLORS.warningDot} boxSize={5} />
                        <Box>
                          <Text fontSize="17px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                            {scholarship.pendingCount}
                          </Text>
                          <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                            Pending
                          </Text>
                        </Box>
                      </HStack>
                    </Box>

                    <Box p={3} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px">
                      <HStack spacing={2.5}>
                        <Icon as={RiStackLine} color={SPONSOR_COLORS.primary} boxSize={5} />
                        <Box>
                          <Text fontSize="17px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                            {formatNaira(scholarship.amountFunded)}
                          </Text>
                          <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                            Amount Funded
                          </Text>
                        </Box>
                      </HStack>
                    </Box>
                  </Grid>

                  {/* Scholarship Details Form Card */}
                  <Box border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
                    <Flex justify="space-between" align="center" mb={4}>
                      <Text fontSize="15px" fontWeight="700" color={SPONSOR_COLORS.textHeading}>
                        Scholarship Details
                      </Text>
                      <ChakraButton
                        size="xs"
                        variant="outline"
                        leftIcon={<FiEdit2 />}
                        borderColor={SPONSOR_COLORS.border}
                        onClick={() => setIsEditing((prev) => !prev)}
                      >
                        {isEditing ? "Done Editing" : "Edit Details"}
                      </ChakraButton>
                    </Flex>

                    <Grid templateColumns={{ base: "1fr", md: "1fr 1fr" }} gap={4} mb={3}>
                      <Box>
                        <Text fontSize="12px" fontWeight="600" color={SPONSOR_COLORS.textSecondary} mb={1}>
                          Scholarship Name <Box as="span" color="red.500">*</Box>
                        </Text>
                        <Input
                          size="sm"
                          rounded="8px"
                          value={formState.name}
                          isReadOnly={!isEditing}
                          bg={isEditing ? "#FFFFFF" : "#F9FAFB"}
                          onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                        />
                      </Box>

                      <Box>
                        <Text fontSize="12px" fontWeight="600" color={SPONSOR_COLORS.textSecondary} mb={1}>
                          Scholarship Type
                        </Text>
                        <Select
                          size="sm"
                          rounded="8px"
                          value={formState.purpose}
                          isDisabled={!isEditing}
                          bg={isEditing ? "#FFFFFF" : "#F9FAFB"}
                          onChange={(e) => setFormState({ ...formState, purpose: e.target.value })}
                        >
                          {SCHOLARSHIP_TYPE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </Select>
                      </Box>

                      <Box>
                        <Text fontSize="12px" fontWeight="600" color={SPONSOR_COLORS.textSecondary} mb={1}>
                          Location (Target) <Box as="span" color="red.500">*</Box>
                        </Text>
                        <Select
                          size="sm"
                          rounded="8px"
                          value={formState.location}
                          isDisabled={!isEditing}
                          bg={isEditing ? "#FFFFFF" : "#F9FAFB"}
                          onChange={(e) => setFormState({ ...formState, location: e.target.value })}
                        >
                          {!LOCATION_OPTIONS.includes(formState.location) && formState.location && (
                            <option value={formState.location}>{formState.location}</option>
                          )}
                          {LOCATION_OPTIONS.map((loc) => (
                            <option key={loc} value={loc}>
                              {loc}
                            </option>
                          ))}
                        </Select>
                      </Box>

                      <Box>
                        <Text fontSize="12px" fontWeight="600" color={SPONSOR_COLORS.textSecondary} mb={1}>
                          Aspiration / Field of Interest <Box as="span" color="red.500">*</Box>
                        </Text>
                        <Select
                          size="sm"
                          rounded="8px"
                          value={formState.aspiration}
                          isDisabled={!isEditing}
                          bg={isEditing ? "#FFFFFF" : "#F9FAFB"}
                          onChange={(e) => setFormState({ ...formState, aspiration: e.target.value })}
                        >
                          {!ASPIRATION_OPTIONS.includes(formState.aspiration) && formState.aspiration && (
                            <option value={formState.aspiration}>{formState.aspiration}</option>
                          )}
                          {ASPIRATION_OPTIONS.map((asp) => (
                            <option key={asp} value={asp}>
                              {asp}
                            </option>
                          ))}
                        </Select>
                      </Box>
                    </Grid>

                    <Box>
                      <Text fontSize="12px" fontWeight="600" color={SPONSOR_COLORS.textSecondary} mb={1}>
                        Description (Optional)
                      </Text>
                      <Textarea
                        size="sm"
                        rows={2}
                        rounded="8px"
                        value={formState.description}
                        isReadOnly={!isEditing}
                        bg={isEditing ? "#FFFFFF" : "#F9FAFB"}
                        onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                      />
                    </Box>
                  </Box>

                  {/* Students Table Card */}
                  <Box border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
                    <Flex
                      justify="space-between"
                      align={{ base: "stretch", sm: "center" }}
                      direction={{ base: "column", sm: "row" }}
                      gap={3}
                      mb={3}
                    >
                      <HStack spacing={2}>
                        <Text fontSize="15px" fontWeight="700" color={SPONSOR_COLORS.textHeading}>
                          Students ({scholarship.totalStudents})
                        </Text>
                        <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                          Total Commitment: <Box as="span" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>{formatNaira(scholarship.totalCommitment)}</Box>
                        </Text>
                      </HStack>

                      <HStack spacing={2} flexWrap={{ base: "wrap", sm: "nowrap" }}>
                        <InputGroup size="sm" w={{ base: "100%", sm: "210px" }}>
                          <InputLeftElement pointerEvents="none">
                            <FiSearch color="#9CA3AF" />
                          </InputLeftElement>
                          <Input
                            placeholder="Search students..."
                            rounded="8px"
                            value={studentSearch}
                            onChange={(e) => setStudentSearch(e.target.value)}
                          />
                        </InputGroup>

                        <ChakraButton
                          size="sm"
                          variant="outline"
                          borderColor={SPONSOR_COLORS.primary}
                          color={SPONSOR_COLORS.primary}
                          leftIcon={<FiPlus />}
                          _hover={{ bg: SPONSOR_COLORS.primaryLight }}
                          onClick={() => {
                            onClose();
                            navigate(`/sponsor-admin/discoverstudents?scholarshipId=${scholarship.id}`);
                          }}
                          w={{ base: "100%", sm: "auto" }}
                        >
                          Add Student
                        </ChakraButton>
                      </HStack>
                    </Flex>

                    <TableContainer>
                      <Table size="sm" variant="simple">
                        <Thead bg="#F9FAFB">
                          <Tr>
                            <Th w="32px">
                              <Checkbox
                                iconColor="#FFFFFF"
                                sx={GREEN_CHECKBOX_SX}
                                isChecked={
                                  filteredStudents.length > 0 &&
                                  selectedStudentIds.length === filteredStudents.length
                                }
                                onChange={(e) =>
                                  setSelectedStudentIds(
                                    e.target.checked
                                      ? filteredStudents.map((s) => s.request_id)
                                      : []
                                  )
                                }
                              />
                            </Th>
                            <Th fontSize="11px" textTransform="none" color={SPONSOR_COLORS.textMuted}>
                              Student
                            </Th>
                            <Th fontSize="11px" textTransform="none" color={SPONSOR_COLORS.textMuted}>
                              School
                            </Th>
                            <Th fontSize="11px" textTransform="none" color={SPONSOR_COLORS.textMuted}>
                              Status
                            </Th>
                            <Th fontSize="11px" textTransform="none" color={SPONSOR_COLORS.textMuted}>
                              Amount
                            </Th>
                            <Th fontSize="11px" textTransform="none" color={SPONSOR_COLORS.textMuted} isNumeric>
                              Actions
                            </Th>
                          </Tr>
                        </Thead>
                        <Tbody>
                          {filteredStudents.length === 0 ? (
                            <Tr>
                              <Td colSpan={6} textAlign="center" py={6}>
                                <Text fontSize="13px" color={SPONSOR_COLORS.textMuted}>
                                  No students assigned to this scholarship yet.
                                </Text>
                              </Td>
                            </Tr>
                          ) : (
                            filteredStudents.map((st) => (
                              <Tr key={st.request_id || st.id}>
                                <Td>
                                  <Checkbox
                                    iconColor="#FFFFFF"
                                    sx={GREEN_CHECKBOX_SX}
                                    isChecked={selectedStudentIds.includes(st.request_id)}
                                    onChange={() => handleToggleStudent(st.request_id)}
                                  />
                                </Td>
                                <Td>
                                  <HStack spacing={2.5}>
                                    <Flex
                                      w="28px"
                                      h="28px"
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
                                <Td fontSize="12px" color={SPONSOR_COLORS.textSecondary}>
                                  {st.school_name}
                                </Td>
                                <Td>
                                  <Badge
                                    px={2.5}
                                    py={0.5}
                                    rounded="full"
                                    fontSize="11px"
                                    textTransform="none"
                                    bg={st.isFunded ? SPONSOR_COLORS.primaryLight : SPONSOR_COLORS.warningBg}
                                    color={st.isFunded ? SPONSOR_COLORS.primaryDark : SPONSOR_COLORS.warningText}
                                  >
                                    ● {st.statusLabel}
                                  </Badge>
                                </Td>
                                <Td fontSize="13px" fontWeight="600" color={SPONSOR_COLORS.textPrimary}>
                                  {formatNaira(st.amount)}
                                </Td>
                                <Td isNumeric>
                                  <HStack spacing={1} justify="flex-end">
                                    <Tooltip label="View Student Profile" hasArrow>
                                      <IconButton
                                        aria-label="View student profile"
                                        icon={<FiEye />}
                                        size="xs"
                                        variant="ghost"
                                        onClick={() => {
                                          onClose();
                                          navigate(`/sponsor-admin/students/student-profile/${st.student_id || st.request_id}`);
                                        }}
                                      />
                                    </Tooltip>
                                    <Tooltip
                                      label={
                                        st.isFunded
                                          ? "Funded students cannot be removed"
                                          : "Remove pending student"
                                      }
                                      hasArrow
                                    >
                                      <IconButton
                                        aria-label="Remove student"
                                        icon={<FiTrash2 />}
                                        size="xs"
                                        variant="ghost"
                                        color={st.isFunded ? "gray.300" : "red.500"}
                                        isDisabled={st.isFunded || isSaving}
                                        onClick={() => handleRemoveStudent(st)}
                                      />
                                    </Tooltip>
                                  </HStack>
                                </Td>
                              </Tr>
                            ))
                          )}
                        </Tbody>
                      </Table>
                    </TableContainer>
                  </Box>
                </VStack>
              )}

              {/* ================= SECTION 2B: FUNDING & PAYMENTS ================= */}
              {activeSection === "funding" && (
                <VStack spacing={5} align="stretch">
                  {/* 4 Financial KPIs */}
                  <Grid templateColumns={{ base: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" }} gap={3}>
                    <Box p={3} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px">
                      <Text fontSize="16px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                        {formatNaira(scholarship.amountFunded)}
                      </Text>
                      <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                        Total Payments Made
                      </Text>
                    </Box>

                    <Box p={3} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px">
                      <Text fontSize="16px" fontWeight="700" color={SPONSOR_COLORS.primaryDark}>
                        {formatNaira(paidSplit.schoolShare)}
                      </Text>
                      <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                        To School ({schoolPercent}%)
                      </Text>
                    </Box>

                    <Box p={3} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px">
                      <Text fontSize="16px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                        {formatNaira(paidSplit.oneByOneShare)}
                      </Text>
                      <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                        To OneByOne ({feePercent}%)
                      </Text>
                    </Box>

                    <Box p={3} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px">
                      <Text fontSize="16px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                        {scholarship.fundedCount} / {scholarship.totalStudents}
                      </Text>
                      <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                        Students Funded
                      </Text>
                    </Box>
                  </Grid>

                  {/* Payment Distribution Donut + School Admin Contact Card */}
                  <Grid templateColumns={{ base: "1fr", md: "1fr 1fr" }} gap={4}>
                    <Box border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
                      <HStack justify="space-between" mb={2}>
                        <Text fontSize="14px" fontWeight="700" color={SPONSOR_COLORS.textHeading}>
                          Payment Distribution
                        </Text>
                        <Badge
                          fontSize="10px"
                          px={2}
                          py={0.5}
                          rounded="full"
                          textTransform="none"
                          bg={splitConfig?.isVerifiedConfig ? SPONSOR_COLORS.primaryLight : "#F3F4F6"}
                          color={splitConfig?.isVerifiedConfig ? SPONSOR_COLORS.primaryDark : SPONSOR_COLORS.textSecondary}
                        >
                          {splitConfig?.isVerifiedConfig ? "Verified Split" : `Configured ${schoolPercent}/${feePercent}`}
                        </Badge>
                      </HStack>

                      <Flex align="center" gap={4} direction={{ base: "column", sm: "row" }}>
                        <Box w="120px" h="120px" position="relative" flexShrink={0}>
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={donutData}
                                dataKey="value"
                                innerRadius={36}
                                outerRadius={52}
                                paddingAngle={2}
                              >
                                {donutData.map((entry, idx) => (
                                  <Cell key={idx} fill={entry.color} />
                                ))}
                              </Pie>
                            </PieChart>
                          </ResponsiveContainer>
                          <VStack
                            spacing={0}
                            position="absolute"
                            top="50%"
                            left="50%"
                            transform="translate(-50%, -50%)"
                            pointerEvents="none"
                          >
                            <Text fontSize="12px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                              {formatNaira(paidSplit.total)}
                            </Text>
                            <Text fontSize="10px" color={SPONSOR_COLORS.textMuted}>
                              Total
                            </Text>
                          </VStack>
                        </Box>

                        <VStack align="stretch" spacing={2.5} flex="1" w="100%">
                          <Flex justify="space-between" align="center">
                            <HStack spacing={2}>
                              <Box w="10px" h="10px" rounded="2px" bg="#34996B" />
                              <Text fontSize="13px" color={SPONSOR_COLORS.textSecondary}>
                                School ({schoolPercent}%)
                              </Text>
                            </HStack>
                            <Text fontSize="13px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                              {formatNaira(paidSplit.schoolShare)}
                            </Text>
                          </Flex>

                          <Flex justify="space-between" align="center">
                            <HStack spacing={2}>
                              <Box w="10px" h="10px" rounded="2px" bg="#86EFAC" />
                              <Text fontSize="13px" color={SPONSOR_COLORS.textSecondary}>
                                OneByOne ({feePercent}%)
                              </Text>
                            </HStack>
                            <Text fontSize="13px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                              {formatNaira(paidSplit.oneByOneShare)}
                            </Text>
                          </Flex>
                        </VStack>
                      </Flex>
                    </Box>

                    {/* School Information Card */}
                    <Box border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
                      <Text fontSize="14px" fontWeight="700" color={SPONSOR_COLORS.textHeading} mb={3}>
                        School Information
                      </Text>

                      <Flex justify="space-between" align="flex-start" gap={3} flexWrap="wrap">
                        <HStack spacing={3} align="flex-start">
                          <Flex
                            w="36px"
                            h="36px"
                            rounded="8px"
                            bg={SPONSOR_COLORS.primaryLight}
                            color={SPONSOR_COLORS.primary}
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon as={RiBuilding2Line} boxSize={5} />
                          </Flex>
                          <Box>
                            <Text fontSize="13px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                              {scholarship.primarySchool}
                            </Text>
                            <HStack spacing={1} color={SPONSOR_COLORS.textMuted} fontSize="12px" mt={0.5}>
                              <Icon as={FiMapPin} boxSize={3} />
                              <Text>{scholarship.primarySchoolLocation}</Text>
                            </HStack>
                          </Box>
                        </HStack>

                        <Box fontSize="12px" color={SPONSOR_COLORS.textSecondary}>
                          <Text fontWeight="700" color={SPONSOR_COLORS.textPrimary} mb={1}>
                            School Admin (for follow-up)
                          </Text>
                          {scholarship.primarySchoolAdmin?.name ||
                          scholarship.primarySchoolAdmin?.phone ||
                          scholarship.primarySchoolAdmin?.email ? (
                            <VStack align="flex-start" spacing={1}>
                              {scholarship.primarySchoolAdmin.name && (
                                <Text>{scholarship.primarySchoolAdmin.name}</Text>
                              )}
                              {scholarship.primarySchoolAdmin.phone && (
                                <HStack spacing={1.5}>
                                  <Icon as={FiPhone} boxSize={3} />
                                  <Text>{scholarship.primarySchoolAdmin.phone}</Text>
                                </HStack>
                              )}
                              {scholarship.primarySchoolAdmin.email && (
                                <HStack spacing={1.5}>
                                  <Icon as={FiMail} boxSize={3} />
                                  <Text>{scholarship.primarySchoolAdmin.email}</Text>
                                </HStack>
                              )}
                            </VStack>
                          ) : (
                            <Text color={SPONSOR_COLORS.textMuted}>
                              Verified School Admin contact details will appear once linked by the school.
                            </Text>
                          )}
                        </Box>
                      </Flex>
                    </Box>
                  </Grid>

                  {/* Pre-Payment Operational Breakdown Banner */}
                  {scholarship.pendingAmount > 0 && (
                    <Box
                      bg={SPONSOR_COLORS.primaryLight}
                      border="1px solid"
                      borderColor={SPONSOR_COLORS.primaryBorder}
                      rounded="10px"
                      p={3.5}
                    >
                      <Flex
                        justify="space-between"
                        align={{ base: "flex-start", sm: "center" }}
                        direction={{ base: "column", sm: "row" }}
                        gap={3}
                      >
                        <Box>
                          <Text fontSize="13px" fontWeight="700" color={SPONSOR_COLORS.primaryDeep}>
                            Pending Funding Breakdown ({formatNaira(payTargetAmount)})
                          </Text>
                          <Text fontSize="12px" color={SPONSOR_COLORS.primaryDark}>
                            School receives <strong>{formatNaira(pendingSplit.schoolShare)} ({schoolPercent}%)</strong> directly • OneByOne operational share is <strong>{formatNaira(pendingSplit.oneByOneShare)} ({feePercent}%)</strong>.
                          </Text>
                        </Box>

                        <ChakraButton
                          size="sm"
                          bg={SPONSOR_COLORS.primary}
                          color="#FFFFFF"
                          _hover={{ bg: SPONSOR_COLORS.primaryDark }}
                          onClick={() => setShowPayConfirm(true)}
                          flexShrink={0}
                          w={{ base: "100%", sm: "auto" }}
                        >
                          Fund Pending ({formatNaira(payTargetAmount)})
                        </ChakraButton>
                      </Flex>
                    </Box>
                  )}

                  {/* Sub-tabs + Record Payment */}
                  <Box>
                    <Flex
                      justify="space-between"
                      align={{ base: "flex-start", sm: "center" }}
                      direction={{ base: "column", sm: "row" }}
                      gap={2}
                      mb={3}
                      borderBottom="1px solid"
                      borderColor={SPONSOR_COLORS.border}
                      pb={2}
                    >
                      <HStack spacing={4} overflowX="auto">
                        {[
                          { key: "payments", label: `Payments (${schTransactions.length})` },
                          { key: "plan", label: "Payment Plan" },
                          { key: "disbursement", label: "Disbursement Details" },
                        ].map((tab) => (
                          <Text
                            key={tab.key}
                            fontSize="13px"
                            fontWeight={paymentSubTab === tab.key ? "700" : "500"}
                            color={
                              paymentSubTab === tab.key
                                ? SPONSOR_COLORS.primaryDark
                                : SPONSOR_COLORS.textMuted
                            }
                            borderBottom={
                              paymentSubTab === tab.key
                                ? `2px solid ${SPONSOR_COLORS.primary}`
                                : "2px solid transparent"
                            }
                            pb={1}
                            cursor="pointer"
                            whiteSpace="nowrap"
                            onClick={() => setPaymentSubTab(tab.key)}
                          >
                            {tab.label}
                          </Text>
                        ))}
                      </HStack>

                      <ChakraButton
                        size="xs"
                        variant="outline"
                        borderColor={SPONSOR_COLORS.primary}
                        color={SPONSOR_COLORS.primary}
                        leftIcon={<FiPlus />}
                        onClick={() => setShowPayConfirm(true)}
                        isDisabled={payTargetAmount <= 0}
                      >
                        Record Payment
                      </ChakraButton>
                    </Flex>

                    {paymentSubTab === "payments" && (
                      <TableContainer border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px">
                        <Table size="sm">
                          <Thead bg="#F9FAFB">
                            <Tr>
                              <Th fontSize="11px" textTransform="none">Payment Date</Th>
                              <Th fontSize="11px" textTransform="none">Reference</Th>
                              <Th fontSize="11px" textTransform="none">Amount</Th>
                              <Th fontSize="11px" textTransform="none">To School ({schoolPercent}%)</Th>
                              <Th fontSize="11px" textTransform="none">To OneByOne ({feePercent}%)</Th>
                              <Th fontSize="11px" textTransform="none">Purpose</Th>
                              <Th fontSize="11px" textTransform="none">Status</Th>
                              <Th fontSize="11px" textTransform="none"></Th>
                            </Tr>
                          </Thead>
                          <Tbody>
                            {schTransactions.length === 0 ? (
                              <Tr>
                                <Td colSpan={8} textAlign="center" py={6} fontSize="13px" color={SPONSOR_COLORS.textMuted}>
                                  No completed payments recorded for this scholarship yet.
                                </Td>
                              </Tr>
                            ) : (
                              schTransactions.map((tx) => (
                                <Tr key={tx.id}>
                                  <Td fontSize="12px">{formatShortDate(tx.date)}</Td>
                                  <Td fontSize="12px" fontFamily="mono">{tx.reference}</Td>
                                  <Td fontSize="12px" fontWeight="700">{formatNaira(tx.totalAmount)}</Td>
                                  <Td fontSize="12px" color={SPONSOR_COLORS.primaryDark} fontWeight="600">
                                    {formatNaira(tx.schoolShare)}
                                  </Td>
                                  <Td fontSize="12px">{formatNaira(tx.oneByOneShare)}</Td>
                                  <Td fontSize="12px" maxW="180px" isTruncated title={tx.purpose}>
                                    {tx.purpose}
                                  </Td>
                                  <Td>
                                    <Badge
                                      px={2}
                                      py={0.5}
                                      rounded="full"
                                      fontSize="10px"
                                      textTransform="none"
                                      bg={
                                        tx.status === "Successful"
                                          ? SPONSOR_COLORS.primaryLight
                                          : tx.status === "Failed"
                                          ? SPONSOR_COLORS.dangerBg
                                          : SPONSOR_COLORS.warningBg
                                      }
                                      color={
                                        tx.status === "Successful"
                                          ? SPONSOR_COLORS.primaryDark
                                          : tx.status === "Failed"
                                          ? SPONSOR_COLORS.dangerText
                                          : SPONSOR_COLORS.warningText
                                      }
                                    >
                                      ● {tx.status === "Successful" ? "Completed" : tx.status}
                                    </Badge>
                                  </Td>
                                  <Td>
                                    <IconButton
                                      aria-label="Inspect payment"
                                      icon={<FiEye />}
                                      size="xs"
                                      variant="ghost"
                                      onClick={() => setSelectedReceiptTx(tx)}
                                    />
                                  </Td>
                                </Tr>
                              ))
                            )}
                          </Tbody>
                        </Table>
                      </TableContainer>
                    )}

                    {paymentSubTab === "plan" && (
                      <Box p={4} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px" fontSize="13px">
                        <Text fontWeight="600" color={SPONSOR_COLORS.textPrimary} mb={2}>
                          Per-Student Funding Plan
                        </Text>
                        <VStack align="stretch" spacing={2}>
                          {(scholarship.students || []).map((st) => (
                            <Flex
                              key={st.request_id}
                              justify="space-between"
                              align="center"
                              py={1.5}
                              borderBottom="1px solid"
                              borderColor={SPONSOR_COLORS.border}
                            >
                              <Text fontWeight="500">{st.full_name} ({st.school_name})</Text>
                              <HStack spacing={3}>
                                <Text fontWeight="600">{formatNaira(st.amount)}</Text>
                                <Badge
                                  rounded="full"
                                  px={2}
                                  fontSize="10px"
                                  textTransform="none"
                                  bg={st.isFunded ? SPONSOR_COLORS.primaryLight : SPONSOR_COLORS.warningBg}
                                  color={st.isFunded ? SPONSOR_COLORS.primaryDark : SPONSOR_COLORS.warningText}
                                >
                                  {st.statusLabel}
                                </Badge>
                              </HStack>
                            </Flex>
                          ))}
                        </VStack>
                      </Box>
                    )}

                    {paymentSubTab === "disbursement" && (
                      <Box p={4} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px" fontSize="13px">
                        <Text fontWeight="600" color={SPONSOR_COLORS.textPrimary} mb={2}>
                          Disbursement & Split Allocation Policy
                        </Text>
                        <Text color={SPONSOR_COLORS.textSecondary} mb={2}>
                          Payments made via Paystack are split between the verified school settlement account ({schoolPercent}%) and OneByOne operations ({feePercent}%).
                        </Text>
                        <Divider my={2} />
                        <HStack justify="space-between">
                          <Text color={SPONSOR_COLORS.textMuted}>Total Scholarship Commitment</Text>
                          <Text fontWeight="700">{formatNaira(scholarship.totalCommitment)}</Text>
                        </HStack>
                        <HStack justify="space-between" mt={1}>
                          <Text color={SPONSOR_COLORS.textMuted}>Disbursed to School ({schoolPercent}%)</Text>
                          <Text fontWeight="700" color={SPONSOR_COLORS.primaryDark}>{formatNaira(paidSplit.schoolShare)}</Text>
                        </HStack>
                        <HStack justify="space-between" mt={1}>
                          <Text color={SPONSOR_COLORS.textMuted}>Allocated to OneByOne ({feePercent}%)</Text>
                          <Text fontWeight="700">{formatNaira(paidSplit.oneByOneShare)}</Text>
                        </HStack>
                      </Box>
                    )}
                  </Box>

                  {/* Paystack Split Confirmation Panel */}
                  {showPayConfirm && (
                    <Box
                      border="1.5px solid"
                      borderColor={SPONSOR_COLORS.primary}
                      bg="#F9FEFB"
                      rounded="12px"
                      p={4}
                    >
                      <Flex justify="space-between" align="center" mb={2}>
                        <Text fontSize="14px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                          Confirm Paystack Payment & Split
                        </Text>
                        <IconButton
                          aria-label="Cancel payment preview"
                          icon={<FiX />}
                          size="xs"
                          variant="ghost"
                          onClick={() => setShowPayConfirm(false)}
                        />
                      </Flex>
                      <VStack align="stretch" spacing={1.5} fontSize="13px" mb={4}>
                        <Flex justify="space-between">
                          <Text color={SPONSOR_COLORS.textMuted}>Amount to Pay</Text>
                          <Text fontWeight="700">{formatNaira(payTargetAmount)}</Text>
                        </Flex>
                        <Flex justify="space-between">
                          <Text color={SPONSOR_COLORS.textMuted}>To School Account ({schoolPercent}%)</Text>
                          <Text fontWeight="700" color={SPONSOR_COLORS.primaryDark}>
                            {formatNaira(payPreviewSplit.schoolShare)}
                          </Text>
                        </Flex>
                        <Flex justify="space-between">
                          <Text color={SPONSOR_COLORS.textMuted}>To OneByOne Operational Fee ({feePercent}%)</Text>
                          <Text fontWeight="600">{formatNaira(payPreviewSplit.oneByOneShare)}</Text>
                        </Flex>
                      </VStack>
                      <HStack justify="flex-end" spacing={2}>
                        <ChakraButton size="sm" variant="outline" onClick={() => setShowPayConfirm(false)}>
                          Cancel
                        </ChakraButton>
                        <ChakraButton
                          size="sm"
                          bg={SPONSOR_COLORS.primary}
                          color="#FFFFFF"
                          _hover={{ bg: SPONSOR_COLORS.primaryDark }}
                          isLoading={isPaying}
                          onClick={handleProceedToPaystack}
                        >
                          Proceed to Paystack
                        </ChakraButton>
                      </HStack>
                    </Box>
                  )}

                  {selectedReceiptTx && (
                    <Box p={4} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px" bg="#F9FAFB" fontSize="13px">
                      <Flex justify="space-between" mb={2}>
                        <Text fontWeight="700">Payment Summary — {selectedReceiptTx.reference}</Text>
                        <ChakraButton size="xs" variant="ghost" onClick={() => setSelectedReceiptTx(null)}>
                          Close
                        </ChakraButton>
                      </Flex>
                      <Text>Date: {formatDateTime(selectedReceiptTx.date)}</Text>
                      <Text>Total: {formatNaira(selectedReceiptTx.totalAmount)} (School: {formatNaira(selectedReceiptTx.schoolShare)}, OneByOne: {formatNaira(selectedReceiptTx.oneByOneShare)})</Text>
                      <Text>Purpose: {selectedReceiptTx.purpose}</Text>
                    </Box>
                  )}
                </VStack>
              )}

              {/* ================= SECTION 2C: ACTIVITY & HISTORY ================= */}
              {activeSection === "activity" && (
                <VStack spacing={3} align="stretch">
                  <Text fontSize="15px" fontWeight="700" color={SPONSOR_COLORS.textHeading}>
                    Scholarship Activity & Audit History
                  </Text>
                  {schActivities.length === 0 ? (
                    <Box py={8} textAlign="center" border="1px dashed" borderColor={SPONSOR_COLORS.border} rounded="10px">
                      <Text fontSize="13px" color={SPONSOR_COLORS.textMuted}>
                        No activity logged for this scholarship yet.
                      </Text>
                    </Box>
                  ) : (
                    schActivities.map((act) => (
                      <Flex
                        key={act.id}
                        justify="space-between"
                        align={{ base: "flex-start", sm: "center" }}
                        direction={{ base: "column", sm: "row" }}
                        gap={2}
                        p={3.5}
                        border="1px solid"
                        borderColor={SPONSOR_COLORS.border}
                        rounded="10px"
                      >
                        <Box>
                          <Text fontSize="13px" fontWeight="600" color={SPONSOR_COLORS.textPrimary}>
                            {act.title}
                          </Text>
                          <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                            {formatDateTime(act.timestamp)}
                          </Text>
                        </Box>
                        <Badge rounded="full" px={3} py={1} fontSize="11px" textTransform="none" bg="#F3F4F6">
                          {act.tag}
                        </Badge>
                      </Flex>
                    ))
                  )}
                </VStack>
              )}
            </Box>
          </Flex>
        </ModalBody>

        {/* Bottom Action Bar */}
        <ModalFooter
          borderTop="1px solid"
          borderColor={SPONSOR_COLORS.border}
          justifyContent="space-between"
          flexWrap="wrap"
          gap={3}
          px={{ base: 4, md: 6 }}
          py={3}
        >
          <HStack spacing={2} flexWrap="wrap">
            <Tooltip
              label={
                scholarship.hasFundedStudents
                  ? "Cannot delete an active scholarship with funded students."
                  : "Scholarship deletion is currently inactive pending backend support."
              }
              hasArrow
            >
              <ChakraButton
                size="sm"
                variant="outline"
                leftIcon={<FiTrash2 />}
                isDisabled
                color="gray.400"
                borderColor="gray.200"
                cursor="not-allowed"
              >
                Delete Scholarship
              </ChakraButton>
            </Tooltip>
            <HStack spacing={1.5} color={SPONSOR_COLORS.textMuted} fontSize="12px">
              <Icon as={FiInfo} />
              <Text>
                {scholarship.hasFundedStudents
                  ? "Cannot delete an active scholarship with funded students."
                  : "Scholarship deletion is currently inactive (pending backend endpoint)."}
              </Text>
            </HStack>
          </HStack>

          <HStack spacing={2} ml="auto">
            <ChakraButton size="sm" variant="outline" onClick={onClose}>
              Cancel
            </ChakraButton>
            <ChakraButton
              size="sm"
              bg={SPONSOR_COLORS.primary}
              color="#FFFFFF"
              _hover={{ bg: SPONSOR_COLORS.primaryDark }}
              isLoading={isSaving}
              onClick={handleSaveChanges}
            >
              Save Changes
            </ChakraButton>
          </HStack>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

