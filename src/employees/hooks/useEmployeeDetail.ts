import { useMemo } from "react";
import type { Employee } from "../../types/index.js";

export function useEmployeeDetail(
  employee: Employee | null,
  onManageAssets?: (employee: Employee) => void,
  onPrintCard?: (employee: Employee) => void,
  onEdit?: (employee: Employee) => void,
) {
  const dutiesList = useMemo(
    () =>
      employee?.jobDuties
        ? employee.jobDuties
            .split(/[,،]/)
            .map((duty) => duty.trim())
            .filter(Boolean)
        : [],
    [employee?.jobDuties],
  );

  return {
    dutiesList,
    handleManageAssets: () => {
      if (employee) onManageAssets?.(employee);
    },
    handlePrintCard: () => {
      if (employee) onPrintCard?.(employee);
    },
    handleEdit: () => {
      if (employee) onEdit?.(employee);
    },
  };
}
