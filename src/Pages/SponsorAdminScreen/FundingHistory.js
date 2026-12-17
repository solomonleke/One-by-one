import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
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
  Divider,
  Button as ChakraButton,
  Tooltip,
} from "@chakra-ui/react";
import {
  FiSearch,
  FiCopy,
  FiDownload,
  FiCreditCard,
  FiUsers,
  FiAward,
  FiCalendar,
} from "react-icons/fi";
import { RiBuilding2Line } from "react-icons/ri";
import { HiOutlineSparkles } from "react-icons/hi";
import Preloader from "../../Components/Preloader";
import ShowToast from "../../Components/ToastNotification";
import Pagination from "../../Components/Pagination";
import {
  SPONSOR_COLORS,
  loadSponsorPortalBundle,
  formatNaira,
  formatShortDate,
  formatDateTime,
} from "../../Utils/sponsorPortalService";

const PAGE_SIZE = 10;

export default function FundingHistory() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [tabIndex, setTabIndex] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [scholarships, setScholarships] = useState([]);
  const [splitConfig, setSplitConfig] = useState({ feePercent: 5, schoolPercent: 95 });
  const [metrics, setMetrics] = useState({
    scholarshipCount: 0,
    studentsSponsored: 0,
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedReceiptTx, setSelectedReceiptTx] = useState(null);
  const [showToast, setShowToast] = useState({ show: false, message: "", status: "" });

  const triggerToast = (message, status = "success") => {
    setShowToast({ show: true, message, status });
    setTimeout(() => setShowToast({ show: false, message: "", status: "" }), 2500);
  };

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const bundle = await loadSponsorPortalBundle({
        includeHistory: true,
        includeAllScholarships: true,
        includeActiveScholarships: false,
        includeSplitConfig: true,
      });
      setTransactions(bundle.transactions || []);
      setScholarships(bundle.scholarships || []);
      setSplitConfig(bundle.splitConfig || { feePercent: 5, schoolPercent: 95 });
      setMetrics(bundle.metrics || {});
    } catch (err) {
      console.error("Failed to fetch funding history:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredTransactions = useMemo(() => {
    const now = new Date();
    return transactions.filter((tx) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          tx.schoolName?.toLowerCase().includes(q) ||
          tx.scholarshipName?.toLowerCase().includes(q) ||
          tx.reference?.toLowerCase().includes(q);
        if (!matches) return false;
      }

      if (dateFilter !== "ALL") {
        const txDate = new Date(tx.date);
        if (!Number.isNaN(txDate.getTime())) {
          const diffDays = (now - txDate) / (1000 * 60 * 60 * 24);
          if (dateFilter === "30D" && diffDays > 30) return false;
          if (dateFilter === "90D" && diffDays > 90) return false;
          if (dateFilter === "YEAR" && txDate.getFullYear() !== now.getFullYear()) return false;
        }
      }
      return true;
    });
  }, [transactions, searchQuery, dateFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, dateFilter, tabIndex]);

  const summary = useMemo(() => {
    const successful = filteredTransactions.filter((t) => t.status === "Successful");
    const totalPayments = successful.reduce((s, t) => s + t.totalAmount, 0);
    const toSchools = successful.reduce((s, t) => s + t.schoolShare, 0);
    const toOneByOne = successful.reduce((s, t) => s + t.oneByOneShare, 0);
    const fundedScholarshipCount = new Set(
      successful.map((t) => t.scholarshipId || t.scholarshipName).filter(Boolean)
    ).size;

    const studentSet = new Set();
    successful.forEach((t) => (t.studentNames || []).forEach((n) => studentSet.add(n)));

    return {
      totalPayments,
      toSchools,
      toOneByOne,
      scholarshipsFunded: fundedScholarshipCount || scholarships.filter((s) => s.amountFunded > 0).length,
      studentsSupported: studentSet.size || metrics.studentsSponsored || 0,
    };
  }, [filteredTransactions, scholarships, metrics]);

  const bySchoolRows = useMemo(() => {
    const map = new Map();
    filteredTransactions.forEach((tx) => {
      const key = tx.schoolName || "Partner School";
      const prev = map.get(key) || {
        schoolName: key,
        paymentsCount: 0,
        totalAmount: 0,
        schoolShare: 0,
        oneByOneShare: 0,
        lastPaymentDate: tx.date,
      };
      prev.paymentsCount += 1;
      prev.totalAmount += tx.totalAmount;
      prev.schoolShare += tx.schoolShare;
      prev.oneByOneShare += tx.oneByOneShare;
      if (new Date(tx.date) > new Date(prev.lastPaymentDate)) {
        prev.lastPaymentDate = tx.date;
      }
      map.set(key, prev);
    });
    return Array.from(map.values());
  }, [filteredTransactions]);

  const byScholarshipRows = useMemo(() => {
    const map = new Map();
    filteredTransactions.forEach((tx) => {
      const key = tx.scholarshipId || tx.scholarshipName;
      const prev = map.get(key) || {
        scholarshipId: tx.scholarshipId,
        scholarshipName: tx.scholarshipName,
        paymentsCount: 0,
        totalAmount: 0,
        schoolShare: 0,
        oneByOneShare: 0,
        lastPaymentDate: tx.date,
      };
      prev.paymentsCount += 1;
      prev.totalAmount += tx.totalAmount;
      prev.schoolShare += tx.schoolShare;
      prev.oneByOneShare += tx.oneByOneShare;
      map.set(key, prev);
    });
    return Array.from(map.values());
  }, [filteredTransactions]);

  const paginatedTx = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredTransactions.slice(start, start + PAGE_SIZE);
  }, [filteredTransactions, currentPage]);

  const copyReference = async (ref) => {
    try {
      await navigator.clipboard.writeText(ref);
      triggerToast(`Copied reference ${ref}`, "success");
    } catch {
      triggerToast("Unable to copy reference.", "warning");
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
          Funding History
        </Text>
        <Text mt={1} fontSize="14px" color={SPONSOR_COLORS.textMuted}>
          A complete record of your payments, disbursements, and how each payment was distributed between the school and OneByOne.
        </Text>
      </Box>

      {/* 5 Summary KPI Cards */}
      <Grid
        templateColumns={{ base: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(5, 1fr)" }}
        gap={3.5}
        mb={5}
      >
        <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
          <HStack spacing={3}>
            <Flex w="38px" h="38px" rounded="10px" bg={SPONSOR_COLORS.primaryLight} color={SPONSOR_COLORS.primary} align="center" justify="center">
              <Icon as={FiCreditCard} boxSize={4} />
            </Flex>
            <Box>
              <Text fontSize="18px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                {formatNaira(summary.totalPayments)}
              </Text>
              <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                Total Payments
              </Text>
            </Box>
          </HStack>
        </Box>

        <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
          <HStack spacing={3}>
            <Flex w="38px" h="38px" rounded="10px" bg={SPONSOR_COLORS.primaryLight} color={SPONSOR_COLORS.primary} align="center" justify="center">
              <Icon as={RiBuilding2Line} boxSize={4} />
            </Flex>
            <Box>
              <Text fontSize="18px" fontWeight="700" color={SPONSOR_COLORS.primaryDark}>
                {formatNaira(summary.toSchools)}
              </Text>
              <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                To Schools ({splitConfig.schoolPercent}%)
              </Text>
            </Box>
          </HStack>
        </Box>

        <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
          <HStack spacing={3}>
            <Flex w="38px" h="38px" rounded="10px" bg={SPONSOR_COLORS.primaryLight} color={SPONSOR_COLORS.primary} align="center" justify="center">
              <Icon as={HiOutlineSparkles} boxSize={4} />
            </Flex>
            <Box>
              <Text fontSize="18px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                {formatNaira(summary.toOneByOne)}
              </Text>
              <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                To OneByOne ({splitConfig.feePercent}%)
              </Text>
            </Box>
          </HStack>
        </Box>

        <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
          <HStack spacing={3}>
            <Flex w="38px" h="38px" rounded="10px" bg={SPONSOR_COLORS.primaryLight} color={SPONSOR_COLORS.primary} align="center" justify="center">
              <Icon as={FiAward} boxSize={4} />
            </Flex>
            <Box>
              <Text fontSize="18px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                {summary.scholarshipsFunded}
              </Text>
              <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                Scholarships Funded
              </Text>
            </Box>
          </HStack>
        </Box>

        <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
          <HStack spacing={3}>
            <Flex w="38px" h="38px" rounded="10px" bg={SPONSOR_COLORS.primaryLight} color={SPONSOR_COLORS.primary} align="center" justify="center">
              <Icon as={FiUsers} boxSize={4} />
            </Flex>
            <Box>
              <Text fontSize="18px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
                {summary.studentsSupported}
              </Text>
              <Text fontSize="11px" color={SPONSOR_COLORS.textMuted}>
                Students Supported
              </Text>
            </Box>
          </HStack>
        </Box>
      </Grid>

      {/* Main Table Card */}
      <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={{ base: 4, md: 5 }}>
        <Tabs index={tabIndex} onChange={setTabIndex} mb={4}>
          <TabList borderBottomColor={SPONSOR_COLORS.border} overflowX="auto" overflowY="hidden">
            <Tab fontSize="13px" fontWeight="600" _selected={{ color: SPONSOR_COLORS.primaryDark }} _focus={{ outline: "none" }} whiteSpace="nowrap">
              Payments & Disbursements
            </Tab>
            <Tab fontSize="13px" fontWeight="600" _selected={{ color: SPONSOR_COLORS.primaryDark }} _focus={{ outline: "none" }} whiteSpace="nowrap">
              By School ({bySchoolRows.length})
            </Tab>
            <Tab fontSize="13px" fontWeight="600" _selected={{ color: SPONSOR_COLORS.primaryDark }} _focus={{ outline: "none" }} whiteSpace="nowrap">
              By Scholarship ({byScholarshipRows.length})
            </Tab>
          </TabList>
          <TabIndicator mt="-1.5px" height="2px" bg={SPONSOR_COLORS.primary} borderRadius="1px" />
        </Tabs>

        {/* Search & Date Filter */}
        <Flex
          justify="space-between"
          align={{ base: "stretch", sm: "center" }}
          direction={{ base: "column", sm: "row" }}
          gap={3}
          mb={4}
        >
          <InputGroup size="sm" maxW={{ base: "100%", sm: "360px" }}>
            <InputLeftElement pointerEvents="none">
              <FiSearch color="#9CA3AF" />
            </InputLeftElement>
            <Input
              placeholder="Search by school, scholarship or reference..."
              rounded="8px"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </InputGroup>

          <HStack spacing={2}>
            <Icon as={FiCalendar} color={SPONSOR_COLORS.textMuted} />
            <Select
              size="sm"
              rounded="8px"
              w={{ base: "100%", sm: "170px" }}
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            >
              <option value="ALL">All Time</option>
              <option value="30D">Last 30 Days</option>
              <option value="90D">Last 90 Days</option>
              <option value="YEAR">This Year</option>
            </Select>
          </HStack>
        </Flex>

        {tabIndex === 0 && (
          <>
            <TableContainer border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px">
              <Table size="sm" variant="simple">
                <Thead bg="#F9FAFB">
                  <Tr>
                    <Th fontSize="12px" textTransform="none">Date</Th>
                    <Th fontSize="12px" textTransform="none">Scholarship</Th>
                    <Th fontSize="12px" textTransform="none">School</Th>
                    <Th fontSize="12px" textTransform="none">Payment Ref. (Paystack)</Th>
                    <Th fontSize="12px" textTransform="none">Total Amount</Th>
                    <Th fontSize="12px" textTransform="none">To School ({splitConfig.schoolPercent}%)</Th>
                    <Th fontSize="12px" textTransform="none">To OneByOne ({splitConfig.feePercent}%)</Th>
                    <Th fontSize="12px" textTransform="none">Status</Th>
                    <Th fontSize="12px" textTransform="none" isNumeric>Receipt</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {paginatedTx.length === 0 ? (
                    <Tr>
                      <Td colSpan={9} textAlign="center" py={8} color={SPONSOR_COLORS.textMuted} fontSize="13px">
                        No transactions found.
                      </Td>
                    </Tr>
                  ) : (
                    paginatedTx.map((tx) => (
                      <Tr key={tx.id} _hover={{ bg: "#FAFAFA" }}>
                        <Td fontSize="12px" whiteSpace="nowrap">{formatShortDate(tx.date)}</Td>
                        <Td fontSize="12px">
                          <Text
                            color={SPONSOR_COLORS.primaryDark}
                            fontWeight="600"
                            textDecoration="underline"
                            cursor="pointer"
                            onClick={() =>
                              tx.scholarshipId
                                ? navigate(`/sponsor-admin/myscholarships?manage=${tx.scholarshipId}&section=funding`)
                                : navigate("/sponsor-admin/myscholarships")
                            }
                          >
                            {tx.scholarshipName}
                          </Text>
                        </Td>
                        <Td fontSize="12px" color={SPONSOR_COLORS.textSecondary}>{tx.schoolName}</Td>
                        <Td fontSize="12px" fontFamily="mono">
                          <HStack spacing={1.5}>
                            <Text>{tx.reference}</Text>
                            {tx.reference && tx.reference !== "—" && (
                              <Tooltip label="Copy reference" hasArrow>
                                <IconButton
                                  aria-label="Copy reference"
                                  icon={<FiCopy />}
                                  size="xs"
                                  variant="ghost"
                                  onClick={() => copyReference(tx.reference)}
                                />
                              </Tooltip>
                            )}
                          </HStack>
                        </Td>
                        <Td fontSize="13px" fontWeight="700">{formatNaira(tx.totalAmount)}</Td>
                        <Td fontSize="12px" fontWeight="600" color={SPONSOR_COLORS.primaryDark}>
                          {formatNaira(tx.schoolShare)}
                        </Td>
                        <Td fontSize="12px">{formatNaira(tx.oneByOneShare)}</Td>
                        <Td>
                          <Badge
                            px={2.5}
                            py={0.5}
                            rounded="full"
                            fontSize="11px"
                            fontWeight="600"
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
                            {tx.status}
                          </Badge>
                        </Td>
                        <Td isNumeric>
                          <Tooltip label="View / Download Receipt" hasArrow>
                            <IconButton
                              aria-label="Receipt"
                              icon={<FiDownload />}
                              size="xs"
                              variant="outline"
                              borderColor={SPONSOR_COLORS.border}
                              onClick={() => {
                                if (tx.receiptUrl) {
                                  window.open(tx.receiptUrl, "_blank", "noopener,noreferrer");
                                } else {
                                  setSelectedReceiptTx(tx);
                                }
                              }}
                            />
                          </Tooltip>
                        </Td>
                      </Tr>
                    ))
                  )}
                </Tbody>
              </Table>
            </TableContainer>

            {filteredTransactions.length > 0 && (
              <Flex justify="space-between" align="center" mt={4} flexWrap="wrap" gap={2}>
                <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
                  Showing {(currentPage - 1) * PAGE_SIZE + 1} – {Math.min(currentPage * PAGE_SIZE, filteredTransactions.length)} of {filteredTransactions.length} payments
                </Text>
                <Pagination
                  totalPosts={filteredTransactions.length}
                  postsPerPage={PAGE_SIZE}
                  currentPage={currentPage}
                  paginate={setCurrentPage}
                />
              </Flex>
            )}
          </>
        )}

        {tabIndex === 1 && (
          <TableContainer border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px">
            <Table size="sm">
              <Thead bg="#F9FAFB">
                <Tr>
                  <Th fontSize="12px" textTransform="none">School</Th>
                  <Th fontSize="12px" textTransform="none">Payments</Th>
                  <Th fontSize="12px" textTransform="none">Total Paid</Th>
                  <Th fontSize="12px" textTransform="none">To School ({splitConfig.schoolPercent}%)</Th>
                  <Th fontSize="12px" textTransform="none">To OneByOne ({splitConfig.feePercent}%)</Th>
                  <Th fontSize="12px" textTransform="none">Latest Payment</Th>
                </Tr>
              </Thead>
              <Tbody>
                {bySchoolRows.length === 0 ? (
                  <Tr>
                    <Td colSpan={6} textAlign="center" py={6} color={SPONSOR_COLORS.textMuted}>
                      No school disbursements recorded yet.
                    </Td>
                  </Tr>
                ) : (
                  bySchoolRows.map((row) => (
                    <Tr key={row.schoolName}>
                      <Td fontWeight="600" fontSize="13px">{row.schoolName}</Td>
                      <Td fontSize="12px">{row.paymentsCount}</Td>
                      <Td fontWeight="700" fontSize="13px">{formatNaira(row.totalAmount)}</Td>
                      <Td fontWeight="600" fontSize="12px" color={SPONSOR_COLORS.primaryDark}>{formatNaira(row.schoolShare)}</Td>
                      <Td fontSize="12px">{formatNaira(row.oneByOneShare)}</Td>
                      <Td fontSize="12px">{formatShortDate(row.lastPaymentDate)}</Td>
                    </Tr>
                  ))
                )}
              </Tbody>
            </Table>
          </TableContainer>
        )}

        {tabIndex === 2 && (
          <TableContainer border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="10px">
            <Table size="sm">
              <Thead bg="#F9FAFB">
                <Tr>
                  <Th fontSize="12px" textTransform="none">Scholarship</Th>
                  <Th fontSize="12px" textTransform="none">Payments</Th>
                  <Th fontSize="12px" textTransform="none">Total Paid</Th>
                  <Th fontSize="12px" textTransform="none">To School ({splitConfig.schoolPercent}%)</Th>
                  <Th fontSize="12px" textTransform="none">To OneByOne ({splitConfig.feePercent}%)</Th>
                  <Th fontSize="12px" textTransform="none">Latest Payment</Th>
                </Tr>
              </Thead>
              <Tbody>
                {byScholarshipRows.length === 0 ? (
                  <Tr>
                    <Td colSpan={6} textAlign="center" py={6} color={SPONSOR_COLORS.textMuted}>
                      No scholarship payments recorded yet.
                    </Td>
                  </Tr>
                ) : (
                  byScholarshipRows.map((row) => (
                    <Tr key={row.scholarshipName}>
                      <Td fontWeight="600" fontSize="13px">
                        <Text
                          color={SPONSOR_COLORS.primaryDark}
                          textDecoration="underline"
                          cursor="pointer"
                          onClick={() =>
                            row.scholarshipId &&
                            navigate(`/sponsor-admin/myscholarships?manage=${row.scholarshipId}&section=funding`)
                          }
                        >
                          {row.scholarshipName}
                        </Text>
                      </Td>
                      <Td fontSize="12px">{row.paymentsCount}</Td>
                      <Td fontWeight="700" fontSize="13px">{formatNaira(row.totalAmount)}</Td>
                      <Td fontWeight="600" fontSize="12px" color={SPONSOR_COLORS.primaryDark}>{formatNaira(row.schoolShare)}</Td>
                      <Td fontSize="12px">{formatNaira(row.oneByOneShare)}</Td>
                      <Td fontSize="12px">{formatShortDate(row.lastPaymentDate)}</Td>
                    </Tr>
                  ))
                )}
              </Tbody>
            </Table>
          </TableContainer>
        )}
      </Box>

      {/* Receipt Summary Modal */}
      <Modal isOpen={Boolean(selectedReceiptTx)} onClose={() => setSelectedReceiptTx(null)} isCentered size="md">
        <ModalOverlay />
        <ModalContent rounded="14px" mx={3}>
          <ModalHeader pb={2}>
            <Text fontSize="18px" fontWeight="700">Payment Receipt</Text>
            <Text fontSize="12px" color={SPONSOR_COLORS.textMuted}>
              Verified Paystack & Allocation Record
            </Text>
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody fontSize="13px">
            {selectedReceiptTx && (
              <VStack align="stretch" spacing={2.5}>
                <HStack justify="space-between">
                  <Text color={SPONSOR_COLORS.textMuted}>Reference</Text>
                  <Text fontFamily="mono" fontWeight="700">{selectedReceiptTx.reference}</Text>
                </HStack>
                <HStack justify="space-between">
                  <Text color={SPONSOR_COLORS.textMuted}>Date</Text>
                  <Text fontWeight="600">{formatDateTime(selectedReceiptTx.date)}</Text>
                </HStack>
                <HStack justify="space-between">
                  <Text color={SPONSOR_COLORS.textMuted}>Scholarship</Text>
                  <Text fontWeight="600">{selectedReceiptTx.scholarshipName}</Text>
                </HStack>
                <HStack justify="space-between">
                  <Text color={SPONSOR_COLORS.textMuted}>School</Text>
                  <Text fontWeight="600">{selectedReceiptTx.schoolName}</Text>
                </HStack>
                <Divider />
                <HStack justify="space-between">
                  <Text color={SPONSOR_COLORS.textMuted}>Total Paid</Text>
                  <Text fontWeight="700">{formatNaira(selectedReceiptTx.totalAmount)}</Text>
                </HStack>
                <HStack justify="space-between">
                  <Text color={SPONSOR_COLORS.textMuted}>To School ({selectedReceiptTx.schoolPercent}%)</Text>
                  <Text fontWeight="700" color={SPONSOR_COLORS.primaryDark}>{formatNaira(selectedReceiptTx.schoolShare)}</Text>
                </HStack>
                <HStack justify="space-between">
                  <Text color={SPONSOR_COLORS.textMuted}>To OneByOne ({selectedReceiptTx.oneByOnePercent}%)</Text>
                  <Text fontWeight="600">{formatNaira(selectedReceiptTx.oneByOneShare)}</Text>
                </HStack>
                <HStack justify="space-between">
                  <Text color={SPONSOR_COLORS.textMuted}>Purpose</Text>
                  <Text fontWeight="500" textAlign="right">{selectedReceiptTx.purpose}</Text>
                </HStack>
              </VStack>
            )}
          </ModalBody>
          <ModalFooter gap={2}>
            <ChakraButton size="sm" variant="outline" onClick={() => setSelectedReceiptTx(null)}>
              Close
            </ChakraButton>
            <ChakraButton
              size="sm"
              bg={SPONSOR_COLORS.primary}
              color="#FFFFFF"
              _hover={{ bg: SPONSOR_COLORS.primaryDark }}
              onClick={() => window.print()}
            >
              Print Receipt
            </ChakraButton>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </MainLayout>
  );
}
