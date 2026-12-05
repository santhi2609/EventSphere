
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  CalendarDays,
  MapPin,
  Package,
  Users,
  Handshake,
  ChartNoAxesColumn,
  Settings,
  Search,
  Bell,
  Plus,
  Pencil,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  CalendarCheck,
  CalendarClock,
  Boxes,
  Download,
  RefreshCw,
  IndianRupee,
  ClipboardCheck,
  Wallet,
  Receipt,
  CheckCircle2,
  Clock3,
  XCircle,
  Gauge,
  TrendingUp,
  FileText,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Html5Qrcode, Html5QrcodeScanner } from "html5-qrcode";
import "./App.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || 
  "https://eventsphere-m3nd.onrender.com/api";
const API_URL = API_BASE_URL;
const navigation = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Events", icon: CalendarDays },
  { label: "Venues", icon: MapPin },
  { label: "Resources", icon: Package },
  { label: "Attendees", icon: Users },
  { label: "Registrations", icon: ClipboardCheck },
  { label: "Sponsorships", icon: IndianRupee },
  { label: "Budget Management", icon: Wallet },
  { label: "Expense Management", icon: Receipt },
  { label: "Financial Reports", icon: IndianRupee },
  { label: "Vendors", icon: Handshake },
  { label: "Vendor Assignments", icon: ClipboardCheck },
  { label: "Reports", icon: ChartNoAxesColumn },
  { label: "Resource Optimization", icon: Gauge },
  { label: "Operational Forecasting", icon: TrendingUp },
];

const configurations = {
  Events: {
    endpoint: "events",
    id: "event_id",
    title: "Event",
    fields: [
      { name: "name", label: "Event Name", required: true },
      {
        name: "type",
        label: "Event Type",
        required: true,
        options: ["Technical", "Cultural", "Conference", "Workshop", "Concert", "Corporate", "Seminar", "Other"],
      },
      { name: "date", label: "Event Date", type: "date", required: true },
      { name: "attendees", label: "Expected Attendees", type: "number" },
      { name: "budget", label: "Budget (₹)", type: "number" },
      {
        name: "status",
        label: "Status",
        required: true,
        options: ["Planned", "Active", "Completed", "Cancelled"],
      },
      { name: "venue_id", label: "Venue ID" },
      { name: "startTime", label: "Start Time", type: "time" },
      { name: "endTime", label: "End Time", type: "time" },
      { name: "description", label: "Description" },
    ],
  },
  Venues: {
    endpoint: "venues",
    id: "venue_id",
    title: "Venue",
    fields: [
      { name: "venue_name", label: "Venue Name", required: true },
      { name: "location", label: "Location", required: true },
      { name: "capacity", label: "Capacity", type: "number", required: true },
      { name: "rental_cost", label: "Rental Cost (₹/day)", type: "number", required: true },
    ],
  },
  Resources: {
    endpoint: "resources",
    id: "resource_id",
    title: "Resource",
    fields: [
      { name: "resource_name", label: "Resource Name", required: true },
      {
        name: "resource_type",
        label: "Category",
        required: true,
        options: ["Equipment", "Furniture", "Decoration", "Catering", "Other"],
      },
      { name: "quantity_available", label: "Quantity Available", type: "number", required: true },
      { name: "unit_cost", label: "Unit Cost (₹)", type: "number", required: true },
    ],
  },
  Attendees: {
    endpoint: "attendees",
    id: "attendee_id",
    title: "Attendee",
    fields: [
      { name: "full_name", label: "Full Name", required: true },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "phone", label: "Phone", type: "tel" },
    ],
  },
  Vendors: {
    endpoint: "vendors",
    id: "vendor_id",
    title: "Vendor",
    fields: [
      { name: "vendor_name", label: "Vendor Name", required: true },
      { name: "service_type", label: "Service Type", required: true },
      { name: "contact_email", label: "Contact Email", type: "email", required: true },
      { name: "contact_phone", label: "Contact Phone", type: "tel" },
    ],
  },
};

function formatDate(value, format = "DD MMM YYYY") {
  if (!value) return "—";
  const date = String(value).slice(0, 10);
  const parts = date.split("-");
  if (parts.length !== 3) return "—";
  const [year, month, day] = parts;
  if (format === "YYYY-MM-DD") return `${year}-${month}-${day}`;
  if (format === "MM-DD-YYYY") return `${month}-${day}-${year}`;
  if (format === "DD-MM-YYYY") return `${day}-${month}-${year}`;
  const monthName = new Date(`${date}T12:00:00`).toLocaleString("en", { month: "short" });
  return `${day} ${monthName} ${year}`;
}

function formatMoney(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });
}

function normalizeEvent(event) {
  return {
    ...event,
    id: event.event_id ?? event.id,
    name: event.event_name ?? event.name ?? "",
    type: event.event_type ?? event.type ?? "",
    date: String(
      event.formatted_start_date ||
        event.start_date ||
        event.booking_date ||
        event.date ||
        ""
    ).slice(0, 10),
    attendees:
      event.expected_attendees ?? event.attendees ?? 0,
    budget:
      event.planned_budget ?? event.budget ?? 0,
    status: event.status ?? "planned",
    venue_id: event.venue_id ? String(event.venue_id) : "",
    startTime: event.start_time || event.startTime || "09:00",
    endTime: event.end_time || event.endTime || "18:00",
  };
}

async function readResponse(response) {
  const text = await response.text();
  let data = {};

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!response.ok) {
    throw new Error(data.error || data.message || "Request failed.");
  }

  return data;
}

function initialForm(page) {
  const config = configurations[page];
  if (!config) return {};

  return Object.fromEntries(
    config.fields.map((field) => [
      field.name,
      field.name === "status"
        ? "Planned"
        : field.name === "resource_type"
          ? "Equipment"
          : field.name === "startTime"
            ? "09:00"
            : field.name === "endTime"
              ? "18:00"
              : "",
    ])
  );
}

export default function App() {
  // Administrator authentication
  const [authToken, setAuthToken] = useState(
    localStorage.getItem("eventsphere_token") || ""
  );
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Attach the JWT to all protected API requests.
  const apiFetch = useCallback((url, options = {}) => fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    },
  }), [authToken]);

  // Verify a previously saved session when the app opens.
  useEffect(() => {
  async function verifySession() {
    if (!authToken) {
      setAuthUser(null);
      setAuthLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      const data = await readResponse(response);
      setAuthUser(data.user);
      setSettingsProfile({ name: data.user.name || "", email: data.user.email || "" });
    } catch {
      localStorage.removeItem("eventsphere_token");
      setAuthToken("");
      setAuthUser(null);
    } finally {
      setAuthLoading(false);
    }
  }

  verifySession();
}, [authToken]);

  async function handleLogin(event) {
    event.preventDefault();
    try {
      setLoginLoading(true);
      setLoginError("");
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const data = await readResponse(response);
      localStorage.setItem("eventsphere_token", data.token);
      setAuthToken(data.token);
      setAuthUser(data.user);
      setSettingsProfile({ name: data.user.name || "", email: data.user.email || "" });
      setLoginPassword("");
    } catch (error) {
      setLoginError(error.message || "Unable to log in.");
    } finally {
      setLoginLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("eventsphere_token");
    setAuthToken("");
    setAuthUser(null);
    setLoginEmail("");
    setLoginPassword("");
    setActivePage("Dashboard");
  }
  const [events, setEvents] = useState([]);
  const [venues, setVenues] = useState([]);
  const [resources, setResources] = useState([]);
  const [attendees, setAttendees] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [scannedRegistration, setScannedRegistration] = useState(null);
  const [scannerError, setScannerError] = useState("");
  const [qrImageLoading, setQrImageLoading] = useState(false);
  const [registrationLoading, setRegistrationLoading] = useState(false);
  const [registrationSaving, setRegistrationSaving] = useState(false);
  const [registrationError, setRegistrationError] = useState("");
  const [registrationNotice, setRegistrationNotice] = useState("");
  const [registrationForm, setRegistrationForm] = useState({
    full_name: "", email: "", phone: "", event_id: "", attendee_category: "general",
  });
  const [allocations, setAllocations] = useState([]);
  const [allocationsLoading, setAllocationsLoading] = useState(false);
  const [allocationSaving, setAllocationSaving] = useState(false);
  const [allocationError, setAllocationError] = useState("");
  const [allocationNotice, setAllocationNotice] = useState("");
  const [allocationEditing, setAllocationEditing] = useState(null);
  const [allocationForm, setAllocationForm] = useState({ event_id: "", resource_id: "", quantity_allocated: "1" });
  const [dashboardStats, setDashboardStats] = useState(null);

  const [reportSummary, setReportSummary] = useState(null);
  const [reportEvents, setReportEvents] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportEventFilter, setReportEventFilter] = useState("all");
  const [reportFromDate, setReportFromDate] = useState("");
  const [reportToDate, setReportToDate] = useState("");
  const [optimizationData, setOptimizationData] = useState({ resources: [], summary: {} });
  const [optimizationLoading, setOptimizationLoading] = useState(false);
  const [optimizationError, setOptimizationError] = useState("");
  const [forecastData, setForecastData] = useState({ forecasts: [], method: "" });
  const [forecastLoading, setForecastLoading] = useState(false);
  const [forecastError, setForecastError] = useState("");
  const [vendorPerformance, setVendorPerformance] = useState([]);
  const [vendorPerformanceError, setVendorPerformanceError] = useState("");

  // Budget Management page state
  const [budgets, setBudgets] = useState([]);
  const [budgetsLoading, setBudgetsLoading] = useState(false);
  const [budgetEditing, setBudgetEditing] = useState(null);
  const [budgetAmount, setBudgetAmount] = useState("");
  const [budgetSaving, setBudgetSaving] = useState(false);
  const [budgetError, setBudgetError] = useState("");
  const [budgetNotice, setBudgetNotice] = useState("");

  // Expense Management page state
  const [expenses, setExpenses] = useState([]);
  const [expensesLoading, setExpensesLoading] = useState(false);
  const [expenseSaving, setExpenseSaving] = useState(false);
  const [expenseError, setExpenseError] = useState("");
  const [expenseNotice, setExpenseNotice] = useState("");
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expenseEditing, setExpenseEditing] = useState(null);
  const [expenseFilter, setExpenseFilter] = useState("all");
  const [expenseSearch, setExpenseSearch] = useState("");
  const [expenseForm, setExpenseForm] = useState(() => ({
  event_id: "",
  expense_category: "",
  amount: "",
  expense_date: new Date().toISOString().slice(0, 10),
  description: "",
}));

  const [activePage, setActivePage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState("");
  const [notice, setNotice] = useState("");

  // Settings module state
  const [settingsProfile, setSettingsProfile] = useState({ name: "", email: "" });
  const [settingsPassword, setSettingsPassword] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [settingsNotice, setSettingsNotice] = useState("");
  const [notificationSettings, setNotificationSettings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("eventsphere_notification_settings") || "null") || {
        showInAppAlerts: true,
        eventReminders: true,
        registrationUpdates: true,
        sponsorshipUpdates: true,
      };
    } catch {
      return { showInAppAlerts: true, eventReminders: true, registrationUpdates: true, sponsorshipUpdates: true };
    }
  });
  const [notifications, setNotifications] = useState([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const visibleNotifications = (notificationSettings.showInAppAlerts ? notifications : []).filter((item) => {
    const type = String(item.notification_type || "").toLowerCase();
    if (type.includes("event") && type.includes("reminder")) return notificationSettings.eventReminders;
    if (type.includes("registration")) return notificationSettings.registrationUpdates;
    if (type.includes("sponsorship")) return notificationSettings.sponsorshipUpdates;
    return true;
  });
  const unreadNotificationCount = visibleNotifications.filter((item) => !item.read_at).length;
  const [applicationSettings, setApplicationSettings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("eventsphere_application_settings") || "null") || {
        applicationName: "EventSphere",
        dateFormat: "DD MMM YYYY",
        compactTables: false,
      };
    } catch {
      return { applicationName: "EventSphere", dateFormat: "DD MMM YYYY", compactTables: false };
    }
  });
  
  const [vendorAssignments, setVendorAssignments] = useState([]);
const [vendorAssignmentsLoading, setVendorAssignmentsLoading] = useState(false);
const [vendorAssignmentSaving, setVendorAssignmentSaving] = useState(false);
const [vendorAssignmentError, setVendorAssignmentError] = useState("");
const [vendorAssignmentNotice, setVendorAssignmentNotice] = useState("");
const [vendorAssignmentEditing, setVendorAssignmentEditing] = useState(null);

const [vendorAssignmentForm, setVendorAssignmentForm] = useState({
  event_id: "",
  vendor_id: "",
  agreed_cost: "",
  service_status: "assigned",
});

  // Sponsorship management (separate from event and attendee pages)
  const [sponsorships, setSponsorships] = useState([]);
  const [sponsorshipsLoading, setSponsorshipsLoading] = useState(false);
  const [sponsorshipSaving, setSponsorshipSaving] = useState(false);
  const [sponsorshipError, setSponsorshipError] = useState("");
  const [sponsorshipNotice, setSponsorshipNotice] = useState("");
  const [sponsorshipEditing, setSponsorshipEditing] = useState(null);
  const [sponsorshipForm, setSponsorshipForm] = useState({
    event_id: "", sponsor_name: "", contact_person: "", email: "",
    phone: "", sponsorship_amount: "", sponsorship_date: "", sponsorship_type: "",
  });
  const [sponsorshipApprovalNotes, setSponsorshipApprovalNotes] = useState("");

  const [modal, setModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({});

  const datasets = {
    Events: events,
    Venues: venues,
    Resources: resources,
    Attendees: attendees,
    Vendors: vendors,
  };

  const setters = {
    Events: setEvents,
    Venues: setVenues,
    Resources: setResources,
    Attendees: setAttendees,
    Vendors: setVendors,
  };

  // Keep Settings feedback visible long enough to read, then clear it.
  useEffect(() => {
    if (!settingsNotice && !settingsError) return;

    const noticeTimer = window.setTimeout(() => {
      setSettingsNotice("");
      setSettingsError("");
    }, 4000);

    return () => window.clearTimeout(noticeTimer);
  }, [settingsNotice, settingsError]);

  async function saveSettingsProfile(event) {
    event.preventDefault();
    try {
      setSettingsSaving(true);
      setSettingsError("");
      setSettingsNotice("");
      const response = await apiFetch(`${API_URL}/auth/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: settingsProfile.name.trim(), email: settingsProfile.email.trim() }),
      });
      const data = await readResponse(response);
      if (data.token) {
        localStorage.setItem("eventsphere_token", data.token);
        setAuthToken(data.token);
      }
      setAuthUser(data.user);
      setSettingsProfile({ name: data.user.name || "", email: data.user.email || "" });
      setSettingsNotice(data.message || "Profile updated successfully.");
    } catch (error) {
      setSettingsError(error.message || "Unable to update profile.");
    } finally {
      setSettingsSaving(false);
    }
  }

  async function changeAdminPassword(event) {
    event.preventDefault();
    if (settingsPassword.newPassword !== settingsPassword.confirmPassword) {
      setSettingsError("New password and confirmation do not match.");
      setSettingsNotice("");
      return;
    }
    if (settingsPassword.newPassword.length < 8) {
      setSettingsError("New password must contain at least 8 characters.");
      setSettingsNotice("");
      return;
    }
    try {
      setSettingsSaving(true);
      setSettingsError("");
      setSettingsNotice("");
      const response = await apiFetch(`${API_URL}/auth/password`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current_password: settingsPassword.currentPassword, new_password: settingsPassword.newPassword }),
      });
      const data = await readResponse(response);
      setSettingsPassword({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setSettingsNotice(data.message || "Password changed successfully.");
    } catch (error) {
      setSettingsError(error.message || "Unable to change password.");
    } finally {
      setSettingsSaving(false);
    }
  }

  const loadNotifications = useCallback(async (showLoader = false) => {
    if (!authToken || !notificationSettings.showInAppAlerts) return;

    try {
      if (showLoader) setNotificationsLoading(true);
      const response = await apiFetch(`${API_URL}/notifications`);
      const data = await readResponse(response);
      setNotifications(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Unable to load notifications:", error.message);
    } finally {
      if (showLoader) setNotificationsLoading(false);
    }
  }, [apiFetch, authToken, notificationSettings.showInAppAlerts]);

  useEffect(() => {
    if (!authToken || !notificationSettings.showInAppAlerts) return undefined;

    loadNotifications(true);
    const intervalId = window.setInterval(() => loadNotifications(false), 30000);
    return () => window.clearInterval(intervalId);
  }, [authToken, notificationSettings.showInAppAlerts, loadNotifications]);
  async function markNotificationRead(notificationId) {
    try {
      const response = await apiFetch(`${API_URL}/notifications/${notificationId}/read`, { method: "PUT" });
      const data = await readResponse(response);
      setNotifications((current) => current.map((item) =>
        item.notification_id === notificationId ? { ...item, read_at: data.notification?.read_at || new Date().toISOString() } : item
      ));
    } catch (error) {
      setApiError(error.message || "Unable to update notification.");
    }
  }

  async function markAllNotificationsRead() {
    try {
      const response = await apiFetch(`${API_URL}/notifications/read-all`, { method: "PUT" });
      await readResponse(response);
      setNotifications((current) => current.map((item) => ({ ...item, read_at: item.read_at || new Date().toISOString() })));
    } catch (error) {
      setApiError(error.message || "Unable to update notifications.");
    }
  }

  function saveNotificationSettings() {
    localStorage.setItem("eventsphere_notification_settings", JSON.stringify(notificationSettings));
    setSettingsError("");
    setSettingsNotice("Notification preferences saved in this browser.");
  }

  function saveApplicationSettings(event) {
    event.preventDefault();
    localStorage.setItem("eventsphere_application_settings", JSON.stringify(applicationSettings));
    setSettingsError("");
    setSettingsNotice("Application preferences saved in this browser.");
  }

  async function loadModule(moduleName) {
    const config = configurations[moduleName];
    if (!config) return;

    try {
      setLoading(true);
      setApiError("");

      const response = await apiFetch(`${API_URL}/${config.endpoint}`);
      const data = await readResponse(response);

      if (!Array.isArray(data)) {
        throw new Error(`${moduleName} API did not return a list.`);
      }

      setters[moduleName](
        moduleName === "Events" ? data.map(normalizeEvent) : data
      );
    } catch (error) {
      setApiError(error.message || `Unable to load ${moduleName}.`);
    } finally {
      setLoading(false);
    }
  }
  
  
async function loadSponsorships() {
  try {
    setSponsorshipsLoading(true);
    setSponsorshipError("");
    const response = await apiFetch(`${API_URL}/sponsorships`);
    const data = await readResponse(response);
    if (!Array.isArray(data)) {
      throw new Error("Sponsorships API did not return a list.");
    }
    setSponsorships(data);
  } catch (error) {
    setSponsorshipError(error.message || "Unable to load sponsorships.");
  } finally {
    setSponsorshipsLoading(false);
  }
}

function resetSponsorshipForm() {
  setSponsorshipEditing(null);
  setSponsorshipForm({
    event_id: "", sponsor_name: "", contact_person: "", email: "",
    phone: "", sponsorship_amount: "", sponsorship_date: "", sponsorship_type: "",
  });
  setSponsorshipError("");
}

function editSponsorship(item) {
  setSponsorshipEditing(item.sponsorship_id);
  setSponsorshipForm({
    event_id: String(item.event_id ?? ""),
    sponsor_name: item.sponsor_name || "",
    contact_person: item.contact_person || "",
    email: item.email || "",
    phone: item.phone || "",
    sponsorship_amount: String(item.sponsorship_amount ?? ""),
    sponsorship_date: String(item.sponsorship_date || "").slice(0, 10),
    sponsorship_type: item.sponsorship_type || "",
  });
  setSponsorshipError("");
  setSponsorshipNotice("");
}

async function saveSponsorship(event) {
  event.preventDefault();
  if (sponsorshipSaving) return;
  try {
    setSponsorshipSaving(true);
    setSponsorshipError("");
    setSponsorshipNotice("");
    const editing = sponsorshipEditing !== null;
    const response = await apiFetch(
      editing ? `${API_URL}/sponsorships/${sponsorshipEditing}` : `${API_URL}/sponsorships`,
      {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...sponsorshipForm,
          event_id: Number(sponsorshipForm.event_id),
          sponsorship_amount: Number(sponsorshipForm.sponsorship_amount),
          sponsorship_date: sponsorshipForm.sponsorship_date || null,
        }),
      }
    );
    await readResponse(response);
    resetSponsorshipForm();
    await loadSponsorships();
    setSponsorshipNotice(editing ? "Sponsorship updated successfully." : "Sponsorship added successfully and is pending approval.");
  } catch (error) {
    setSponsorshipError(error.message || "Unable to save sponsorship.");
  } finally {
    setSponsorshipSaving(false);
  }
}

async function deleteSponsorship(item) {
  if (item.approval_status !== "pending") return;
  if (!window.confirm(`Delete the sponsorship from ${item.sponsor_name}?`)) return;
  try {
    setSponsorshipError("");
    setSponsorshipNotice("");
    const response = await apiFetch(`${API_URL}/sponsorships/${item.sponsorship_id}`, { method: "DELETE" });
    await readResponse(response);
    if (sponsorshipEditing === item.sponsorship_id) resetSponsorshipForm();
    await loadSponsorships();
    setSponsorshipNotice("Sponsorship deleted successfully.");
  } catch (error) {
    setSponsorshipError(error.message || "Unable to delete sponsorship.");
  }
}

async function reviewSponsorship(item, decision) {
  const label = decision === "approve" ? "approve" : "reject";
  if (!window.confirm(`Are you sure you want to ${label} this sponsorship?`)) return;
  try {
    setSponsorshipError("");
    setSponsorshipNotice("");
    const response = await apiFetch(`${API_URL}/sponsorships/${item.sponsorship_id}/${decision}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approval_notes: sponsorshipApprovalNotes.trim() }),
    });
    const result = await readResponse(response);
    setSponsorshipApprovalNotes("");
    await loadSponsorships();
    await loadDashboardStats();
    if (activePage === "Reports" || activePage === "Financial Reports") await loadReports();
    setSponsorshipNotice(result.message || `Sponsorship ${decision === "approve" ? "approved" : "rejected"} successfully.`);
  } catch (error) {
    setSponsorshipError(error.message || `Unable to ${label} sponsorship.`);
  }
}

