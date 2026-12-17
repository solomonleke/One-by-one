import {
  getActiveScholarships,
  getScholarshipsBySponsor,
  GetSponsorAdminStats,
  GetSponsorHistory,
  GetSponsorMentorshipsApi,
  ScheduleSponsorMentorshipApi,
  UpdateSponsorMentorshipApi,
  GetSponsorNotificationsApi,
  MarkSponsorNotificationReadApi,
  MarkAllSponsorNotificationsReadApi,
  GetSponsorPlatformConfigApi,
  UpdateScholarshipApi,
  RemoveStudentFromScholarshipApi,
  GetUserProfile,
} from "./ApiCall";

/**
 * Approved theme palette aligned with src/Utils/Theme.js
 */
export const SPONSOR_COLORS = {
  primary: "#39996B",
  primaryDark: "#027A48",
  primaryDeep: "#14532D",
  primaryLight: "var(--ob-primary-light, #ECFDF3)",
  primaryTint: "var(--ob-primary-tint, #E8F2ED)",
  primaryBorder: "var(--ob-primary-border, #A7F3D0)",
  textPrimary: "var(--ob-text-primary, #101828)",
  textHeading: "var(--ob-text-heading, #1F2937)",
  textSecondary: "var(--ob-text-secondary, #4C515C)",
  textMuted: "var(--ob-text-muted, #667085)",
  textSubtle: "var(--ob-text-subtle, #767F8E)",
  border: "var(--ob-border, #EDEFF2)",
  borderLight: "var(--ob-border-light, #E5E7EB)",
  bgPage: "var(--ob-bg-page, #FAFAFA)",
  bgCard: "var(--ob-bg-card, #FFFFFF)",
  bgSubtle: "var(--ob-bg-elevated, #F8FAFC)",
  bannerGradient: "var(--ob-banner-gradient, linear-gradient(to right, #FFFFFF 0%, #F4FBF7 100%))",
  bannerPhotoGradient: "var(--ob-banner-photo-gradient, linear-gradient(to right, #F4FBF7, #D7F3E3))",
  warningBg: "var(--ob-warning-bg, #FFF7EB)",
  warningText: "var(--ob-warning-text, #B54708)",
  warningDot: "#FFA30C",
  infoBg: "var(--ob-info-bg, #F0F9FF)",
  infoText: "var(--ob-info-text, #0369A1)",
  dangerBg: "var(--ob-danger-bg, #FEF3F2)",
  dangerText: "var(--ob-danger-text, #D92D20)",
};

export const GREEN_CHECKBOX_SX = {
  "& .chakra-checkbox__control": {
    borderColor: "#CBD5E1",
    borderWidth: "1.5px",
    borderRadius: "4px",
    bg: "#FFFFFF",
    w: "18px",
    h: "18px",
    transition: "all 0.15s ease",
  },
  "& .chakra-checkbox__control[data-checked], & .chakra-checkbox__control[aria-checked='true']": {
    bg: "#39996B !important",
    borderColor: "#39996B !important",
    color: "#FFFFFF !important",
  },
  "& .chakra-checkbox__control[data-checked] svg, & .chakra-checkbox__control[aria-checked='true'] svg": {
    color: "#FFFFFF !important",
    stroke: "#FFFFFF !important",
    opacity: "1 !important",
  },
  "& .chakra-checkbox__control[data-hover]": {
    borderColor: "#39996B",
  },
  "& .chakra-checkbox__control[data-focus], & .chakra-checkbox__control:focus": {
    boxShadow: "none !important",
    outline: "none !important",
  },
};

export const GREEN_SWITCH_SX = {
  "& .chakra-switch__track": {
    bg: "#CBD5E1",
  },
  "& .chakra-switch__track[data-checked]": {
    bg: "#39996B !important",
  },
  "& .chakra-switch__track[data-focus], & .chakra-switch__track:focus": {
    boxShadow: "none !important",
    outline: "none !important",
  },
};

export const GREEN_RADIO_SX = {
  "& .chakra-radio__control": {
    borderColor: "#CBD5E1",
    borderWidth: "1.5px",
  },
  "& .chakra-radio__control[data-checked]": {
    bg: "#39996B !important",
    borderColor: "#39996B !important",
    color: "#FFFFFF !important",
  },
  "& .chakra-radio__control[data-focus], & .chakra-radio__control:focus": {
    boxShadow: "none !important",
    outline: "none !important",
  },
};

export const DEFAULT_PLATFORM_FEE_PERCENT = 5;

const getUserStorageKey = (suffix) => {
  try {
    const user = JSON.parse(localStorage.getItem("onlineUser") || "{}");
    const uid = user?.id || user?._id || user?.email || "default";
    return `onebyone_sponsor_${suffix}_${uid}`;
  } catch {
    return `onebyone_sponsor_${suffix}_default`;
  }
};

