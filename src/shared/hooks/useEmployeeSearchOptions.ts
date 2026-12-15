import { useCallback, useMemo } from "react";
import type { Employee } from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import type { SearchableOption } from "../components/SearchableSelect.js";

const EMPLOYEE_OPTION_LIMIT = 10;

const toSearchableOption = (employee: Employee): SearchableOption => ({
  value: employee.id,
  label: employee.fullName,
  sublabel: [employee.id, employee.jobTitle, employee.section]
    .filter(Boolean)
    .join(" · "),
});

export const useEmployeeSearchOptions = (employees: Employee[]) => {
  const { authFetch } = useAuth();

  const employeeOptions = useMemo(
    () =>
      [...employees]
        .sort((a, b) =>
          (b.createdAt ?? b.updatedAt ?? "").localeCompare(
            a.createdAt ?? a.updatedAt ?? "",
          ),
        )
        .map(toSearchableOption),
    [employees],
  );

  const searchEmployeeOptions = useCallback(
    async (query: string): Promise<SearchableOption[]> => {
      const params = new URLSearchParams({
        search: query,
        limit: String(EMPLOYEE_OPTION_LIMIT),
      });
      const response = await authFetch(`/api/employees?${params}`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Unable to search employees.");
      }
      if (!Array.isArray(data.employees)) {
        throw new Error("Employee search returned an invalid response.");
      }
      return data.employees.map(toSearchableOption);
    },
    [authFetch],
  );

  return { employeeOptions, searchEmployeeOptions };
};
