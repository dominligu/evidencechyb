import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
} from "react";

type Employee = {
  personalNumber: string;
  name: string;
  shift?: string;
  position?: string;
  manager?: string;
  role?: string;
};

type ErrorEntry = {
  kategorie?: string;
  reference?: string;
  popis?: string;
  foto?: string;
  zpusobeno?: string | Date | null;
  reseno?: string | Date | null;
};

type Benefit = {
  datum?: string | Date;
  title?: string;
  description?: string;
  photo?: string;
  status?: string;
};

type VacationBalance = {
  totalDays: number;
  usedDays: number;
  plannedDays: number;
  pendingDays: number;
  remainingDays: number;
};

type VacationRequest = {
  rowNumber: number;
  personalNumber: string;
  employeeName: string;
  startDate: string;
  endDate: string;
  days: number;
  status: "pending" | "approved" | "rejected";
};

type AdminUser = {
  jmeno: string;
  osCislo: string | number;
  smena?: string;
};

type AdminStats = {
  employeesCount: number;
  errorsCount: number;
};

type AdminViewSnapshot = {
  employee: Employee;
  errors: ErrorEntry[];
  benefits: Benefit[];
  dochazkaBody: number;
  userRole: string;
};

type AdminViewResponse = {
  success: boolean;
  message?: string;
  employee?: Employee;
  userRole?: string;
  errors?: ErrorEntry[];
  benefits?: Benefit[];
  dochazkaBody?: number | string;
};

type Language = "cs" | "en";

const translations = {
  cs: {
    evidence: "Evidence chyb",
    loading: "Načítání aplikace...",
    login: "Přihlásit",
    loggingIn: "Přihlašování...",
    loginSubtitle: "Přihlášení zaměstnance",
    personalNumber: "Osobní číslo",
    pin: "PIN",
    personalNumberLabel: "Osobní číslo:",
    benefitTitle: "Nahlášení přínosu",
    benefitPlaceholder: "Co jsi udělal pro sklad?",
    benefitDetail: "Detailní popis...",
    benefitAddPhoto: "+ Přidat foto",
    benefitChangePhoto: "Změnit foto",
    benefitRemovePhoto: "Odebrat",
    benefitPhotoPreparing: "Připravuji foto...",
    benefitPhotoUnsupported: "Vyber obrázek ve formátu JPG, PNG nebo WebP.",
    benefitPhotoTooLarge: "Fotka je příliš velká. Maximální velikost je 12 MB.",
    benefitPhotoProcessingError: "Fotku se nepodařilo připravit. Zkus jiný obrázek.",
    benefitPhotoAlt: "Fotka k přínosu",
    send: "Odeslat",
    sending: "Odesílám...",
    back: "Zpět",
    logout: "Odhlásit",
    returnToAdmin: "Zpět na můj účet",
    history: "Historie chyb",
    caused: "Způsobeno",
    resolved: "Řešeno",
    category: "Kategorie",
    reference: "FA/OBJ/BOX",
    description: "Popis chyby",
    photo: "Foto",
    noErrors: "Nebyly nalezeny žádné chyby.",
    noErrorsCongrats: "Gratulujeme, nemáte evidované žádné chyby.",
    photoTitle: "Zobrazit fotografii",
    photoAlt: "Fotka chyby",
    allGood: "Bez dopadu na bonus",
    vacationTitle: "Moje dovolená",
    vacationEntitlement: "Roční nárok",
    vacationRemaining: "Zbývá",
    vacationUsed: "Vyčerpané",
    vacationPlanned: "Naplánované",
    vacationRequest: "Požádat o dovolenou",
    vacationPending: "Čeká na schválení",
    vacationApproved: "Schváleno",
    vacationRejected: "Zamítnuto",
    vacationYourRequests: "Vaše žádosti",
    vacationPendingRequests: "Žádosti ke schválení",
    vacationNoRequests: "Zatím nemáte žádné žádosti.",
    vacationNoPendingRequests: "Žádné nevyřízené žádosti.",
    close: "Zavřít",
    vacationApprove: "Schválit",
    vacationReject: "Zamítnout",
    vacationRequestSent: "Žádost o dovolenou byla odeslána ke schválení.",
    vacationLoading: "Načítám zůstatek dovolené...",
    vacationReport: "Nahlásit dovolenou",
    vacationFullDay: "Celé dny",
    vacationHalfDay: "Půlden",
    vacationDate: "Datum",
    vacationStart: "Od",
    vacationEnd: "Do",
    vacationTimeStart: "Čas od",
    vacationTimeEnd: "Čas do",
    vacationHalfDayNote: "Půlden se odečte jako 0,5 dne.",
    vacationRangeNote: "Započítávají se kalendářní dny včetně víkendů.",
    vacationSave: "Uložit dovolenou",
    vacationSaving: "Ukládám...",
  },
  en: {
    evidence: "Error tracking",
    loading: "Loading application...",
    login: "Log in",
    loggingIn: "Logging in...",
    loginSubtitle: "Employee login",
    personalNumber: "Employee number",
    pin: "PIN",
    personalNumberLabel: "Employee number:",
    benefitTitle: "Report a contribution",
    benefitPlaceholder: "What did you do to help the warehouse?",
    benefitDetail: "Detailed description...",
    benefitAddPhoto: "+ Add photo",
    benefitChangePhoto: "Change photo",
    benefitRemovePhoto: "Remove",
    benefitPhotoPreparing: "Preparing photo...",
    benefitPhotoUnsupported: "Choose an image in JPG, PNG, or WebP format.",
    benefitPhotoTooLarge: "The photo is too large. Maximum size is 12 MB.",
    benefitPhotoProcessingError: "Could not prepare the photo. Try another image.",
    benefitPhotoAlt: "Contribution photo",
    send: "Submit",
    sending: "Submitting...",
    back: "Back",
    logout: "Log out",
    returnToAdmin: "Back to my account",
    history: "Error history",
    caused: "Occurred",
    resolved: "Resolved",
    category: "Category",
    reference: "FA/OBJ/BOX",
    description: "Error description",
    photo: "Photo",
    noErrors: "No errors found.",
    noErrorsCongrats: "Congratulations, you have no recorded errors.",
    photoTitle: "View photo",
    photoAlt: "Error photo",
    allGood: "No impact on bonus",
    vacationTitle: "My vacation",
    vacationEntitlement: "Annual allowance",
    vacationRemaining: "Remaining",
    vacationUsed: "Used",
    vacationPlanned: "Planned",
    vacationRequest: "Request vacation",
    vacationPending: "Pending approval",
    vacationApproved: "Approved",
    vacationRejected: "Rejected",
    vacationYourRequests: "Your requests",
    vacationPendingRequests: "Requests to approve",
    vacationNoRequests: "You don't have any requests yet.",
    vacationNoPendingRequests: "No requests to review.",
    close: "Close",
    vacationApprove: "Approve",
    vacationReject: "Reject",
    vacationRequestSent: "Vacation request sent for approval.",
    vacationLoading: "Loading vacation balance...",
    vacationReport: "Report vacation",
    vacationFullDay: "Full days",
    vacationHalfDay: "Half day",
    vacationDate: "Date",
    vacationStart: "From",
    vacationEnd: "To",
    vacationTimeStart: "Time from",
    vacationTimeEnd: "Time to",
    vacationHalfDayNote: "A half day counts as 0.5 day.",
    vacationRangeNote: "Calendar days, including weekends, are counted.",
    vacationSave: "Save vacation",
    vacationSaving: "Saving...",
  },
} as const;

