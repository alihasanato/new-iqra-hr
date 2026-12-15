import React from "react";
import { Calendar, Clock, Plus, X } from "lucide-react";
import { Employee } from "../../types/index.js";
import { SearchableSelect } from "../../shared/components/SearchableSelect.js";
import { Pagination } from "../../shared/components/Pagination.js";
import { useAttendanceView } from "../hooks/useAttendanceView.js";

export interface AttendanceViewProps {
  employees: Employee[];
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  employees,
}) => {
  const {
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
    canManageAttendance,
    t,
    isRtl,
    employeeOptions,
    searchEmployeeOptions,
    currentPage,
    totalPages,
  } = useAttendanceView({ employees });
  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-200">
      {/* Top Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {isRtl ? "حضور على رأس العمل" : "Active / Present"}
          </span>
          <div className="text-xl font-bold text-cyan-600 dark:text-cyan-400 font-mono mt-1 tabular-nums">
            {presentCount}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {isRtl ? "تأخير مسجل" : "Late Arrivals"}
          </span>
          <div className="text-xl font-bold text-amber-600 dark:text-amber-400 font-mono mt-1 tabular-nums">
            {lateCount}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {isRtl ? "إجازات معتمدة" : "Approved Leaves"}
          </span>
          <div className="text-xl font-bold text-slate-700 dark:text-slate-300 font-mono mt-1 tabular-nums">
            {leaveCount}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm transition-colors">
          <span className="text-slate-500 dark:text-slate-400 text-xs block">
            {isRtl ? "ساعات العمل المنجزة" : "Logged Hours"}
          </span>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-1 tabular-nums">
            {formattedTotalHours} {isRtl ? "ساعة" : "hrs"}
          </div>
        </div>
      </div>

      {/* Filter and Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-56">
            <SearchableSelect
              value={selectedEmployee}
              onChange={handleSelectedEmployeeChange}
              options={[
                {
                  value: "ALL",
                  label: isRtl
                    ? "جميع الموظفين (All Employees)"
                    : "All Employees",
                },
                ...employeeOptions,
              ]}
              searchOptions={searchEmployeeOptions}
              pinnedOptionValues={["ALL"]}
              placeholder={isRtl ? "تصفية بالموظف..." : "Filter by employee..."}
            />
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={handleDateChange}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-cyan-500 font-mono shadow-xs"
            />
            {selectedDate && (
              <button
                onClick={handleClearDate}
                className="text-xs text-cyan-600 dark:text-cyan-400 hover:underline"
              >
                {t("action.clear")}
              </button>
            )}
          </div>
        </div>

        {canManageAttendance && (
          <button
            onClick={handleToggleLogForm}
            className="flex items-center gap-1.5 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold rounded-lg transition-colors shadow-sm shadow-cyan-500/20"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>
              {showLogForm
                ? isRtl
                  ? "إغلاق نموذج التسجيل"
                  : "Close Form"
                : isRtl
                  ? "تسجيل حضور جديد"
                  : "Log Attendance"}
            </span>
          </button>
        )}
      </div>

      {/* In-Page Add Attendance Card (Replaced Modal with In-Page Section) */}
      {showLogForm && (
        <div className="bg-white dark:bg-slate-900 border border-cyan-200 dark:border-cyan-900/60 rounded-2xl p-6 shadow-md transition-colors animate-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>
                {isRtl
                  ? "تسجيل حركة دوام يومية جديدة"
                  : "Record Daily Attendance Log"}
              </span>
            </h3>
            <button
              onClick={handleCloseLogForm}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form
            onSubmit={handleLogAttendance}
            className="space-y-4 text-xs text-slate-700 dark:text-slate-300"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {t("field.fullName")} *
                </label>
                <SearchableSelect
                  value={formEmployeeId}
                  onChange={handleFormEmployeeChange}
                  options={employeeOptions}
                  searchOptions={searchEmployeeOptions}
                  placeholder={
                    isRtl
                      ? "ابحث واختر الموظف..."
                      : "Search & select employee..."
                  }
                  searchPlaceholder={
                    isRtl
                      ? "اكتب اسم الموظف أو الكود..."
                      : "Type employee name or ID..."
                  }
                  required
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  التاريخ *
                </label>
                <input
                  type="date"
                  required
                  value={formDate}
                  onChange={handleFormDateChange}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-cyan-500 shadow-xs"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  {t("field.status")}
                </label>
                <select
                  value={formStatus}
                  onChange={handleFormStatusChange}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 shadow-xs font-semibold"
                >
                  <option value="Present">حاضر (Present)</option>
                  <option value="Late">متأخر (Late)</option>
                  <option value="Absent">غائب (Absent)</option>
                  <option value="On Leave">في إجازة (On Leave)</option>
                  <option value="Remote">عن بعد (Remote)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  وقت الحضور (Check In)
                </label>
                <input
                  type="time"
                  value={formCheckIn}
                  onChange={handleCheckInChange}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-cyan-500 shadow-xs"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  وقت الانصراف (Check Out)
                </label>
                <input
                  type="time"
                  value={formCheckOut}
                  onChange={handleCheckOutChange}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-cyan-500 shadow-xs"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
                  ملاحظات التحقق
                </label>
                <input
                  type="text"
                  placeholder="ملاحظات الحضور أو التبرير"
                  value={formNotes}
                  onChange={handleNotesChange}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 shadow-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleCloseLogForm}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold"
              >
                {t("action.cancel")}
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !formEmployeeId}
                className="px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg text-xs shadow-md disabled:opacity-50"
              >
                {isSubmitting
                  ? t("app.saving")
                  : isRtl
                    ? "تسجيل وحفظ الدوام"
                    : "Record Attendance"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Attendance Grid Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 text-slate-600 dark:text-slate-400 font-semibold tracking-wide">
                <th className="py-3 px-4">التاريخ</th>
                <th className="py-3 px-4">كود الموظف</th>
                <th className="py-3 px-4">الاسم الكامل</th>
                <th className="py-3 px-4">الحضور</th>
                <th className="py-3 px-4">الانصراف</th>
                <th className="py-3 px-4">ساعات العمل</th>
                <th className="py-3 px-4">الحالة</th>
                <th className="py-3 px-4 text-right">ملاحظات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    جاري تحميل سجل الدوام...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    لا توجد سجلات دوام مطابقة للتصفية.
                  </td>
                </tr>
              ) : (
                attendancePageRows.map((rec) => (
                  <tr
                    key={rec.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {rec.date}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-cyan-700 dark:text-cyan-400 whitespace-nowrap">
                      {rec.employeeId}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100">
                      {rec.employeeName}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">
                      {rec.checkIn || "—"}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">
                      {rec.checkOut || "—"}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-800 dark:text-slate-200">
                      {rec.hoursWorkedLabel}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${rec.statusClassName}`}
                      >
                        {rec.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-500 dark:text-slate-400">
                      {rec.notes || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={filtered.length}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      </div>
    </div>
  );
};