async function loadVendorAssignments() {
  try {
    setVendorAssignmentsLoading(true);
    setVendorAssignmentError("");

    const response = await apiFetch(`${API_URL}/vendor-assignments`);
    const data = await readResponse(response);

    if (!Array.isArray(data)) {
      throw new Error("Vendor Assignments API did not return a list.");
    }

    setVendorAssignments(data);
  } catch (error) {
    setVendorAssignmentError(
      error.message || "Unable to load vendor assignments."
    );
  } finally {
    setVendorAssignmentsLoading(false);
  }
}

function resetVendorAssignmentForm() {
  setVendorAssignmentEditing(null);
  setVendorAssignmentForm({
    event_id: "",
    vendor_id: "",
    agreed_cost: "",
    service_status: "assigned",
  });
  setVendorAssignmentError("");
}

function editVendorAssignment(item) {
  setVendorAssignmentEditing({
    event_id: item.event_id,
    vendor_id: item.vendor_id,
  });

  setVendorAssignmentForm({
    event_id: String(item.event_id),
    vendor_id: String(item.vendor_id),
    agreed_cost: String(item.agreed_cost ?? ""),
    service_status: item.service_status || "assigned",
  });

  setVendorAssignmentError("");
  setVendorAssignmentNotice("");
}

async function saveVendorAssignment(event) {
  event.preventDefault();

  if (vendorAssignmentSaving) return;

  try {
    setVendorAssignmentSaving(true);
    setVendorAssignmentError("");
    setVendorAssignmentNotice("");

    const editing = vendorAssignmentEditing !== null;

    const url = editing
      ? `${API_URL}/vendor-assignments/${vendorAssignmentEditing.event_id}/${vendorAssignmentEditing.vendor_id}`
      : `${API_URL}/vendor-assignments`;

    const response = await apiFetch(url, {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_id: Number(vendorAssignmentForm.event_id),
        vendor_id: Number(vendorAssignmentForm.vendor_id),
        agreed_cost: Number(vendorAssignmentForm.agreed_cost),
        service_status: vendorAssignmentForm.service_status,
      }),
    });

    await readResponse(response);

    resetVendorAssignmentForm();
    await loadVendorAssignments();

    setVendorAssignmentNotice(
      editing
        ? "Vendor assignment updated successfully."
        : "Vendor assigned to event successfully."
    );
  } catch (error) {
    setVendorAssignmentError(
      error.message || "Unable to save vendor assignment."
    );
  } finally {
    setVendorAssignmentSaving(false);
  }
}