function formatDate(value: unknown, language: Language): string {
  if (value === null || value === undefined || value === "") return "—";

  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat(language === "en" ? "en-GB" : "cs-CZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function formatVacationDays(value: number, language: Language): string {
  return new Intl.NumberFormat(language === "cs" ? "cs-CZ" : "en-US", {
    maximumFractionDigits: 1,
  }).format(value);
}

function isVacationRequest(value: unknown): value is VacationRequest {
  if (!value || typeof value !== "object") return false;
  const request = value as Record<string, unknown>;
  return Number.isInteger(request.rowNumber) &&
    typeof request.personalNumber === "string" &&
    typeof request.employeeName === "string" &&
    typeof request.startDate === "string" &&
    typeof request.endDate === "string" &&
    typeof request.days === "number" &&
    ["pending", "approved", "rejected"].includes(String(request.status));
}

function parseErrorDate(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (value === null || value === undefined || value === "") return null;

  const raw = String(value).trim();
  const dotted = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s|$)/);
  if (dotted) {
    return new Date(
      Number(dotted[3]),
      Number(dotted[2]) - 1,
      Number(dotted[1])
    );
  }

  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getErrorMonthKey(value: unknown): string {
  const date = parseErrorDate(value);
  if (!date) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function normalizeHistoryErrors(rawHistory: unknown): ErrorEntry[] {
  if (!Array.isArray(rawHistory)) return [];

  return rawHistory.map((raw) => {
    if (Array.isArray(raw)) {
      return {
        osoba: String(raw[1] ?? ""),
        zpusobeno: raw[2],
        reseno: raw[4],
        kategorie: String(raw[5] ?? ""),
        reference: String(raw[6] ?? ""),
        popis: String(raw[7] ?? ""),
        foto: String(raw[8] ?? ""),
      } as ErrorEntry;
    }
    if (!raw || typeof raw !== "object") return {};
    const row = raw as Record<string, unknown>;

    return {
      osoba: String(row.osoba ?? row.jmeno ?? row.name ?? ""),
      zpusobeno: row.zpusobeno ?? row.caused ?? row.datum ?? row.date,
      reseno: row.reseno ?? row.resolved ?? row.resenoDne,
      kategorie: String(row.kategorie ?? row.category ?? ""),
      reference: String(row.reference ?? row.ref ?? row.fafObjBox ?? ""),
      popis: String(row.popis ?? row.description ?? ""),
      foto: String(row.foto ?? row.photo ?? ""),
    } as ErrorEntry;
  }).filter((entry) =>
    entry.zpusobeno !== undefined ||
    entry.reseno !== undefined ||
    entry.kategorie ||
    entry.reference ||
    entry.popis
  );
}

function mergeErrorEntries(current: ErrorEntry[], history: ErrorEntry[]): ErrorEntry[] {
  const merged = new Map<string, ErrorEntry>();

  const getKey = (entry: ErrorEntry) =>
    [
      String(entry.zpusobeno ?? ""),
      String(entry.reseno ?? ""),
      entry.kategorie ?? "",
      entry.reference ?? "",
      entry.popis ?? "",
    ].join("|");

  current.forEach((entry) => merged.set(getKey(entry), entry));
  history.forEach((entry) => merged.set(getKey(entry), entry));
  return [...merged.values()];
}

function getDrivePhotoId(raw: string): string {
  const trimmed = raw.trim();

  const id = (
    trimmed.match(/\/d\/([^/?#]+)/)?.[1] ||
    trimmed.match(/[?&]id=([^&#]+)/)?.[1] ||
    ""
  ).replace(/&.*$/, "");

  return id ? decodeURIComponent(id) : "";
}

function getPhotoOriginalUrl(raw: string): string {
  const trimmed = raw.trim();
  const driveId =
    trimmed.match(/\/d\/([^/?#]+)/)?.[1] ||
    trimmed.match(/[?&]id=([^&#]+)/)?.[1];

  if (driveId) {
    return `https://drive.google.com/file/d/${decodeURIComponent(driveId)}/view`;
  }

  return trimmed;
}

type PreparedBenefitPhoto = {
  previewUrl: string;
  base64: string;
  mimeType: string;
};

async function prepareBenefitPhoto(file: File): Promise<PreparedBenefitPhoto> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("unsupported");
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error("too-large");
  }

  const sourceUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = sourceUrl;
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("processing"));
    });

    const maxDimension = 1600;
    const scale = Math.min(
      1,
      maxDimension / Math.max(image.naturalWidth, image.naturalHeight)
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("processing");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82)
    );
    if (!blob) throw new Error("processing");

    const previewUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () =>
        typeof reader.result === "string"
          ? resolve(reader.result)
          : reject(new Error("processing"));
      reader.onerror = () => reject(new Error("processing"));
      reader.readAsDataURL(blob);
    });
    const base64 = previewUrl.split(",", 2)[1];
    if (!base64) throw new Error("processing");

    return { previewUrl, base64, mimeType: "image/jpeg" };
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

const API_URL =
  "https://script.google.com/macros/s/AKfycbxl_lECjua0gAV6DA8UHsmrhRMDhwo2dJ39BbfFm0KsTesGp0wYJ0u7Nbg_LhQIOYrNDQ/exec";
const MAX_VACATION_DAYS = 25;

const card: CSSProperties = {
  background: "white",
  borderRadius: 20,
  border: "1px solid #e2e8f0",
  padding: 24,
  boxShadow: "none",
  minHeight: 220,
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
};

const actionButtonBase: CSSProperties = {
  minHeight: 46,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 9,
  padding: "11px 18px",
  border: "1px solid transparent",
  borderRadius: 12,
  cursor: "pointer",
  fontSize: 14,
  fontWeight: 700,
  letterSpacing: ".1px",
  transition: "transform .16s ease, filter .16s ease, box-shadow .16s ease",
};

const primaryActionButton: CSSProperties = {
  ...actionButtonBase,
  color: "#fff",
  background: "linear-gradient(135deg, #2563eb, #1d4ed8)",
  borderColor: "rgba(29, 78, 216, .7)",
  boxShadow: "0 8px 18px rgba(37, 99, 235, .22)",
};

const secondaryActionButton: CSSProperties = {
  ...actionButtonBase,
  minHeight: 42,
  color: "#1e293b",
  background: "linear-gradient(180deg, #fff, #f8fafc)",
  borderColor: "#dbe3ef",
  borderRadius: 999,
  boxShadow: "0 3px 9px rgba(15, 23, 42, .12)",
  fontSize: 13,
};


const photoActionButton: CSSProperties = {
  ...primaryActionButton,
  width: 40,
  minHeight: 38,
  padding: 0,
  borderRadius: 10,
  fontSize: 16,
};

const label: CSSProperties = {
  color: "#475569",
  fontSize: 18,
  fontWeight: "bold",
  marginBottom: 10,
  textTransform: "uppercase",
  minHeight: 28,
  lineHeight: "28px",
  display: "flex",
  alignItems: "center",
};

const th: CSSProperties = {
  padding: "12px 10px",
  borderBottom: "1px solid #e2e8f0",
  textAlign: "left",
  fontSize: 14,
  color: "#1e293b",
};

const td: CSSProperties = {
  padding: "14px 10px",
  borderBottom: "1px solid #cbd5e1",
  verticalAlign: "top",
  color: "#334155",
};

export default function App() {
  const [language, setLanguage] = useState<Language>(
    () => (localStorage.getItem("language") === "en" ? "en" : "cs")
  );
  const t = (key: keyof typeof translations.cs) =>
    translations[language][key];
  const vacationCalendarYear = new Date().getFullYear();

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [personalNumber, setPersonalNumber] = useState(
    () => localStorage.getItem("personalNumber") || ""
  );
  const [pin, setPin] = useState(() => localStorage.getItem("pin") || "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(
    () => Boolean(localStorage.getItem("personalNumber") && localStorage.getItem("pin"))
  );
  const [page, setPage] = useState<"dashboard" | "benefit" | "vacation">("dashboard");

  const [openCards, setOpenCards] = useState<Record<string, boolean>>({
    profile: true,
    benefitAction: true,
    errors: true,
    attendance: true,
    vacation: true,
    benefits: true,
    benefitsDetails: false, // detaily přínosů jsou ve výchozím stavu sbalené
    bonus: true,
    meetings: true,
  });

  const toggleCard = (key: string) =>
    setOpenCards((prev) => ({ ...prev, [key]: !prev[key] }));

  const [errors, setErrors] = useState<ErrorEntry[]>([]);
  const [benefits, setBenefits] = useState<Benefit[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<string | undefined>(undefined);
  const [selectedHistoryMonth, setSelectedHistoryMonth] = useState(
    () => {
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    }
  );
  const [benefitTitle, setBenefitTitle] = useState("");
  const [benefitDescription, setBenefitDescription] = useState("");
  const [benefitPhotos, setBenefitPhotos] = useState<PreparedBenefitPhoto[]>([]);
  const [benefitPhotoError, setBenefitPhotoError] = useState("");
  const [preparingBenefitPhoto, setPreparingBenefitPhoto] = useState(false);
  const benefitPhotoInputRef = useRef<HTMLInputElement>(null);
  const [sendingBenefit, setSendingBenefit] = useState(false);
  const [vacationStartDate, setVacationStartDate] = useState("");
  const [vacationEndDate, setVacationEndDate] = useState("");
  const [vacationType, setVacationType] = useState<"full" | "half">("full");
  const [vacationTimeStart, setVacationTimeStart] = useState("08:00");
  const [vacationTimeEnd, setVacationTimeEnd] = useState("12:00");
  const [sendingVacation, setSendingVacation] = useState(false);
  const [vacationFeedback, setVacationFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [vacationBalanceResult, setVacationBalanceResult] = useState<{
    personalNumber: string;
    balance: VacationBalance;
  } | null>(null);
  const [vacationBalanceErrorResult, setVacationBalanceErrorResult] = useState<{
    personalNumber: string;
    message: string;
  } | null>(null);
  const [vacationRequests, setVacationRequests] = useState<VacationRequest[]>([]);
  const [pendingVacationRequests, setPendingVacationRequests] = useState<VacationRequest[]>([]);
  const [vacationRefreshKey, setVacationRefreshKey] = useState(0);
  const [updatingVacationRequest, setUpdatingVacationRequest] = useState<number | null>(null);
  const [vacationApprovalFeedback, setVacationApprovalFeedback] = useState("");
  const [vacationRequestsModalOpen, setVacationRequestsModalOpen] = useState(false);
  const [userRole, setUserRole] = useState("");
  const vacationAvailable =
    userRole === "superadmin" || vacationCalendarYear >= 2027;
  const [allUsers, setAllUsers] = useState<AdminUser[]>([]);
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
  const [dochazkaBody, setDochazkaBody] = useState(0);
  const [attendanceError, setAttendanceError] = useState("");
  const [selectedAdminEmployee, setSelectedAdminEmployee] = useState("");
  const [adminViewSnapshot, setAdminViewSnapshot] =
    useState<AdminViewSnapshot | null>(null);
  const [adminViewLoading, setAdminViewLoading] = useState(false);
  const [adminViewError, setAdminViewError] = useState("");

  useEffect(() => {
    if (!vacationRequestsModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setVacationRequestsModalOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [vacationRequestsModalOpen]);

  const toggleLanguage = () => {
    const nextLanguage = language === "cs" ? "en" : "cs";
    setLanguage(nextLanguage);
    localStorage.setItem("language", nextLanguage);
  };
  const translateCategory = (category?: string) => {
    if (language !== "en" || !category) return category || "—";
    const categoryTranslations: Record<string, string> = {
      "1. PROŠLO K ZÁKAZNÍKOVI": "1. Passed to customer",
      "2. ZPOŽDĚNÉ ODESLÁNÍ": "2. Delayed dispatch",
      "3. ZASTAVENO KONTROLOU": "3. Held by inspection",
      "4. CHYBNÉ BALENÍ": "4. Incorrect packaging",
      "5. PŘÍJEM": "5. Incoming goods",
      "6. PŘÍJEM REALIZACE": "6. Receiving / implementation",
      "7. NEPOŘÁDEK": "7. Untidy area",
    };
    return categoryTranslations[category] || category;
  };
  const normalizeRole = (value?: string) =>
    value
      ?.trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") ?? "";

  const isBrigadnik = [employee?.role, employee?.position, userRole].some(
    (role) => normalizeRole(role) === "brigadnik"
  );
  const isSuperAdmin = normalizeRole(userRole) === "superadmin";
  const isAdmin = normalizeRole(userRole) === "admin" || isSuperAdmin;

  const today = new Date();
  const currentMonthKey = getErrorMonthKey(today);
  const currentMonthErrors = errors.filter(
    (error) => getErrorMonthKey(error.reseno) === currentMonthKey
  );

  const sortedForForgiveness = [...currentMonthErrors].sort(
    (a, b) =>
      (parseErrorDate(a.reseno)?.getTime() ?? 0) -
      (parseErrorDate(b.reseno)?.getTime() ?? 0)
  );
  const groupAErrors = sortedForForgiveness.filter(
    (error) =>
      error.kategorie === "1. PROŠLO K ZÁKAZNÍKOVI" ||
      error.kategorie === "4. CHYBNÉ BALENÍ" ||
      error.kategorie === "6. PŘÍJEM REALIZACE"
  );
  const groupBErrors = sortedForForgiveness.filter(
    (error) =>
      error.kategorie === "2. ZPOŽDĚNÉ ODESLÁNÍ" ||
      error.kategorie === "5. PŘÍJEM"
  );
  const groupCErrors = sortedForForgiveness.filter(
    (error) =>
      error.kategorie === "3. ZASTAVENO KONTROLOU" ||
      error.kategorie === "7. NEPOŘÁDEK"
  );

  const automaticForgivenErrors = new Set<ErrorEntry>([
    ...groupBErrors.slice(0, 1),
    ...groupCErrors.slice(0, 3),
  ]);
  const deductionByError = new Map<ErrorEntry, number>();
  groupAErrors.forEach((error) => deductionByError.set(error, 250));
  groupBErrors.slice(1).forEach((error) => deductionByError.set(error, 100));
  groupCErrors.slice(3).forEach((error) => deductionByError.set(error, 50));
  const totalDeduction = [...deductionByError.values()].reduce(
    (total, deduction) => total + deduction,
    0
  );

  const currentMonth = new Date().toLocaleDateString(language === "en" ? "en-GB" : "cs-CZ", {
    month: "long",
    year: "numeric",
  });

  const historyMonthKeys = [...new Set([
    currentMonthKey,
    ...errors
      .map((error) => getErrorMonthKey(error.reseno))
      .filter(Boolean),
  ])].sort((a, b) => b.localeCompare(a));

  const selectedHistoryErrors = selectedHistoryMonth === "all"
    ? errors
    : errors.filter(
        (error) => getErrorMonthKey(error.reseno) === selectedHistoryMonth
      );

  const getPreviousMonthKey = (monthKey: string): string => {
    const [year, month] = monthKey.split("-").map(Number);
    const previous = new Date(year, month - 2, 1);
    return `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, "0")}`;
  };

  const dashboardPreviousMonthKey = getPreviousMonthKey(currentMonthKey);
  const dashboardPreviousMonthErrorCount = errors.filter(
    (error) => getErrorMonthKey(error.reseno) === dashboardPreviousMonthKey
  ).length;
  const monthErrorDifference =
    currentMonthErrors.length - dashboardPreviousMonthErrorCount;

  const previousHistoryMonthKey =
    selectedHistoryMonth === "all"
      ? ""
      : getPreviousMonthKey(selectedHistoryMonth);
  const previousHistoryErrors =
    previousHistoryMonthKey
      ? errors.filter(
          (error) => getErrorMonthKey(error.reseno) === previousHistoryMonthKey
        )
      : [];

  const daysLeft =
    new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate() -
    today.getDate();

  const currentBonus = Math.max(0, 2000 - totalDeduction);
  const bonusPercent = (currentBonus / 2000) * 100;
  const attendanceCredit = Math.max(0, dochazkaBody * 50);
  const finalBonus = Math.max(
    0,
    Math.min(2000, 2000 - totalDeduction + attendanceCredit)
  );

  let remainingCredit = attendanceCredit;
  const forgivenByAttendance = new Set<ErrorEntry>();

  for (const error of sortedForForgiveness) {
    if (automaticForgivenErrors.has(error)) continue;

    const deduction = deductionByError.get(error);
    if (deduction === undefined || deduction > remainingCredit) continue;

    forgivenByAttendance.add(error);
    remainingCredit -= deduction;
  }

  const approvedBenefits = benefits.filter(
    (b) => b.status === "Čekající"
  ).length;

  const pendingBenefits = benefits.filter(
    (b) => b.status === "Zpracovány"
  ).length;

  const rejectedBenefits = benefits.filter(
    (b) => b.status === "Schválené"
  ).length;

  const loadUserRole = useCallback(async (osCislo: string) => {
    try {
      const response = await fetch(
        `${API_URL}?action=getUser&osCislo=${osCislo}`
      );

      const user = await response.json();
      const nextRole = user?.role || "";
      setUserRole(nextRole);
      const nextNormalizedRole = nextRole.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

      if (nextNormalizedRole === "superadmin" || nextNormalizedRole === "admin") {
        const usersResponse = await fetch(`${API_URL}?action=getAllUsers`);
        const users = await usersResponse.json();
        setAllUsers(Array.isArray(users) ? users : []);
      }

      if (nextNormalizedRole === "superadmin") {
        const statsResponse = await fetch(`${API_URL}?action=getAdminStats`);
        const stats = await statsResponse.json();
        setAdminStats(stats || null);
      }
    } catch (err) {
      console.error("Chyba načtení role:", err);
    }
  }, []);

  const loadHistory = useCallback(async (osCislo: string) => {
    try {
      const response = await fetch(
        `${API_URL}?action=getHistory&osCislo=${encodeURIComponent(osCislo)}`
      );
      const data = await response.json();
      const rawHistory =
        data.history ?? data.errors ?? data.data ?? data.records ?? [];
      const historyEntries = normalizeHistoryErrors(rawHistory);

      if (historyEntries.length > 0) {
        setErrors((current) => mergeErrorEntries(current, historyEntries));
      }
    } catch (err) {
      console.error("Chyba načtení historie chyb:", err);
    }
  }, []);

  const vacationBalancePersonalNumber = !vacationAvailable || adminViewSnapshot
    ? ""
    : employee?.personalNumber || "";
  const vacationBalance =
    vacationBalanceResult?.personalNumber === vacationBalancePersonalNumber
      ? vacationBalanceResult.balance
      : null;
  const vacationBalanceError =
    vacationBalanceErrorResult?.personalNumber === vacationBalancePersonalNumber
      ? vacationBalanceErrorResult.message
      : "";
  const vacationBalanceLoading =
    Boolean(vacationBalancePersonalNumber) &&
    !vacationBalance &&
    !vacationBalanceError;

  useEffect(() => {
    let active = true;

    if (!vacationBalancePersonalNumber || !pin) {
      return () => {
        active = false;
      };
    }

    async function loadVacationBalance() {
      try {
        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "text/plain;charset=utf-8",
          },
          body: JSON.stringify({
            action: "getVacationBalance",
            personalNumber: vacationBalancePersonalNumber,
            pin,
          }),
        });

        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || "Nepodařilo se načíst zůstatek dovolené.");
        }

        const balance = {
          totalDays: Number(data.totalDays),
          usedDays: Number(data.usedDays),
          plannedDays: Number(data.plannedDays ?? 0),
          pendingDays: Number(data.pendingDays ?? 0),
          remainingDays: Number(data.remainingDays),
        };
        if (!Object.values(balance).every(Number.isFinite)) {
          throw new Error("Server vrátil neplatný zůstatek dovolené.");
        }

        if (active) {
          setVacationRequests(
            Array.isArray(data.requests)
              ? data.requests.filter(isVacationRequest)
              : []
          );
          setPendingVacationRequests(
            Array.isArray(data.pendingRequests)
              ? data.pendingRequests.filter(isVacationRequest)
              : []
          );
          setVacationBalanceResult({
            personalNumber: vacationBalancePersonalNumber,
            balance,
          });
          setVacationBalanceErrorResult(null);
        }
      } catch (error) {
        if (active) {
          setVacationRequests([]);
          setPendingVacationRequests([]);
          setVacationBalanceErrorResult({
            personalNumber: vacationBalancePersonalNumber,
            message: error instanceof Error
              ? error.message
              : "Nepodařilo se načíst zůstatek dovolené.",
          });
        }
      }
    }

    void loadVacationBalance();

    return () => {
      active = false;
    };
  }, [vacationBalancePersonalNumber, pin, vacationRefreshKey]);

  useEffect(() => {
    const savedPersonalNumber = localStorage.getItem("personalNumber");
    const savedPin = localStorage.getItem("pin");

    if (!savedPersonalNumber || !savedPin) {
      return;
    }

    async function restoreSession() {
      try {
        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "text/plain;charset=utf-8",
          },
          body: JSON.stringify({
            personalNumber: savedPersonalNumber,
            pin: savedPin,
          }),
        });

        const data = await response.json();

        if (!data.success || !data.employee) {
          localStorage.removeItem("employee");
          localStorage.removeItem("personalNumber");
          localStorage.removeItem("pin");
          setError(data.message || "Přihlášení se nezdařilo.");
          return;
        }

        const restoredEmployee = data.employee as Employee;
        setEmployee(restoredEmployee);
        setErrors(Array.isArray(data.errors) ? data.errors : []);
        setBenefits(Array.isArray(data.benefits) ? data.benefits : []);
        localStorage.setItem("employee", JSON.stringify(restoredEmployee));
        await loadUserRole(restoredEmployee.personalNumber);
        await loadHistory(restoredEmployee.personalNumber);
      } catch {
        setError("Nepodařilo se spojit se serverem.");
      } finally {
        setInitialLoading(false);
      }
    }

    void restoreSession();
  }, [loadUserRole, loadHistory]);

  const attendancePersonalNumber =
    adminViewSnapshot?.employee.personalNumber || personalNumber;

  useEffect(() => {
    if (!attendancePersonalNumber) return;

    let active = true;

    async function loadAttendance() {
      try {
        if (currentMonthKey === "2026-12") {
          const request = adminViewSnapshot
            ? {
                action: "getDecemberAttendance",
                adminPersonalNumber: adminViewSnapshot.employee.personalNumber,
                adminPin: pin,
                targetPersonalNumber: attendancePersonalNumber,
              }
            : {
                action: "getDecemberAttendance",
                personalNumber: attendancePersonalNumber,
                pin,
              };
          const response = await fetch(API_URL, {
            method: "POST",
            headers: {
              "Content-Type": "text/plain;charset=utf-8",
            },
            body: JSON.stringify(request),
          });
          const data = await response.json();
          if (!response.ok || !data.success) {
            throw new Error(data.message || "Nepodařilo se načíst prosincovou docházku.");
          }
          const body = Number(data.body);
          if (!Number.isFinite(body) || body < 0) {
            throw new Error("Server vrátil neplatný počet prosincových bodů.");
          }
          if (active) {
            setAttendanceError("");
            setDochazkaBody(body);
          }
          return;
        }

        const response = await fetch(
          `${API_URL}?action=getDochazka&osCislo=${encodeURIComponent(attendancePersonalNumber)}`
        );
        const data = await response.json();
        if (!response.ok) {
          throw new Error("Nepodařilo se načíst docházku.");
        }
        if (active) {
          setAttendanceError("");
          setDochazkaBody(Number(data.body) || 0);
        }
      } catch (err) {
        console.error("Chyba načtení docházky:", err);
        if (active) {
          setAttendanceError(
            err instanceof Error ? err.message : "Nepodařilo se načíst docházku."
          );
        }
      }
    }

    void loadAttendance();
    return () => {
      active = false;
    };
  }, [adminViewSnapshot, attendancePersonalNumber, currentMonthKey, pin]);

  const handleLogin = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify({ personalNumber, pin }),
      });

      const data = await response.json();

      if (!data.success) {
        setError(data.message || "Přihlášení se nezdařilo.");
        return;
      }

      const loggedEmployee = data.employee as Employee;
      await loadUserRole(loggedEmployee.personalNumber);
      setEmployee(loggedEmployee);
      setErrors(Array.isArray(data.errors) ? data.errors : []);
      setBenefits(Array.isArray(data.benefits) ? data.benefits : []);
      setSelectedPhoto(undefined);

      await loadHistory(loggedEmployee.personalNumber);

      localStorage.setItem("employee", JSON.stringify(loggedEmployee));
      localStorage.setItem("personalNumber", loggedEmployee.personalNumber);
      localStorage.setItem("pin", pin);
    } catch {
      setError("Nepodařilo se spojit se serverem.");
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("employee");
    localStorage.removeItem("personalNumber");
    localStorage.removeItem("pin");
    setEmployee(null);
    setErrors([]);
    setBenefits([]);
    setPersonalNumber("");
    setPin("");
    setError("");
    setSelectedPhoto(undefined);
    setUserRole("");
    setAllUsers([]);
    setAdminStats(null);
    setPage("dashboard");
    setAdminViewSnapshot(null);
    setSelectedAdminEmployee("");
    setAdminViewError("");
  };

  const handleAdminView = async () => {
    if (
      !employee ||
      !isAdmin ||
      !selectedAdminEmployee ||
      adminViewSnapshot
    ) {
      return;
    }

    setAdminViewLoading(true);
    setAdminViewError("");

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify({
          action: "adminViewEmployee",
          adminPersonalNumber: employee.personalNumber,
          adminPin: pin,
          targetPersonalNumber: selectedAdminEmployee,
        }),
      });

      const data = (await response.json()) as AdminViewResponse;
      if (!data.success || !data.employee) {
        setAdminViewError(
          data.message || "Nepodařilo se načíst zaměstnance."
        );
        return;
      }

      setAdminViewSnapshot({
        employee,
        errors,
        benefits,
        dochazkaBody,
        userRole,
      });
      setEmployee(data.employee);
      setErrors(Array.isArray(data.errors) ? data.errors : []);
      setBenefits(Array.isArray(data.benefits) ? data.benefits : []);
      setDochazkaBody(Number(data.dochazkaBody) || 0);
      setUserRole(data.userRole || data.employee.role || "");
      await loadHistory(data.employee.personalNumber);
      setPage("dashboard");
    } catch {
      setAdminViewError("Nepodařilo se spojit se serverem.");
    } finally {
      setAdminViewLoading(false);
    }
  };

  const returnToAdmin = () => {
    if (!adminViewSnapshot) return;

    setEmployee(adminViewSnapshot.employee);
    setErrors(adminViewSnapshot.errors);
    setBenefits(adminViewSnapshot.benefits);
    setDochazkaBody(adminViewSnapshot.dochazkaBody);
    setUserRole(adminViewSnapshot.userRole);
    setAdminViewSnapshot(null);
    setSelectedAdminEmployee("");
    setAdminViewError("");
  };

  const handleBenefitSubmit = async () => {
    if (!benefitTitle.trim()) {
      alert("Vyplň název přínosu.");
      return;
    }

    if (!employee || adminViewSnapshot) return;

    setSendingBenefit(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify({
          action: "benefit",
          personalNumber: employee.personalNumber,
          pin,
          name: employee.name,
          title: benefitTitle.trim(),
          description: benefitDescription.trim(),
          photos: benefitPhotos.map(p => ({
            data: p.base64,
            mimeType: p.mimeType
          })),
        }),
      });

      const data = await response.json();

      if (data.success) {
        setBenefits((current) => [
          {
            datum: new Date().toISOString(),
            title: benefitTitle.trim(),
            description: benefitDescription.trim(),
            status: "Čeká na schválení",
            photo: data.photo || "",
          },
          ...current,
        ]);
        alert("✅ Přínos byl odeslán.");
        setBenefitTitle("");
        setBenefitDescription("");
        setBenefitPhotos([]);
        setBenefitPhotoError("");
        setPage("dashboard");
      } else {
        alert(data.message || data.error || "Nepodařilo se uložit přínos.");
      }
    } catch {
      alert("Nepodařilo se spojit se serverem.");
    } finally {
      setSendingBenefit(false);
    }
  };

  const handleBenefitPhotoChange = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const input = event.currentTarget;
    const files = input.files;
    if (!files || files.length === 0) return;

    setPreparingBenefitPhoto(true);
    setBenefitPhotoError("");
    
    try {
      const newPhotos = await Promise.all(
        Array.from(files).map(file => prepareBenefitPhoto(file))
      );
      setBenefitPhotos(prev => [...prev, ...newPhotos]);
    } catch (photoError) {
      const reason = photoError instanceof Error ? photoError.message : "";
      setBenefitPhotoError(
        reason === "unsupported"
          ? t("benefitPhotoUnsupported")
          : reason === "too-large"
            ? t("benefitPhotoTooLarge")
            : t("benefitPhotoProcessingError")
      );
    } finally {
      setPreparingBenefitPhoto(false);
      input.value = "";
    }
  };

  const handleVacationSubmit = async () => {
    if (!employee || adminViewSnapshot) return;
    if (!vacationAvailable) {
      setVacationFeedback({
        type: "error",
        message: "Dovolenou bude možné evidovat od 1. 1. 2027.",
      });
      return;
    }

    const halfDay = vacationType === "half";
    const endDate = halfDay ? vacationStartDate : vacationEndDate;

    if (!vacationStartDate || !endDate) {
      setVacationFeedback({
        type: "error",
        message: "Vyberte začátek i konec dovolené.",
      });
      return;
    }

    if (!halfDay && vacationStartDate > endDate) {
      setVacationFeedback({
        type: "error",
        message: "Konec dovolené nemůže být před jejím začátkem.",
      });
      return;
    }

    if (halfDay && vacationTimeStart >= vacationTimeEnd) {
      setVacationFeedback({
        type: "error",
        message: "Čas konce musí být později než čas začátku.",
      });
      return;
    }

    const startTimestamp = Date.parse(`${vacationStartDate}T00:00:00Z`);
    const endTimestamp = Date.parse(`${endDate}T00:00:00Z`);
    const requestedDays = halfDay
      ? 0.5
      : (endTimestamp - startTimestamp) / 86400000 + 1;
    if (requestedDays > MAX_VACATION_DAYS) {
      setVacationFeedback({
        type: "error",
        message: "V jednom zápisu lze nahlásit nejvýše 25 kalendářních dní.",
      });
      return;
    }

    setSendingVacation(true);
    setVacationFeedback(null);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify({
          action: "requestVacation",
          personalNumber: employee.personalNumber,
          pin,
          startDate: vacationStartDate,
          endDate,
          halfDay,
          startTime: halfDay ? vacationTimeStart : undefined,
          endTime: halfDay ? vacationTimeEnd : undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setVacationFeedback({
          type: "error",
          message: data.message || "Nepodařilo se zapsat dovolenou.",
        });
        return;
      }

      const savedDays = Number(data.count);
      if (
        !Number.isFinite(savedDays) ||
        savedDays <= 0 ||
        !isVacationRequest(data.request)
      ) {
        setVacationFeedback({
          type: "error",
          message: "Server Apps Script není aktualizován pro ukládání žádostí o dovolenou.",
        });
        return;
      }

      setVacationRequests((current) => [data.request, ...current]);
      setVacationRefreshKey((current) => current + 1);
      setVacationStartDate("");
      setVacationEndDate("");
      setVacationType("full");
      setVacationTimeStart("08:00");
      setVacationTimeEnd("12:00");
      setVacationFeedback({
        type: "success",
        message: t("vacationRequestSent"),
      });
    } catch {
      setVacationFeedback({
        type: "error",
        message: "Nepodařilo se spojit se serverem.",
      });
    } finally {
      setSendingVacation(false);
    }
  };

  const handleVacationDecision = async (
    rowNumber: number,
    decision: "approve" | "reject"
  ) => {
    setUpdatingVacationRequest(rowNumber);
    setVacationApprovalFeedback("");

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify({
          action: "decideVacation",
          personalNumber: employee?.personalNumber,
          pin,
          rowNumber,
          decision,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Nepodařilo se vyřídit žádost.");
      }

      setVacationRefreshKey((current) => current + 1);
    } catch (error) {
      setVacationApprovalFeedback(
        error instanceof Error ? error.message : "Nepodařilo se spojit se serverem."
      );
    } finally {
      setUpdatingVacationRequest(null);
    }
  };

  if (page === "benefit" && !adminViewSnapshot) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "linear-gradient(to bottom right,#e2e8f0,#f8fafc)",
          padding: 20,
        }}
      >
        <div
          style={{
            maxWidth: 760,
            margin: "clamp(16px, 6vh, 56px) auto",
            ...card,
            padding: "clamp(22px, 5vw, 36px)",
            border: "1px solid #e2e8f0",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginBottom: 24 }}>
            <h2 style={{ color: "#172554", fontWeight: 750, margin: 0 }}>
              ⭐ {t("benefitTitle")}
            </h2>
            <button type="button" onClick={toggleLanguage} style={secondaryActionButton}>
              {language === "cs" ? "🇬🇧 English" : "🇨🇿 Čeština"}
            </button>
          </div>

          <input
            type="text"
            value={benefitTitle}
            onChange={(e) => setBenefitTitle(e.target.value)}
            placeholder={t("benefitPlaceholder")}
            aria-label={t("benefitPlaceholder")}
            className="benefit-form-field"
            style={{
              width: "100%",
              minHeight: 50,
              padding: "13px 15px",
              marginBottom: 12,
              borderRadius: 12,
              border: "1px solid #d5deea",
              background: "#f8fafc",
              color: "#0f172a",
              colorScheme: "light",
              fontSize: 15,
              boxShadow: "inset 0 1px 2px rgba(15, 23, 42, .03)",
            }}
          />

          <textarea
            value={benefitDescription}
            onChange={(e) => setBenefitDescription(e.target.value)}
            placeholder={t("benefitDetail")}
            aria-label={t("benefitDetail")}
            className="benefit-form-field"
            style={{
              width: "100%",
              minHeight: 180,
              padding: "14px 15px",
              borderRadius: 12,
              border: "1px solid #d5deea",
              background: "#f8fafc",
              color: "#0f172a",
              colorScheme: "light",
              fontFamily: "inherit",
              fontSize: 15,
              lineHeight: 1.6,
              resize: "vertical",
              boxShadow: "inset 0 1px 2px rgba(15, 23, 42, .03)",
            }}
          />

          <div style={{ marginTop: 14 }}>
            <input
              ref={benefitPhotoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleBenefitPhotoChange}
              disabled={preparingBenefitPhoto || sendingBenefit}
              aria-label={t("benefitAddPhoto")}
              style={{ display: "none" }}
            />
            <button
              type="button"
              onClick={() => benefitPhotoInputRef.current?.click()}
              disabled={preparingBenefitPhoto || sendingBenefit}
              style={{
                ...secondaryActionButton,
                minHeight: 42,
                opacity: preparingBenefitPhoto ? 0.65 : 1,
              }}
            >
              {preparingBenefitPhoto
                ? t("benefitPhotoPreparing")
                  : t("benefitAddPhoto")}
            </button>
            {benefitPhotos.length > 0 && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
                  gap: 12,
                  marginTop: 12,
                }}
              >
                {benefitPhotos.map((photo, index) => (
                  <div key={index} style={{ position: "relative" }}>
                    <img
                      src={photo.previewUrl}
                      alt={`${t("benefitPhotoAlt")} ${index + 1}`}
                      style={{
                        width: "100%",
                        height: 90,
                        objectFit: "cover",
                        borderRadius: 10,
                        border: "1px solid #d5deea",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setBenefitPhotos(prev => prev.filter((_, i) => i !== index));
                      }}
                      style={{
                        position: "absolute",
                        top: -8,
                        right: -8,
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        background: "#ef4444",
                        color: "white",
                        border: "2px solid white",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 14,
                        fontWeight: "bold",
                        boxShadow: "0 2px 4px rgba(0,0,0,0.2)"
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            {benefitPhotoError && (
              <div role="alert" style={{ color: "#b91c1c", fontSize: 13, marginTop: 8 }}>
                {benefitPhotoError}
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 20 }}>
            <button
              type="button"
              onClick={handleBenefitSubmit}
              disabled={sendingBenefit || preparingBenefitPhoto}
              style={{
                ...primaryActionButton,
                minWidth: 130,
                opacity: sendingBenefit || preparingBenefitPhoto ? 0.65 : 1,
                cursor: sendingBenefit || preparingBenefitPhoto ? "not-allowed" : "pointer",
              }}
            >
              <span aria-hidden="true">➤</span>
              {sendingBenefit ? t("sending") : t("send")}
            </button>

            <button
              type="button"
              onClick={() => setPage("dashboard")}
              style={secondaryActionButton}
            >
              <span aria-hidden="true">←</span>
              {t("back")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (
    page === "vacation" &&
    vacationAvailable &&
    !adminViewSnapshot &&
    employee
  ) {
    const fieldStyle: CSSProperties = {
      display: "block",
      boxSizing: "border-box",
      width: "100%",
      minHeight: 50,
      padding: "12px 14px",
      marginTop: 6,
      border: "1px solid #d5deea",
      borderRadius: 12,
      background: "#f8fafc",
      color: "#0f172a",
      colorScheme: "light",
      font: "inherit",
    };

    return (
      <div
        style={{
          minHeight: "100vh",
          background: "linear-gradient(to bottom right,#e2e8f0,#f8fafc)",
          padding: 20,
        }}
      >
        <div
          style={{
            maxWidth: 760,
            margin: "clamp(16px, 6vh, 56px) auto",
            ...card,
            padding: "clamp(22px, 5vw, 36px)",
            border: "1px solid #e2e8f0",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 16,
              marginBottom: 24,
            }}
          >
            <h2 style={{ color: "#172554", fontWeight: 750, margin: 0 }}>
              🏖️ {t("vacationReport")}
            </h2>
            <button type="button" onClick={toggleLanguage} style={secondaryActionButton}>
              {language === "cs" ? "🇬🇧 English" : "🇨🇿 Čeština"}
            </button>
          </div>

          <div
            role="group"
            aria-label={language === "cs" ? "Typ dovolené" : "Vacation type"}
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 8,
              padding: 5,
              marginBottom: 20,
              borderRadius: 14,
              background: "#f1f5f9",
            }}
          >
            {(["full", "half"] as const).map((type) => {
              const selected = vacationType === type;
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setVacationType(type);
                    setVacationFeedback(null);
                  }}
                  style={{
                    minHeight: 44,
                    border: "none",
                    borderRadius: 10,
                    background: selected ? "white" : "transparent",
                    color: selected ? "#1d4ed8" : "#475569",
                    boxShadow: selected ? "0 1px 5px rgba(15,23,42,.12)" : "none",
                    font: "inherit",
                    fontWeight: 750,
                    cursor: "pointer",
                  }}
                >
                  {type === "full" ? t("vacationFullDay") : t("vacationHalfDay")}
                </button>
              );
            })}
          </div>

          {vacationType === "full" ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14 }}>
              <label style={{ color: "#334155", fontWeight: 700 }}>
                {t("vacationStart")}
                <input
                  type="date"
                  value={vacationStartDate}
                  onChange={(event) => {
                    setVacationStartDate(event.target.value);
                    setVacationFeedback(null);
                  }}
                  aria-label={t("vacationStart")}
                  style={fieldStyle}
                />
              </label>
              <label style={{ color: "#334155", fontWeight: 700 }}>
                {t("vacationEnd")}
                <input
                  type="date"
                  value={vacationEndDate}
                  min={vacationStartDate || undefined}
                  onChange={(event) => {
                    setVacationEndDate(event.target.value);
                    setVacationFeedback(null);
                  }}
                  aria-label={t("vacationEnd")}
                  style={fieldStyle}
                />
              </label>
            </div>
          ) : (
            <div>
              <label style={{ display: "block", color: "#334155", fontWeight: 700 }}>
                {t("vacationDate")}
                <input
                  type="date"
                  value={vacationStartDate}
                  onChange={(event) => {
                    setVacationStartDate(event.target.value);
                    setVacationEndDate(event.target.value);
                    setVacationFeedback(null);
                  }}
                  aria-label={t("vacationDate")}
                  style={fieldStyle}
                />
              </label>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))",
                  gap: 14,
                  marginTop: 14,
                }}
              >
                <label style={{ color: "#334155", fontWeight: 700 }}>
                  {t("vacationTimeStart")}
                  <input
                    type="time"
                    value={vacationTimeStart}
                    onChange={(event) => {
                      setVacationTimeStart(event.target.value);
                      setVacationFeedback(null);
                    }}
                    aria-label={t("vacationTimeStart")}
                    style={fieldStyle}
                  />
                </label>
                <label style={{ color: "#334155", fontWeight: 700 }}>
                  {t("vacationTimeEnd")}
                  <input
                    type="time"
                    value={vacationTimeEnd}
                    onChange={(event) => {
                      setVacationTimeEnd(event.target.value);
                      setVacationFeedback(null);
                    }}
                    aria-label={t("vacationTimeEnd")}
                    style={fieldStyle}
                  />
                </label>
              </div>
              <p style={{ color: "#64748b", margin: "10px 0 0", fontSize: 14 }}>
                {t("vacationHalfDayNote")}
              </p>
            </div>
          )}

          {vacationType === "full" && (
            <p style={{ color: "#64748b", margin: "10px 0 0", fontSize: 14 }}>
              {t("vacationRangeNote")}
            </p>
          )}

          {vacationFeedback && (
            <p
              role={vacationFeedback.type === "error" ? "alert" : "status"}
              style={{
                color: vacationFeedback.type === "error" ? "#b91c1c" : "#166534",
                fontWeight: 700,
                marginBottom: 0,
              }}
            >
              {vacationFeedback.message}
            </p>
          )}

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 22 }}>
            <button
              type="button"
              onClick={handleVacationSubmit}
              disabled={sendingVacation}
              style={{
                ...primaryActionButton,
                minWidth: 170,
                opacity: sendingVacation ? 0.65 : 1,
                cursor: sendingVacation ? "not-allowed" : "pointer",
              }}
            >
              {sendingVacation ? t("vacationSaving") : t("vacationSave")}
            </button>
            <button
              type="button"
              onClick={() => {
                setPage("dashboard");
                setVacationFeedback(null);
              }}
              disabled={sendingVacation}
              style={secondaryActionButton}
            >
              <span aria-hidden="true">←</span> {t("back")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (initialLoading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          background: "radial-gradient(circle at 78% 18%, rgba(59,130,246,.28), transparent 28%), linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)",
        }}
      >
        <div style={{ color: "white", display: "flex", alignItems: "center", gap: 14, fontSize: 18, fontWeight: 700 }}>
          <span style={{ width: 42, height: 42, borderRadius: 14, display: "grid", placeItems: "center", background: "rgba(255,255,255,.12)", border: "1px solid rgba(255,255,255,.16)" }}>📊</span>
          {t("loading")}
        </div>
      </div>
    );
  }

  if (!employee) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 78% 18%, rgba(59,130,246,.32), transparent 25%), radial-gradient(circle at 12% 82%, rgba(37,99,235,.24), transparent 30%), linear-gradient(135deg, #0f172a 0%, #172554 58%, #1e3a8a 100%)",
          padding: "24px",
        }}
      >
        <div
          style={{
            width: "min(440px, 100%)",
            background: "rgba(255,255,255,.98)",
            borderRadius: 28,
            padding: "28px 34px 34px",
            boxShadow: "0 30px 80px rgba(2,6,23,.42), inset 0 1px 0 rgba(255,255,255,.8)",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
            <button type="button" onClick={toggleLanguage} style={secondaryActionButton}>
              {language === "cs" ? "🇬🇧 English" : "🇨🇿 Čeština"}
            </button>
          </div>
          <div
            style={{
              width: 78,
              height: 78,
              margin: "4px auto 14px",
              borderRadius: 22,
              background: "linear-gradient(145deg,#eff6ff,#dbeafe)",
              boxShadow: "0 12px 28px rgba(37,99,235,.14)",
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              gap: 5,
              padding: "20px 16px",
              textAlign: "center",
              fontSize: 0,
            }}
          >
            <span style={{ width: 12, height: 28, borderRadius: 4, background: "#60a5fa" }} />
            <span style={{ width: 12, height: 38, borderRadius: 4, background: "#22c55e" }} />
            <span style={{ width: 12, height: 22, borderRadius: 4, background: "#ec4899" }} />
            <span style={{ width: 12, height: 32, borderRadius: 4, background: "#2563eb" }} />
          </div>

          <h1
            style={{
              textAlign: "center",
              margin: "0 0 6px",
              fontSize: 30,
              lineHeight: 1.2,
              color: "#172554",
              letterSpacing: "-0.8px",
            }}
          >
            {t("evidence")}
          </h1>

          <p
            style={{
              textAlign: "center",
              color: "#64748b",
              marginBottom: 24,
              fontSize: 15,
            }}
          >
            {t("loginSubtitle")}
          </p>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void handleLogin();
            }}
          >
            <label style={{ display: "block", color: "#475569", fontSize: 13, fontWeight: 700, marginBottom: 7 }}>
              {t("personalNumber")}
            </label>
            <input
              type="text"
              autoComplete="username"
              placeholder={t("personalNumber")}
              value={personalNumber}
              onChange={(e) => setPersonalNumber(e.target.value)}
              style={{
                width: "100%",
                height: 52,
                padding: "0 16px",
                marginBottom: 16,
                borderRadius: 12,
                border: "1px solid #dbe3ef",
                background: "#f8fafc",
                color: "#0f172a",
                fontSize: 16,
                outline: "none",
              }}
            />

            <label style={{ display: "block", color: "#475569", fontSize: 13, fontWeight: 700, marginBottom: 7 }}>
              PIN
            </label>
            <input
              type="password"
              autoComplete="current-password"
              placeholder="PIN"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              style={{
                width: "100%",
                height: 52,
                padding: "0 16px",
                marginBottom: 18,
                borderRadius: 12,
                border: "1px solid #dbe3ef",
                background: "#f8fafc",
                color: "#0f172a",
                fontSize: 16,
                outline: "none",
              }}
            />

            {error && (
              <div
                role="alert"
                style={{
                  color: "#dc2626",
                  marginBottom: 14,
                  textAlign: "center",
                  fontWeight: 700,
                  fontSize: 14,
                }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                height: 52,
                background: "linear-gradient(135deg,#2563eb,#1d4ed8)",
                color: "white",
                border: "none",
                borderRadius: 12,
                cursor: loading ? "not-allowed" : "pointer",
                fontWeight: 800,
                fontSize: 16,
                boxShadow: "0 12px 24px rgba(37,99,235,.24)",
                opacity: loading ? 0.72 : 1,
              }}
            >
              {loading ? t("loggingIn") : t("login")}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      className="dashboard-shell"
      style={{
        minHeight: "100vh",
        background: "linear-gradient(to bottom right,#e2e8f0,#f8fafc)",
        padding: 20,
      }}
    >
      <div style={{ maxWidth: 1600, margin: "0 auto" }}>
       

        {adminViewSnapshot && (
          <div
            style={{
              background: "#dbeafe",
              color: "#1e3a8a",
              padding: "12px 18px",
              borderRadius: 12,
              marginBottom: 20,
              fontWeight: 700,
            }}
          >
            Režim zobrazení pouze pro čtení: {employee.name} (
            {employee.personalNumber})
          </div>
        )}

        {userRole === "superadmin" && !adminViewSnapshot && (
          <div
            style={{
              background: "linear-gradient(135deg,#dc2626,#991b1b)",
              color: "white",
              padding: 25,
              borderRadius: 24,
              marginBottom: 25,
              boxShadow: "0 15px 30px rgba(220,38,38,0.3)",
            }}
          >
            <h2 style={{ margin: 0 }}>👑 SUPERADMIN DASHBOARD</h2>

            {adminStats && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
                  gap: 15,
                  marginBottom: 20,
                  marginTop: 20,
                }}
              >
                <div
                  style={{
                    background: "#2563eb",
                    padding: 20,
                    borderRadius: 16,
                  }}
                >
                  <div>👥 Zaměstnanci</div>
                  <h2>{adminStats.employeesCount}</h2>
                </div>

                <div
                  style={{
                    background: "#dc2626",
                    padding: 20,
                    borderRadius: 16,
                  }}
                >
                  <div>⚠️ Chyby</div>
                  <h2>{adminStats.errorsCount}</h2>
                </div>
              </div>
            )}

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                marginBottom: 15,
              }}
            >
              <select
                aria-label="Vybrat zaměstnance pro zobrazení"
                value={selectedAdminEmployee}
                onChange={(event) => {
                  setSelectedAdminEmployee(event.target.value);
                  setAdminViewError("");
                }}
                style={{
                  flex: "1 1 240px",
                  padding: 12,
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                }}
              >
                <option value="">Vyberte zaměstnance...</option>
                {allUsers
                  .filter(
                    (user) =>
                      String(user.osCislo) !== String(employee.personalNumber)
                  )
                  .map((user) => (
                    <option key={user.osCislo} value={String(user.osCislo)}>
                      {user.jmeno} | {user.osCislo}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={handleAdminView}
                disabled={!selectedAdminEmployee || adminViewLoading}
                style={{
                  background: "#2563eb",
                  color: "white",
                  border: "none",
                  borderRadius: 8,
                  padding: "12px 18px",
                  cursor:
                    !selectedAdminEmployee || adminViewLoading
                      ? "not-allowed"
                      : "pointer",
                }}
              >
                {adminViewLoading ? "Načítám..." : "Zobrazit pouze pro čtení"}
              </button>
            </div>
            {adminViewError && (
              <p role="alert" style={{ color: "#fecaca" }}>
                {adminViewError}
              </p>
            )}

            <p style={{ marginTop: 10 }}>Přihlášen jako SuperAdmin.</p>
          </div>
        )}

        {normalizeRole(userRole) === "admin" && !adminViewSnapshot && (
          <div
            style={{
              background: "white",
              border: "1px solid #e2e8f0",
              padding: 24,
              borderRadius: 20,
              marginBottom: 25,
            }}
          >
            <h2 style={{ margin: "0 0 16px", fontSize: 20, color: "#1e293b" }}>
              🛠️ Admin – přehled zaměstnanců
            </h2>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                marginBottom: 8,
              }}
            >
              <select
                aria-label="Vybrat zaměstnance pro zobrazení"
                value={selectedAdminEmployee}
                onChange={(event) => {
                  setSelectedAdminEmployee(event.target.value);
                  setAdminViewError("");
                }}
                style={{
                  flex: "1 1 240px",
                  padding: 12,
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 15,
                }}
              >
                <option value="">Vyberte zaměstnance...</option>
                {allUsers
                  .filter(
                    (user) =>
                      String(user.osCislo) !== String(employee.personalNumber)
                  )
                  .map((user) => (
                    <option key={user.osCislo} value={String(user.osCislo)}>
                      {user.jmeno} | {user.osCislo}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={handleAdminView}
                disabled={!selectedAdminEmployee || adminViewLoading}
                style={{
                  ...primaryActionButton,
                  opacity: !selectedAdminEmployee || adminViewLoading ? 0.6 : 1,
                  cursor: !selectedAdminEmployee || adminViewLoading ? "not-allowed" : "pointer",
                }}
              >
                {adminViewLoading ? "Načítám..." : "Zobrazit"}
              </button>
            </div>
            {adminViewError && (
              <p role="alert" style={{ color: "#b91c1c", fontSize: 13, margin: "8px 0 0" }}>
                {adminViewError}
              </p>
            )}
          </div>
        )}

       <div
          className="dashboard-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr",
            gap: 18,
            marginBottom: 32,
          }}
        >
           <div
            className="dashboard-profile-card"
            style={{
              background: "#ffffff",
              borderRadius: 20,
              border: "1px solid #e2e8f0",
              overflow: "hidden",
              boxShadow: "0 4px 14px rgba(15, 23, 42, 0.05)",
            }}
          >
            {/* Horní tmavá hlavička od kraje ke kraji */}
            <div
              onClick={() => toggleCard("profile")}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggleCard("profile");
                }
              }}
              aria-expanded={openCards.profile}
              style={{
                background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
                padding: "16px 18px",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                cursor: "pointer",
                userSelect: "none",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
                <img
                  src="/3.png"
                  alt="Tipa"
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 12,
                    objectFit: "contain",
                    background: "#000000",
                    padding: 5,
                    flexShrink: 0,
                    border: "1px solid rgba(255, 255, 255, 0.12)",
                  }}
                />
                <div style={{ minWidth: 0 }}>
                  <span
                    style={{
                      display: "inline-block",
                      background: "rgba(56, 189, 248, 0.18)",
                      border: "1px solid rgba(56, 189, 248, 0.35)",
                      color: "#38bdf8",
                      fontSize: 11,
                      fontWeight: 800,
                      letterSpacing: "0.06em",
                      padding: "2px 9px",
                      borderRadius: 999,
                      marginBottom: 5,
                    }}
                  >
                    E-SKLADNÍK • {currentMonth}
                  </span>
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: 19,
                      lineHeight: 1.2,
                      color: "#ffffff",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {employee.name || "—"}
                  </div>
                  {employee.personalNumber && (
                    <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 2 }}>
                      {t("personalNumberLabel")} {employee.personalNumber}
                    </div>
                  )}
                </div>
              </div>

              {/* Čistá kruhová/zaoblená šipka bez dvojitého rámečku */}
              <div
                aria-hidden="true"
                style={{
                  background: "rgba(255, 255, 255, 0.1)",
                  border: "1px solid rgba(255, 255, 255, 0.16)",
                  color: "#ffffff",
                  borderRadius: 12,
                  width: 38,
                  height: 38,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  transition: "transform 0.2s ease",
                  transform: openCards.profile ? "rotate(180deg)" : "rotate(0deg)",
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </div>
            </div>

            {/* Rozbalovací tělo karty */}
            {openCards.profile && (
              <div
                style={{
                  padding: "16px 18px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                  fontSize: 15,
                  color: "#334155",
                }}
              >
                {!isBrigadnik && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      border: "1px solid #e2e8f0",
                      borderRadius: 12,
                      overflow: "hidden",
                      background: "#ffffff",
                    }}
                  >
                    <div style={{ padding: "10px 12px", borderRight: "1px solid #e2e8f0" }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>
                        {language === "cs" ? "Směna:" : "Shift:"}
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 600, color: "#334155", marginTop: 2 }}>
                        {employee.shift || "—"}
                      </div>
                    </div>
                    <div style={{ padding: "10px 12px" }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>
                        {language === "cs" ? "Pozice:" : "Position:"}
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 600, color: "#334155", marginTop: 2 }}>
                        {employee.position || "—"}
                      </div>
                    </div>
                    {employee.manager && (
                      <div
                        style={{
                          gridColumn: "1 / -1",
                          padding: "10px 12px",
                          borderTop: "1px solid #e2e8f0",
                          background: "#f8fafc",
                        }}
                      >
                        <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>
                          {language === "cs" ? "Vedoucí:" : "Manager:"}
                        </div>
                        <div style={{ fontSize: 15, fontWeight: 600, color: "#334155", marginTop: 2 }}>
                          {employee.manager}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {adminViewSnapshot && (
                  <button
                    type="button"
                    onClick={returnToAdmin}
                    style={{ ...primaryActionButton, width: "100%", borderRadius: 999 }}
                  >
                    {t("returnToAdmin")}
                  </button>
                )}

                <div style={{ display: "flex", gap: 10, marginTop: 2 }}>
                  <button
                    type="button"
                    onClick={toggleLanguage}
                    style={{
                      ...secondaryActionButton,
                      flex: 1,
                      justifyContent: "center",
                      borderRadius: 999,
                      fontWeight: 700,
                    }}
                  >
                    {language === "cs" ? "🇬🇧 English" : "🇨🇿 Čeština"}
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    style={{
                      ...secondaryActionButton,
                      flex: 1,
                      justifyContent: "center",
                      borderRadius: 999,
                      fontWeight: 700,
                      color: "#ffffff",
                      background: "#9f1239",
                      borderColor: "#9f1239",
                    }}
                  >
                    {t("logout")}
                  </button>
                </div>
              </div>
            )}
          </div>

          {!adminViewSnapshot &&
            normalizeRole(employee?.position) !== "brigadnik" &&
            normalizeRole(employee?.role) !== "brigadnik" &&
            normalizeRole(userRole) !== "brigadnik" && (
             <div
                className="dashboard-card dashboard-benefit-card"
                style={{ ...card, minHeight: 0, justifyContent: "flex-start" }}
              >
                <button
                  type="button"
                  onClick={() => toggleCard("benefitAction")}
                  aria-expanded={openCards.benefitAction}
                  style={{
                    ...label,
                    width: "100%",
                    justifyContent: "space-between",
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    cursor: "pointer",
                    marginBottom: openCards.benefitAction ? 12 : 0,
                  }}
                >
                  <span>⭐ {language === "cs" ? "PŘÍNOS PRO SKLAD" : "WAREHOUSE BENEFIT"}</span>
                  <span aria-hidden="true" style={{ fontSize: 18 }}>
                    {openCards.benefitAction ? "▾" : "▸"}
                  </span>
                </button>

                {openCards.benefitAction && (
                  <>
                    <div
                      style={{
                        color: "#22c55e",
                        fontWeight: "bold",
                        fontSize: 17,
                        marginBottom: 12,
                        textAlign: "center",
                      }}
                    >
                      {language === "cs" ? "Udělal jsi něco navíc?" : "Did you do something extra?"}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPage("benefit")}
                      style={{ ...primaryActionButton, width: "100%" }}
                    >
                      <span aria-hidden="true" style={{ fontSize: 17, lineHeight: 1 }}>＋</span>
                      {language === "cs" ? "Nahlásit přínos" : "Report benefit"}
                    </button>
                  </>
                )}
              </div>
            )}

          {!isBrigadnik && (
            <div
              className="dashboard-card dashboard-errors-card"
              style={{
                ...card,
                minHeight: 0,
                padding: 0,
                overflow: "hidden",
                justifyContent: "flex-start",
              }}
            >
              <button
                type="button"
                onClick={() => toggleCard("errors")}
                aria-expanded={openCards.errors}
                style={{
                  ...label,
                  width: "100%",
                  justifyContent: "space-between",
                  background: "transparent",
                  border: "none",
                  padding: "16px 20px 10px",
                  cursor: "pointer",
                  marginBottom: 0,
                  fontSize: 17,
                }}
              >
                <span>📊 {language === "cs" ? "EVIDOVANÉ CHYBY" : "RECORDED ERRORS"}</span>
                <span aria-hidden="true" style={{ fontSize: 18 }}>
                  {openCards.errors ? "▾" : "▸"}
                </span>
              </button>

              {openCards.errors && (
                <>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      padding: "6px 20px 14px",
                    }}
                  >
                    <div
                      style={{
                        display: "grid",
                        placeItems: "center",
                        width: 84,
                        height: 84,
                        margin: "4px 0 10px",
                        border: "5px solid #d66565",
                        borderRadius: "50%",
                        background: "#fff7f7",
                        boxShadow:
                          "0 0 0 7px rgba(214, 101, 101, 0.12), 0 8px 18px rgba(214, 101, 101, 0.2)",
                        color: "#bd5252",
                        fontSize: 36,
                        fontWeight: 700,
                        lineHeight: 1,
                      }}
                    >
                      {currentMonthErrors.length}
                    </div>
                    <div style={{ color: "#111827", fontSize: 16, textAlign: "center" }}>
                      {language === "cs"
                        ? "Počet evidovaných chyb"
                        : "Number of recorded errors"}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 5,
                        marginTop: 6,
                        color: monthErrorDifference <= 0 ? "#35956b" : "#c24141",
                        fontSize: 14,
                        fontWeight: 600,
                        textAlign: "center",
                      }}
                    >
                      <span aria-hidden="true">
                        {monthErrorDifference < 0
                          ? "↓"
                          : monthErrorDifference > 0
                            ? "↑"
                            : "→"}
                      </span>
                      <span>
                        {monthErrorDifference > 0
                          ? `+${monthErrorDifference}`
                          : monthErrorDifference}{" "}
                        {language === "cs"
                          ? "oproti minulému měsíci"
                          : "compared with last month"}
                      </span>
                    </div>
                  </div>
                  <a
                    href="#error-history"
                    onClick={() => setSelectedHistoryMonth(currentMonthKey)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      minHeight: 40,
                      borderTop: "1px solid #dbe1e8",
                      background: "#f1f4f8",
                      color: "#111827",
                      fontSize: 14,
                      fontWeight: 700,
                      textDecoration: "none",
                    }}
                  >
                    {language === "cs" ? "Zobrazit detaily" : "Show details"}
                    <span aria-hidden="true" style={{ fontSize: 17, lineHeight: 1 }}>
                      ⌄
                    </span>
                  </a>
                </>
              )}
            </div>
          )}

          {!isBrigadnik && (
            <div
              className="dashboard-card dashboard-attendance-card"
              style={{ ...card, minHeight: 0, justifyContent: "flex-start" }}
            >
              <button
                type="button"
                onClick={() => toggleCard("attendance")}
                aria-expanded={openCards.attendance}
                style={{
                  ...label,
                  width: "100%",
                  justifyContent: "space-between",
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  marginBottom: openCards.attendance ? 12 : 0,
                }}
              >
                <span>⌚️ {language === "cs" ? "Docházka" : "Attendance"}</span>
                <span aria-hidden="true" style={{ fontSize: 18 }}>
                  {openCards.attendance ? "▾" : "▸"}
                </span>
              </button>

              {openCards.attendance && (
                <>
                  <div
                    style={{
                      fontSize: 30,
                      fontWeight: "bold",
                      color: "#8b5cf6",
                      textAlign: "center",
                    }}
                  >
                    {dochazkaBody}
                  </div>
                  <div
                    style={{
                      color: "#040505",
                      marginTop: 8,
                      textAlign: "center",
                    }}
                  >
                    {currentMonthKey === "2026-12"
                      ? language === "cs"
                        ? "Body docházky v prosinci (včetně listopadového převodu)"
                        : "December attendance points (including November carryover)"
                      : language === "cs"
                        ? "Body docházky tento měsíc"
                        : "Attendance points this month"}
                  </div>
                  {attendanceError && (
                    <div
                        role="alert"
                        style={{
                          color: "#b91c1c",
                          marginTop: 8,
                          textAlign: "center",
                        }}
                    >
                        {attendanceError}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {vacationAvailable && !adminViewSnapshot && (
            <div
              className="dashboard-card dashboard-vacation-card"
              style={{ ...card, minHeight: 0, padding: 20, justifyContent: "flex-start" }}
            >
              <button
                type="button"
                onClick={() => toggleCard("vacation")}
                aria-expanded={openCards.vacation}
                style={{
                  ...label,
                  width: "100%",
                  justifyContent: "space-between",
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  marginBottom: openCards.vacation ? 8 : 0,
                }}
              >
                <span>🏖️ {t("vacationTitle")}</span>
                <span aria-hidden="true" style={{ fontSize: 18 }}>
                  {openCards.vacation ? "▾" : "▸"}
                </span>
              </button>

              {openCards.vacation && (
                <>
                  <div
                    className="vacation-summary-grid"
                    style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}
                  >
                    {[
                      { label: t("vacationUsed"), value: vacationBalance?.usedDays ?? 0 },
                      { label: t("vacationPlanned"), value: vacationBalance?.plannedDays ?? 0 },
                    ].map((item) => (
                      <div
                        key={item.label}
                        style={{
                          padding: "10px 8px",
                          borderRadius: 12,
                          background: "#f8fafc",
                          border: "1px solid #e2e8f0",
                          textAlign: "center",
                        }}
                      >
                        <div style={{ color: "#64748b", fontSize: 11, fontWeight: 700 }}>
                          {item.label}
                        </div>
                        <div style={{ color: "#1e293b", fontSize: 18, fontWeight: 800, marginTop: 3 }}>
                          {vacationBalanceLoading
                            ? "—"
                            : `${formatVacationDays(item.value, language)} ${language === "cs" ? "dní" : "days"}`}
                        </div>
                      </div>
                    ))}
                  </div>

                  {vacationBalanceLoading && (
                    <p style={{ color: "#64748b", textAlign: "center", margin: "8px 0 0", fontSize: 13 }}>
                      {t("vacationLoading")}
                    </p>
                  )}
                  {vacationBalanceError && (
                    <p role="alert" style={{ color: "#b91c1c", fontWeight: 650, margin: "8px 0 0", fontSize: 13 }}>
                      {vacationBalanceError}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setVacationFeedback(null);
                      setVacationType("full");
                      setPage("vacation");
                    }}
                    style={{ ...primaryActionButton, width: "100%", marginTop: 10 }}
                  >
                    <span aria-hidden="true" style={{ fontSize: 17, lineHeight: 1 }}>＋</span>
                    {t("vacationRequest")}
                  </button>
                  <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-expanded={vacationRequestsModalOpen}
                      onClick={() => {
                        setVacationApprovalFeedback("");
                        setVacationRequestsModalOpen(true);
                      }}
                      style={{
                        ...secondaryActionButton,
                        width: "100%",
                        justifyContent: "space-between",
                      }}
                    >
                      <span>{t("vacationYourRequests")}</span>
                      <span
                        style={{
                          minWidth: 24,
                          padding: "2px 7px",
                          borderRadius: 999,
                          background: "#e2e8f0",
                          color: "#334155",
                        }}
                      >
                        {vacationRequests.length}
                      </span>
                    </button>
                    {userRole === "superadmin" && (
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        aria-expanded={vacationRequestsModalOpen}
                        onClick={() => {
                          setVacationApprovalFeedback("");
                          setVacationRequestsModalOpen(true);
                        }}
                        style={{
                          ...secondaryActionButton,
                          width: "100%",
                          justifyContent: "space-between",
                          color: "#92400e",
                          background: "#fffbeb",
                          borderColor: "#fde68a",
                        }}
                      >
                        <span>{t("vacationPendingRequests")}</span>
                        <span
                          style={{
                            minWidth: 24,
                            padding: "2px 7px",
                            borderRadius: 999,
                            background: "#fef3c7",
                            color: "#92400e",
                          }}
                        >
                          {pendingVacationRequests.length}
                        </span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {!isBrigadnik && (
            <div
              className="dashboard-card"
              style={{ ...card, minHeight: 0, justifyContent: "flex-start" }}
            >
              <button
                type="button"
                onClick={() => toggleCard("benefits")}
                aria-expanded={openCards.benefits}
                style={{
                  ...label,
                  width: "100%",
                  justifyContent: "space-between",
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  marginBottom: openCards.benefits ? 10 : 0,
                }}
              >
                <span>⭐ {language === "cs" ? "Přínosy" : "Benefits"}</span>
                <span aria-hidden="true" style={{ fontSize: 18 }}>
                  {openCards.benefits ? "▾" : "▸"}
                </span>
              </button>

              {openCards.benefits && (
                <>
                  <div
                    className="dashboard-status-list"
                    style={{
                      marginTop: 4,
                      fontSize: 15,
                      fontWeight: 600,
                    }}
                  >
                    <div className="dashboard-status-row">
                      <span>⏳ {language === "cs" ? "Čekající" : "Pending"}</span>
                      <strong>{approvedBenefits}</strong>
                    </div>
                    <div className="dashboard-status-row">
                      <span>🔄 {language === "cs" ? "Zpracovávány" : "In progress"}</span>
                      <strong>{pendingBenefits}</strong>
                    </div>
                    <div className="dashboard-status-row">
                      <span>✅ {language === "cs" ? "Schválené" : "Approved"}</span>
                      <strong>{rejectedBenefits}</strong>
                    </div>
                  </div>

                  {benefits.length > 0 && (
                    <div style={{ marginTop: 10 }}>
                      <button
                        type="button"
                        onClick={() => toggleCard("benefitsDetails")}
                        aria-expanded={openCards.benefitsDetails}
                        style={{
                          ...secondaryActionButton,
                          width: "100%",
                          justifyContent: "space-between",
                          fontSize: 13,
                        }}
                      >
                        <span>
                          {language === "cs" ? "Detaily přínosů" : "Benefit details"} ({benefits.length})
                        </span>
                        <span aria-hidden="true">
                          {openCards.benefitsDetails ? "▴" : "▾"}
                        </span>
                      </button>

                      {openCards.benefitsDetails && (
                        <div
                          style={{
                            display: "grid",
                            gap: 10,
                            maxHeight: 260,
                            overflowY: "auto",
                            marginTop: 10,
                          }}
                        >
                          {benefits.map((benefit, index) => (
                            <div
                              key={`${benefit.datum || "benefit"}-${index}`}
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: 4,
                                padding: 10,
                                border: "1px solid #e2e8f0",
                                borderRadius: 12,
                                background: "#f8fafc",
                              }}
                            >
                              <div style={{ minWidth: 0 }}>
                                <div style={{ color: "#1e293b", fontWeight: 700 }}>
                                  {benefit.title || "Přínos"}
                                </div>
                                {benefit.description && (
                                  <div
                                    style={{
                                      color: "#64748b",
                                      fontSize: 13,
                                      marginTop: 3,
                                      overflowWrap: "anywhere",
                                    }}
                                  >
                                    {benefit.description}
                                  </div>
                                )}
                                {benefit.status && (
                                  <div style={{ color: "#64748b", fontSize: 12, marginTop: 4 }}>
                                    {benefit.status}
                                  </div>
                                )}
                              </div>
                              {benefit.photo && (
                                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                                  {benefit.photo.split(",").map((rawUrl, idx) => {
                                    const url = rawUrl.trim();
                                    if (!url) return null;
                                    const photoId = getDrivePhotoId(url);
                                    const photoSrc = photoId
                                      ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(photoId)}&sz=w400`
                                      : url;
                                    return (
                                      <button
                                        key={idx}
                                        type="button"
                                        onClick={() => setSelectedPhoto(url)}
                                        aria-label={t("photoTitle")}
                                        title={t("photoTitle")}
                                        style={{
                                          flex: "0 0 auto",
                                          padding: 0,
                                          border: "1px solid #cbd5e1",
                                          borderRadius: 8,
                                          background: "white",
                                          overflow: "hidden",
                                          cursor: "pointer",
                                        }}
                                      >
                                        <img
                                          src={photoSrc}
                                          alt={t("benefitPhotoAlt")}
                                          loading="lazy"
                                          style={{
                                            display: "block",
                                            width: 50,
                                            height: 40,
                                            objectFit: "cover",
                                          }}
                                        />
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {(employee.role === "employee" || !employee.role) && (
            <div
              className="dashboard-card"
              style={{ ...card, minHeight: 0, justifyContent: "flex-start" }}
            >
              <button
                type="button"
                onClick={() => toggleCard("bonus")}
                aria-expanded={openCards.bonus}
                style={{
                  ...label,
                  width: "100%",
                  justifyContent: "space-between",
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  marginBottom: openCards.bonus ? 10 : 0,
                }}
              >
                <span>💰 {language === "cs" ? "Bonus" : "Bonus"}</span>
                <span aria-hidden="true" style={{ fontSize: 18 }}>
                  {openCards.bonus ? "▾" : "▸"}
                </span>
              </button>

              {openCards.bonus && (
                <>
                  <div
                    style={{
                      fontSize: 36,
                      fontWeight: "bold",
                      color: "#2563eb",
                      textAlign: "center",
                    }}
                  >
                    {currentBonus.toLocaleString("cs-CZ")} Kč
                  </div>
                  <div
                    style={{
                      marginTop: 8,
                      color: "#64748b",
                      fontSize: 13,
                      textAlign: "center",
                    }}
                  >
                    Po uzávěrce: {finalBonus.toLocaleString("cs-CZ")} Kč
                  </div>
                  <div
                    style={{
                      width: "100%",
                      height: 16,
                      background: "#e5e7eb",
                      borderRadius: "999px",
                      overflow: "hidden",
                      marginTop: 12,
                    }}
                  >
                    <div
                      style={{
                        width: `${bonusPercent}%`,
                        height: "100%",
                        background:
                          bonusPercent >= 75
                            ? "#22c55e"
                            : bonusPercent >= 50
                              ? "#f59e0b"
                              : "#ef4444",
                      }}
                    />
                  </div>
                  <div style={{ marginTop: 10, color: "#334155", textAlign: "center" }}>
                    Aktuální bonus z 2 000 Kč
                  </div>
                  <div
                    style={{
                      color: "#64748b",
                      marginTop: 6,
                      fontSize: 13,
                      textAlign: "center",
                    }}
                  >
                    Uzávěrka za {daysLeft} dní
                  </div>
                </>
              )}
            </div>
          )}

          {!adminViewSnapshot &&
            normalizeRole(employee?.position) !== "brigadnik" &&
            normalizeRole(employee?.role) !== "brigadnik" &&
            normalizeRole(userRole) !== "brigadnik" && (
              <div
                className="dashboard-card"
                style={{ ...card, minHeight: 0, justifyContent: "flex-start" }}
              >
                <button
                  type="button"
                  onClick={() => toggleCard("meetings")}
                  aria-expanded={openCards.meetings}
                  style={{
                    ...label,
                    width: "100%",
                    justifyContent: "space-between",
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    cursor: "pointer",
                    marginBottom: openCards.meetings ? 12 : 0,
                  }}
                >
                  <span>🤝 {language === "cs" ? "Schůzky" : "Meetings"}</span>
                  <span aria-hidden="true" style={{ fontSize: 18 }}>
                    {openCards.meetings ? "▾" : "▸"}
                  </span>
                </button>

                {openCards.meetings && (
                  <>
                    <div
                      style={{
                        fontSize: 18,
                        fontWeight: "bold",
                        color: "#f59e0b",
                        marginBottom: 12,
                        textAlign: "center",
                      }}
                    >
                      {language === "cs" ? "Domluvit schůzku" : "Schedule a meeting"}
                    </div>
                    <button
                      type="button"
                      onClick={() => alert("Musíme to opravit 🫡 .")}
                      style={{ ...primaryActionButton, width: "100%" }}
                    >
                      📅 {language === "cs" ? "Požádat o schůzku" : "Request a meeting"}
                    </button>
                  </>
                )}
              </div>
            )}
        </div>

        <div
          id="error-history"
          style={{
            background: "white",
            borderRadius: 20,
            padding: 24,
            border: "1px solid #1f569c",
            boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
            overflowX: "auto",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 20,
            }}
          >
            <h3 style={{ margin: 0 }}>📋 {t("history")}</h3>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <select
                aria-label={language === "cs" ? "Vybrat měsíc historie" : "Select history month"}
                value={selectedHistoryMonth}
                onChange={(event) => setSelectedHistoryMonth(event.target.value)}
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1px solid #cbd5e1",
                  background: "white",
                  color: "#334155",
                  fontWeight: 700,
                }}
              >
                {historyMonthKeys.map((monthKey) => {
                  const [year, month] = monthKey.split("-").map(Number);
                  const label = new Date(year, month - 1, 1).toLocaleDateString(
                    language === "en" ? "en-GB" : "cs-CZ",
                    { month: "long", year: "numeric" }
                  );
                  return (
                    <option key={monthKey} value={monthKey}>
                      {label.charAt(0).toUpperCase() + label.slice(1)}
                    </option>
                  );
                })}
                <option value="all">
                  {language === "cs" ? "Všechny měsíce" : "All months"}
                </option>
              </select>
              <a
                href="https://drive.google.com/file/d/1uneyIml6GXH-6AlYmzVJ67AMMX6A13ZV/view?usp=sharing"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "10px 14px",
                  borderRadius: 10,
                  background: "#1f569c",
                  color: "white",
                  fontWeight: 700,
                  textDecoration: "none",
                  whiteSpace: "nowrap",
                }}
              >
                {language === "cs" ? "Prevence chyb" : "Error prevention"}
              </a>
              <a
                href="/light-legenda-chyb.jpeg"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "10px 14px",
                  borderRadius: 10,
                  background: "#475569",
                  color: "white",
                  fontWeight: 700,
                  textDecoration: "none",
                  whiteSpace: "nowrap",
                }}
              >
                {language === "cs" ? "Light – legenda chyb" : "Light error legend"}
              </a>
            </div>
          </div>

          {selectedHistoryMonth !== "all" && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
                background: "#eff6ff",
                border: "1px solid #bfdbfe",
                borderRadius: 12,
                padding: "12px 14px",
                marginBottom: 16,
                color: "#1e3a8a",
              }}
            >
              <strong>
                {language === "cs"
                  ? `Chyby v tomto měsíci: ${selectedHistoryErrors.length}`
                  : `Errors this month: ${selectedHistoryErrors.length}`}
              </strong>
              {previousHistoryMonthKey && (
                <span>
                  {language === "cs"
                    ? `Minulý měsíc: ${previousHistoryErrors.length} • `
                    : `Previous month: ${previousHistoryErrors.length} • `}
                  {selectedHistoryErrors.length < previousHistoryErrors.length
                    ? (language === "cs" ? "Výborně, máme zlepšení!" : "Great, we improved!")
                    : selectedHistoryErrors.length === previousHistoryErrors.length
                      ? (language === "cs" ? "Stejný počet jako minulý měsíc." : "Same as the previous month.")
                      : (language === "cs" ? "Máme prostor na zlepšení." : "We have room to improve.")}
                </span>
              )}
            </div>
          )}

          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={{ ...th, minWidth: "130px" }}>{t("caused")} 📆</th>
                <th style={{ ...th, minWidth: "130px" }}>{t("resolved")} 📅</th>
                <th style={th}>{t("category")}</th>
                <th style={th}>{t("reference")}</th>
                <th style={th}>{t("description")}</th>
                <th style={th}>{t("photo")}</th>
              </tr>
            </thead>
            <tbody>
              {selectedHistoryErrors.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    style={{
                      textAlign: "center",
                      padding: 30,
                    }}
                  >
                    {t("noErrors")}
                  </td>
                </tr>
              ) : (
                [...selectedHistoryErrors]
                  .sort(
                    (a, b) =>
                      (parseErrorDate(b.reseno)?.getTime() ?? 0) -
                      (parseErrorDate(a.reseno)?.getTime() ?? 0)
                  )
                  .map((item, index) => (
    <tr
      key={`${item.reference ?? "item"}-${index}`}
      style={{
        background: item.foto ? "#f8e42a" : "#ffffff",
      }}
    >
      <td style={td}>{formatDate(item.zpusobeno, language)}</td>

      <td style={td}>{formatDate(item.reseno, language)}</td>

      <td style={td}>
        {isBrigadnik ? (
          translateCategory(item.kategorie)
        ) : (
        <span
          style={{
            background: (() => {
              switch (item.kategorie) {
                case "1. PROŠLO K ZÁKAZNÍKOVI":
                  return "#FEE2E2";
                case "2. ZPOŽDĚNÉ ODESLÁNÍ":
                  return "#FFEDD5";
                case "3. ZASTAVENO KONTROLOU":
                  return "#FEF3C7";
                case "4. CHYBNÉ BALENÍ":
                  return "#EDE9FE";
                case "5. PŘÍJEM":
                  return "#DCFCE7";
                case "6. PŘÍJEM REALIZACE":
                  return "#CFFAFE";
                case "7. NEPOŘÁDEK":
                  return "#DBEAFE";
                default:
                  return "#F3F4F6";
              }
            })(),
            color: (() => {
              switch (item.kategorie) {
                case "1. PROŠLO K ZÁKAZNÍKOVI":
                  return "#B91C1C";
                case "2. ZPOŽDĚNÉ ODESLÁNÍ":
                  return "#C2410C";
                case "3. ZASTAVENO KONTROLOU":
                  return "#92400E";
                case "4. CHYBNÉ BALENÍ":
                  return "#6D28D9";
                case "5. PŘÍJEM":
                  return "#15803D";
                case "6. PŘÍJEM REALIZACE":
                  return "#0F766E";
                case "7. NEPOŘÁDEK":
                  return "#1D4ED8";
                default:
                  return "#374151";
              }
            })(),
            padding: "6px 12px",
            borderRadius: "12px",
            fontSize: "12px",
            fontWeight: 700,
            display: "inline-block",
            textAlign: "center",
          }}
        >
          {translateCategory(item.kategorie)}
        </span>
        )}

        {!isBrigadnik && (
        <div style={{ marginTop: 6 }}>
          {automaticForgivenErrors.has(item) ||
          forgivenByAttendance.has(item) ? (
            <span
              style={{
                background: automaticForgivenErrors.has(item)
                  ? "#2563eb"
                  : "#22c55e",
                color: "white",
                padding: "5px 10px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              {automaticForgivenErrors.has(item)
                ? "✅ Odpuštěno automaticky"
                : "✅ Odpuštěno docházkou"}
            </span>
          ) : deductionByError.has(item) ? (
            <span
              style={{
                background: "#ef4444",
                color: "white",
                padding: "4px 8px",
                borderRadius: "8px",
                fontSize: "11px",
                fontWeight: 700,
                minWidth: 130,
                textAlign: "center"
              }}
            >
              ❌ Ovlivňuje bonus
            </span>
          ) : (
            <span
              style={{
                background: "#e2e8f0",
                color: "#475569",
                padding: "4px 8px",
                borderRadius: "8px",
                fontSize: "11px",
                fontWeight: 700,
              }}
            >
              {t("allGood")}
            </span>
          )}
        </div>
        )}
      </td>

      <td style={td}>{item.reference || "—"}</td>

      <td style={td}>{item.popis || "—"}</td>

      <td style={td}>
        {item.foto ? (
          <button
            type="button"
            onClick={() =>
              setSelectedPhoto(item.foto || "")
            }
            title={t("photoTitle")}
            aria-label={t("photoTitle")}
            style={photoActionButton}
          >
            📷
          </button>
        ) : (
          "-"
        )}
      </td>
    </tr>
                  ))
  )}
            </tbody>
          </table>
        </div>

        {vacationRequestsModalOpen && (
          <div
            role="presentation"
            onClick={() => setVacationRequestsModalOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 10000,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              padding: 18,
              background: "rgba(15, 23, 42, .48)",
              backdropFilter: "blur(4px)",
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="vacation-requests-title"
              onClick={(event) => event.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 620,
                maxHeight: "85vh",
                overflowY: "auto",
                padding: 24,
                borderRadius: 22,
                background: "#fff",
                boxShadow: "0 24px 70px rgba(15, 23, 42, .28)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 16,
                  marginBottom: 20,
                }}
              >
                <div>
                  <div style={{ color: "#64748b", fontSize: 13, fontWeight: 700 }}>
                    🏖️ {t("vacationTitle")}
                  </div>
                  <h2
                    id="vacation-requests-title"
                    style={{ color: "#0f172a", fontSize: 22, margin: "4px 0 0" }}
                  >
                    {t("vacationYourRequests")}
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label={t("close")}
                  onClick={() => setVacationRequestsModalOpen(false)}
                  style={{
                    width: 38,
                    height: 38,
                    flex: "0 0 auto",
                    border: "1px solid #e2e8f0",
                    borderRadius: 12,
                    background: "#f8fafc",
                    color: "#475569",
                    cursor: "pointer",
                    fontSize: 20,
                  }}
                >
                  ×
                </button>
              </div>

              {vacationRequests.length === 0 ? (
                <div
                  style={{
                    padding: 20,
                    borderRadius: 14,
                    background: "#f8fafc",
                    color: "#64748b",
                    textAlign: "center",
                  }}
                >
                  {t("vacationNoRequests")}
                </div>
              ) : (
                <div style={{ display: "grid", gap: 10 }}>
                  {vacationRequests.map((request) => {
                    const statusLabel = request.status === "approved"
                      ? t("vacationApproved")
                      : request.status === "rejected"
                        ? t("vacationRejected")
                        : t("vacationPending");
                    const statusColor = request.status === "approved"
                      ? "#166534"
                      : request.status === "rejected"
                        ? "#b91c1c"
                        : "#92400e";
                    const statusBackground = request.status === "approved"
                      ? "#dcfce7"
                      : request.status === "rejected"
                        ? "#fee2e2"
                        : "#fef3c7";

                    return (
                      <div
                        key={request.rowNumber}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 14,
                          padding: "14px 16px",
                          border: "1px solid #e2e8f0",
                          borderRadius: 14,
                          background: "#fff",
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ color: "#1e293b", fontWeight: 750 }}>
                            {request.startDate === request.endDate
                              ? formatDate(request.startDate, language)
                              : `${formatDate(request.startDate, language)} – ${formatDate(request.endDate, language)}`}
                          </div>
                          <div style={{ color: "#64748b", fontSize: 13, marginTop: 4 }}>
                            {formatVacationDays(request.days, language)}{" "}
                            {language === "cs" ? "dní" : "days"}
                          </div>
                        </div>
                        <span
                          style={{
                            flex: "0 0 auto",
                            padding: "6px 10px",
                            borderRadius: 999,
                            color: statusColor,
                            background: statusBackground,
                            fontSize: 12,
                            fontWeight: 750,
                          }}
                        >
                          {statusLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {userRole === "superadmin" && (
                <section
                  aria-labelledby="vacation-approval-title"
                  style={{
                    marginTop: 24,
                    paddingTop: 20,
                    borderTop: "1px solid #e2e8f0",
                  }}
                >
                  <h3
                    id="vacation-approval-title"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      margin: "0 0 12px",
                      color: "#1e293b",
                      fontSize: 16,
                    }}
                  >
                    <span>{t("vacationPendingRequests")}</span>
                    <span style={{ color: "#64748b" }}>
                      {pendingVacationRequests.length}
                    </span>
                  </h3>
                  {vacationApprovalFeedback && (
                    <p
                      role="alert"
                      style={{
                        margin: "0 0 12px",
                        padding: "10px 12px",
                        borderRadius: 10,
                        color: "#991b1b",
                        background: "#fef2f2",
                        fontSize: 13,
                        fontWeight: 650,
                      }}
                    >
                      {vacationApprovalFeedback}
                    </p>
                  )}
                  {pendingVacationRequests.length === 0 ? (
                    <div
                      style={{
                        padding: 16,
                        borderRadius: 12,
                        color: "#64748b",
                        background: "#f8fafc",
                        textAlign: "center",
                      }}
                    >
                      {t("vacationNoPendingRequests")}
                    </div>
                  ) : (
                    <div style={{ display: "grid", gap: 10 }}>
                      {pendingVacationRequests.map((request) => (
                        <div
                          key={request.rowNumber}
                          style={{
                            display: "grid",
                            gap: 10,
                            padding: 14,
                            borderRadius: 14,
                            border: "1px solid #fde68a",
                            background: "#fffbeb",
                          }}
                        >
                          <div style={{ color: "#1e293b", fontWeight: 750 }}>
                            {request.employeeName}
                            <span style={{ color: "#64748b", fontWeight: 500 }}>
                              {" "}· {request.personalNumber}
                            </span>
                          </div>
                          <div style={{ color: "#475569", fontSize: 14 }}>
                            {request.startDate === request.endDate
                              ? formatDate(request.startDate, language)
                              : `${formatDate(request.startDate, language)} – ${formatDate(request.endDate, language)}`}
                            {" · "}
                            {formatVacationDays(request.days, language)}{" "}
                            {language === "cs" ? "dní" : "days"}
                          </div>
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <button
                              type="button"
                              disabled={updatingVacationRequest !== null}
                              onClick={() => void handleVacationDecision(request.rowNumber, "approve")}
                              style={{
                                ...primaryActionButton,
                                minHeight: 40,
                                padding: "8px 14px",
                                opacity: updatingVacationRequest !== null ? 0.6 : 1,
                              }}
                            >
                              {updatingVacationRequest === request.rowNumber
                                ? t("vacationSaving")
                                : t("vacationApprove")}
                            </button>
                            <button
                              type="button"
                              disabled={updatingVacationRequest !== null}
                              onClick={() => void handleVacationDecision(request.rowNumber, "reject")}
                              style={{
                                ...secondaryActionButton,
                                minHeight: 40,
                                padding: "8px 14px",
                                color: "#991b1b",
                                background: "#fff",
                                borderColor: "#fecaca",
                                opacity: updatingVacationRequest !== null ? 0.6 : 1,
                              }}
                            >
                              {t("vacationReject")}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>
        )}

        {selectedPhoto && (
          <div
            onClick={() => setSelectedPhoto(undefined)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.85)",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              zIndex: 9999,
              padding: 20,
            }}
          >
            <div
              onClick={(event) => event.stopPropagation()}
              style={{
                background: "white",
                padding: 20,
                borderRadius: 12,
                maxWidth: "90vw",
                maxHeight: "90vh",
                overflow: "auto",
                position: "relative",
              }}
            >
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginBottom: 12 }}>
                <a
                  href={getPhotoOriginalUrl(selectedPhoto)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: "#1d4ed8",
                    textDecoration: "none",
                    fontWeight: 700,
                    fontSize: 14,
                    padding: "8px 10px",
                  }}
                >
                  {language === "cs" ? "Otevřít původní" : "Open original"}
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedPhoto(undefined)}
                  style={{
                    border: "none",
                    background: "#e2e8f0",
                    color: "#334155",
                    borderRadius: 8,
                    width: 36,
                    height: 36,
                    cursor: "pointer",
                    fontWeight: 800,
                  }}
                  aria-label={language === "cs" ? "Zavřít fotografii" : "Close photo"}
                >
                  ×
                </button>
              </div>
              {getDrivePhotoId(selectedPhoto) ? (
                <iframe
                  key={selectedPhoto}
                  title={t("photoAlt")}
                  src={`https://drive.google.com/file/d/${getDrivePhotoId(selectedPhoto)}/preview`}
                  style={{
                    display: "block",
                    width: "80vw",
                    height: "80vh",
                    maxWidth: 1000,
                    maxHeight: 800,
                    border: "none",
                    borderRadius: 12,
                    background: "#f8fafc",
                  }}
                  allow="fullscreen"
                />
              ) : (
                <img
                  key={selectedPhoto}
                  src={selectedPhoto}
                  alt={t("photoAlt")}
                  style={{
                    display: "block",
                    maxWidth: "80vw",
                    maxHeight: "80vh",
                    borderRadius: 12,
                  }}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
