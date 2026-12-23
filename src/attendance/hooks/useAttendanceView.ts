import { useState, useEffect } from "react";
import type { ChangeEvent } from "react";
import { AttendanceRecord } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { usePagination } from "../../shared/hooks/usePagination.js";
import { usePersistentState } from "../../shared/hooks/usePersistentState.js";
import { useEmployeeSearchOptions } from "../../shared/hooks/useEmployeeSearchOptions.js";
import { useAppDataRefresh } from "../../shared/hooks/useAppDataRefresh.js";
import type { AttendanceViewProps } from "../components/AttendanceView.js";

export const useAttendanceView = (props: AttendanceViewProps) => {
  const { employees } = props;

  const { canManageAttendance, authFetch } = useAuth();
  const { t, isRtl } = useLanguage();
  const { employeeOptions, searchEmployeeOptions } =
    useEmployeeSearchOptions(employees);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showLogForm, setShowLogForm] = useState(false);
  const [selectedDate, setSelectedDate] = usePersistentState(
    "iqra_hr.attendance.date",
    "",
  );
  const [selectedEmployee, setSelectedEmployee] = usePersistentState(
    "iqra_hr.attendance.employee",
    "ALL",
  );
  const [pageSize, setPageSize] = usePersistentState(
    "iqra_hr.attendance.pageSize",
    25,
  );

  // New record form state
  const [formEmployeeId, setFormEmployeeId] = useState("");
  const [formDate, setFormDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [formCheckIn, setFormCheckIn] = useState("08:00");
  const [formCheckOut, setFormCheckOut] = useState("16:00");
  const [formStatus, setFormStatus] = useState<
    "Present" | "Late" | "Absent" | "On Leave" | "Remote"
  >("Present");
  const [formNotes, setFormNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchAttendance = async () => {
    setIsLoading(true);
    try {
      const res = await authFetch("/api/attendance");
      const data = await res.json();
      if (data.attendance) {
        setAttendance(data.attendance);
      }
    } catch (err) {
      console.error("Failed to fetch attendance:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useAppDataRefresh(fetchAttendance);

  useEffect(() => {
    fetchAttendance();
  }, []);

  const handleLogAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formEmployeeId) return;
    setIsSubmitting(true);
    try {
      const res = await authFetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: formEmployeeId,
          date: formDate,
          checkIn: formCheckIn,
          checkOut: formCheckOut,
          status: formStatus,
          notes: formNotes,
        }),
      });
      if (res.ok) {
        setShowLogForm(false);
        fetchAttendance();
      }
    } catch (err) {
      console.error("Failed to log attendance:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = attendance.filter((item) => {
    const matchesEmp =
      selectedEmployee === "ALL" || item.employeeId === selectedEmployee;
    const matchesDate = !selectedDate || item.date === selectedDate;
    return matchesEmp && matchesDate;
  });
  const { currentPage, setCurrentPage, totalPages, pageItems } = usePagination(
    filtered,
    pageSize,
    JSON.stringify([selectedDate, selectedEmployee]),
    "iqra_hr.attendance.pagination",
    isLoading,
  );

  const handleSelectedEmployeeChange = (value: string) =>
    setSelectedEmployee(value);
  const handleDateChange = (event: ChangeEvent<HTMLInputElement>) =>
    setSelectedDate(event.currentTarget.value);
  const handleClearDate = () => setSelectedDate("");
  const handleToggleLogForm = () => setShowLogForm((current) => !current);
  const handleCloseLogForm = () => setShowLogForm(false);
  const handleFormEmployeeChange = (value: string) => setFormEmployeeId(value);
  const handleFormDateChange = (event: ChangeEvent<HTMLInputElement>) =>
    setFormDate(event.currentTarget.value);
  const handleFormStatusChange = (event: ChangeEvent<HTMLSelectElement>) =>
    setFormStatus(event.currentTarget.value as AttendanceRecord["status"]);
  const handleCheckInChange = (event: ChangeEvent<HTMLInputElement>) =>
    setFormCheckIn(event.currentTarget.value);
  const handleCheckOutChange = (event: ChangeEvent<HTMLInputElement>) =>
    setFormCheckOut(event.currentTarget.value);
  const handleNotesChange = (event: ChangeEvent<HTMLInputElement>) =>
    setFormNotes(event.currentTarget.value);
  const handlePageChange = (page: number) => setCurrentPage(page);
  const handlePageSizeChange = (size: number) => setPageSize(size);

  // Calculate statistics
  const presentCount = filtered.filter(
    (a) => a.status === "Present" || a.status === "Remote",
  ).length;
  const lateCount = filtered.filter((a) => a.status === "Late").length;
  const leaveCount = filtered.filter((a) => a.status === "On Leave").length;
  const totalHours = filtered.reduce((acc, a) => acc + (a.hoursWorked || 0), 0);
  const formattedTotalHours = totalHours.toFixed(1);
  const attendancePageRows = pageItems.map((record) => ({
    ...record,
    hoursWorkedLabel: record.hoursWorked
      ? `${record.hoursWorked.toFixed(1)} h`
      : "—",
    statusClassName:
      record.status === "Present"
        ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300"
        : record.status === "Late"
          ? "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/80 text-amber-700 dark:text-amber-300"
          : "bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-300",
  }));

  return {
    fetchAttendance,
    handleLogAttendance,
    handleSelectedEmployeeChange,
    handleDateChange,
    handleClearDate,
    handleToggleLogForm,
    handleCloseLogForm,
    handleFormEmployeeChange,
    handleFormDateChange,
    handleFormStatusChange,
    handleCheckInChange,
    handleCheckOutChange,
    handleNotesChange,
    handlePageChange,
    handlePageSizeChange,
    filtered,
    presentCount,
    lateCount,
    leaveCount,
    formattedTotalHours,
    attendancePageRows,
    attendance,
    isLoading,
    showLogForm,
    selectedDate,
    selectedEmployee,
    pageSize,
    formEmployeeId,
    formDate,
    formCheckIn,
    formCheckOut,
    formStatus,
    formNotes,
    isSubmitting,
    employees,
    canManageAttendance,
    authFetch,
    t,
    isRtl,
    employeeOptions,
    searchEmployeeOptions,
    currentPage,
    totalPages,
  };
};