const readJsonStore = (suffix, fallback) => {
  try {
    const raw = localStorage.getItem(getUserStorageKey(suffix));
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeJsonStore = (suffix, value) => {
  try {
    localStorage.setItem(getUserStorageKey(suffix), JSON.stringify(value));
  } catch (err) {
    console.warn("Unable to persist sponsor state locally:", err);
  }
};

export const formatNaira = (value) => {
  const num = Number(value) || 0;
  return `₦${Math.round(num).toLocaleString("en-NG")}`;
};

export const formatShortDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const formatDateTime = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const datePart = d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timePart = d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${datePart}, ${timePart}`;
};

export const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "OB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

export const calculateFundSplit = (amount, feePercent = DEFAULT_PLATFORM_FEE_PERCENT) => {
  const total = Math.max(0, Number(amount) || 0);
  const safeFee = Math.min(100, Math.max(0, Number(feePercent) || DEFAULT_PLATFORM_FEE_PERCENT));
  const oneByOnePercent = safeFee;
  const schoolPercent = Math.max(0, 100 - oneByOnePercent);
  const oneByOneShare = Math.round((total * oneByOnePercent) / 100);
  const schoolShare = Math.max(0, total - oneByOneShare);

  return {
    total,
    schoolShare,
    oneByOneShare,
    schoolPercent,
    oneByOnePercent,
  };
};

export const formatScholarshipPurpose = (purpose) => {
  if (!purpose) return "General Scholarship";
  const map = {
    memorial: "Memorial Scholarship",
    personal: "Personal Scholarship",
    "representing a group": "Group Scholarship",
    "representing a place": "Community Scholarship",
    others: "General Scholarship",
  };
  const lower = String(purpose).toLowerCase().trim();
  return map[lower] || purpose;
};

/**
 * Fetch platform operational split percentage with session cache and safe fallback.
 */
let cachedSplitConfig = null;
let splitConfigPromise = null;

export const fetchPlatformSplitConfig = async () => {
  if (cachedSplitConfig) return cachedSplitConfig;
  if (splitConfigPromise) return splitConfigPromise;

  splitConfigPromise = (async () => {
    try {
      const res = await GetSponsorPlatformConfigApi();
      const data = res?.data || res;
      const rawFee =
        data?.platform_fee ??
        data?.platformFee ??
        data?.operational_fee_percentage ??
        data?.onebyone_share_percent;

      if (rawFee !== undefined && rawFee !== null && !Number.isNaN(Number(rawFee))) {
        const feePercent = Number(rawFee);
        cachedSplitConfig = {
          feePercent,
          schoolPercent: Math.max(0, 100 - feePercent),
          isVerifiedConfig: true,
        };
        return cachedSplitConfig;
      }
    } catch {
      // Fallback to default configured operational split
    } finally {
      splitConfigPromise = null;
    }

    cachedSplitConfig = {
      feePercent: DEFAULT_PLATFORM_FEE_PERCENT,
      schoolPercent: 100 - DEFAULT_PLATFORM_FEE_PERCENT,
      isVerifiedConfig: false,
    };
    return cachedSplitConfig;
  })();

  return splitConfigPromise;
};

/**
 * Get sponsor profile preferences (location + aspirations) for preselecting filters.
 */
export const fetchSponsorPreferences = async () => {
  let localUser = {};
  try {
    localUser = JSON.parse(localStorage.getItem("onlineUser") || "{}");
  } catch {
    localUser = {};
  }

  try {
    const profile = await GetUserProfile();
    const user = profile?.data || profile || localUser;
    const state = user?.state || localUser?.state || "";
    const city = user?.city || localUser?.city || "";
    const location =
      state && city
        ? `${city}, ${state}`
        : state || city || "All Locations";

    const interests = Array.isArray(user?.interest)
      ? user.interest
      : Array.isArray(localUser?.interest)
      ? localUser.interest
      : user?.interest
      ? [user.interest]
      : [];

    return {
      firstName: user?.first_name || user?.firstName || localUser?.firstName || "Sponsor",
      lastName: user?.last_name || user?.lastName || localUser?.lastName || "",
      email: user?.email || localUser?.email || "",
      location,
      state,
      aspirations: interests,
      primaryAspiration: interests[0] || "",
    };
  } catch {
    const state = localUser?.state || "";
    const interests = Array.isArray(localUser?.interest) ? localUser.interest : [];
    return {
      firstName: localUser?.firstName || localUser?.first_name || "Sponsor",
      lastName: localUser?.lastName || localUser?.last_name || "",
      email: localUser?.email || "",
      location: state || "All Locations",
      state,
      aspirations: interests,
      primaryAspiration: interests[0] || "",
    };
  }
};

/**
 * Record sponsor activity locally so Overview and Manage Scholarship Activity & History
 * always reflect recent actions alongside server history.
 */
export const recordSponsorActivity = (entry) => {
  const existing = readJsonStore("activities", []);
  const next = [
    {
      id: entry.id || `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: entry.title,
      tag: entry.tag || "Update",
      type: entry.type || "info",
      scholarshipId: entry.scholarshipId || null,
      timestamp: entry.timestamp || new Date().toISOString(),
    },
    ...existing,
  ].slice(0, 50);
  writeJsonStore("activities", next);
  return next;
};