async function deleteVendorAssignment(item) {
  if (
    !window.confirm(
      `Remove ${item.vendor_name} from ${item.event_name}?`
    )
  ) {
    return;
  }

  try {
    setVendorAssignmentError("");
    setVendorAssignmentNotice("");

    const response = await apiFetch(
      `${API_URL}/vendor-assignments/${item.event_id}/${item.vendor_id}`,
      { method: "DELETE" }
    );

    await readResponse(response);

    if (
      vendorAssignmentEditing?.event_id === item.event_id &&
      vendorAssignmentEditing?.vendor_id === item.vendor_id
    ) {
      resetVendorAssignmentForm();
    }

    await loadVendorAssignments();
    setVendorAssignmentNotice("Vendor assignment removed successfully.");
  } catch (error) {
    setVendorAssignmentError(
      error.message || "Unable to remove vendor assignment."
    );
  }
}

  async function loadAllocations() {
    try {
      setAllocationsLoading(true);
      setAllocationError("");
      const response = await apiFetch(`${API_URL}/resource-allocations`);
      const data = await readResponse(response);
      setAllocations(Array.isArray(data) ? data : []);
    } catch (error) {
      setAllocationError(error.message || "Unable to load resource allocations.");
    } finally {
      setAllocationsLoading(false);
    }
  }

  function resetAllocationForm() {
    setAllocationEditing(null);
    setAllocationForm({ event_id: "", resource_id: "", quantity_allocated: "1" });
    setAllocationError("");
  }

  async function saveAllocation(event) {
    event.preventDefault();
    if (allocationSaving) return;
    try {
      setAllocationSaving(true);
      setAllocationError("");
      setAllocationNotice("");
      const editing = allocationEditing !== null;
      const url = editing
        ? `${API_URL}/resource-allocations/${allocationEditing.event_id}/${allocationEditing.resource_id}`
        : `${API_URL}/resource-allocations`;
      const response = await apiFetch(url, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_id: Number(allocationForm.event_id),
          resource_id: Number(allocationForm.resource_id),
          quantity_allocated: Number(allocationForm.quantity_allocated),
        }),
      });
      await readResponse(response);
      resetAllocationForm();
      await loadAllocations();
      setAllocationNotice(editing ? "Resource allocation updated successfully." : "Resource allocated successfully.");
    } catch (error) {
      setAllocationError(error.message || "Unable to save resource allocation.");
    } finally {
      setAllocationSaving(false);
    }
  }

  function editAllocation(item) {
    setAllocationEditing({ event_id: item.event_id, resource_id: item.resource_id });
    setAllocationForm({
      event_id: String(item.event_id),
      resource_id: String(item.resource_id),
      quantity_allocated: String(item.quantity_allocated),
    });
    setAllocationError("");
    setAllocationNotice("");
  }

  async function deleteAllocation(item) {
    if (!window.confirm(`Remove ${item.resource_name} from ${item.event_name}?`)) return;
    try {
      setAllocationError("");
      setAllocationNotice("");
      const response = await apiFetch(`${API_URL}/resource-allocations/${item.event_id}/${item.resource_id}`, { method: "DELETE" });
      await readResponse(response);
      if (allocationEditing?.event_id === item.event_id && allocationEditing?.resource_id === item.resource_id) resetAllocationForm();
      await loadAllocations();
      setAllocationNotice("Resource allocation removed successfully.");
    } catch (error) {
      setAllocationError(error.message || "Unable to remove allocation.");
    }
  }

  async function loadDashboardStats() {
    try {
      const response = await apiFetch(`${API_URL}/dashboard/stats`);
      setDashboardStats(await readResponse(response));
    } catch (error) {
      console.error("Dashboard statistics:", error.message);
    }
  }

  async function loadBudgets() {
    try {
      setBudgetsLoading(true);
      setBudgetError("");
      const response = await apiFetch(`${API_URL}/budgets`);
      const data = await readResponse(response);
      if (!Array.isArray(data)) throw new Error("The budgets API did not return a list.");
      setBudgets(data);
    } catch (error) {
      setBudgetError(error.message || "Unable to load budgets.");
    } finally {
      setBudgetsLoading(false);
    }
  }

  function openBudgetEdit(item) {
    setBudgetEditing(item);
    setBudgetAmount(String(item.planned_budget ?? 0));
    setBudgetError("");
    setBudgetNotice("");
  }

  async function saveBudget(event) {
    event.preventDefault();
    if (!budgetEditing || budgetSaving) return;
    const planned = Number(budgetAmount);
    if (!Number.isFinite(planned) || planned < 0) {
      setBudgetError("Enter a valid non-negative planned budget.");
      return;
    }
    try {
      setBudgetSaving(true);
      setBudgetError("");
      const response = await apiFetch(`${API_URL}/budgets/${budgetEditing.event_id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planned_budget: planned,
          sponsorship_revenue: Number(budgetEditing.sponsorship_revenue || 0),
        }),
      });
      const result = await readResponse(response);
      setBudgetEditing(null);
      setBudgetNotice(result.message || "Budget updated successfully.");
      await loadBudgets();
    } catch (error) {
      setBudgetError(error.message || "Unable to update the budget.");
    } finally {
      setBudgetSaving(false);
    }
  }

  async function loadExpenses() {
    try {
      setExpensesLoading(true);
      setExpenseError("");
      const response = await apiFetch(`${API_URL}/expenses`);
      const data = await readResponse(response);
      if (!Array.isArray(data)) throw new Error("The expenses API did not return a list.");
      setExpenses(data);
    } catch (error) {
      setExpenseError(error.message || "Unable to load expenses.");
    } finally {
      setExpensesLoading(false);
    }
  }

  function openExpenseAdd() {
    setExpenseEditing(null);
    setExpenseForm({
      event_id: events[0]?.id ? String(events[0].id) : "",
      expense_category: "", amount: "",
      expense_date: new Date().toISOString().slice(0, 10), description: "",
    });
    setExpenseError("");
    setExpenseNotice("");
    setExpenseModalOpen(true);
  }

  function openExpenseEdit(item) {
    setExpenseEditing(item);
    setExpenseForm({
      event_id: String(item.event_id || ""),
      expense_category: item.expense_category || "",
      amount: String(item.amount ?? ""),
      expense_date: String(item.expense_date || "").slice(0, 10),
      description: item.description || "",
    });
    setExpenseError("");
    setExpenseNotice("");
    setExpenseModalOpen(true);
  }

  async function saveExpense(event) {
    event.preventDefault();
    if (expenseSaving) return;
    if (!expenseForm.event_id || !expenseForm.expense_category.trim() || !expenseForm.expense_date || Number(expenseForm.amount) <= 0) {
      setExpenseError("Select an event and enter a category, valid amount and date.");
      return;
    }
    try {
      setExpenseSaving(true);
      setExpenseError("");
      const response = await apiFetch(
        expenseEditing ? `${API_URL}/expenses/${expenseEditing.expense_id}` : `${API_URL}/expenses`,
        {
          method: expenseEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event_id: Number(expenseForm.event_id),
            expense_category: expenseForm.expense_category.trim(),
            amount: Number(expenseForm.amount),
            expense_date: expenseForm.expense_date,
            description: expenseForm.description.trim(),
          }),
        }
      );
      const result = await readResponse(response);
      setExpenseModalOpen(false);
      setExpenseNotice(result.message || (expenseEditing ? "Expense updated successfully." : "Expense added and sent for approval."));
      await loadExpenses();
    } catch (error) {
      setExpenseError(error.message || "Unable to save the expense.");
    } finally {
      setExpenseSaving(false);
    }
  }

  async function updateExpenseDecision(item, decision) {
    const action = decision === "approve" ? "approve" : "reject";
    if (decision === "reject" && !window.confirm(`Reject the expense of ₹${formatMoney(item.amount)} for ${item.event_name}?`)) return;
    try {
      setExpenseError("");
      setExpenseNotice("");
      const response = await apiFetch(`${API_URL}/expenses/${item.expense_id}/${action}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approval_notes: "" }),
      });
      const result = await readResponse(response);
      setExpenseNotice(result.message || (decision === "approve" ? "Expense approved successfully." : "Expense rejected successfully."));
      await Promise.all([loadExpenses(), loadBudgets()]);
    } catch (error) {
      setExpenseError(error.message || `Unable to ${action} expense.`);
    }
  }

  async function deleteExpense(item) {
    if (!window.confirm(`Delete this pending expense of ₹${formatMoney(item.amount)}?`)) return;
    try {
      setExpenseError("");
      const response = await apiFetch(`${API_URL}/expenses/${item.expense_id}`, { method: "DELETE" });
      const result = await readResponse(response);
      setExpenseNotice(result.message || "Expense deleted successfully.");
      await loadExpenses();
    } catch (error) {
      setExpenseError(error.message || "Unable to delete the expense.");
    }
  }

  async function loadResourceOptimization() {
    try {
      setOptimizationLoading(true); setOptimizationError("");
      const response = await apiFetch(`${API_URL}/analytics/resource-utilization`);
      setOptimizationData(await readResponse(response));
    } catch (error) { setOptimizationError(error.message || "Unable to load resource utilization."); }
    finally { setOptimizationLoading(false); }
  }

  async function loadOperationalForecast() {
    try {
      setForecastLoading(true); setForecastError("");
      const [forecastResponse, vendorResponse] = await Promise.all([
        apiFetch(`${API_URL}/analytics/forecast`),
        apiFetch(`${API_URL}/analytics/vendor-performance`),
      ]);
      setForecastData(await readResponse(forecastResponse));
      setVendorPerformance(await readResponse(vendorResponse));
      setVendorPerformanceError("");
    } catch (error) {
      setForecastError(error.message || "Unable to load operational forecast.");
      setVendorPerformanceError(error.message || "Unable to load vendor performance.");
    } finally { setForecastLoading(false); }
  }

  async function loadReports() {
    try {
      setReportsLoading(true);
      setApiError("");

      const [summaryResponse, eventsResponse] = await Promise.all([
        apiFetch(`${API_URL}/reports/summary`),
        apiFetch(`${API_URL}/reports/events`),
      ]);

      const [summary, rows] = await Promise.all([
        readResponse(summaryResponse),
        readResponse(eventsResponse),
      ]);

      if (!Array.isArray(rows)) {
        throw new Error("The event reports API did not return a list.");
      }

      setReportSummary(summary);
      setReportEvents(rows);
    } catch (error) {
      setApiError(error.message || "Unable to load reports.");
    } finally {
      setReportsLoading(false);
    }
  }

  function exportFinancialReportsCSV() {
    if (!filteredReportEvents.length) {
      alert("No financial report data available to export.");
      return;
    }
    const headers = ["Event Name", "Event Date", "Planned Budget", "Sponsorship Revenue", "Approved Expenses", "Available Budget", "Remaining Budget", "Budget Utilization (%)"];
    const rows = filteredReportEvents.map((event) => {
      const planned = Number(event.planned_budget || 0);
      const sponsorship = Number(event.sponsorship_revenue || 0);
      const expenses = Number(event.total_expenses || 0);
      const available = planned + sponsorship;
      const remaining = available - expenses;
      const utilization = available > 0 ? ((expenses / available) * 100).toFixed(1) : "0.0";
      return [event.event_name || "", event.start_date ? String(event.start_date).slice(0, 10) : "", planned, sponsorship, expenses, available, remaining, utilization];
    });
    const escapeCSV = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csvContent = [headers, ...rows].map((row) => row.map(escapeCSV).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "eventsphere-financial-reports.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  // Export event participation and attendance only; financial data is in Financial Reports.
  function exportReportsCSV() {
    if (!filteredReportEvents.length) {
      alert("No event participation data available to export.");
      return;
    }
    const headers = ["Event Name", "Event Date", "Registrations", "Checked In", "Not Checked In", "Check-in Rate (%)"];
    const rows = filteredReportEvents.map((event) => {
      const registrations = Number(event.total_registrations || 0);
      const checkedIn = Number(event.checked_in || 0);
      const pending = Math.max(0, registrations - checkedIn);
      const rate = registrations > 0 ? ((checkedIn / registrations) * 100).toFixed(1) : "0.0";
      return [event.event_name || "", event.start_date ? String(event.start_date).slice(0, 10) : "", registrations, checkedIn, pending, rate];
    });
    const escapeCSV = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csvContent = [headers, ...rows].map((row) => row.map(escapeCSV).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "eventsphere-event-attendance-reports.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

async function exportReportsPDF() {
  if (!filteredReportEvents.length) {
    alert("No report data available to export.");
    return;
  }

  // Open the PDF window before awaiting API requests.
  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    alert("Please allow pop-ups to export the PDF.");
    return;
  }

  printWindow.document.write(`
    <html>
      <body style="font-family: Arial; padding: 30px;">
        <h2>Preparing EventSphere Report...</h2>
        <p>Fetching the latest resource and vendor information.</p>
      </body>
    </html>
  `);

  try {
    // Fetch latest resource utilization and vendor performance.
    const [resourceResponse, vendorResponse] = await Promise.all([
      apiFetch(`${API_URL}/analytics/resource-utilization`),
      apiFetch(`${API_URL}/analytics/vendor-performance`)
    ]);

    const resourceReportData = await readResponse(resourceResponse);
    const vendorReportData = await readResponse(vendorResponse);

    const resources = Array.isArray(resourceReportData.resources)
      ? resourceReportData.resources
      : [];

    const venues = Array.isArray(resourceReportData.venues)
      ? resourceReportData.venues
      : [];

    const vendors = Array.isArray(vendorReportData)
      ? vendorReportData
      : [];

    // Escape text before inserting it into HTML.
    const safe = (value) =>
      String(value ?? "—").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[char]));

    const money = (value) =>
      "₹" + Number(value || 0).toLocaleString("en-IN");

    // Event performance calculations.
    const registrations = filteredReportEvents.reduce(
      (sum, e) => sum + Number(e.total_registrations || 0), 0
    );

    const checkedIn = filteredReportEvents.reduce(
      (sum, e) => sum + Number(e.checked_in || 0), 0
    );

    const notCheckedIn = Math.max(0, registrations - checkedIn);

    const attendanceRate = registrations
      ? ((checkedIn / registrations) * 100).toFixed(1)
      : "0.0";

    // Financial calculations.
    const planned = filteredReportEvents.reduce(
      (sum, e) => sum + Number(e.planned_budget || 0), 0
    );

    const sponsorship = filteredReportEvents.reduce(
      (sum, e) => sum + Number(e.sponsorship_revenue || 0), 0
    );

    const expenses = filteredReportEvents.reduce(
      (sum, e) => sum + Number(e.total_expenses || 0), 0
    );

    const available = planned + sponsorship;
    const remaining = available - expenses;

    // Event-wise report table.
    const eventRows = filteredReportEvents.map((e) => {
      const total = Number(e.total_registrations || 0);
      const present = Number(e.checked_in || 0);
      const pending = Math.max(0, total - present);

      const rate = total
        ? ((present / total) * 100).toFixed(1)
        : "0.0";

      const eventRemaining =
        Number(e.planned_budget || 0) +
        Number(e.sponsorship_revenue || 0) -
        Number(e.total_expenses || 0);

      return `
        <tr>
          <td>${safe(e.event_name)}</td>
          <td>${safe(e.start_date ? String(e.start_date).slice(0, 10) : "—")}</td>
          <td>${total}</td>
          <td>${present}</td>
          <td>${pending}</td>
          <td>${rate}%</td>
          <td>${money(e.planned_budget)}</td>
          <td>${money(e.sponsorship_revenue)}</td>
          <td>${money(e.total_expenses)}</td>
          <td>${money(eventRemaining)}</td>
        </tr>
      `;
    }).join("");

    // Resource utilization table.
    const resourceRows = resources.map((item) => {
      const allocated = Number(item.quantity_allocated || 0);
      const remainingStock = Number(item.quantity_remaining || 0);

      const recommendation = item.overbooked
        ? "Overbooked - reallocate"
        : allocated === 0
          ? "Unused - available"
          : remainingStock > 0
            ? "Available for allocation"
            : "Fully allocated";

      return `
        <tr>
          <td>${safe(item.resource_name)}</td>
          <td>${safe(item.resource_type)}</td>
          <td>${Number(item.quantity_available || 0)}</td>
          <td>${allocated}</td>
          <td>${remainingStock}</td>
          <td>${Number(item.utilization_percentage || 0).toFixed(1)}%</td>
          <td>${recommendation}</td>
        </tr>
      `;
    }).join("") || `
      <tr><td colspan="7">No resource records available.</td></tr>
    `;

    // Venue availability table.
    const venueRows = venues.map((item) => `
      <tr>
        <td>${safe(item.venue_name)}</td>
        <td>${Number(item.capacity || 0)}</td>
        <td>${Number(item.scheduled_events || 0)}</td>
        <td>${item.has_booking_conflict
          ? "Booking conflict"
          : "No conflict"}</td>
      </tr>
    `).join("") || `
      <tr><td colspan="4">No venue records available.</td></tr>
    `;

    // Vendor performance table.
    const vendorRows = vendors.map((item) => `
      <tr>
        <td>${safe(item.vendor_name)}</td>
        <td>${safe(item.service_type)}</td>
        <td>${Number(item.assignments || 0)}</td>
        <td>${Number(item.completed_services || 0)}</td>
        <td>${Number(item.cancelled_services || 0)}</td>
        <td>${money(item.total_agreed_cost)}</td>
      </tr>
    `).join("") || `
      <tr><td colspan="6">No vendor assignments available.</td></tr>
    `;

    // Resource summary.
    const resourceSummary = resourceReportData.summary || {};

    // Vendor summary.
    const totalAssignments = vendors.reduce(
      (sum, item) => sum + Number(item.assignments || 0), 0
    );

    const totalCompleted = vendors.reduce(
      (sum, item) => sum + Number(item.completed_services || 0), 0
    );

    const totalCancelled = vendors.reduce(
      (sum, item) => sum + Number(item.cancelled_services || 0), 0
    );

    const totalVendorCost = vendors.reduce(
      (sum, item) => sum + Number(item.total_agreed_cost || 0), 0
    );

    // Generate the complete PDF document.
    printWindow.document.open();

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>EventSphere - Complete Project Report</title>

        <style>
          body {
            font-family: Arial, sans-serif;
            color: #222;
            padding: 25px;
            line-height: 1.4;
          }

          h1 {
            color: #243b64;
            margin-bottom: 5px;
          }

          h2 {
            color: #243b64;
            border-bottom: 2px solid #243b64;
            padding-bottom: 6px;
            margin-top: 30px;
          }

          h3 {
            color: #344b70;
          }

          .subtitle {
            color: #666;
          }

          .summary {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
            margin: 18px 0;
          }

          .card {
            border: 1px solid #ccc;
            padding: 12px;
            border-radius: 6px;
          }

          .card strong {
            display: block;
            font-size: 18px;
            margin-top: 7px;
            color: #243b64;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 14px;
            font-size: 10px;
          }

          th, td {
            border: 1px solid #ccc;
            padding: 7px;
            text-align: left;
          }

          th {
            background: #eaf0f8;
            color: #243b64;
          }

          tr {
            page-break-inside: avoid;
          }

          .section {
            margin-top: 25px;
          }

          .footer {
            margin-top: 35px;
            color: #666;
            font-size: 11px;
            text-align: center;
          }

          @page {
            size: landscape;
            margin: 12mm;
          }

          @media print {
            body {
              padding: 5px;
            }
          }
        </style>
      </head>

      <body>

        <h1>EventSphere</h1>

        <h2>Complete Project Report</h2>

        <p class="subtitle">
          Smart Event Planning Platform with Resource Coordination System
        </p>

        <p>
          <strong>Report generated:</strong>
          ${new Date().toLocaleString("en-IN")}
        </p>

        <p>
          <strong>Events included:</strong>
          ${filteredReportEvents.length}
        </p>

        <!-- EVENT PERFORMANCE -->

        <div class="section">
          <h2>1. Event Performance Summary</h2>

          <div class="summary">
            <div class="card">
              Total Events
              <strong>${filteredReportEvents.length}</strong>
            </div>

            <div class="card">
              Registrations
              <strong>${registrations}</strong>
            </div>

            <div class="card">
              Checked In
              <strong>${checkedIn}</strong>
            </div>

            <div class="card">
              Not Checked In
              <strong>${notCheckedIn}</strong>
            </div>

            <div class="card">
              Attendance Rate
              <strong>${attendanceRate}%</strong>
            </div>
          </div>
        </div>

        <!-- FINANCIAL SUMMARY -->

        <div class="section">
          <h2>2. Financial Summary</h2>

          <div class="summary">
            <div class="card">
              Planned Budget
              <strong>${money(planned)}</strong>
            </div>

            <div class="card">
              Approved Sponsorship
              <strong>${money(sponsorship)}</strong>
            </div>

            <div class="card">
              Available Funds
              <strong>${money(available)}</strong>
            </div>

            <div class="card">
              Approved Expenses
              <strong>${money(expenses)}</strong>
            </div>

            <div class="card">
              Remaining Budget
              <strong>${money(remaining)}</strong>
            </div>
          </div>
        </div>

        <!-- EVENT DETAILS -->

        <div class="section">
          <h2>3. Event-wise Performance and Financial Details</h2>

          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Date</th>
                <th>Registrations</th>
                <th>Checked In</th>
                <th>Pending</th>
                <th>Attendance</th>
                <th>Planned Budget</th>
                <th>Sponsorship</th>
                <th>Expenses</th>
                <th>Remaining</th>
              </tr>
            </thead>

            <tbody>
              ${eventRows}
            </tbody>
          </table>
        </div>

        <!-- RESOURCE UTILIZATION -->

        <div class="section">
          <h2>4. Resource Utilization Summary</h2>

          <div class="summary">
            <div class="card">
              Total Resources
              <strong>${Number(resourceSummary.totalResources || 0)}</strong>
            </div>

            <div class="card">
              Unused Resources
              <strong>${Number(resourceSummary.unusedResources || 0)}</strong>
            </div>

            <div class="card">
              Overbooked Resources
              <strong>${Number(resourceSummary.overbookedResources || 0)}</strong>
            </div>

            <div class="card">
              Venue Booking Conflicts
              <strong>${Number(resourceSummary.venueBookingConflicts || 0)}</strong>
            </div>

            <div class="card">
              Average Utilization
              <strong>${Number(resourceSummary.averageUtilization || 0)}%</strong>
            </div>
          </div>

          <h3>Resource-wise Details</h3>

          <table>
            <thead>
              <tr>
                <th>Resource</th>
                <th>Category</th>
                <th>Available</th>
                <th>Allocated</th>
                <th>Remaining</th>
                <th>Utilization</th>
                <th>Recommendation</th>
              </tr>
            </thead>

            <tbody>
              ${resourceRows}
            </tbody>
          </table>
        </div>

        <!-- VENUE AVAILABILITY -->

        <div class="section">
          <h2>5. Venue Availability and Conflicts</h2>

          <table>
            <thead>
              <tr>
                <th>Venue</th>
                <th>Capacity</th>
                <th>Scheduled Events</th>
                <th>Availability Status</th>
              </tr>
            </thead>

            <tbody>
              ${venueRows}
            </tbody>
          </table>
        </div>

        <!-- VENDOR PERFORMANCE -->

        <div class="section">
          <h2>6. Vendor Performance Summary</h2>

          <div class="summary">
            <div class="card">
              Total Vendors
              <strong>${vendors.length}</strong>
            </div>

            <div class="card">
              Total Assignments
              <strong>${totalAssignments}</strong>
            </div>

            <div class="card">
              Completed Services
              <strong>${totalCompleted}</strong>
            </div>

            <div class="card">
              Cancelled Services
              <strong>${totalCancelled}</strong>
            </div>

            <div class="card">
              Total Agreed Cost
              <strong>${money(totalVendorCost)}</strong>
            </div>
          </div>

          <h3>Vendor-wise Details</h3>

          <table>
            <thead>
              <tr>
                <th>Vendor</th>
                <th>Service</th>
                <th>Assignments</th>
                <th>Completed</th>
                <th>Cancelled</th>
                <th>Agreed Cost</th>
              </tr>
            </thead>

            <tbody>
              ${vendorRows}
            </tbody>
          </table>
        </div>

        <div class="footer">
          Generated by EventSphere - Smart Event Planning Platform
        </div>

        <script>
          window.onload = function () {
            window.print();
          };
        </script>

      </body>
      </html>
    `);

    printWindow.document.close();

  } catch (error) {
    printWindow.close();
    alert(
      "Unable to generate the complete PDF report: " +
      (error.message || "Unknown error")
    );
  }
}
  async function loadRegistrations() {
    try {
      setRegistrationLoading(true);
      setRegistrationError("");
      const response = await apiFetch(`${API_URL}/registrations`);
      const data = await readResponse(response);
      setRegistrations(Array.isArray(data) ? data : []);
    } catch (error) {
      setRegistrationError(error.message || "Unable to load registrations.");
    } finally {
      setRegistrationLoading(false);
    }
  }

  async function saveRegistration(event) {
    event.preventDefault();
    if (registrationSaving) return;
    try {
      setRegistrationSaving(true);
      setRegistrationError("");
      setRegistrationNotice("");
      const response = await apiFetch(`${API_URL}/registrations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...registrationForm, event_id: Number(registrationForm.event_id) }),
      });
      const result = await readResponse(response);
      setRegistrationNotice(`Registration successful! Ticket code: ${result.registration.ticket_code}`);
      setRegistrationForm({ full_name: "", email: "", phone: "", event_id: "", attendee_category: "general" });
      await loadRegistrations();
      await loadModule("Attendees");
    } catch (error) {
      setRegistrationError(error.message || "Unable to register attendee.");
    } finally {
      setRegistrationSaving(false);
    }
  }

  async function handleQrImageUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    let imageScanner;
    setQrImageLoading(true);
    setScannerError("");
    setRegistrationError("");
    setScannedRegistration(null);

    try {
      imageScanner = new Html5Qrcode("eventsphere-qr-file-reader");
      const decodedText = await imageScanner.scanFile(file, false);
      const scannedCode = String(decodedText || "").trim();

      const registration = registrations.find(
        (item) => String(item.ticket_code || "").trim() === scannedCode
      );

      if (registration) {
        setScannedRegistration(registration);
        setScannerError("");
      } else {
        setScannerError("QR code was read, but no registration matches this ticket code.");
      }
    } catch {
      setScannerError("Could not read a QR code from this photo. Please choose a clear, uncropped PNG or JPG image.");
    } finally {
      if (imageScanner) {
        try { await imageScanner.clear(); } catch { /* Nothing to clear after file scanning. */ }
      }
      setQrImageLoading(false);
      event.target.value = "";
    }
  }

  async function updateRegistrationStatus(registration, action) {
    const actionLabel = action === "check-in" ? "check in this attendee" : "cancel this registration";
    if (!window.confirm(`Are you sure you want to ${actionLabel}?`)) return;
    try {
      setRegistrationError("");
      setRegistrationNotice("");
      const response = await apiFetch(`${API_URL}/registrations/${registration.registration_id}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const result = await readResponse(response);
      setRegistrationNotice(result.message || "Registration updated.");
      await loadRegistrations();
      if (activePage === "Reports" || activePage === "Financial Reports") await loadReports();
    } catch (error) {
      setRegistrationError(error.message || "Unable to update registration.");
    }
  }

  useEffect(() => {
    if (!authUser || !authToken) return undefined;

    let cancelled = false;
    async function loadInitialData() {
      // Yield once so the effect itself does not synchronously trigger state updates.
      await Promise.resolve();
      if (cancelled) return;
      Object.keys(configurations).forEach(loadModule);
      loadDashboardStats();
      loadAllocations();
      loadRegistrations();
    }

    loadInitialData();
    return () => { cancelled = true; };
    // These loaders are component-local actions; this effect intentionally runs only when the authenticated session changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser, authToken]);

  // Start the camera QR scanner only while it is open on the Registrations page.
  useEffect(() => {
    if (!scannerOpen || activePage !== "Registrations") return undefined;

    let scanner;
    let handled = false;
    let timer;

    timer = window.setTimeout(() => {
      const container = document.getElementById("eventsphere-qr-reader");
      if (!container) return;

      try {
        scanner = new Html5QrcodeScanner(
          "eventsphere-qr-reader",
          { fps: 10, qrbox: { width: 250, height: 250 } },
          false
        );

        scanner.render(
          (decodedText) => {
            if (handled) return;
            handled = true;

            const registration = registrations.find(
              (item) => String(item.ticket_code || "").trim() === String(decodedText || "").trim()
            );

            if (registration) {
              setScannedRegistration(registration);
              setScannerError("");
            } else {
              setScannedRegistration(null);
              setScannerError("No registration found for this ticket code.");
            }
            setScannerOpen(false);
          },
          () => {
            // The scanner emits frequent messages while searching; ignore them.
          }
        );
      } catch (error) {
        setScannerError(error.message || "Unable to start the QR scanner.");
      }
    }, 150);

    return () => {
      window.clearTimeout(timer);
      if (scanner) {
        scanner.clear().catch(() => {});
      }
    };
  }, [scannerOpen, activePage, registrations]);

  function navigateTo(label) {
    setActivePage(label);
    setNotice("");
    setApiError("");
    setSearch("");
    setPage(1);

    if (configurations[label]) loadModule(label);
    if (label === "Dashboard") {
      loadModule("Events");
      loadDashboardStats();
    }
    if (label === "Vendor Assignments") {
  loadVendorAssignments();
}
    if (label === "Sponsorships") loadSponsorships();
    if (label === "Budget Management") loadBudgets();
    if (label === "Expense Management") { loadExpenses(); if (!events.length) loadModule("Events"); }
    if (label === "Reports" || label === "Financial Reports") loadReports();
    if (label === "Resource Optimization") loadResourceOptimization();
    if (label === "Operational Forecasting") loadOperationalForecast();
    if (label === "Registrations") loadRegistrations();
  }

  function openAdd() {
    setEditingId(null);
    setForm(initialForm(activePage));
    setModal(true);
    setNotice("");
    setApiError("");
  }

  function openEdit(item) {
    const config = configurations[activePage];
    const values = {};

    config.fields.forEach((field) => {
      const sourceName =
        activePage === "Events"
          ? ({
              name: item.name,
              type: item.type,
              date: item.date,
              attendees: item.attendees,
              budget: item.budget,
              status: item.status,
              description: item.description,
              venue_id: item.venue_id,
              startTime: item.startTime,
              endTime: item.endTime,
            }[field.name] ?? item[field.name])
          : item[field.name];

      values[field.name] = sourceName == null ? "" : String(sourceName);
    });

    setEditingId(item[config.id] ?? item.id);
    setForm(values);
    setModal(true);
    setNotice("");
    setApiError("");
  }

  async function saveItem(event) {
    event.preventDefault();
    if (saving) return;

    const config = configurations[activePage];
    const payload = { ...form };

    config.fields.forEach((field) => {
      if (field.type === "number") {
        payload[field.name] =
          form[field.name] === "" ? 0 : Number(form[field.name]);
      }
    });

    if (activePage === "Events") {
      payload.name = String(form.name || "").trim();
      payload.type = form.type;
      payload.date = form.date;
      payload.attendees = Number(form.attendees || 0);
      payload.budget = Number(form.budget || 0);
    }

    try {
      setSaving(true);
      setNotice("");
      setApiError("");

      const isEditing = editingId !== null;
      const response = await apiFetch(
        isEditing
          ? `${API_URL}/${config.endpoint}/${editingId}`
          : `${API_URL}/${config.endpoint}`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      await readResponse(response);
      setModal(false);
      setEditingId(null);

      await loadModule(activePage);
      await loadDashboardStats();

      if (activePage === "Reports" || activePage === "Financial Reports") await loadReports();

      setNotice(
        `${config.title} ${isEditing ? "updated" : "added"} successfully!`
      );
    } catch (error) {
      setApiError(error.message || `Unable to save ${config.title.toLowerCase()}.`);
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(item) {
    const config = configurations[activePage];
    const id = item[config.id] ?? item.id;

    if (!window.confirm(`Are you sure you want to delete this ${config.title.toLowerCase()}?`)) {
      return;
    }

    try {
      setApiError("");
      setNotice("");

      const response = await apiFetch(`${API_URL}/${config.endpoint}/${id}`, {
        method: "DELETE",
      });

      await readResponse(response);
      await loadModule(activePage);
      await loadDashboardStats();

      setNotice(`${config.title} deleted successfully!`);
    } catch (error) {
      setApiError(error.message || `Unable to delete ${config.title.toLowerCase()}.`);
    }
  }

  const filteredEvents = useMemo(() => {
    const term = search.toLowerCase().trim();
    return events.filter((event) =>
      `${event.name} ${event.type} ${event.status}`
        .toLowerCase()
        .includes(term)
    );
  }, [events, search]);

  const filteredAttendees = useMemo(() => {
    const term = search.toLowerCase().trim();
    return attendees.filter((item) =>
      `${item.full_name || ""} ${item.email || ""} ${item.phone || ""}`
        .toLowerCase()
        .includes(term)
    );
  }, [attendees, search]);

  const filteredVendors = useMemo(() => {
    const term = search.toLowerCase().trim();
    return vendors.filter((item) =>
      `${item.vendor_name || ""} ${item.service_type || ""} ${item.contact_email || ""} ${item.contact_phone || ""}`
        .toLowerCase()
        .includes(term)
    );
  }, [vendors, search]);

 const activeItems =
  activePage === "Dashboard" || activePage === "Events"
    ? events
    : datasets[activePage] || [];

const filteredItems =
  activePage === "Dashboard" || activePage === "Events"
    ? filteredEvents
    : activePage === "Attendees"
      ? filteredAttendees
      : activePage === "Vendors"
        ? filteredVendors
        : activeItems.filter((item) =>
            JSON.stringify(item)
              .toLowerCase()
              .includes(search.toLowerCase())
          );
  const pageSize = 5;
  const pageCount = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const visibleItems = filteredItems.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const [now] = useState(() => new Date());
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  const upcomingCount = events.filter(
    (event) => event.date && event.date >= today
  ).length;

  const filteredReportEvents = reportEvents.filter((item) => {
    const date = String(item.start_date || "").slice(0, 10);
    const matchesEvent = reportEventFilter === "all" || String(item.event_id) === reportEventFilter;
    const matchesFrom = !reportFromDate || date >= reportFromDate;
    const matchesTo = !reportToDate || date <= reportToDate;
    return matchesEvent && matchesFrom && matchesTo;
  });

  const stats = [
    {
      label: "Total Events",
      value: dashboardStats?.totalEvents ?? events.length,
      icon: CalendarCheck,
      tone: "blue",
    },
    {
      label: "Upcoming Events",
      value: dashboardStats?.upcomingEvents ?? upcomingCount,
      icon: CalendarClock,
      tone: "green",
    },
    {
      label: "Available Venues",
      value: dashboardStats?.availableVenues ?? venues.length,
      icon: MapPin,
      tone: "purple",
    },
    {
      label: "Resources",
      value: dashboardStats?.totalResources ?? resources.length,
      icon: Boxes,
      tone: "orange",
    },
    {
      label: "Registered Attendees",
      value: dashboardStats?.totalRegisteredAttendees ?? registrations.filter((item) => String(item.registration_status || "active").toLowerCase() === "active").length,
      icon: Users,
      tone: "blue",
    },
    {
      label: "Completed Events",
      value: dashboardStats?.completedEvents ?? events.filter((item) => String(item.status || "").toLowerCase() === "completed").length,
      icon: CalendarCheck,
      tone: "green",
    },
    {
      label: "Planned Budget",
      value: `₹${formatMoney(dashboardStats?.totalPlannedBudget ?? 0)}`,
      icon: Wallet,
      tone: "purple",
    },
    {
      label: "Approved Expenses",
      value: `₹${formatMoney(dashboardStats?.totalApprovedExpenses ?? 0)}`,
      icon: Receipt,
      tone: "orange",
    },
  ];

  // Dashboard chart data is calculated from the same events and registrations
  // already loaded for the application; no sample or hard-coded values.
  const eventStatusItems = [
    { label: "Planned", color: "#64748b" },
    { label: "Active", color: "#2563eb" },
    { label: "Completed", color: "#10a76b" },
    { label: "Cancelled", color: "#ef4444" },
  ].map((item) => ({
    ...item,
    value: events.filter((event) => String(event.status || "planned").toLowerCase() === item.label.toLowerCase()).length,
  }));
  const eventStatusTotal = eventStatusItems.reduce((sum, item) => sum + item.value, 0);
  let eventStatusOffset = 0;
  const eventStatusGradient = eventStatusTotal
    ? `conic-gradient(${eventStatusItems.map((item) => {
        const start = eventStatusOffset;
        eventStatusOffset += (item.value / eventStatusTotal) * 100;
        return `${item.color} ${start}% ${eventStatusOffset}%`;
      }).join(", ")})`
    : "conic-gradient(#e8edf4 0% 100%)";

  const registrationBars = events
    .map((event) => ({
      name: event.name || "Untitled event",
      count: registrations.filter((registration) => Number(registration.event_id) === Number(event.id)).length,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 6);
  const registrationBarMax = Math.max(1, ...registrationBars.map((item) => item.count));
  const eventCategoryItems = Object.entries(
    events.reduce((counts, event) => {
      const category = String(event.type || "Other").trim() || "Other";
      counts[category] = (counts[category] || 0) + 1;
      return counts;
    }, {})
  ).map(([label, value]) => ({ label, value }))
   .sort((a, b) => b.value - a.value);
  const eventCategoryMax = Math.max(1, ...eventCategoryItems.map((item) => item.value));
  const dashboardBudget = Number(dashboardStats?.totalPlannedBudget || 0);
  const dashboardExpenses = Number(dashboardStats?.totalApprovedExpenses || 0);
  const dashboardBudgetUsage = dashboardBudget > 0
    ? Math.min(100, (dashboardExpenses / dashboardBudget) * 100)
    : 0;


  const trendDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    const key = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
    const count = registrations.filter((registration) => {
      const rawDate = registration.created_at || registration.registration_date || registration.registered_at;
      return rawDate && String(rawDate).slice(0, 10) === key;
    }).length;
    return { key, label: date.toLocaleDateString("en", { day: "numeric", month: "short" }), count };
  });
  const trendMax = Math.max(1, ...trendDays.map((item) => item.count));
  const trendPoints = trendDays.map((item, index) => ({
    x: 28 + index * 72,
    y: 112 - (item.count / trendMax) * 82,
    ...item,
  }));
  const trendPolyline = trendPoints.map((point) => `${point.x},${point.y}`).join(" ");

  function columnsFor(moduleName) {
    switch (moduleName) {
      case "Events":
        return [
          ["name", "Event Name"],
          ["type", "Type"],
          ["date", "Date"],
          ["attendees", "Expected Attendees"],
          ["budget", "Budget (₹)"],
          ["status", "Status"],
        ];
      case "Venues":
        return [
          ["venue_name", "Venue Name"],
          ["location", "Location"],
          ["capacity", "Capacity"],
          ["rental_cost", "Rental Cost (₹/day)"],
        ];
      case "Resources":
        return [
          ["resource_name", "Resource Name"],
          ["resource_type", "Category"],
          ["quantity_available", "Quantity Available"],
          ["unit_cost", "Unit Cost (₹)"],
        ];
      case "Attendees":
        return [
          ["full_name", "Full Name"],
          ["email", "Email"],
          ["phone", "Phone"],
        ];
      case "Vendors":
        return [
          ["vendor_name", "Vendor Name"],
          ["service_type", "Service Type"],
          ["contact_email", "Email"],
          ["contact_phone", "Phone"],
        ];
      default:
        return [];
    }
  }

  function displayCell(moduleName, field, item) {
    const value = item[field];

    if (moduleName === "Events" && field === "date") {
      return formatDate(value, applicationSettings.dateFormat);
    }

    if (
      ["budget", "rental_cost", "unit_cost"].includes(field)
    ) {
      return value === "" || value == null ? "—" : formatMoney(value);
    }

    if (value == null || value === "") return "—";
    return String(value);
  }

  const showEvents =
    activePage === "Dashboard" || activePage === "Events";

  if (authLoading) {
    return (
      <div className="login-screen">
        <h2>{applicationSettings.applicationName || "EventSphere"}</h2>
        <p>Verifying administrator session...</p>
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="login-screen">
        <form className="login-card" onSubmit={handleLogin}>
          <div className="brand-icon"><CalendarDays size={26} /></div>
          <h1>{applicationSettings.applicationName || "EventSphere"}</h1>
          <p>Administrator Login</p>
          {loginError && <div className="notice" role="alert">{loginError}</div>}
          <label>
            Email Address
            <input type="email" value={loginEmail}
              onChange={(event) => setLoginEmail(event.target.value)}
              placeholder="Enter administrator email" required />
          </label>
          <label>
            Password
            <input type={showPassword ? "text" : "password"}
              value={loginPassword}
              onChange={(event) => setLoginPassword(event.target.value)}
              placeholder="Enter your password" required />
          </label>
          <label className="login-show-password">
            <input type="checkbox" checked={showPassword}
              onChange={(event) => setShowPassword(event.target.checked)} />
            Show password
          </label>
          <button type="submit" className="primary-button" disabled={loginLoading}>
            {loginLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className={`app-shell ${applicationSettings.compactTables ? "compact-tables" : ""}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <CalendarDays size={22} />
          </div>
          <span>{applicationSettings.applicationName || "EventSphere"}</span>
        </div>

        <nav className="side-nav">
          {navigation.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={`nav-link ${activePage === label ? "selected" : ""}`}
              onClick={() => navigateTo(label)}
            >
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <button
          className={`nav-link settings-link ${activePage === "Settings" ? "selected" : ""}`}
          onClick={() => navigateTo("Settings")}
        >
          <Settings size={17} />
          <span>Settings</span>
        </button>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="search-box">
            <Search size={16} />
            <input
              aria-label={`Search ${activePage.toLowerCase()}`}
              placeholder={`Search ${activePage.toLowerCase()}...`}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
            {search && (
              <button
                className="clear-search"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="profile-area">
            <div style={{ position: "relative" }}>
              <button
                type="button"
                className="notification-button"
                aria-label={`Notifications${unreadNotificationCount ? `, ${unreadNotificationCount} unread` : ""}`}
                aria-expanded={notificationsOpen}
                onClick={() => {
                  const nextOpen = !notificationsOpen;
                  setNotificationsOpen(nextOpen);
                  if (nextOpen) loadNotifications(true);
                }}
              >
                <Bell size={18} />
                {unreadNotificationCount > 0 && <span className="notification-dot" />}
              </button>
              {notificationsOpen && (
                <div style={{ position: "absolute", right: 0, top: "calc(100% + 12px)", width: 360, maxWidth: "min(90vw, 360px)", maxHeight: 430, overflowY: "auto", background: "var(--card, #fff)", color: "var(--text, #1f2937)", border: "1px solid var(--border, #e5e7eb)", borderRadius: 12, boxShadow: "0 12px 35px rgba(0,0,0,.16)", zIndex: 1000 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", borderBottom: "1px solid var(--border, #e5e7eb)" }}>
                    <strong>Notifications {unreadNotificationCount > 0 ? `(${unreadNotificationCount})` : ""}</strong>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      {unreadNotificationCount > 0 && <button type="button" onClick={markAllNotificationsRead} style={{ border: 0, background: "transparent", color: "#2563eb", cursor: "pointer", fontSize: 12 }}>Mark all read</button>}
                      <button type="button" aria-label="Close notifications" onClick={() => setNotificationsOpen(false)} style={{ border: 0, background: "transparent", cursor: "pointer", padding: 2 }}><X size={16} /></button>
                    </div>
                  </div>
                  {notificationsLoading ? <p style={{ padding: 16, margin: 0 }}>Loading notifications...</p> : visibleNotifications.length === 0 ? <p style={{ padding: 18, margin: 0, color: "#6b7280", textAlign: "center" }}>You're all caught up.</p> : visibleNotifications.map((item) => (
                    <button key={item.notification_id} type="button" onClick={() => !item.read_at && markNotificationRead(item.notification_id)} style={{ display: "block", width: "100%", textAlign: "left", padding: "13px 16px", border: 0, borderBottom: "1px solid var(--border, #e5e7eb)", background: item.read_at ? "transparent" : "rgba(37,99,235,.07)", cursor: "pointer", color: "inherit" }}>
                      <span style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}><strong style={{ fontSize: 13 }}>{item.title}</strong>{!item.read_at && <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#2563eb", flex: "0 0 auto", marginTop: 5 }} />}</span>
                      <span style={{ display: "block", fontSize: 12, lineHeight: 1.45, color: "#6b7280", marginTop: 5 }}>{item.message}</span>
                      <span style={{ display: "block", fontSize: 11, color: "#9ca3af", marginTop: 7 }}>{item.event_name ? `${item.event_name} · ` : ""}{item.created_at ? new Date(item.created_at).toLocaleString() : ""}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="avatar">
              {(authUser.name || "A").charAt(0).toUpperCase()}
            </div>
            <span className="admin-label">{authUser.name || "Admin"}</span>
            <button type="button" className="secondary-button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <div className="content">
          <div className="page-heading">
            <div>
              <h1>
                {activePage === "Dashboard" ? "Event Management" : activePage}
              </h1>
              <p>
                {activePage === "Dashboard"
                  ? "Create, view and manage your events efficiently."
                  : `Manage your ${activePage.toLowerCase()} efficiently.`}
              </p>
            </div>
          </div>

          {notice && (
            <div className="notice" role="status">
              <span>{notice}</span>
              <button onClick={() => setNotice("")} aria-label="Dismiss">
                <X size={15} />
              </button>
            </div>
          )}

          {apiError && (
            <div className="notice" role="alert">
              <span>{apiError}</span>
              <button
                onClick={() => {
                  if (configurations[activePage]) loadModule(activePage);
                  else if (activePage === "Reports" || activePage === "Financial Reports") loadReports();
                  else loadDashboardStats();
                }}
              >
                Retry
              </button>
            </div>
          )}

          {activePage === "Dashboard" && (
            <section className="stats-grid">
              {stats.map(({ label, value, icon: Icon, tone }) => (
                <div className={`stat-card ${tone}`} key={label}>
                  <div className="stat-icon">
                    <Icon size={22} />
                  </div>
                  <div>
                    <p>{label}</p>
                    <strong>{value}</strong>
                  </div>
                </div>
              ))}
            </section>
          )}

          {activePage === "Dashboard" && (
            <section className="dashboard-charts" aria-label="Event analytics">
              <div className="dashboard-chart-card status-chart-card">
                <div className="dashboard-chart-heading">
                  <div><h2>Event Status</h2><p>Overview of your event progress</p></div>
                  <span className="chart-period-label">All events</span>
                </div>
                <div className="status-chart-content">
                  <div className="status-donut" style={{ background: eventStatusGradient }}>
                    <div className="status-donut-hole"><strong>{events.length}</strong><span>Total events</span></div>
                  </div>
                  <div className="status-chart-legend">
                    {eventStatusItems.map((item) => (
                      <div className="status-legend-item" key={item.label}>
                        <span className="status-legend-dot" style={{ background: item.color }} />
                        <span>{item.label}</span><strong>{item.value}</strong>
                      </div>
                    ))}
                    {!events.length && <p className="chart-empty-note">Add events to see the status breakdown.</p>}
                  </div>
                </div>
              </div>

              <div className="dashboard-chart-card registrations-chart-card">
                <div className="dashboard-chart-heading">
                  <div><h2>Registrations by Event</h2><p>Events with the most registrations</p></div>
                  <span className="chart-period-label">Top 6</span>
                </div>
                {registrationBars.length ? (
                  <div className="registration-bars">
                    {registrationBars.map((item) => (
                      <div className="registration-bar-row" key={item.name}>
                        <span className="registration-bar-name" title={item.name}>{item.name}</span>
                        <div className="registration-bar-track"><div className="registration-bar-fill" style={{ width: `${(item.count / registrationBarMax) * 100}%` }} /></div>
                        <strong>{item.count}</strong>
                      </div>
                    ))}
                  </div>
                ) : <p className="chart-empty-note">Add events and registrations to see this chart.</p>}
              </div>

              <div className="dashboard-chart-card trend-chart-card">
                <div className="dashboard-chart-heading">
                  <div><h2>Registration Trends</h2><p>Daily registrations over the last 7 days</p></div>
                  <span className="chart-period-label">Last 7 days</span>
                </div>
                {trendDays.some((item) => item.count > 0) ? (
                  <div className="trend-chart-wrap">
                    <svg className="trend-chart-svg" viewBox="0 0 488 142" role="img" aria-label="Daily registrations over the last seven days">
                      {[30, 71, 112].map((y) => <line key={y} x1="28" y1={y} x2="460" y2={y} className="trend-grid-line" />)}
                      <polyline points={trendPolyline} className="trend-chart-line" />
                      {trendPoints.map((point) => <circle key={point.key} cx={point.x} cy={point.y} r="4" className="trend-chart-point"><title>{point.label}: {point.count} registrations</title></circle>)}
                    </svg>
                    <div className="trend-chart-labels">{trendDays.map((item) => <span key={item.key}>{item.label}</span>)}</div>
                  </div>
                ) : <p className="chart-empty-note">No registrations with dates found in the last 7 days.</p>}
              </div>

              <div className="dashboard-chart-card">
                <div className="dashboard-chart-heading">
                  <div><h2>Event Category Distribution</h2><p>Events grouped by category</p></div>
                  <span className="chart-period-label">All events</span>
                </div>
                {eventCategoryItems.length ? (
                  <div className="registration-bars">
                    {eventCategoryItems.map((item) => (
                      <div className="registration-bar-row" key={item.label}>
                        <span className="registration-bar-name" title={item.label}>{item.label}</span>
                        <div className="registration-bar-track">
                          <div className="registration-bar-fill" style={{ width: `${(item.value / eventCategoryMax) * 100}%` }} />
                        </div>
                        <strong>{item.value}</strong>
                      </div>
                    ))}
                  </div>
                ) : <p className="chart-empty-note">Create events to see category distribution.</p>}
              </div>

              <div className="dashboard-chart-card">
                <div className="dashboard-chart-heading">
                  <div><h2>Budget Utilization</h2><p>Approved expenses compared with planned budgets</p></div>
                  <span className="chart-period-label">{dashboardBudgetUsage.toFixed(1)}% used</span>
                </div>
                <div className="financial-chart-list">
                  <div className="financial-chart-row">
                    <div className="financial-chart-label">
                      <strong>Planned budget</strong>
                      <span>₹{formatMoney(dashboardBudget)}</span>
                    </div>
                    <div className="financial-chart-track">
                      <div className="financial-chart-funds" style={{ width: "100%" }} />
                    </div>
                  </div>
                  <div className="financial-chart-row">
                    <div className="financial-chart-label">
                      <strong>Approved expenses</strong>
                      <span>₹{formatMoney(dashboardExpenses)}</span>
                    </div>
                    <div className="financial-chart-track financial-chart-expense-track">
                      <div className="financial-chart-expenses" style={{ width: `${dashboardBudgetUsage}%` }} />
                    </div>
                  </div>
                </div>
                <p className="chart-empty-note">
                  Remaining planned budget: ₹{formatMoney(dashboardBudget - dashboardExpenses)}
                </p>
              </div>
            </section>
          )}

          {showEvents && (
            <section className="events-panel">
              <div className="panel-heading">
                <h2>{activePage === "Dashboard" ? "All Events" : "Events Management"}</h2>
                <button
                  className="primary-button"
                  onClick={() => {
  setActivePage("Events");
  setSearch("");
  setPage(1);
  setEditingId(null);
  setForm(initialForm("Events"));
  setModal(true);
  setNotice("");
  setApiError("");
}}
                >
                  <Plus size={16} />
                  Add Event
                </button>
              </div>

              {loading && <p className="empty-state">Loading events from PostgreSQL...</p>}

              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      {columnsFor("Events").map(([field, label]) => (
                        <th key={field}>{label}</th>
                      ))}
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!loading &&
                      visibleItems.map((item, index) => (
                        <tr key={item.event_id ?? item.id}>
                          <td>{(page - 1) * pageSize + index + 1}</td>
                          {columnsFor("Events").map(([field]) => (
                            <td key={field}>
                              {field === "name" ? (
                                <span className="event-name">{displayCell("Events", field, item)}</span>
                              ) : field === "status" ? (
                                <span className={`status-badge ${String(item.status || "planned").toLowerCase()}`}>
                                  {displayCell("Events", field, item)}
                                </span>
                              ) : (
                                displayCell("Events", field, item)
                              )}
                            </td>
                          ))}
                          <td>
                            <div className="action-buttons">
                              <button className="edit-button" onClick={() => openEdit(item)} aria-label="Edit event">
                                <Pencil size={14} />
                              </button>
                              <button className="delete-button" onClick={() => deleteItem(item)} aria-label="Delete event">
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    {!loading && visibleItems.length === 0 && (
                      <tr>
                        <td colSpan={columnsFor("Events").length + 2} className="empty-state">
                          No events found. Add an event or try another search.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="table-footer">
                <span>
                  Showing {filteredItems.length ? (page - 1) * pageSize + 1 : 0} to{" "}
                  {Math.min(page * pageSize, filteredItems.length)} of {filteredItems.length} events
                </span>
                <div className="pagination">
                  <button onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page === 1}>
                    <ChevronLeft size={16} />
                  </button>
                  <span>{page} / {pageCount}</span>
                  <button onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={page >= pageCount}>
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </section>
          )}

          {configurations[activePage] && activePage !== "Events" && (
            <section className="events-panel">
              <div className="panel-heading">
                <div>
                  <h2>{activePage} Management</h2>
                  <p>Manage and view your {activePage.toLowerCase()}.</p>
                </div>
                <button className="primary-button" onClick={openAdd}>
                  <Plus size={16} />
                  Add {configurations[activePage].title}
                </button>
              </div>

              {loading && <p className="empty-state">Loading {activePage.toLowerCase()}...</p>}

              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      {columnsFor(activePage).map(([field, label]) => (
                        <th key={field}>{label}</th>
                      ))}
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!loading &&
                      visibleItems.map((item, index) => (
                        <tr key={item[configurations[activePage].id] ?? index}>
                          <td>{(page - 1) * pageSize + index + 1}</td>
                          {columnsFor(activePage).map(([field]) => (
                            <td key={field}>
                              {field === columnsFor(activePage)[0][0] ? (
                                <span className="event-name">{displayCell(activePage, field, item)}</span>
                              ) : (
                                displayCell(activePage, field, item)
                              )}
                            </td>
                          ))}
                          <td>
                            <div className="action-buttons">
                              <button className="edit-button" onClick={() => openEdit(item)} aria-label={`Edit ${configurations[activePage].title}`}>
                                <Pencil size={14} />
                              </button>
                              <button className="delete-button" onClick={() => deleteItem(item)} aria-label={`Delete ${configurations[activePage].title}`}>
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    {!loading && visibleItems.length === 0 && (
                      <tr>
                        <td colSpan={columnsFor(activePage).length + 2} className="empty-state">
                          No records found. Click Add to create one.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="table-footer">
                <span>Showing {filteredItems.length} of {activeItems.length} records</span>
                <div className="pagination">
                  <button onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page === 1}>
                    <ChevronLeft size={16} />
                  </button>
                  <span>{page} / {pageCount}</span>
                  <button onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={page >= pageCount}>
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </section>
          )}

          {activePage === "Resources" && (
            <section className="events-panel" style={{ marginTop: 24 }}>
              <div className="panel-heading">
                <div>
                  <h2>Resource Allocation</h2>
                  <p>Assign resources to events and keep total allocations within available stock.</p>
                </div>
                <button className="secondary-button" type="button" onClick={loadAllocations}>
                  <RefreshCw size={15} /> Refresh allocations
                </button>
              </div>

              {allocationNotice && <div className="notice" role="status"><span>{allocationNotice}</span><button onClick={() => setAllocationNotice("")} aria-label="Dismiss"> <X size={15} /> </button></div>}
              {allocationError && <div className="notice" role="alert"><span>{allocationError}</span><button onClick={() => setAllocationError("")} aria-label="Dismiss"><X size={15} /></button></div>}

              <form onSubmit={saveAllocation} className="form-grid" style={{ padding: "16px 0", alignItems: "end" }}>
                <label>
                  Event *
                  <select required value={allocationForm.event_id} disabled={allocationEditing !== null} onChange={(event) => setAllocationForm({ ...allocationForm, event_id: event.target.value })}>
                    <option value="">Select event</option>
                    {events.map((item) => <option key={item.event_id ?? item.id} value={item.event_id ?? item.id}>{item.name || item.event_name}</option>)}
                  </select>
                </label>
                <label>
                  Resource *
                  <select required value={allocationForm.resource_id} disabled={allocationEditing !== null} onChange={(event) => setAllocationForm({ ...allocationForm, resource_id: event.target.value })}>
                    <option value="">Select resource</option>
                    {resources.map((item) => <option key={item.resource_id} value={item.resource_id}>{item.resource_name} — available: {item.quantity_available}</option>)}
                  </select>
                </label>
                <label>
                  Quantity to allocate *
                  <input type="number" min="1" step="1" required value={allocationForm.quantity_allocated} onChange={(event) => setAllocationForm({ ...allocationForm, quantity_allocated: event.target.value })} />
                </label>
                <div className="modal-actions" style={{ padding: 0, justifyContent: "flex-start" }}>
                  <button className="primary-button" type="submit" disabled={allocationSaving}>{allocationSaving ? "Saving..." : allocationEditing ? "Update Allocation" : "Assign Resource"}</button>
                  {allocationEditing && <button className="secondary-button" type="button" onClick={resetAllocationForm} disabled={allocationSaving}>Cancel Edit</button>}
                </div>
              </form>

              <div className="table-scroll">
                <table>
                  <thead><tr><th>#</th><th>Event</th><th>Resource</th><th>Category</th><th>Quantity Allocated</th><th>Unit Cost (₹)</th><th>Actions</th></tr></thead>
                  <tbody>
                    {!allocationsLoading && allocations.map((item, index) => (
                      <tr key={`${item.event_id}-${item.resource_id}`}>
                        <td>{index + 1}</td><td><span className="event-name">{item.event_name}</span></td><td>{item.resource_name}</td><td>{item.resource_type}</td><td>{item.quantity_allocated}</td><td>{formatMoney(item.unit_cost)}</td>
                        <td><div className="action-buttons"><button type="button" className="edit-button" aria-label="Edit allocation" onClick={() => editAllocation(item)}><Pencil size={14} /></button><button type="button" className="delete-button" aria-label="Remove allocation" onClick={() => deleteAllocation(item)}><Trash2 size={14} /></button></div></td>
                      </tr>
                    ))}
                    {allocationsLoading && <tr><td colSpan="7" className="empty-state">Loading allocations...</td></tr>}
                    {!allocationsLoading && allocations.length === 0 && <tr><td colSpan="7" className="empty-state">No resources assigned yet. Use the form above to assign a resource to an event.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="table-footer"><span>Showing {allocations.length} allocation{allocations.length === 1 ? "" : "s"}</span></div>
            </section>
          )}

          {activePage === "Registrations" && (
            <section className="events-panel">
              <div className="panel-heading">
                <div>
                  <h2>Attendee Registration</h2>
                  <p>Register an attendee for an event and generate a unique ticket code.</p>
                </div>
                <button className="secondary-button" type="button" onClick={loadRegistrations} disabled={registrationLoading}>
                  <RefreshCw size={15} /> Refresh
                </button>
              </div>

              <div style={{ margin: "16px 0" }}>
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => {
                    setScannerError("");
                    setScannedRegistration(null);
                    setScannerOpen((open) => !open);
                  }}
                >
                  {scannerOpen ? "Close QR Scanner" : "Scan Ticket QR"}
                </button>

                <div style={{ marginTop: 16, marginBottom: 16 }}>
                  <label htmlFor="eventsphere-qr-image-upload" style={{ display: "block", fontWeight: 600, marginBottom: 8 }}>
                    Or upload a QR code photo
                  </label>
                  <input
                    id="eventsphere-qr-image-upload"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/*"
                    onChange={handleQrImageUpload}
                    disabled={qrImageLoading}
                  />
                  {qrImageLoading && <p role="status">Reading QR code from photo...</p>}
                  <div id="eventsphere-qr-file-reader" style={{ display: "none" }} />
                </div>

                {scannerOpen && (
                  <div style={{ maxWidth: 500, marginTop: 16 }}>
                    <p>Allow camera access and position the attendee's ticket QR code inside the scanning box.</p>
                    <div id="eventsphere-qr-reader" />
                  </div>
                )}

                {scannerError && (
                  <div className="notice" role="alert" style={{ marginTop: 12 }}>
                    <span>{scannerError}</span>
                    <button type="button" onClick={() => setScannerError("")} aria-label="Dismiss scanner error"><X size={15} /></button>
                  </div>
                )}

                {scannedRegistration && (
                  <div className="notice" role="status" style={{ marginTop: 12 }}>
                    <div>
                      <strong>Ticket found!</strong>
                      <p>Attendee: {scannedRegistration.full_name}</p>
                      <p>Event: {scannedRegistration.event_name}</p>
                      <p>Status: {scannedRegistration.registration_status}</p>
                      <p>Attendance: {scannedRegistration.checked_in ? "Already checked in" : "Not checked in"}</p>
                      {scannedRegistration.registration_status === "active" && !scannedRegistration.checked_in && (
                        <button
                          type="button"
                          className="primary-button"
                          onClick={() => updateRegistrationStatus(scannedRegistration, "check-in")}
                        >
                          Confirm Check-In
                        </button>
                      )}
                    </div>
                    <button type="button" className="secondary-button" onClick={() => setScannedRegistration(null)}>Clear Result</button>
                  </div>
                )}
              </div>

              {registrationNotice && <div className="notice" role="status"><span>{registrationNotice}</span><button type="button" onClick={() => setRegistrationNotice("")} aria-label="Dismiss"><X size={15} /></button></div>}
              {registrationError && <div className="notice" role="alert"><span>{registrationError}</span><button type="button" onClick={() => setRegistrationError("")} aria-label="Dismiss"><X size={15} /></button></div>}

              <form onSubmit={saveRegistration} className="form-grid" style={{ padding: "16px 0", alignItems: "end" }}>
                <label>Full name *<input required maxLength="120" value={registrationForm.full_name} onChange={(event) => setRegistrationForm({ ...registrationForm, full_name: event.target.value })} /></label>
                <label>Email *<input required type="email" value={registrationForm.email} onChange={(event) => setRegistrationForm({ ...registrationForm, email: event.target.value })} /></label>
                <label>Phone *<input required type="tel" value={registrationForm.phone} onChange={(event) => setRegistrationForm({ ...registrationForm, phone: event.target.value })} /></label>
                <label>Event *<select required value={registrationForm.event_id} onChange={(event) => setRegistrationForm({ ...registrationForm, event_id: event.target.value })}><option value="">Select event</option>{events.map((item) => <option key={item.event_id ?? item.id} value={item.event_id ?? item.id}>{item.name || item.event_name}</option>)}</select></label>
                <label>Attendee category *<select required value={registrationForm.attendee_category} onChange={(event) => setRegistrationForm({ ...registrationForm, attendee_category: event.target.value })}><option value="general">General</option><option value="vip">VIP</option><option value="guest">Guest</option><option value="speaker">Speaker</option><option value="sponsor">Sponsor</option><option value="volunteer">Volunteer</option></select></label>
                <div className="modal-actions" style={{ padding: 0, justifyContent: "flex-start" }}><button className="primary-button" type="submit" disabled={registrationSaving || events.length === 0}>{registrationSaving ? "Registering..." : "Register Attendee"}</button></div>
              </form>

              <div className="stats-grid" style={{ margin: "12px 0 20px" }}>
                <div className="stat-card blue"><div><p>Active Registrations</p><strong>{registrations.filter((item) => item.registration_status === "active").length}</strong></div></div>
                <div className="stat-card green"><div><p>Present</p><strong>{registrations.filter((item) => item.registration_status === "active" && item.checked_in).length}</strong></div></div>
                <div className="stat-card orange"><div><p>Absent</p><strong>{registrations.filter((item) => item.registration_status === "active" && !item.checked_in).length}</strong></div></div>
                <div className="stat-card purple"><div><p>Cancelled</p><strong>{registrations.filter((item) => item.registration_status === "cancelled").length}</strong></div></div>
              </div>

              <div className="table-scroll">
                <table>
                  <thead><tr><th>#</th><th>Attendee</th><th>Email</th><th>Event</th><th>Category</th><th>Ticket Code / QR</th><th>Status</th><th>Attendance</th><th>Actions</th></tr></thead>
                  <tbody>
                    {!registrationLoading && registrations.map((item, index) => (
                      <tr key={item.registration_id}>
                        <td>{index + 1}</td><td><span className="event-name">{item.full_name}</span></td><td>{item.email}</td><td>{item.event_name}</td><td>{item.attendee_category}</td>
                        <td><span title={item.ticket_code}>{String(item.ticket_code || "—").slice(0, 12)}{item.ticket_code?.length > 12 ? "…" : ""}</span>{item.ticket_code && <div style={{ marginTop: 6 }}><QRCodeSVG value={item.ticket_code} size={72} level="M" includeMargin /><div><button type="button" className="secondary-button" onClick={() => setSelectedTicket(item)}>Print ticket</button></div></div>}</td>
                        <td><span className={`status-badge ${item.registration_status}`}>{item.registration_status}</span></td><td>{item.checked_in ? "Checked in" : "Not checked in"}</td>
                        <td><div className="action-buttons">{item.registration_status === "active" && !item.checked_in && <button type="button" className="primary-button" onClick={() => updateRegistrationStatus(item, "check-in")}>Check in</button>}{item.registration_status === "active" && <button type="button" className="delete-button" onClick={() => updateRegistrationStatus(item, "cancel")} aria-label="Cancel registration"><X size={14} /> Cancel</button>}</div></td>
                      </tr>
                    ))}
                    {registrationLoading && <tr><td colSpan="9" className="empty-state">Loading registrations...</td></tr>}
                    {!registrationLoading && registrations.length === 0 && <tr><td colSpan="9" className="empty-state">No registrations yet. Use the form above to register the first attendee.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="table-footer"><span>{registrations.length} registration{registrations.length === 1 ? "" : "s"} total</span></div>
            </section>
          )}
          
          
          {activePage === "Sponsorships" && (
            <section className="events-panel">
              <div className="panel-heading">
                <div>
                  <h2>Sponsorship Management</h2>
                  <p>Record sponsor contributions and manage the approval workflow. Approved amounts are added to the event budget.</p>
                </div>
                <button className="secondary-button" type="button" onClick={loadSponsorships} disabled={sponsorshipsLoading}>
                  <RefreshCw size={15} /> Refresh
                </button>
              </div>

              {sponsorshipNotice && <div className="notice" role="status"><span>{sponsorshipNotice}</span><button type="button" onClick={() => setSponsorshipNotice("")} aria-label="Dismiss"><X size={15} /></button></div>}
              {sponsorshipError && <div className="notice" role="alert"><span>{sponsorshipError}</span><button type="button" onClick={() => setSponsorshipError("")} aria-label="Dismiss"><X size={15} /></button></div>}

              <div className="stats-grid" style={{ margin: "16px 0" }}>
                <div className="stat-card blue"><div><p>Total Sponsorships</p><strong>{sponsorships.length}</strong></div></div>
                <div className="stat-card orange"><div><p>Pending Approval</p><strong>{sponsorships.filter((item) => item.approval_status === "pending").length}</strong></div></div>
                <div className="stat-card green"><div><p>Approved Amount</p><strong>₹{formatMoney(sponsorships.filter((item) => item.approval_status === "approved").reduce((sum, item) => sum + Number(item.sponsorship_amount || 0), 0))}</strong></div></div>
                <div className="stat-card purple"><div><p>Rejected</p><strong>{sponsorships.filter((item) => item.approval_status === "rejected").length}</strong></div></div>
              </div>

              <h3 style={{ marginTop: 20 }}>{sponsorshipEditing ? "Edit Sponsorship" : "Add Sponsorship"}</h3>
              <form onSubmit={saveSponsorship} className="form-grid" style={{ padding: "16px 0", alignItems: "end" }}>
                <label>Event *<select required value={sponsorshipForm.event_id} onChange={(event) => setSponsorshipForm({ ...sponsorshipForm, event_id: event.target.value })}><option value="">Select event</option>{events.map((item) => <option key={item.event_id ?? item.id} value={item.event_id ?? item.id}>{item.name || item.event_name}</option>)}</select></label>
                <label>Sponsor Name *<input required maxLength="150" value={sponsorshipForm.sponsor_name} onChange={(event) => setSponsorshipForm({ ...sponsorshipForm, sponsor_name: event.target.value })} /></label>
                <label>Contact Person<input maxLength="100" value={sponsorshipForm.contact_person} onChange={(event) => setSponsorshipForm({ ...sponsorshipForm, contact_person: event.target.value })} /></label>
                <label>Email<input type="email" maxLength="150" value={sponsorshipForm.email} onChange={(event) => setSponsorshipForm({ ...sponsorshipForm, email: event.target.value })} /></label>
                <label>Phone<input type="tel" maxLength="20" value={sponsorshipForm.phone} onChange={(event) => setSponsorshipForm({ ...sponsorshipForm, phone: event.target.value })} /></label>
                <label>Sponsorship Amount (₹) *<input type="number" min="0.01" step="0.01" required value={sponsorshipForm.sponsorship_amount} onChange={(event) => setSponsorshipForm({ ...sponsorshipForm, sponsorship_amount: event.target.value })} /></label>
                <label>Sponsorship Date<input type="date" value={sponsorshipForm.sponsorship_date} onChange={(event) => setSponsorshipForm({ ...sponsorshipForm, sponsorship_date: event.target.value })} /></label>
                <label>Sponsorship Type<input maxLength="50" placeholder="e.g. Gold, Silver, Cash" value={sponsorshipForm.sponsorship_type} onChange={(event) => setSponsorshipForm({ ...sponsorshipForm, sponsorship_type: event.target.value })} /></label>
                <div className="modal-actions" style={{ padding: 0, justifyContent: "flex-start" }}>
                  <button className="primary-button" type="submit" disabled={sponsorshipSaving || events.length === 0}>{sponsorshipSaving ? "Saving..." : sponsorshipEditing ? "Update Sponsorship" : "Add Sponsorship"}</button>
                  {sponsorshipEditing !== null && <button className="secondary-button" type="button" onClick={resetSponsorshipForm} disabled={sponsorshipSaving}>Cancel Edit</button>}
                </div>
              </form>

              <div style={{ margin: "14px 0 18px" }}>
                <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>Approval / Rejection Notes (optional)</label>
                <textarea rows="2" value={sponsorshipApprovalNotes} onChange={(event) => setSponsorshipApprovalNotes(event.target.value)} placeholder="Add a note before approving or rejecting a pending sponsorship" style={{ width: "100%", maxWidth: 600 }} />
              </div>

              <div className="table-scroll">
                <table>
                  <thead><tr><th>#</th><th>Sponsor</th><th>Event</th><th>Contact</th><th>Amount (₹)</th><th>Date</th><th>Type</th><th>Status</th><th>Approval Notes</th><th>Actions</th></tr></thead>
                  <tbody>
                    {!sponsorshipsLoading && sponsorships.map((item, index) => (
                      <tr key={item.sponsorship_id}>
                        <td>{index + 1}</td>
                        <td><span className="event-name">{item.sponsor_name}</span></td>
                        <td>{item.event_name || events.find((event) => String(event.event_id ?? event.id) === String(item.event_id))?.name || "—"}</td>
                        <td>{item.contact_person || "—"}<br />{item.email || ""}{item.phone ? <><br />{item.phone}</> : null}</td>
                        <td>{formatMoney(item.sponsorship_amount)}</td>
                        <td>{formatDate(item.sponsorship_date, applicationSettings.dateFormat)}</td>
                        <td>{item.sponsorship_type || "—"}</td>
                        <td><span className={`status-badge ${item.approval_status || "pending"}`}>{item.approval_status || "pending"}</span></td>
                        <td>{item.approval_notes || "—"}</td>
                        <td><div className="action-buttons">
                          {item.approval_status === "pending" && <><button type="button" className="edit-button" aria-label="Edit sponsorship" onClick={() => editSponsorship(item)}><Pencil size={14} /></button><button type="button" className="primary-button" onClick={() => reviewSponsorship(item, "approve")}>Approve</button><button type="button" className="secondary-button" onClick={() => reviewSponsorship(item, "reject")}>Reject</button><button type="button" className="delete-button" aria-label="Delete sponsorship" onClick={() => deleteSponsorship(item)}><Trash2 size={14} /></button></>}
                          {item.approval_status !== "pending" && <span>Reviewed</span>}
                        </div></td>
                      </tr>
                    ))}
                    {sponsorshipsLoading && <tr><td colSpan="10" className="empty-state">Loading sponsorships...</td></tr>}
                    {!sponsorshipsLoading && sponsorships.length === 0 && <tr><td colSpan="10" className="empty-state">No sponsorships yet. Add the first sponsor using the form above.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="table-footer"><span>{sponsorships.length} sponsorship record{sponsorships.length === 1 ? "" : "s"}</span></div>
            </section>
          )}

{activePage === "Vendor Assignments" && (
  <section className="events-panel">
    <div className="panel-heading">
      <div>
        <h2>Vendor Assignments Management</h2>
        <p>Assign vendors to events and manage their service costs.</p>
      </div>

      <button
        className="secondary-button"
        type="button"
        onClick={loadVendorAssignments}
        disabled={vendorAssignmentsLoading}
      >
        <RefreshCw size={15} />
        Refresh
      </button>
    </div>

    {vendorAssignmentNotice && (
      <div className="notice" role="status">
        <span>{vendorAssignmentNotice}</span>
        <button
          type="button"
          onClick={() => setVendorAssignmentNotice("")}
          aria-label="Dismiss"
        >
          <X size={15} />
        </button>
      </div>
    )}

    {vendorAssignmentError && (
      <div className="notice" role="alert">
        <span>{vendorAssignmentError}</span>
        <button
          type="button"
          onClick={() => setVendorAssignmentError("")}
          aria-label="Dismiss"
        >
          <X size={15} />
        </button>
      </div>
    )}

    <form
      onSubmit={saveVendorAssignment}
      className="form-grid"
      style={{ padding: "16px 0", alignItems: "end" }}
    >
      <label>
        Event *
        <select
          required
          value={vendorAssignmentForm.event_id}
          onChange={(event) =>
            setVendorAssignmentForm({
              ...vendorAssignmentForm,
              event_id: event.target.value,
            })
          }
        >
          <option value="">Select event</option>
          {events.map((item) => (
            <option
              key={item.event_id ?? item.id}
              value={item.event_id ?? item.id}
            >
              {item.name || item.event_name}
            </option>
          ))}
        </select>
      </label>

      <label>
        Vendor *
        <select
          required
          value={vendorAssignmentForm.vendor_id}
          onChange={(event) =>
            setVendorAssignmentForm({
              ...vendorAssignmentForm,
              vendor_id: event.target.value,
            })
          }
        >
          <option value="">Select vendor</option>
          {vendors.map((item) => (
            <option key={item.vendor_id} value={item.vendor_id}>
              {item.vendor_name} — {item.service_type}
            </option>
          ))}
        </select>
      </label>

      <label>
        Agreed Cost (₹) *
        <input
          type="number"
          min="0"
          step="0.01"
          required
          value={vendorAssignmentForm.agreed_cost}
          onChange={(event) =>
            setVendorAssignmentForm({
              ...vendorAssignmentForm,
              agreed_cost: event.target.value,
            })
          }
        />
      </label>

      <label>
        Service Status *
        <select
          required
          value={vendorAssignmentForm.service_status}
          onChange={(event) =>
            setVendorAssignmentForm({
              ...vendorAssignmentForm,
              service_status: event.target.value,
            })
          }
        >
          <option value="assigned">Assigned</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </label>

      <div
        className="modal-actions"
        style={{ padding: 0, justifyContent: "flex-start" }}
      >
        <button
          className="primary-button"
          type="submit"
          disabled={vendorAssignmentSaving}
        >
          {vendorAssignmentSaving
            ? "Saving..."
            : vendorAssignmentEditing
              ? "Update Assignment"
              : "Assign Vendor"}
        </button>

        {vendorAssignmentEditing && (
          <button
            className="secondary-button"
            type="button"
            onClick={resetVendorAssignmentForm}
            disabled={vendorAssignmentSaving}
          >
            Cancel Edit
          </button>
        )}
      </div>
    </form>

    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Event</th>
            <th>Vendor</th>
            <th>Service Type</th>
            <th>Agreed Cost (₹)</th>
            <th>Service Status</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {!vendorAssignmentsLoading &&
            vendorAssignments.map((item, index) => (
              <tr key={`${item.event_id}-${item.vendor_id}`}>
                <td>{index + 1}</td>
                <td>
                  <span className="event-name">
                    {item.event_name}
                  </span>
                </td>
                <td>{item.vendor_name}</td>
                <td>{item.service_type}</td>
                <td>{formatMoney(item.agreed_cost)}</td>
                <td>
                  <span
                    className={`status-badge ${String(
                      item.service_status || "assigned"
                    ).toLowerCase()}`}
                  >
                    {item.service_status || "assigned"}
                  </span>
                </td>
                <td>
                  <div className="action-buttons">
                    <button
                      type="button"
                      className="edit-button"
                      aria-label="Edit vendor assignment"
                      onClick={() => editVendorAssignment(item)}
                    >
                      <Pencil size={14} />
                    </button>

                    <button
                      type="button"
                      className="delete-button"
                      aria-label="Remove vendor assignment"
                      onClick={() => deleteVendorAssignment(item)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}

          {vendorAssignmentsLoading && (
            <tr>
              <td colSpan="7" className="empty-state">
                Loading vendor assignments...
              </td>
            </tr>
          )}

          {!vendorAssignmentsLoading &&
            !vendorAssignmentError &&
            vendorAssignments.length === 0 && (
              <tr>
                <td colSpan="7" className="empty-state">
                  No vendor assignments found. Use the form above to
                  assign a vendor to an event.
                </td>
              </tr>
            )}
        </tbody>
      </table>
    </div>

    <div className="table-footer">
      <span>
        Showing {vendorAssignments.length} vendor assignment
        {vendorAssignments.length === 1 ? "" : "s"}
      </span>
    </div>
  </section>
)}

          {activePage === "Budget Management" && (
            <section className="reports-page">
              <div className="events-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Budget Management</h2>
                    <p>Monitor planned budgets, approved sponsorships and approved expenses for every event.</p>
                  </div>
                  <button className="secondary-button" onClick={loadBudgets} disabled={budgetsLoading}>
                    <RefreshCw size={15} /> Refresh
                  </button>
                </div>

                {budgetError && <p className="budget-feedback budget-error">{budgetError}</p>}
                {budgetNotice && <p className="budget-feedback budget-success">{budgetNotice}</p>}

                <div className="report-stats budget-summary-grid">
                  <div className="report-stat-card">
                    <span className="report-stat-icon blue"><Wallet size={20} /></span>
                    <p>Total Planned Budget</p>
                    <h3>₹{formatMoney(budgets.reduce((sum, item) => sum + Number(item.planned_budget || 0), 0))}</h3>
                    <small>Across {budgets.length} budgeted events</small>
                  </div>
                  <div className="report-stat-card">
                    <span className="report-stat-icon green"><IndianRupee size={20} /></span>
                    <p>Approved Sponsorships</p>
                    <h3>₹{formatMoney(budgets.reduce((sum, item) => sum + Number(item.sponsorship_revenue || 0), 0))}</h3>
                    <small>Approved sponsor contributions</small>
                  </div>
                  <div className="report-stat-card">
                    <span className="report-stat-icon orange"><ChartNoAxesColumn size={20} /></span>
                    <p>Approved Expenses</p>
                    <h3>₹{formatMoney(budgets.reduce((sum, item) => sum + Number(item.approved_expenses || 0), 0))}</h3>
                    <small>Only approved expenses are counted</small>
                  </div>
                  <div className="report-stat-card">
                    <span className="report-stat-icon purple"><IndianRupee size={20} /></span>
                    <p>Available Balance</p>
                    <h3>₹{formatMoney(budgets.reduce((sum, item) => sum + Number(item.remaining_budget || 0), 0))}</h3>
                    <small>Planned budget + sponsorship − expenses</small>
                  </div>
                </div>

                <div className="panel-heading budget-table-heading">
                  <div>
                    <h2>Event-wise Budgets</h2>
                    <p>Update the planned budget; sponsorship totals are maintained by the approval workflow.</p>
                  </div>
                </div>
                {budgetsLoading ? (
                  <p className="empty-state">Loading budgets...</p>
                ) : (
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Event Name</th>
                          <th>Planned Budget</th>
                          <th>Sponsorship Revenue</th>
                          <th>Approved Expenses</th>
                          <th>Available Balance</th>
                          <th>Utilization</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {budgets.map((item) => {
                          const planned = Number(item.planned_budget || 0);
                          const sponsorship = Number(item.sponsorship_revenue || 0);
                          const expenses = Number(item.approved_expenses || 0);
                          const balance = Number(item.remaining_budget ?? planned + sponsorship - expenses);
                          const utilization = planned + sponsorship > 0 ? (expenses / (planned + sponsorship)) * 100 : 0;
                          return (
                            <tr key={item.budget_id || item.event_id}>
                              <td><span className="event-name">{item.event_name || `Event #${item.event_id}`}</span></td>
                              <td>₹{formatMoney(planned)}</td>
                              <td>₹{formatMoney(sponsorship)}</td>
                              <td>₹{formatMoney(expenses)}</td>
                              <td className={balance < 0 ? "budget-negative" : "budget-positive"}>₹{formatMoney(balance)}</td>
                              <td>{utilization.toFixed(1)}%</td>
                              <td>
                                <button className="edit-button" onClick={() => openBudgetEdit(item)} aria-label={`Edit budget for ${item.event_name}`}>
                                  <Pencil size={14} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                        {!budgets.length && (
                          <tr><td colSpan="7" className="empty-state">No budgets found. Add a planned budget while creating or editing an event.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}


          {activePage === "Expense Management" && (
            <section className="reports-page">
              <div className="events-panel">
                <div className="panel-heading expense-page-heading">
                  <div>
                    <h2>Expense Management</h2>
                    <p>Record event expenses and manage their approval status.</p>
                  </div>
                  <div className="expense-page-actions">
                    <button className="secondary-button" onClick={loadExpenses} disabled={expensesLoading}>
                      <RefreshCw size={15} /> Refresh
                    </button>
                    <button className="primary-button" onClick={openExpenseAdd}>
                      <Plus size={15} /> Add Expense
                    </button>
                  </div>
                </div>

                {expenseError && <p className="budget-feedback budget-error">{expenseError}</p>}
                {expenseNotice && <p className="budget-feedback budget-success">{expenseNotice}</p>}

                <div className="report-stats budget-summary-grid expense-summary-grid">
                  <div className="report-stat-card">
                    <span className="report-stat-icon blue"><Receipt size={20} /></span>
                    <p>Total Expenses</p>
                    <h3>₹{formatMoney(expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0))}</h3>
                    <small>{expenses.length} recorded expenses</small>
                  </div>
                  <div className="report-stat-card">
                    <span className="report-stat-icon orange"><Clock3 size={20} /></span>
                    <p>Pending Expenses</p>
                    <h3>{expenses.filter((item) => String(item.approval_status || "pending").toLowerCase() === "pending").length}</h3>
                    <small>Awaiting approval</small>
                  </div>
                  <div className="report-stat-card">
                    <span className="report-stat-icon green"><CheckCircle2 size={20} /></span>
                    <p>Approved Expenses</p>
                    <h3>₹{formatMoney(expenses.filter((item) => String(item.approval_status).toLowerCase() === "approved").reduce((sum, item) => sum + Number(item.amount || 0), 0))}</h3>
                    <small>Counted in event budgets</small>
                  </div>
                  <div className="report-stat-card">
                    <span className="report-stat-icon purple"><XCircle size={20} /></span>
                    <p>Rejected Expenses</p>
                    <h3>{expenses.filter((item) => String(item.approval_status).toLowerCase() === "rejected").length}</h3>
                    <small>Not included in budget usage</small>
                  </div>
                </div>

                <div className="expense-toolbar">
                  <div className="expense-filter-tabs">
                    {["all", "pending", "approved", "rejected"].map((status) => (
                      <button key={status} type="button" className={expenseFilter === status ? "active" : ""} onClick={() => setExpenseFilter(status)}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </button>
                    ))}
                  </div>
                  <input className="expense-search" type="search" placeholder="Search event or category..." value={expenseSearch} onChange={(event) => setExpenseSearch(event.target.value)} />
                </div>

                {expensesLoading ? (
                  <p className="empty-state">Loading expenses...</p>
                ) : (
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Event Name</th>
                          <th>Category</th>
                          <th>Expense Date</th>
                          <th>Description</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {expenses
                          .filter((item) => expenseFilter === "all" || String(item.approval_status || "pending").toLowerCase() === expenseFilter)
                          .filter((item) => `${item.event_name || ""} ${item.expense_category || ""} ${item.description || ""}`.toLowerCase().includes(expenseSearch.toLowerCase()))
                          .map((item) => {
                            const status = String(item.approval_status || "pending").toLowerCase();
                            return (
                              <tr key={item.expense_id}>
                                <td><span className="event-name">{item.event_name || `Event #${item.event_id}`}</span></td>
                                <td>{item.expense_category || "—"}</td>
                                <td>{formatDate(item.expense_date)}</td>
                                <td className="expense-description-cell">{item.description || "—"}</td>
                                <td>₹{formatMoney(item.amount)}</td>
                                <td><span className={`expense-status-badge ${status}`}>{status.charAt(0).toUpperCase() + status.slice(1)}</span></td>
                                <td>
                                  <div className="action-buttons">
                                    {status === "pending" ? (
                                      <>
                                        <button className="edit-button" title="Edit expense" onClick={() => openExpenseEdit(item)}><Pencil size={14} /></button>
                                        <button className="expense-approve-button" title="Approve expense" onClick={() => updateExpenseDecision(item, "approve")}><CheckCircle2 size={14} /></button>
                                        <button className="delete-button" title="Reject expense" onClick={() => updateExpenseDecision(item, "reject")}><XCircle size={14} /></button>
                                        <button className="delete-button" title="Delete pending expense" onClick={() => deleteExpense(item)}><Trash2 size={14} /></button>
                                      </>
                                    ) : <span className="expense-action-note">No actions</span>}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        {!expenses.filter((item) => expenseFilter === "all" || String(item.approval_status || "pending").toLowerCase() === expenseFilter).filter((item) => `${item.event_name || ""} ${item.expense_category || ""} ${item.description || ""}`.toLowerCase().includes(expenseSearch.toLowerCase())).length && (
                          <tr><td colSpan="7" className="empty-state">No expenses match this filter.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {activePage === "Financial Reports" && (
            <section className="reports-page financial-reports-page">
              <div className="events-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Financial Reports</h2>
                    <p>Track planned budgets, approved sponsorships, approved expenses and remaining funds for every event.</p>
                  </div>
                  <div className="report-actions">
                    <button className="secondary-button" onClick={loadReports} disabled={reportsLoading}>
                      <RefreshCw size={15} /> Refresh
                    </button>
                    <button className="primary-button" onClick={exportFinancialReportsCSV} disabled={reportsLoading || filteredReportEvents.length === 0}>
                      <Download size={15} /> Export CSV
                    </button>
                    <button className="secondary-button" type="button" onClick={exportReportsPDF} disabled={reportsLoading || filteredReportEvents.length === 0}><FileText size={15}/> Save PDF</button>
                  </div>
                </div>

                {reportsLoading && <p className="empty-state">Loading financial data from PostgreSQL...</p>}
                <div className="m4-filter-row">
                  <label>Event<select value={reportEventFilter} onChange={(event) => setReportEventFilter(event.target.value)}><option value="all">All events</option>{reportEvents.map(item => <option key={item.event_id} value={String(item.event_id)}>{item.event_name}</option>)}</select></label>
                  <label>From date<input type="date" value={reportFromDate} onChange={(event) => setReportFromDate(event.target.value)} /></label>
                  <label>To date<input type="date" value={reportToDate} onChange={(event) => setReportToDate(event.target.value)} /></label>
                  <button className="secondary-button" type="button" onClick={() => { setReportEventFilter("all"); setReportFromDate(""); setReportToDate(""); }}>Clear filters</button>
                </div>
                {!reportsLoading && reportSummary && (() => {
                  const planned = Number(reportSummary.planned_budget || 0);
                  const sponsorship = Number(reportSummary.sponsorship_revenue || 0);
                  const expenses = Number(reportSummary.total_expenses || 0);
                  const available = planned + sponsorship;
                  const remaining = available - expenses;
                  const utilization = available > 0 ? (expenses / available) * 100 : 0;
                  return (
                    <>
                      <div className="report-stats">
                        <div className="report-stat-card">
                          <span className="report-stat-icon blue"><Wallet size={20} /></span>
                          <p>Total Planned Budget</p>
                          <h3>₹{formatMoney(planned)}</h3>
                          <small>Combined event budgets</small>
                        </div>
                        <div className="report-stat-card">
                          <span className="report-stat-icon green"><IndianRupee size={20} /></span>
                          <p>Approved Sponsorship</p>
                          <h3>₹{formatMoney(sponsorship)}</h3>
                          <small>Approved sponsor contributions</small>
                        </div>
                        <div className="report-stat-card">
                          <span className="report-stat-icon orange"><Receipt size={20} /></span>
                          <p>Approved Expenses</p>
                          <h3>₹{formatMoney(expenses)}</h3>
                          <small>Only approved expenses included</small>
                        </div>
                        <div className="report-stat-card">
                          <span className="report-stat-icon purple"><ChartNoAxesColumn size={20} /></span>
                          <p>Remaining Budget</p>
                          <h3 className={remaining < 0 ? "report-negative" : ""}>₹{formatMoney(remaining)}</h3>
                          <small>{utilization.toFixed(1)}% of available funds used</small>
                        </div>
                      </div>

                      {filteredReportEvents.length > 0 && (
                        <div className="report-card financial-event-chart">
                          <h3>Event-wise Available Funds vs Expenses</h3>
                          <p className="report-subtitle">Compare each event’s available funds with its approved expenses.</p>
                          {(() => {
                            const maxFunds = Math.max(1, ...filteredReportEvents.map((event) => Number(event.planned_budget || 0) + Number(event.sponsorship_revenue || 0)), ...filteredReportEvents.map((event) => Number(event.total_expenses || 0)));
                            return <div className="financial-chart-list">
                              {filteredReportEvents.map((event) => {
                                const funds = Number(event.planned_budget || 0) + Number(event.sponsorship_revenue || 0);
                                const spent = Number(event.total_expenses || 0);
                                return <div className="financial-chart-row" key={`finance-chart-${event.event_id}`}>
                                  <div className="financial-chart-label"><strong>{event.event_name || "Unnamed event"}</strong><span>Available ₹{formatMoney(funds)} · Expenses ₹{formatMoney(spent)}</span></div>
                                  <div className="financial-chart-track"><div className="financial-chart-funds" style={{ width: `${Math.max(0, Math.min(100, (funds / maxFunds) * 100))}%` }} /></div>
                                  <div className="financial-chart-track financial-chart-expense-track"><div className="financial-chart-expenses" style={{ width: `${Math.max(0, Math.min(100, (spent / maxFunds) * 100))}%` }} /></div>
                                </div>;
                              })}
                            </div>;
                          })()}
                          <div className="financial-chart-legend"><span><i className="financial-chart-funds-key" /> Available funds</span><span><i className="financial-chart-expenses-key" /> Approved expenses</span></div>
                        </div>
                      )}

                      <div className="financial-visual-grid">
                        <div className="report-card financial-donut-card">
                          <h3>Budget Utilization</h3>
                          <p className="report-subtitle">Share of total available funds already spent.</p>
                          {(() => {
                            const spentPercent = available > 0 ? Math.max(0, Math.min(100, (expenses / available) * 100)) : 0;
                            const remainingPercent = 100 - spentPercent;
                            return (
                              <div className="financial-donut-layout">
                                <div className="financial-donut" style={{ background: `conic-gradient(#f59e0b 0% ${spentPercent}%, #10b981 ${spentPercent}% 100%)` }}>
                                  <div className="financial-donut-hole"><strong>{spentPercent.toFixed(1)}%</strong><span>Spent</span></div>
                                </div>
                                <div className="financial-donut-details">
                                  <div><i className="financial-dot spent" /><span>Approved expenses</span><strong>₹{formatMoney(expenses)}</strong></div>
                                  <div><i className="financial-dot remaining" /><span>Remaining funds</span><strong>₹{formatMoney(remaining)}</strong></div>
                                  <small>{remainingPercent.toFixed(1)}% of available funds remain.</small>
                                </div>
                              </div>
                            );
                          })()}
                        </div>

                        <div className="report-card financial-comparison-card">
                          <h3>Overall Financial Comparison</h3>
                          <p className="report-subtitle">Compare planned budget, approved sponsorship and approved expenses.</p>
                          {(() => {
                            const values = [
                              { label: "Planned budget", value: planned, className: "planned" },
                              { label: "Sponsorship", value: sponsorship, className: "sponsorship" },
                              { label: "Approved expenses", value: expenses, className: "expenses" },
                            ];
                            const maxValue = Math.max(1, ...values.map((item) => item.value));
                            return <div className="financial-comparison-list">{values.map((item) => (
                              <div className="financial-comparison-row" key={item.label}>
                                <div><span>{item.label}</span><strong>₹{formatMoney(item.value)}</strong></div>
                                <div className="financial-comparison-track"><div className={`financial-comparison-fill ${item.className}`} style={{ width: `${Math.max(0, (item.value / maxValue) * 100)}%` }} /></div>
                              </div>
                            ))}</div>;
                          })()}
                        </div>
                      </div>

                      {filteredReportEvents.length > 0 && (
                        <div className="report-card financial-remaining-chart">
                          <h3>Event-wise Remaining Budget</h3>
                          <p className="report-subtitle">Available funds after deducting approved expenses for each event.</p>
                          {(() => {
                            const remainingRows = filteredReportEvents.map((event) => {
                              const funds = Number(event.planned_budget || 0) + Number(event.sponsorship_revenue || 0);
                              const spent = Number(event.total_expenses || 0);
                              return { id: event.event_id, name: event.event_name || "Unnamed event", remaining: funds - spent };
                            });
                            const maxRemaining = Math.max(1, ...remainingRows.map((item) => Math.abs(item.remaining)));
                            return <div className="financial-remaining-list">{remainingRows.map((item) => (
                              <div className="financial-remaining-row" key={`remaining-${item.id}`}>
                                <div><strong>{item.name}</strong><span className={item.remaining < 0 ? "report-negative" : "report-positive"}>₹{formatMoney(item.remaining)}</span></div>
                                <div className="financial-remaining-track"><div className={`financial-remaining-fill ${item.remaining < 0 ? "negative" : "positive"}`} style={{ width: `${Math.max(0, (Math.abs(item.remaining) / maxRemaining) * 100)}%` }} /></div>
                              </div>
                            ))}</div>;
                          })()}
                        </div>
                      )}

                      <div className="report-finance-grid">
                        <div className="report-card">
                          <h3>Overall Budget Utilization</h3>
                          <p className="report-subtitle">Approved expenses compared with planned budgets plus approved sponsorships.</p>
                          <div className="finance-numbers"><span>Available funds</span><strong>₹{formatMoney(available)}</strong></div>
                          <div className="report-progress-track"><div className="report-progress-fill" style={{ width: `${Math.max(0, Math.min(utilization, 100))}%` }} /></div>
                          <div className="finance-numbers"><span>{utilization.toFixed(1)}% utilized</span><span>₹{formatMoney(expenses)} spent</span></div>
                          <div className="report-remaining"><span>Remaining funds</span><strong className={remaining < 0 ? "report-negative" : ""}>₹{formatMoney(remaining)}</strong></div>
                          {remaining < 0 && <p className="report-warning">Approved expenses exceed the available funds.</p>}
                        </div>
                        <div className="report-card">
                          <h3>Financial Summary</h3>
                          <p className="report-subtitle">Combined financial position across all events.</p>
                          <div className="registration-metric"><span>Planned budget</span><strong>₹{formatMoney(planned)}</strong></div>
                          <div className="registration-metric"><span>Approved sponsorship</span><strong>₹{formatMoney(sponsorship)}</strong></div>
                          <div className="registration-metric"><span>Total available funds</span><strong>₹{formatMoney(available)}</strong></div>
                          <div className="registration-metric"><span>Approved expenses</span><strong>₹{formatMoney(expenses)}</strong></div>
                          <div className="registration-metric"><span>Remaining budget</span><strong>₹{formatMoney(remaining)}</strong></div>
                        </div>
                      </div>

                      <div className="report-card report-table-card">
                        <div className="panel-heading">
                          <div><h3>Event-wise Financial Breakdown</h3><p className="report-subtitle">Only approved expenses and approved sponsorship revenue are counted.</p></div>
                          <span className="report-count">{filteredReportEvents.length} events</span>
                        </div>
                        <div className="table-scroll">
                          <table>
                            <thead><tr><th>Event</th><th>Planned Budget</th><th>Sponsorship</th><th>Available Funds</th><th>Approved Expenses</th><th>Remaining</th><th>Utilization</th></tr></thead>
                            <tbody>
                              {filteredReportEvents.map((event) => {
                                const eventBudget = Number(event.planned_budget || 0);
                                const eventSponsorship = Number(event.sponsorship_revenue || 0);
                                const eventExpenses = Number(event.total_expenses || 0);
                                const eventAvailable = eventBudget + eventSponsorship;
                                const eventRemaining = eventAvailable - eventExpenses;
                                const eventUtilization = eventAvailable > 0 ? (eventExpenses / eventAvailable) * 100 : 0;
                                return <tr key={`financial-${event.event_id}`}>
                                  <td className="event-name">{event.event_name || "—"}</td>
                                  <td>₹{formatMoney(eventBudget)}</td>
                                  <td>₹{formatMoney(eventSponsorship)}</td>
                                  <td>₹{formatMoney(eventAvailable)}</td>
                                  <td>₹{formatMoney(eventExpenses)}</td>
                                  <td><span className={eventRemaining < 0 ? "report-negative" : "report-positive"}>₹{formatMoney(eventRemaining)}</span></td>
                                  <td><span className={eventUtilization > 100 ? "report-negative" : ""}>{eventUtilization.toFixed(1)}%</span></td>
                                </tr>;
                              })}
                              {filteredReportEvents.length === 0 && <tr><td colSpan="7" className="empty-state">No event financial records available.</td></tr>}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </>
                  );
                })()}
                {!reportsLoading && !reportSummary && <p className="empty-state">Financial report data is not available. Select Refresh to try again.</p>}
              </div>
            </section>
          )}

          {activePage === "Reports" && (
            <section className="reports-page">
              <div className="events-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Event Performance Reports</h2>
                    <p>Track registrations, attendee participation and check-in performance across your events.</p>
                  </div>
                  <div className="report-actions">
                    <button className="secondary-button" onClick={loadReports} disabled={reportsLoading}>
                      <RefreshCw size={15} /> Refresh
                    </button>
                    <button className="primary-button" onClick={exportReportsCSV} disabled={reportsLoading || filteredReportEvents.length === 0}>
                      <Download size={15} /> Export CSV
                    </button>
                    <button className="secondary-button" type="button" onClick={exportReportsPDF} disabled={reportsLoading || filteredReportEvents.length === 0}><FileText size={15}/> Save PDF</button>
                  </div>
                </div>

                <div className="m4-filter-row">
                  <label>Event<select value={reportEventFilter} onChange={(event) => setReportEventFilter(event.target.value)}><option value="all">All events</option>{reportEvents.map(item => <option key={item.event_id} value={String(item.event_id)}>{item.event_name}</option>)}</select></label>
                  <label>From date<input type="date" value={reportFromDate} onChange={(event) => setReportFromDate(event.target.value)} /></label>
                  <label>To date<input type="date" value={reportToDate} onChange={(event) => setReportToDate(event.target.value)} /></label>
                  <button className="secondary-button" type="button" onClick={() => { setReportEventFilter("all"); setReportFromDate(""); setReportToDate(""); }}>Clear filters</button>
                </div>
                {reportsLoading && <p className="empty-state">Loading event performance data...</p>}

                {!reportsLoading && reportSummary && (() => {
                  const registrations = filteredReportEvents.reduce((sum, event) => sum + Number(event.total_registrations || 0), 0);
                  const checkedIn = filteredReportEvents.reduce((sum, event) => sum + Number(event.checked_in || 0), 0);
                  const notCheckedIn = Math.max(0, registrations - checkedIn);
                  const attendanceRate = registrations > 0 ? (checkedIn / registrations) * 100 : 0;
                  const maxRegistrations = Math.max(1, ...filteredReportEvents.map((event) => Number(event.total_registrations || 0)));
                  return (
                    <>
                      <div className="report-stats">
                        <div className="report-stat-card">
                          <span className="report-stat-icon blue"><CalendarDays size={20} /></span>
                          <p>Total Events</p><h3>{filteredReportEvents.length}</h3><small>Events tracked in the system</small>
                        </div>
                        <div className="report-stat-card">
                          <span className="report-stat-icon green"><Users size={20} /></span>
                          <p>Total Registrations</p><h3>{registrations}</h3><small>Registered event participants</small>
                        </div>
                        <div className="report-stat-card">
                          <span className="report-stat-icon purple"><ClipboardCheck size={20} /></span>
                          <p>Checked In</p><h3>{checkedIn}</h3><small>Participants who attended</small>
                        </div>
                        <div className="report-stat-card">
                          <span className="report-stat-icon orange"><ChartNoAxesColumn size={20} /></span>
                          <p>Attendance Rate</p><h3>{attendanceRate.toFixed(1)}%</h3><small>Checked-in participants / registrations</small>
                        </div>
                      </div>

                      <div className="report-finance-grid">
                        <div className="report-card">
                          <h3>Attendance Overview</h3>
                          <p className="report-subtitle">Overall check-in progress across all events.</p>
                          <div className="finance-numbers"><span>Checked in</span><strong>{checkedIn}</strong></div>
                          <div className="report-progress-track"><div className="report-progress-fill attendance-progress-fill" style={{ width: `${Math.min(attendanceRate, 100)}%` }} /></div>
                          <div className="finance-numbers"><span>{attendanceRate.toFixed(1)}% attendance rate</span><span>{registrations} registrations</span></div>
                          <div className="report-remaining attendance-remaining"><span>Not yet checked in</span><strong>{notCheckedIn}</strong></div>
                        </div>
                        <div className="report-card">
                          <h3>Participation Summary</h3>
                          <p className="report-subtitle">Registration and attendance counts for all events.</p>
                          <div className="registration-metric"><span>Total registrations</span><strong>{registrations}</strong></div>
                          <div className="registration-metric"><span>Checked in</span><strong>{checkedIn}</strong></div>
                          <div className="registration-metric"><span>Not yet checked in</span><strong>{notCheckedIn}</strong></div>
                          <div className="registration-metric"><span>Events tracked</span><strong>{filteredReportEvents.length}</strong></div>
                        </div>
                      </div>

                      <div className="report-finance-grid report-analytics-grid">
                        <div className="report-card attendance-donut-card">
                          <h3>Attendance Distribution</h3>
                          <p className="report-subtitle">Share of registered participants who attended or are yet to check in.</p>
                          <div className="attendance-donut-layout">
                            <div className="attendance-donut" style={{ background: `conic-gradient(#10b981 0% ${attendanceRate}%, #f59e0b ${attendanceRate}% 100%)` }}>
                              <div className="attendance-donut-hole"><strong>{attendanceRate.toFixed(1)}%</strong><span>Attendance</span></div>
                            </div>
                            <div className="attendance-donut-legend">
                              <div><i className="attendance-donut-present" /><span>Checked in</span><strong>{checkedIn}</strong></div>
                              <div><i className="attendance-donut-pending" /><span>Not checked in</span><strong>{notCheckedIn}</strong></div>
                              <small>{registrations} total registrations</small>
                            </div>
                          </div>
                        </div>
                        <div className="report-card attendance-rate-card">
                          <h3>Attendance Rate by Event</h3>
                          <p className="report-subtitle">Percentage of registered participants checked in for each event.</p>
                          <div className="attendance-rate-list">
                            {[...filteredReportEvents]
                              .filter((event) => Number(event.total_registrations || 0) > 0)
                              .sort((a, b) => (Number(b.checked_in || 0) / Number(b.total_registrations || 1)) - (Number(a.checked_in || 0) / Number(a.total_registrations || 1)))
                              .map((event) => {
                                const total = Number(event.total_registrations || 0);
                                const present = Number(event.checked_in || 0);
                                const rate = Math.min(100, (present / total) * 100);
                                return <div className="attendance-rate-row" key={`rate-${event.event_id}`}>
                                  <div><strong title={event.event_name}>{event.event_name || "Unnamed event"}</strong><span>{rate.toFixed(1)}%</span></div>
                                  <div className="attendance-rate-track"><div style={{ width: `${rate}%` }} /></div>
                                  <small>{present} of {total} checked in</small>
                                </div>;
                              })}
                            {filteredReportEvents.every((event) => Number(event.total_registrations || 0) === 0) && <p className="empty-state">No registrations available to calculate event attendance rates.</p>}
                          </div>
                        </div>
                      </div>

                      <div className="report-card attendance-chart-card">
                        <h3>Registrations and Attendance by Event</h3>
                        <p className="report-subtitle">Compare registered participants with actual check-ins for each event.</p>
                        <div className="attendance-legend">
                          <span><i className="attendance-legend-registration" /> Registrations</span>
                          <span><i className="attendance-legend-checked" /> Checked in</span>
                        </div>
                        <div className="attendance-event-list">
                          {filteredReportEvents.map((event) => {
                            const eventRegistrations = Number(event.total_registrations || 0);
                            const eventCheckedIn = Number(event.checked_in || 0);
                            const eventRate = eventRegistrations > 0 ? (eventCheckedIn / eventRegistrations) * 100 : 0;
                            return (
                              <div className="attendance-event-row" key={`attendance-${event.event_id}`}>
                                <div className="attendance-event-heading"><strong title={event.event_name}>{event.event_name || "Unnamed event"}</strong><span>{eventRegistrations} registered</span></div>
                                <div className="attendance-bar-track"><div className="attendance-bar-registration" style={{ width: `${(eventRegistrations / maxRegistrations) * 100}%` }} /></div>
                                <div className="attendance-bar-track"><div className="attendance-bar-checked" style={{ width: `${(eventCheckedIn / maxRegistrations) * 100}%` }} /></div>
                                <div className="attendance-event-footer"><span>Checked in: {eventCheckedIn}</span><span>{eventRegistrations ? `${eventRate.toFixed(1)}% attendance` : "No registrations"}</span></div>
                              </div>
                            );
                          })}
                          {filteredReportEvents.length === 0 && <p className="empty-state">No event records available.</p>}
                        </div>
                      </div>

                      <div className="report-card report-table-card">
                        <div className="panel-heading">
                          <div><h3>Event-wise Participation Details</h3><p className="report-subtitle">Registration and check-in details for every event.</p></div>
                          <span className="report-count">{filteredReportEvents.length} events</span>
                        </div>
                        <div className="table-scroll">
                          <table>
                            <thead><tr><th>Event</th><th>Date</th><th>Registrations</th><th>Checked In</th><th>Not Checked In</th><th>Attendance Rate</th></tr></thead>
                            <tbody>
                              {filteredReportEvents.map((event) => {
                                const eventRegistrations = Number(event.total_registrations || 0);
                                const eventCheckedIn = Number(event.checked_in || 0);
                                const eventPending = Math.max(0, eventRegistrations - eventCheckedIn);
                                const eventRate = eventRegistrations > 0 ? (eventCheckedIn / eventRegistrations) * 100 : 0;
                                return <tr key={event.event_id}><td className="event-name">{event.event_name || "—"}</td><td>{formatDate(event.start_date, applicationSettings.dateFormat)}</td><td>{eventRegistrations}</td><td>{eventCheckedIn}</td><td>{eventPending}</td><td><span className={eventRate >= 75 ? "report-positive" : ""}>{eventRegistrations ? `${eventRate.toFixed(1)}%` : "—"}</span></td></tr>;
                              })}
                              {filteredReportEvents.length === 0 && <tr><td colSpan="6" className="empty-state">No event participation records available.</td></tr>}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </>
                  );
                })()}

                {!reportsLoading && !reportSummary && !apiError && <p className="empty-state">No event performance data is available yet. Click Refresh to try again.</p>}
                {!reportsLoading && apiError && <p className="empty-state">{apiError}</p>}
              </div>
            </section>
          )}

          {activePage === "Resource Optimization" && (
            <section className="events-panel m4-page">
              <div className="panel-heading"><div><h2>Resource Utilization & Optimization</h2><p>Availability, utilization and resource recommendations calculated from saved allocations.</p></div><button className="secondary-button" onClick={loadResourceOptimization} disabled={optimizationLoading}><RefreshCw size={15}/> Refresh</button></div>
              {optimizationError && <div className="notice" role="alert">{optimizationError}</div>}
              <div className="m4-metric-grid">
                <div className="m4-metric"><span>Total Resources</span><strong>{optimizationData.summary?.totalResources ?? 0}</strong></div>
                <div className="m4-metric"><span>Unused Resources</span><strong>{optimizationData.summary?.unusedResources ?? 0}</strong></div>
                <div className="m4-metric"><span>Overbooked Resources</span><strong>{optimizationData.summary?.overbookedResources ?? 0}</strong></div>
                <div className="m4-metric"><span>Venue Booking Conflicts</span><strong>{optimizationData.summary?.venueBookingConflicts ?? 0}</strong></div>
                <div className="m4-metric"><span>Average Utilization</span><strong>{optimizationData.summary?.averageUtilization ?? 0}%</strong></div>
              </div>
              <div className="table-scroll"><table><thead><tr><th>Resource</th><th>Category</th><th>Available</th><th>Allocated</th><th>Remaining</th><th>Utilization</th><th>Recommendation</th></tr></thead><tbody>
                {(optimizationData.resources || []).map(item => <tr key={item.resource_id}><td>{item.resource_name}</td><td>{item.resource_type}</td><td>{item.quantity_available}</td><td>{item.quantity_allocated}</td><td>{item.quantity_remaining}</td><td><div className="m4-progress"><span style={{width:`${Math.min(100,Number(item.utilization_percentage || 0))}%`}}/></div>{item.utilization_percentage}%</td><td><span className={`status-badge ${item.overbooked ? "cancelled" : Number(item.quantity_allocated) === 0 ? "planned" : "active"}`}>{item.overbooked ? "Overbooked – reallocate" : Number(item.quantity_allocated) === 0 ? "Unused – available" : item.quantity_remaining > 0 ? "Available for allocation" : "Fully allocated"}</span></td></tr>)}
                {!optimizationLoading && !(optimizationData.resources || []).length && <tr><td colSpan="7" className="empty-state">No resources found. Add resources to begin optimization.</td></tr>}
              </tbody></table></div>
              <div className="panel-heading" style={{marginTop:28}}><div><h2>Venue Availability</h2><p>Check scheduled bookings and overlapping booking conflicts.</p></div></div>
              <div className="table-scroll"><table><thead><tr><th>Venue</th><th>Capacity</th><th>Scheduled Events</th><th>Availability Status</th></tr></thead><tbody>
                {(optimizationData.venues || []).map(item => <tr key={item.venue_id}><td>{item.venue_name}</td><td>{item.capacity}</td><td>{item.scheduled_events}</td><td><span className={`status-badge ${item.has_booking_conflict ? "cancelled" : "active"}`}>{item.has_booking_conflict ? "Overlapping booking conflict" : "No overlapping bookings"}</span></td></tr>)}
                {!optimizationLoading && !(optimizationData.venues || []).length && <tr><td colSpan="4" className="empty-state">No venues found.</td></tr>}
              </tbody></table></div>
              <p className="m4-note">Optimization rule: total allocated quantity is compared with resource stock. Resources with zero allocations are unused; allocations above stock are overbooked. Venue conflicts are detected by overlapping booking start/end times for the same venue.</p>
            </section>
          )}

          {activePage === "Operational Forecasting" && (
            <section className="events-panel m4-page">
              <div className="panel-heading"><div><h2>Operational Forecasting</h2><p>Upcoming attendee estimates and venue capacity recommendations based on EventSphere history.</p></div><button className="secondary-button" onClick={loadOperationalForecast} disabled={forecastLoading}><RefreshCw size={15}/> Refresh</button></div>
              {forecastError && <div className="notice" role="alert">{forecastError}</div>}
              <p className="m4-note">{forecastData.method || "Forecasts use saved expected attendee counts and historical registrations grouped by event category."}</p>
              <div className="table-scroll"><table><thead><tr><th>Upcoming Event</th><th>Date</th><th>Category</th><th>Expected</th><th>Registered</th><th>Historical Average</th><th>Forecast</th><th>Venue Recommendation</th></tr></thead><tbody>
                {(forecastData.forecasts || []).map(item => <tr key={item.event_id}><td>{item.event_name}</td><td>{String(item.start_date || "").slice(0,10)}</td><td>{item.event_type}</td><td>{item.expected_attendees}</td><td>{item.current_registrations}</td><td>{item.historical_average}</td><td><strong>{item.forecast_attendees}</strong></td><td>{item.recommended_venue ? `${item.recommended_venue.venue_name} (${item.recommended_venue.capacity})` : item.venue_status}</td></tr>)}
                {!forecastLoading && !(forecastData.forecasts || []).length && <tr><td colSpan="8" className="empty-state">No upcoming events available for forecasting. Add an upcoming event to view estimates.</td></tr>}
              </tbody></table></div>
              <div className="panel-heading" style={{marginTop:28}}><div><h2>Vendor Performance</h2><p>Assignments and service completion from recorded vendor work.</p></div></div>
              {vendorPerformanceError && <div className="notice" role="alert">{vendorPerformanceError}</div>}
              <div className="table-scroll"><table><thead><tr><th>Vendor</th><th>Service</th><th>Assignments</th><th>Completed</th><th>Cancelled</th><th>Agreed Cost</th></tr></thead><tbody>
                {vendorPerformance.map(item => <tr key={item.vendor_id}><td>{item.vendor_name}</td><td>{item.service_type}</td><td>{item.assignments}</td><td>{item.completed_services}</td><td>{item.cancelled_services}</td><td>{formatMoney(item.total_agreed_cost)}</td></tr>)}
                {!vendorPerformance.length && <tr><td colSpan="6" className="empty-state">No vendor assignments are available yet.</td></tr>}
              </tbody></table></div>
              <p className="m4-note">Forecasts are estimates, not guarantees. They are recalculated from current database records whenever this page is refreshed.</p>
            </section>
          )}

          {activePage === "Settings" && (
            <section className="settings-page">
              {(settingsError || settingsNotice) && (
                <div className={`notice ${settingsError ? "settings-error" : "settings-success"}`} role={settingsError ? "alert" : "status"}>
                  <span>{settingsError || settingsNotice}</span>
                  <button type="button" onClick={() => { setSettingsError(""); setSettingsNotice(""); }} aria-label="Dismiss"><X size={15} /></button>
                </div>
              )}

              <div className="settings-panel events-panel">
                <div className="panel-heading"><div><h2>Profile Settings</h2><p>Update the administrator name and email address.</p></div></div>
                <form className="settings-form" onSubmit={saveSettingsProfile}>
                  <div className="form-grid">
                    <label>Administrator Name<input value={settingsProfile.name} onChange={(event) => setSettingsProfile({ ...settingsProfile, name: event.target.value })} required maxLength={100} /></label>
                    <label>Email Address<input type="email" value={settingsProfile.email} onChange={(event) => setSettingsProfile({ ...settingsProfile, email: event.target.value })} required maxLength={150} /></label>
                  </div>
                  <div className="settings-actions"><button className="primary-button" type="submit" disabled={settingsSaving}>{settingsSaving ? "Saving..." : "Save Profile"}</button></div>
                </form>
              </div>

              <div className="settings-panel events-panel">
                <div className="panel-heading"><div><h2>Change Password</h2><p>Use your current password to set a new administrator password.</p></div></div>
                <form className="settings-form" onSubmit={changeAdminPassword}>
                  <div className="form-grid">
                    <label>Current Password<input type="password" autoComplete="current-password" value={settingsPassword.currentPassword} onChange={(event) => setSettingsPassword({ ...settingsPassword, currentPassword: event.target.value })} required /></label>
                    <label>New Password<input type="password" autoComplete="new-password" minLength={8} value={settingsPassword.newPassword} onChange={(event) => setSettingsPassword({ ...settingsPassword, newPassword: event.target.value })} required /></label>
                    <label>Confirm New Password<input type="password" autoComplete="new-password" minLength={8} value={settingsPassword.confirmPassword} onChange={(event) => setSettingsPassword({ ...settingsPassword, confirmPassword: event.target.value })} required /></label>
                  </div>
                  <div className="settings-actions"><button className="primary-button" type="submit" disabled={settingsSaving}>{settingsSaving ? "Updating..." : "Update Password"}</button></div>
                </form>
              </div>

              <div className="settings-panel events-panel">
                <div className="panel-heading"><div><h2>Application Settings</h2><p>Customize the application label and display preferences for this browser.</p></div></div>
                <form className="settings-form" onSubmit={saveApplicationSettings}>
                  <div className="form-grid">
                    <label>Application Name<input value={applicationSettings.applicationName} maxLength={60} onChange={(event) => setApplicationSettings({ ...applicationSettings, applicationName: event.target.value })} required /></label>
                    <label>Date Format<select value={applicationSettings.dateFormat} onChange={(event) => setApplicationSettings({ ...applicationSettings, dateFormat: event.target.value })}><option value="DD MMM YYYY">DD MMM YYYY</option><option value="DD-MM-YYYY">DD-MM-YYYY</option><option value="YYYY-MM-DD">YYYY-MM-DD</option><option value="MM-DD-YYYY">MM-DD-YYYY</option></select></label>
                  </div>
                  <label className="settings-option"><span><strong>Compact table display</strong><p>Use a denser table layout where supported.</p></span><input type="checkbox" checked={applicationSettings.compactTables} onChange={(event) => setApplicationSettings({ ...applicationSettings, compactTables: event.target.checked })} /></label>
                  <div className="settings-actions"><button className="primary-button" type="submit">Save Application Settings</button></div>
                </form>
              </div>

              <div className="settings-panel events-panel">
                <div className="panel-heading"><div><h2>Notification Settings</h2><p>Choose which EventSphere alerts you want enabled in this browser. These preferences do not enable email or SMS delivery.</p></div></div>
                <div className="settings-options">
                  <label className="settings-option"><span><strong>In-app alerts</strong><p>Show notification alerts within the application.</p></span><input type="checkbox" checked={notificationSettings.showInAppAlerts} onChange={(event) => setNotificationSettings({ ...notificationSettings, showInAppAlerts: event.target.checked })} /></label>
                  <label className="settings-option"><span><strong>Event reminders</strong><p>Keep event reminder preferences enabled.</p></span><input type="checkbox" checked={notificationSettings.eventReminders} onChange={(event) => setNotificationSettings({ ...notificationSettings, eventReminders: event.target.checked })} /></label>
                  <label className="settings-option"><span><strong>Registration updates</strong><p>Keep registration update preferences enabled.</p></span><input type="checkbox" checked={notificationSettings.registrationUpdates} onChange={(event) => setNotificationSettings({ ...notificationSettings, registrationUpdates: event.target.checked })} /></label>
                  <label className="settings-option"><span><strong>Sponsorship updates</strong><p>Keep sponsorship approval update preferences enabled.</p></span><input type="checkbox" checked={notificationSettings.sponsorshipUpdates} onChange={(event) => setNotificationSettings({ ...notificationSettings, sponsorshipUpdates: event.target.checked })} /></label>
                </div>
                <div className="settings-actions"><button className="primary-button" type="button" onClick={saveNotificationSettings}>Save Notification Preferences</button></div>
              </div>

              <div className="settings-panel events-panel settings-logout-panel">
                <div className="panel-heading"><div><h2>Logout</h2><p>End your current administrator session on this device.</p></div></div>
                <div className="settings-actions"><button className="danger-button" type="button" onClick={() => { if (window.confirm("Are you sure you want to log out?")) handleLogout(); }}>Logout from EventSphere</button></div>
              </div>
            </section>
          )}

          {activePage === "Dashboard" && (
            <section className="forms-grid">
              <div className="tip-card">
                <div className="tip-icon"><CalendarDays size={20} /></div>
                <h3>Plan your next event</h3>
                <p>Add an event to manage its schedule, attendees, budget and resources.</p>
                <button className="secondary-button" onClick={() => navigateTo("Events")}>
                  <Plus size={15} /> Create an event
                </button>
              </div>
              <div className="tip-card">
                <div className="tip-icon"><MapPin size={20} /></div>
                <h3>Manage your venues</h3>
                <p>View your venues and add their locations, capacities and rental costs.</p>
                <button className="secondary-button" onClick={() => navigateTo("Venues")}>
                  View venues
                </button>
              </div>
            </section>
          )}
        </div>
      </main>

      {modal && configurations[activePage] && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setModal(false);
          }}
        >
          <div className="modal-card">
            <div className="modal-heading">
              <div>
                <h2>{editingId !== null ? `Edit ${configurations[activePage].title}` : `Add ${configurations[activePage].title}`}</h2>
                <p>Enter the details below.</p>
              </div>
              <button type="button" className="close-modal" onClick={() => !saving && setModal(false)} disabled={saving} aria-label="Close form">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveItem}>
              <div className="form-grid">
                {configurations[activePage].fields.map((field) => (
                  <label key={field.name} className={field.name === "description" ? "full-width" : ""}>
                    {field.label}{field.required ? " *" : ""}
                    {field.name === "venue_id" ? (
                      <select
                        value={form[field.name] ?? ""}
                        onChange={(event) =>
                          setForm({ ...form, [field.name]: event.target.value })
                        }
                      >
                        <option value="">Select a venue (optional)</option>
                        {venues.map((venue) => (
                          <option
                            key={venue.venue_id}
                            value={String(venue.venue_id)}
                          >
                            {venue.venue_name} — Capacity: {venue.capacity ?? "Not specified"}
                          </option>
                        ))}
                      </select>
                    ) : field.options ? (
                      <select
                        required={field.required}
                        value={form[field.name] ?? ""}
                        onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
                      >
                        {field.name !== "status" && field.name !== "resource_type" && (
                          <option value="">Select {field.label.toLowerCase()}</option>
                        )}
                        {field.options.map((option) => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </select>
                    ) : field.name === "description" ? (
                      <textarea
                        rows="3"
                        value={form[field.name] ?? ""}
                        onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
                      />
                    ) : (
                      <input
                        type={field.type || "text"}
                        required={field.required}
                        min={field.type === "number" ? "0" : undefined}
                        step={field.type === "number" ? "any" : undefined}
                        value={form[field.name] ?? ""}
                        onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
                      />
                    )}
                  </label>
                ))}
              </div>

              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={() => setModal(false)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={saving}>
                  {saving ? "Saving..." : editingId !== null ? "Update" : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    {budgetEditing && (
      <div className="modal-backdrop" onMouseDown={(event) => {
        if (event.target === event.currentTarget && !budgetSaving) setBudgetEditing(null);
      }}>
        <div className="modal-card">
          <div className="modal-heading">
            <div>
              <h2>Update Event Budget</h2>
              <p>{budgetEditing.event_name}</p>
            </div>
            <button type="button" className="close-modal" onClick={() => !budgetSaving && setBudgetEditing(null)} disabled={budgetSaving} aria-label="Close budget form">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={saveBudget}>
            <div className="form-grid">
              <label>
                Planned Budget (₹)
                <input type="number" min="0" step="0.01" required value={budgetAmount} onChange={(event) => setBudgetAmount(event.target.value)} />
              </label>
              <label>
                Approved Sponsorship Revenue (₹)
                <input type="number" value={Number(budgetEditing.sponsorship_revenue || 0)} readOnly />
              </label>
            </div>
            <p className="budget-modal-note">Sponsorship revenue is updated automatically when a sponsorship is approved.</p>
            {budgetError && <p className="budget-feedback budget-error">{budgetError}</p>}
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setBudgetEditing(null)} disabled={budgetSaving}>Cancel</button>
              <button type="submit" className="primary-button" disabled={budgetSaving}>{budgetSaving ? "Saving..." : "Save Budget"}</button>
            </div>
          </form>
        </div>
      </div>
    )}

    {expenseModalOpen && (
      <div className="modal-backdrop" onMouseDown={(event) => {
        if (event.target === event.currentTarget && !expenseSaving) setExpenseModalOpen(false);
      }}>
        <div className="modal-card">
          <div className="modal-heading">
            <div>
              <h2>{expenseEditing ? "Edit Expense" : "Add New Expense"}</h2>
              <p>{expenseEditing ? "Update the pending expense details." : "New expenses are submitted with pending approval status."}</p>
            </div>
            <button type="button" className="close-modal" onClick={() => !expenseSaving && setExpenseModalOpen(false)} disabled={expenseSaving} aria-label="Close expense form">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={saveExpense}>
            <div className="form-grid">
              <label>
                Event <span>*</span>
                <select required value={expenseForm.event_id} onChange={(event) => setExpenseForm({ ...expenseForm, event_id: event.target.value })}>
                  <option value="">Select event</option>
                  {events.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <label>
                Expense Category <span>*</span>
                <select required value={expenseForm.expense_category} onChange={(event) => setExpenseForm({ ...expenseForm, expense_category: event.target.value })}>
                  <option value="">Select category</option>
                  {["Catering", "Venue", "Decoration", "Equipment", "Transportation", "Marketing", "Printing", "Accommodation", "Other"].map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
              </label>
              <label>
                Amount (₹) <span>*</span>
                <input type="number" min="0.01" step="0.01" required value={expenseForm.amount} onChange={(event) => setExpenseForm({ ...expenseForm, amount: event.target.value })} />
              </label>
              <label>
                Expense Date <span>*</span>
                <input type="date" required value={expenseForm.expense_date} onChange={(event) => setExpenseForm({ ...expenseForm, expense_date: event.target.value })} />
              </label>
              <label className="full-width">
                Description
                <textarea rows="3" value={expenseForm.description} onChange={(event) => setExpenseForm({ ...expenseForm, description: event.target.value })} placeholder="Enter details about this expense" />
              </label>
            </div>
            {expenseError && <p className="budget-feedback budget-error">{expenseError}</p>}
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setExpenseModalOpen(false)} disabled={expenseSaving}>Cancel</button>
              <button type="submit" className="primary-button" disabled={expenseSaving || events.length === 0}>{expenseSaving ? "Saving..." : expenseEditing ? "Update Expense" : "Save Expense"}</button>
            </div>
          </form>
        </div>
      </div>
    )}

    {selectedTicket && (
      <div className="ticket-print-overlay">
        <div className="ticket-print-card">
          <h1>{applicationSettings.applicationName || "EventSphere"}</h1>
          <h2>Event Admission Ticket</h2>
          <div className="ticket-qr">
            <QRCodeSVG
              value={String(selectedTicket.ticket_code || "")}
              size={220}
              level="M"
              includeMargin
            />
          </div>
          <div className="ticket-details">
            <p><strong>Attendee:</strong> {selectedTicket.full_name || "—"}</p>
            <p><strong>Event:</strong> {selectedTicket.event_name || "—"}</p>
            <p><strong>Email:</strong> {selectedTicket.email || "—"}</p>
            <p><strong>Phone:</strong> {selectedTicket.phone || "—"}</p>
            <p><strong>Category:</strong> {selectedTicket.attendee_category || "General"}</p>
            <p><strong>Ticket Code:</strong> {selectedTicket.ticket_code || "—"}</p>
            <p><strong>Status:</strong> {selectedTicket.registration_status || "—"}</p>
          </div>
          <p className="ticket-note">Please present this QR code at event entry.</p>
          <div className="ticket-print-actions no-print">
            <button type="button" className="primary-button" onClick={() => window.print()}>Print Ticket</button>
            <button type="button" className="secondary-button" onClick={() => setSelectedTicket(null)}>Close</button>
          </div>
        </div>
      </div>
    )}
    </div>
  );
}
