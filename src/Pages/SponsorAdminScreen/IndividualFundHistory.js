import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import MainLayout from "../../DashboardLayout";
import {
  Box,
  Flex,
  Text,
  Badge,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Button as ChakraButton,
} from "@chakra-ui/react";
import { FiArrowLeft } from "react-icons/fi";
import { GetIndividualSponsorHistory } from "../../Utils/ApiCall";
import Pagination from "../../Components/Pagination";
import Preloader from "../../Components/Preloader";
import {
  SPONSOR_COLORS,
  fetchPlatformSplitConfig,
  normalizeTransaction,
  formatNaira,
  formatShortDate,
} from "../../Utils/sponsorPortalService";

export default function IndividualFundHistory() {
  const { scholarshipId } = useParams();
  const navigate = useNavigate();

  const [history, setHistory] = useState([]);
  const [splitConfig, setSplitConfig] = useState({ feePercent: 5, schoolPercent: 95 });
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPosts, setTotalPosts] = useState(1);
  const postsPerPage = 10;

  const fetchFundingHistory = useCallback(async () => {
    setIsLoading(true);
    try {
      const [cfg, response] = await Promise.all([
        fetchPlatformSplitConfig(),
        GetIndividualSponsorHistory(currentPage, postsPerPage, scholarshipId),
      ]);
      setSplitConfig(cfg);
      const apiData = response?.data?.data;
      const rawTx = apiData?.transactions || [];
      setHistory(rawTx.map((t) => normalizeTransaction(t, cfg.feePercent)));
      setTotalPosts((apiData?.totalPages || 1) * postsPerPage);
    } catch (err) {
      console.error("Error fetching scholarship funding history:", err);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, scholarshipId]);

  useEffect(() => {
    fetchFundingHistory();
  }, [fetchFundingHistory]);

  return (
    <MainLayout>
      {isLoading && <Preloader />}
      <Box>
        <Flex justify="space-between" align="center" mb={4} flexWrap="wrap" gap={2}>
          <Box>
            <Text fontSize="21px" fontWeight="700" color={SPONSOR_COLORS.textPrimary}>
              Scholarship Funding History
            </Text>
            <Text fontSize="14px" color={SPONSOR_COLORS.textMuted}>
              Verified payment records and School / OneByOne allocation splits for this scholarship.
            </Text>
          </Box>
          <ChakraButton
            size="sm"
            variant="outline"
            leftIcon={<FiArrowLeft />}
            onClick={() => navigate("/sponsor-admin/myscholarships")}
          >
            Back to My Scholarships
          </ChakraButton>
        </Flex>

        <Box bg={SPONSOR_COLORS.bgCard} border="1px solid" borderColor={SPONSOR_COLORS.border} rounded="12px" p={4}>
          <TableContainer>
            <Table size="sm" variant="simple">
              <Thead bg="#F9FAFB">
                <Tr>
                  <Th fontSize="12px" textTransform="none">Date</Th>
                  <Th fontSize="12px" textTransform="none">Reference</Th>
                  <Th fontSize="12px" textTransform="none">Total Amount</Th>
                  <Th fontSize="12px" textTransform="none">To School ({splitConfig.schoolPercent}%)</Th>
                  <Th fontSize="12px" textTransform="none">To OneByOne ({splitConfig.feePercent}%)</Th>
                  <Th fontSize="12px" textTransform="none">Purpose</Th>
                  <Th fontSize="12px" textTransform="none">Status</Th>
                </Tr>
              </Thead>
              <Tbody>
                {history.length === 0 ? (
                  <Tr>
                    <Td colSpan={7} textAlign="center" py={6} color={SPONSOR_COLORS.textMuted}>
                      No transactions made yet for this scholarship.
                    </Td>
                  </Tr>
                ) : (
                  history.map((tx) => (
                    <Tr key={tx.id}>
                      <Td fontSize="12px">{formatShortDate(tx.date)}</Td>
                      <Td fontSize="12px" fontFamily="mono">{tx.reference}</Td>
                      <Td fontSize="13px" fontWeight="700">{formatNaira(tx.totalAmount)}</Td>
                      <Td fontSize="12px" fontWeight="600" color={SPONSOR_COLORS.primaryDark}>
                        {formatNaira(tx.schoolShare)}
                      </Td>
                      <Td fontSize="12px">{formatNaira(tx.oneByOneShare)}</Td>
                      <Td fontSize="12px">{tx.purpose}</Td>
                      <Td>
                        <Badge
                          px={2.5}
                          py={0.5}
                          rounded="full"
                          fontSize="11px"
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
                    </Tr>
                  ))
                )}
              </Tbody>
            </Table>
          </TableContainer>

          <Pagination
            totalPosts={totalPosts}
            postsPerPage={postsPerPage}
            currentPage={currentPage}
            paginate={setCurrentPage}
          />
        </Box>
      </Box>
    </MainLayout>
  );
}