export const getLocalSponsorActivities = () => readJsonStore("activities", []);

export const getScholarshipOverrides = () => readJsonStore("scholarship_overrides", {});

export const saveScholarshipOverride = (scholarshipId, patch) => {
  const all = getScholarshipOverrides();
  const current = all[scholarshipId] || {};
  const next = {
    ...all,
    [scholarshipId]: {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    },
  };
  writeJsonStore("scholarship_overrides", next);
  return next[scholarshipId];
};

export const restoreDeletedScholarshipsLocally = () => {
  const deleted = readJsonStore("deleted_scholarships", []);
  if (Array.isArray(deleted) && deleted.length > 0) {
    writeJsonStore("deleted_scholarships", []);
  }
  return deleted;
};

export const cacheStudentMetadata = (students = []) => {
  if (!Array.isArray(students) || students.length === 0) return;
  const existing = readJsonStore("student_meta", {});
  const next = { ...existing };
  students.forEach((st) => {
    const keys = [st?.request_id, st?.student_id, st?.id].filter(Boolean);
    const amount = parseAmountValue(
      st?.amount ?? st?.total_amount_requested ?? st?.amount_needed ?? st?.fees_amount
    );
    const schoolName = st?.school_name && st.school_name !== "Partner School" ? st.school_name : "";
    if (!amount && !schoolName) return;
    keys.forEach((k) => {
      const prev = next[String(k)] || {};
      next[String(k)] = {
        amount: amount || prev.amount || 0,
        school_name: schoolName || prev.school_name || "",
        school_location: st?.location || st?.school_location || prev.school_location || "",
        class_level: st?.class_level || prev.class_level || "",
      };
    });
  });
  writeJsonStore("student_meta", next);
};

const parseAmountValue = (val) => {
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  if (val === null || val === undefined || val === "") return 0;
  const cleaned = String(val).replace(/[^0-9.-]/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
};

/**
 * Normalize a student entry inside a scholarship so per-student funding status,
 * school metadata, and commitment amounts are consistent.
 */
export const normalizeScholarshipStudent = (rawStudent, scholarshipFundedFlag = false) => {
  const cachedMetaMap = readJsonStore("student_meta", {});
  const cachedMeta =
    cachedMetaMap[String(rawStudent?.request_id || "")] ||
    cachedMetaMap[String(rawStudent?.student_id || "")] ||
    cachedMetaMap[String(rawStudent?.id || "")] ||
    {};

  const amount =
    parseAmountValue(
      rawStudent?.amount ??
        rawStudent?.total_amount_requested ??
        rawStudent?.amount_requested ??
        rawStudent?.requested_amount ??
        rawStudent?.amount_needed ??
        rawStudent?.fees_amount ??
        rawStudent?.tuition_fee ??
        rawStudent?.tuition ??
        rawStudent?.total_amount ??
        rawStudent?.total_fees ??
        rawStudent?.fund_request?.amount ??
        rawStudent?.fund_request?.total_amount_requested ??
        rawStudent?.fund_request?.fees_amount ??
        rawStudent?.fundRequest?.amount ??
        rawStudent?.student?.amount ??
        rawStudent?.student?.fees_amount ??
        rawStudent?.student?.total_amount_requested ??
        cachedMeta?.amount ??
        0
    ) || 0;

  const rawStatus = String(
    rawStudent?.funding_status ??
      rawStudent?.payment_status ??
      rawStudent?.status ??
      ""
  ).toUpperCase();

  const isFunded =
    Boolean(rawStudent?.is_funded) ||
    Boolean(rawStudent?.isFunded) ||
    Boolean(rawStudent?.funded) ||
    rawStatus === "FUNDED" ||
    rawStatus === "PAID" ||
    rawStatus === "COMPLETED" ||
    rawStatus === "APPROVED" ||
    Boolean(scholarshipFundedFlag);

  const schoolObj = rawStudent?.school || rawStudent?.School || rawStudent?.student?.school || {};
  const schoolName =
    rawStudent?.school_name ||
    rawStudent?.schoolName ||
    rawStudent?.student?.school_name ||
    rawStudent?.fund_request?.school_name ||
    schoolObj?.school_name ||
    schoolObj?.name ||
    cachedMeta?.school_name ||
    "Partner School";
  const schoolLocation =
    rawStudent?.school_location ||
    schoolObj?.location ||
    [schoolObj?.city, schoolObj?.state].filter(Boolean).join(", ") ||
    rawStudent?.state ||
    "Nigeria";

  const schoolAdmin = {
    name:
      rawStudent?.school_admin_name ||
      schoolObj?.admin_name ||
      schoolObj?.contact_person ||
      schoolObj?.principal_name ||
      "",
    phone:
      rawStudent?.school_admin_phone ||
      schoolObj?.phone ||
      schoolObj?.phone_number ||
      "",
    email:
      rawStudent?.school_admin_email ||
      schoolObj?.email ||
      schoolObj?.official_email ||
      "",
  };

  return {
    id: rawStudent?.id || rawStudent?.student_id || rawStudent?.request_id,
    request_id: rawStudent?.request_id || rawStudent?.id,
    student_id: rawStudent?.student_id || rawStudent?.id,
    full_name:
      rawStudent?.full_name ||
      rawStudent?.student_full_name ||
      rawStudent?.name ||
      "Sponsored Student",
    email: rawStudent?.email || "",
    class_level: rawStudent?.class_level || rawStudent?.class || "—",
    aspiration:
      rawStudent?.intended_field_of_study ||
      rawStudent?.aspiration ||
      (Array.isArray(rawStudent?.field_of_interest)
        ? rawStudent.field_of_interest[0]
        : rawStudent?.field_of_interest) ||
      "—",
    school_id: rawStudent?.school_id || schoolObj?.id || null,
    school_name: schoolName,
    school_location: schoolLocation,
    school_admin: schoolAdmin,
    amount,
    is_deleted: Boolean(rawStudent?.is_deleted),
    isFunded,
    statusLabel: isFunded ? "Funded" : "Pending",
  };
};

/**
 * Normalize a scholarship object and fix commitment totals when students were added.
 */
export const normalizeScholarship = (raw, transactions = [], splitPercent = DEFAULT_PLATFORM_FEE_PERCENT) => {
  const overrides = getScholarshipOverrides()[raw?.id] || {};
  const merged = { ...raw, ...overrides };

  const baseStudents = Array.isArray(merged?.students)
    ? merged.students.filter((s) => !s?.is_deleted)
    : [];

  // Merge locally tracked additions if backend hasn't returned them yet
  const addedStudents = Array.isArray(overrides.addedStudents)
    ? overrides.addedStudents
    : [];
  const removedRequestIds = Array.isArray(overrides.removedRequestIds)
    ? overrides.removedRequestIds
    : [];

  const combinedMap = new Map();
  baseStudents.forEach((s) => {
    const key = s?.request_id || s?.id;
    if (key && !removedRequestIds.includes(key)) {
      combinedMap.set(key, s);
    }
  });
  addedStudents.forEach((s) => {
    const key = s?.request_id || s?.id;
    if (!key || removedRequestIds.includes(key)) return;
    if (!combinedMap.has(key)) {
      combinedMap.set(key, s);
    } else {
      const existing = combinedMap.get(key);
      combinedMap.set(key, {
        ...s,
        ...existing,
        amount: parseAmountValue(existing?.amount) || parseAmountValue(s?.amount) || 0,
        school_name: existing?.school_name || s?.school_name,
        school_location: existing?.school_location || s?.school_location,
        class_level: existing?.class_level || s?.class_level,
        intended_field_of_study: existing?.intended_field_of_study || s?.intended_field_of_study,
      });
    }
  });

  const scholarshipPaidFlag =
    Boolean(merged?.isFunded) ||
    Boolean(merged?.is_funded) ||
    String(merged?.transaction_status || "").toUpperCase() === "APPROVED";

  const schTransactions = transactions.filter(
    (t) =>
      String(t.scholarshipId) === String(merged?.id) &&
      t.status === "Successful"
  );

  const txFundedStudentNames = new Set();
  const txFundedRequestIds = new Set();
  schTransactions.forEach((t) => {
    (t.studentRequestIds || []).forEach((rid) => txFundedRequestIds.add(String(rid)));
    (t.studentNames || []).forEach((nm) => txFundedStudentNames.add(String(nm).toLowerCase()));
  });

  const students = Array.from(combinedMap.values()).map((s) => {
    const norm = normalizeScholarshipStudent(s, scholarshipPaidFlag);
    const matchedByTx =
      txFundedRequestIds.has(String(norm.request_id)) ||
      txFundedStudentNames.has(String(norm.full_name).toLowerCase());
    const isFunded = norm.isFunded || matchedByTx;
    return {
      ...norm,
      isFunded,
      statusLabel: isFunded ? "Funded" : "Pending",
    };
  });

  const sumStudentsAmount = students.reduce((acc, s) => acc + (Number(s.amount) || 0), 0);
  const rawBackendAmount = Number(merged?.total_commitment ?? merged?.amount ?? 0) || 0;
  // Critical Fix #1: Ensure adding students always reflects in the total commitment
  const totalCommitment =
    students.length > 0 && sumStudentsAmount > 0
      ? Math.max(sumStudentsAmount, rawBackendAmount)
      : rawBackendAmount;

  const txPaidTotal = schTransactions.reduce((acc, t) => acc + (Number(t.totalAmount) || 0), 0);
  const studentFundedSum = students
    .filter((s) => s.isFunded)
    .reduce((acc, s) => acc + (Number(s.amount) || 0), 0);

  let amountFunded = Math.max(
    Number(merged?.amount_funded ?? 0) || 0,
    txPaidTotal,
    studentFundedSum
  );
  if (scholarshipPaidFlag && amountFunded === 0 && totalCommitment > 0) {
    amountFunded = totalCommitment;
  }
  amountFunded = Math.min(amountFunded, totalCommitment || amountFunded);

  const pendingAmount = Math.max(0, totalCommitment - amountFunded);
  const fundedCount = students.filter((s) => s.isFunded).length;
  const pendingCount = Math.max(0, students.length - fundedCount);
  const progressPercent =
    totalCommitment > 0
      ? Math.min(100, Math.round((amountFunded / totalCommitment) * 100))
      : 0;

  const isAwaitingFunding =
    String(merged?.status || "").toLowerCase() === "inactive" ||
    pendingCount > 0 ||
    (totalCommitment > 0 && amountFunded === 0);

  const primarySchool = students.find((s) => s.school_name)?.school_name || merged?.school_name || "Partner School";
  const primarySchoolLocation =
    students.find((s) => s.school_location)?.school_location ||
    merged?.location ||
    "Nigeria";
  const primarySchoolAdmin =
    students.find((s) => s.school_admin?.name || s.school_admin?.email)?.school_admin ||
    merged?.school_admin || {
      name: "",
      phone: "",
      email: "",
    };

  const split = calculateFundSplit(amountFunded, splitPercent);

  return {
    id: merged?.id,
    name: merged?.name || "Unnamed Scholarship",
    purpose: merged?.purpose || "personal",
    typeLabel: formatScholarshipPurpose(merged?.purpose || merged?.type),
    motivation: merged?.motivation || "",
    description: merged?.description || merged?.motivation || "",
    location: merged?.location || primarySchoolLocation,
    aspiration:
      merged?.aspiration ||
      students.find((s) => s.aspiration && s.aspiration !== "—")?.aspiration ||
      "All Aspirations",
    status: merged?.status || "active",
    transaction_status: merged?.transaction_status || (amountFunded > 0 ? "APPROVED" : "PENDING"),
    created_at: merged?.created_at || new Date().toISOString(),
    students,
    totalStudents: students.length,
    fundedCount,
    pendingCount,
    totalCommitment,
    amountFunded,
    pendingAmount,
    progressPercent,
    isAwaitingFunding,
    hasFundedStudents: fundedCount > 0 || amountFunded > 0,
    primarySchool,
    primarySchoolLocation,
    primarySchoolAdmin,
    split,
    raw: merged,
  };
};

/**
 * Normalize transaction record from funding-history API with verified/calculated splits.
 */
export const normalizeTransaction = (raw, splitPercent = DEFAULT_PLATFORM_FEE_PERCENT) => {
  const totalAmount = Number(raw?.amount ?? raw?.total_amount ?? 0) || 0;

  const backendSchoolShare =
    raw?.school_amount ??
    raw?.schoolShare ??
    raw?.split?.school_amount ??
    raw?.settlement?.school_amount;
  const backendPlatformShare =
    raw?.platform_fee_amount ??
    raw?.onebyone_amount ??
    raw?.oneByOneShare ??
    raw?.split?.platform_amount ??
    raw?.settlement?.platform_amount;

  const calculated = calculateFundSplit(totalAmount, splitPercent);
  const hasVerifiedSplit =
    backendSchoolShare !== undefined &&
    backendSchoolShare !== null &&
    backendPlatformShare !== undefined &&
    backendPlatformShare !== null;

  const schoolShare = hasVerifiedSplit ? Number(backendSchoolShare) : calculated.schoolShare;
  const oneByOneShare = hasVerifiedSplit ? Number(backendPlatformShare) : calculated.oneByOneShare;
  const schoolPercent =
    totalAmount > 0 ? Math.round((schoolShare / totalAmount) * 100) : calculated.schoolPercent;
  const oneByOnePercent = Math.max(0, 100 - schoolPercent);

  const studentsList = [];
  if (Array.isArray(raw?.students) && raw.students.length > 0) {
    studentsList.push(...raw.students);
  } else if (Array.isArray(raw?.scholarship?.students) && raw.scholarship.students.length > 0) {
    studentsList.push(...raw.scholarship.students);
  } else if (Array.isArray(raw?.scholarship?.fund_requests)) {
    raw.scholarship.fund_requests.forEach((fr) => {
      if (fr?.student) studentsList.push(fr.student);
    });
  }

  const studentNames = [
    ...new Set(studentsList.map((s) => s?.full_name || s?.student_full_name).filter(Boolean)),
  ];
  const studentRequestIds = studentsList
    .map((s) => s?.request_id || s?.id)
    .filter(Boolean);

  const schoolName =
    raw?.school_name ||
    raw?.school?.school_name ||
    raw?.school?.name ||
    studentsList.find((s) => s?.school_name)?.school_name ||
    raw?.scholarship?.school_name ||
    "Partner School";

  const rawStatus = String(raw?.status || raw?.type || "PENDING").toUpperCase();
  let status = "Pending";
  if (["SUCCESS", "SUCCESSFUL", "APPROVED", "COMPLETED", "PAID"].includes(rawStatus)) {
    status = "Successful";
  } else if (["FAILED", "DECLINED", "ERROR"].includes(rawStatus)) {
    status = "Failed";
  }

  return {
    id: raw?.id || raw?.reference || `tx_${Math.random().toString(36).slice(2, 8)}`,
    date: raw?.trx_date || raw?.created_at || raw?.date || new Date().toISOString(),
    scholarshipId: raw?.scholarship_id || raw?.scholarship?.id || null,
    scholarshipName: raw?.scholarship?.name || raw?.scholarship_name || "Scholarship Payment",
    schoolName,
    reference: raw?.reference || raw?.paystack_reference || raw?.id || "—",
    totalAmount,
    schoolShare,
    oneByOneShare,
    schoolPercent,
    oneByOnePercent,
    hasVerifiedSplit,
    purpose:
      raw?.purpose ||
      (studentNames.length > 0
        ? `Student funding (${studentNames.join(", ")})`
        : "Scholarship funding"),
    studentNames,
    studentRequestIds,
    paymentMethod: raw?.payment_method || "Paystack",
    status,
    receiptUrl: raw?.receipt_url || raw?.receipt || null,
    raw,
  };
};

/**
 * Scoped data loader for Sponsor Admin pages.
 * Pass only the flags each page actually requires so pages never fire unneeded endpoints.
 */
export const loadSponsorPortalBundle = async (options = {}) => {
  const {
    includeSplitConfig = false,
    includePreferences = false,
    includeMetrics = false,
    includeActiveScholarships = true,
    includeAllScholarships = true,
    includeHistory = false,
    includeActivities = false,
  } = options;

  const defaultSplit = {
    feePercent: DEFAULT_PLATFORM_FEE_PERCENT,
    schoolPercent: 100 - DEFAULT_PLATFORM_FEE_PERCENT,
    isVerifiedConfig: false,
  };

  const [splitConfig, preferences, statsRes, activeRes, allRes, historyRes] =
    await Promise.all([
      includeSplitConfig ? fetchPlatformSplitConfig() : Promise.resolve(defaultSplit),
      includePreferences ? fetchSponsorPreferences() : Promise.resolve({}),
      includeMetrics ? GetSponsorAdminStats().catch(() => null) : Promise.resolve(null),
      includeActiveScholarships ? getActiveScholarships().catch(() => null) : Promise.resolve(null),
      includeAllScholarships ? getScholarshipsBySponsor().catch(() => null) : Promise.resolve(null),
      includeHistory ? GetSponsorHistory(1, 100, "").catch(() => null) : Promise.resolve(null),
    ]);

  const rawTransactions =
    historyRes?.data?.data?.transactions ||
    historyRes?.data?.transactions ||
    [];

  const transactions = rawTransactions.map((t) =>
    normalizeTransaction(t, splitConfig.feePercent)
  );

  // Merge active & all scholarships without duplicates
  const rawScholarshipMap = new Map();
  const activeList = activeRes?.data?.activeScholarship || [];
  const allList = Array.isArray(allRes?.data) ? allRes.data : [];

  [...allList, ...activeList].forEach((sch) => {
    if (!sch?.id) return;
    const prev = rawScholarshipMap.get(sch.id) || {};
    rawScholarshipMap.set(sch.id, {
      ...prev,
      ...sch,
      students:
        Array.isArray(sch.students) && sch.students.length > 0
          ? sch.students
          : prev.students || [],
    });
  });

  // Restore any scholarships previously hidden by local delete fallback so all scholarships are visible
  restoreDeletedScholarshipsLocally();
  const scholarships = Array.from(rawScholarshipMap.values())
    .map((s) => normalizeScholarship(s, transactions, splitConfig.feePercent));

  const totalCommitment = scholarships.reduce((sum, s) => sum + s.totalCommitment, 0);
  const totalFunded = scholarships.reduce((sum, s) => sum + s.amountFunded, 0);
  const pendingCommitment = scholarships.reduce((sum, s) => sum + s.pendingAmount, 0);
  const fundedStudentsCount = scholarships.reduce((sum, s) => sum + s.fundedCount, 0);
  const totalStudentsCount = scholarships.reduce((sum, s) => sum + s.totalStudents, 0);

  const metrics = {
    scholarshipCount: scholarships.length || Number(statsRes?.scholarshipCount || 0),
    studentsSponsored: fundedStudentsCount || Number(statsRes?.studentSponsoredCount || 0),
    totalStudentsCount,
    totalCommitment,
    totalFunded: totalFunded || Number(statsRes?.totalDonations || 0),
    pendingCommitment,
  };

  // Build unified recent activity feed only when requested
  let activities = [];
  if (includeActivities) {
    const localActivities = getLocalSponsorActivities();
    const derivedActivities = [];
    scholarships.forEach((sch) => {
      derivedActivities.push({
        id: `sch_created_${sch.id}`,
        title: `"${sch.name}" created`,
        tag: "Scholarship Created",
        type: "scholarship",
        scholarshipId: sch.id,
        timestamp: sch.created_at,
      });
      if (sch.totalStudents > 0) {
        derivedActivities.push({
          id: `sch_students_${sch.id}`,
          title: `${sch.totalStudents} student${sch.totalStudents > 1 ? "s" : ""} added to "${sch.name}"`,
          tag: "Students Added",
          type: "student",
          scholarshipId: sch.id,
          timestamp: sch.raw?.updated_at || sch.created_at,
        });
      }
    });
    transactions.forEach((tx) => {
      derivedActivities.push({
        id: `tx_${tx.id}`,
        title: `${formatNaira(tx.totalAmount)} payment (${tx.status}) for ${tx.scholarshipName}`,
        tag: "Payment",
        type: "payment",
        scholarshipId: tx.scholarshipId,
        timestamp: tx.date,
      });
    });

    const activityMap = new Map();
    [...localActivities, ...derivedActivities].forEach((act) => {
      if (!activityMap.has(act.id)) {
        activityMap.set(act.id, act);
      }
    });
    activities = Array.from(activityMap.values()).sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  return {
    splitConfig,
    preferences,
    metrics,
    scholarships,
    transactions,
    activities,
  };
};

/**
 * Extract a clean, user-facing message from an axios/API error.
 * e.g. "NotAcceptableException: Name already exists..." -> "Name already exists..."
 */
export const extractApiErrorMessage = (err, fallback = "Something went wrong. Please try again.") => {
  const data = err?.response?.data;
  let msg = data?.message ?? data?.error ?? err?.message ?? fallback;
  if (Array.isArray(msg)) msg = msg.join(", ");
  msg = String(msg).replace(/^\s*[A-Za-z]*Exception:\s*/, "").trim();
  return msg || fallback;
};

/**
 * Update scholarship details.
 * - Only fields the backend owns (name, purpose, motivation) are sent, and only if they changed.
 *   Sending an unchanged name triggers the backend's "Name already exists" uniqueness check.
 * - Real validation errors (400/406/409/422 etc.) are thrown so the UI shows an error toast.
 * - Only when the endpoint is unreachable/missing do we fall back to saving locally.
 */
export const saveScholarshipDetails = async (scholarshipId, payload, original = {}) => {
  const norm = (v) => String(v ?? "").trim();
  const apiPayload = {};

  if (norm(payload.name) && norm(payload.name).toLowerCase() !== norm(original.name).toLowerCase()) {
    apiPayload.name = norm(payload.name);
  }
  if (norm(payload.purpose) && norm(payload.purpose) !== norm(original.purpose)) {
    apiPayload.purpose = norm(payload.purpose);
  }
  if (payload.motivation !== undefined && norm(payload.motivation) !== norm(original.motivation)) {
    apiPayload.motivation = norm(payload.motivation);
  }

  let synced = true;
  let data = null;

  if (Object.keys(apiPayload).length > 0) {
    try {
      data = await UpdateScholarshipApi(scholarshipId, apiPayload);
    } catch (err) {
      const status = err?.response?.status;
      const endpointUnavailable = !err?.response || [404, 405, 501, 502, 503].includes(status);
      if (!endpointUnavailable) {
        // Do NOT save locally or report success — surface the backend error.
        throw new Error(extractApiErrorMessage(err, "Failed to update scholarship."));
      }
      synced = false;
    }
  }

  // Frontend-only fields (location, aspiration, description) are kept as local overrides
  saveScholarshipOverride(scholarshipId, payload);
  recordSponsorActivity({
    title: `Updated "${norm(payload.name) || norm(original.name)}" scholarship details`,
    tag: "Details Updated",
    type: "scholarship",
    scholarshipId,
  });

  return { synced, data, sentToServer: Object.keys(apiPayload).length > 0 };
};

export const removeStudentFromScholarship = async (scholarshipId, student) => {
  const requestId = student?.request_id || student?.id;
  const overrides = getScholarshipOverrides()[scholarshipId] || {};
  const removedRequestIds = [...new Set([...(overrides.removedRequestIds || []), requestId])];
  const addedStudents = (overrides.addedStudents || []).filter(
    (s) => (s.request_id || s.id) !== requestId
  );

  try {
    await RemoveStudentFromScholarshipApi(scholarshipId, requestId);
    saveScholarshipOverride(scholarshipId, { removedRequestIds, addedStudents });
    recordSponsorActivity({
      title: `Removed ${student?.full_name || "student"} from scholarship`,
      tag: "Student Removed",
      type: "student",
      scholarshipId,
    });
    return { synced: true };
  } catch (err) {
    saveScholarshipOverride(scholarshipId, { removedRequestIds, addedStudents });
    recordSponsorActivity({
      title: `Removed ${student?.full_name || "student"} from scholarship`,
      tag: "Student Removed",
      type: "student",
      scholarshipId,
    });
    return { synced: false, error: err };
  }
};

export const deleteScholarshipWithFallback = async () => {
  return {
    synced: false,
    disabled: true,
    message: "Scholarship deletion is currently inactive until the backend endpoint is available.",
  };
};

/**
 * Mentorship & Engagements service (API + local persistence fallback).
 */
export const loadSponsorMentorships = async (scholarships = []) => {
  try {
    const res = await GetSponsorMentorshipsApi();
    const list = res?.data?.mentorships || res?.data || [];
    if (Array.isArray(list)) {
      return { synced: true, engagements: list };
    }
  } catch {
    // Fallback to locally stored mentorship engagements derived from sponsored schools
  }

  const stored = readJsonStore("mentorships", null);
  if (Array.isArray(stored) && stored.length > 0) {
    return { synced: false, engagements: stored };
  }

  // Derive school rows from sponsor's actual scholarships/students so the table reflects real data
  const schoolMap = new Map();
  scholarships.forEach((sch) => {
    (sch.students || []).forEach((st) => {
      const key = st.school_name || "Partner School";
      const existing = schoolMap.get(key) || {
        id: `eng_${key.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
        schoolName: key,
        schoolCode: key
          .split(/\s+/)
          .map((w) => w[0])
          .join("")
          .slice(0, 4)
          .toUpperCase(),
        location: st.school_location || "Nigeria",
        studentsCount: 0,
        nextEngagement: null,
        timeWindow: "",
        status: "Not Scheduled",
        meetLink: "",
        term: "First Term",
        topic: "",
        notes: "",
        schoolAdmin: st.school_admin || {},
        history: [],
      };
      existing.studentsCount += 1;
      schoolMap.set(key, existing);
    });
  });

  const derived = Array.from(schoolMap.values());
  if (derived.length > 0) {
    writeJsonStore("mentorships", derived);
  }
  return { synced: false, engagements: derived };
};

export const proposeMentorshipEngagement = async (payload) => {
  const newSession = {
    id: `eng_${Date.now()}`,
    schoolName: payload.schoolName,
    schoolCode: payload.schoolCode || payload.schoolName?.slice(0, 4).toUpperCase(),
    location: payload.location || "Nigeria",
    studentsCount: payload.studentsCount || 1,
    nextEngagement: payload.proposedDate,
    timeWindow: payload.timeWindow,
    term: payload.term || "Current Term",
    topic: payload.topic || "Academic & Career Mentorship",
    notes: payload.notes || "",
    status: "Pending School Confirmation",
    meetLink: "",
    createdAt: new Date().toISOString(),
  };

  try {
    const res = await ScheduleSponsorMentorshipApi(payload);
    recordSponsorActivity({
      title: `Proposed mentorship session with ${payload.schoolName}`,
      tag: "Mentorship Proposed",
      type: "mentorship",
    });
    return { synced: true, data: res?.data || newSession };
  } catch {
    const current = readJsonStore("mentorships", []);
    const existsIdx = current.findIndex(
      (item) => item.schoolName === payload.schoolName
    );
    let updated;
    if (existsIdx >= 0) {
      updated = current.map((item, idx) =>
        idx === existsIdx ? { ...item, ...newSession, id: item.id } : item
      );
    } else {
      updated = [newSession, ...current];
    }
    writeJsonStore("mentorships", updated);
    recordSponsorActivity({
      title: `Proposed mentorship session with ${payload.schoolName}`,
      tag: "Mentorship Proposed",
      type: "mentorship",
    });
    return { synced: false, data: newSession };
  }
};

export const updateMentorshipEngagement = async (id, patch) => {
  try {
    const res = await UpdateSponsorMentorshipApi(id, patch);
    return { synced: true, data: res?.data };
  } catch {
    const current = readJsonStore("mentorships", []);
    const updated = current.map((item) =>
      item.id === id ? { ...item, ...patch } : item
    );
    writeJsonStore("mentorships", updated);
    return { synced: false, data: updated.find((i) => i.id === id) };
  }
};

/**
 * Sponsor Notifications service (API + local read-state fallback).
 */
let notificationsEndpointUnavailable = false;

export const loadSponsorNotifications = async (activities = []) => {
  if (!notificationsEndpointUnavailable) {
    try {
      const res = await GetSponsorNotificationsApi();
      const list = res?.data?.notifications || res?.data || [];
      if (Array.isArray(list)) {
        return { synced: true, notifications: list };
      }
    } catch (err) {
      const status = err?.response?.status;
      if (status === 404 || status === 405 || status === 501) {
        notificationsEndpointUnavailable = true;
      }
      // Fallback to derived activity notifications + local read IDs
    }
  }

  const readIds = readJsonStore("read_notifications", []);
  const notifications = activities.map((act) => ({
    id: act.id,
    title: act.tag || "Portal Update",
    message: act.title,
    type: act.type || "info",
    createdAt: act.timestamp,
    read: readIds.includes(act.id),
  }));
  return { synced: false, notifications };
};

export const markSponsorNotificationRead = async (id) => {
  const readIds = readJsonStore("read_notifications", []);
  if (!readIds.includes(id)) {
    writeJsonStore("read_notifications", [...readIds, id]);
  }
  try {
    await MarkSponsorNotificationReadApi(id);
  } catch {
    // Local fallback already persisted
  }
};

export const markAllSponsorNotificationsRead = async (ids = []) => {
  const readIds = readJsonStore("read_notifications", []);
  writeJsonStore("read_notifications", [...new Set([...readIds, ...ids])]);
  try {
    await MarkAllSponsorNotificationsReadApi();
  } catch {
    // Local fallback already persisted
  }
};

