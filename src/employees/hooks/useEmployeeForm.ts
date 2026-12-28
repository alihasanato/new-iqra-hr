import { getTranslation } from "../../context/LanguageContext.js";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import type { Employee, OrganizationNode } from "../../types/index.js";
import { calculateWeeklyWorkingHours } from "../../utils/workingHours.js";
import { getManagedOrganizationNodeIds } from "../../utils/organizationTree.js";

interface UseEmployeeFormOptions {
  employee?: Employee | null;
  onSave: (
    formData: Partial<Employee>,
    andOpenAssets?: boolean,
    managedOrganizationNodes?: string[],
  ) => Promise<boolean>;
  onSaved: () => void;
  isRtl: boolean;
  includeOrganizationFields?: boolean;
  organizationNodes?: OrganizationNode[];
  saveErrorFallback?: string;
}

export function useEmployeeForm({
  employee,
  onSave,
  onSaved,
  isRtl,
  includeOrganizationFields = false,
  organizationNodes = [],
  saveErrorFallback = "Error occurred while saving.",
}: UseEmployeeFormOptions) {
  const isEdit = Boolean(employee);
  const [formData, setFormData] = useState<Partial<Employee>>(() => ({
    fullName: "",
    ...(includeOrganizationFields
      ? {
          organizationNodeId: "",
          isManager: false,
          annualVacationLimitDays: 21,
        }
      : {}),
    personalEmail: "",
    orgEmail: "",
    phone: "",
    gender: "Male",
    birthPlace: "",
    birthDate: "",
    currentResidence: "",
    maritalStatus: "Single",
    weeklyWorkingDays: 5,
    weeklyWorkingHours: 40,
    workingHours: "08:00 - 16:00",
    idNumber: "",
    workingStartDate: new Date().toISOString().split("T")[0],
    section: "",
    officeProject: "",
    workingPlace: "",
    officeLocation: "",
    jobTitle: "",
    employmentType: "Permanent",
    academicDegree: getTranslation(
      "form.default_academic_degree",
      isRtl ? "ar" : "en",
    ),
    certificateIssuer: "",
    certificateFile: "",
    collegeDepartment: "",
    skills: "",
    jobDuties: "",
    englishLevel: 4,
    baseSalary: "$3,800",
    resumeFile: "",
    avatarUrl: "",
    status: "Active",
  }));
  const [openAssetsAfterSave, setOpenAssetsAfterSave] = useState(!isEdit);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [managedOrganizationNodes, setManagedOrganizationNodes] = useState<
    string[]
  >([]);
  const managerSelectionDirty = useRef(false);
  const managerSelectionEmployeeId = useRef(employee?.id);

  useEffect(() => {
    if (!employee) return;
    setFormData({
      fullName: employee.fullName || "",
      ...(includeOrganizationFields
        ? {
            organizationNodeId: employee.organizationNodeId || "",
            isManager: employee.isManager || false,
            annualVacationLimitDays: employee.annualVacationLimitDays ?? 21,
          }
        : {}),
      personalEmail: employee.personalEmail.startsWith("••••")
        ? ""
        : employee.personalEmail,
      orgEmail: employee.orgEmail || "",
      phone: employee.phone || "",
      gender: employee.gender || "Male",
      birthPlace: employee.birthPlace || "",
      birthDate: employee.birthDate || "",
      currentResidence: employee.currentResidence || "",
      maritalStatus: employee.maritalStatus || "Single",
      weeklyWorkingDays: employee.weeklyWorkingDays ?? 5,
      workingHours: employee.workingHours || "08:00 - 16:00",
      weeklyWorkingHours: calculateWeeklyWorkingHours(
        employee.weeklyWorkingDays ?? 5,
        employee.workingHours || "08:00 - 16:00",
      ),
      idNumber: employee.idNumber.startsWith("••••") ? "" : employee.idNumber,
      workingStartDate: employee.workingStartDate || "",
      section: employee.section || "",
      officeProject: employee.officeProject || "",
      workingPlace: employee.workingPlace || "",
      officeLocation: employee.officeLocation || "",
      jobTitle: employee.jobTitle || "",
      employmentType: employee.employmentType || "Permanent",
      academicDegree: employee.academicDegree || "",
      certificateIssuer: employee.certificateIssuer || "",
      certificateFile: employee.certificateFile || "",
      collegeDepartment: employee.collegeDepartment || "",
      skills: employee.skills || "",
      jobDuties: employee.jobDuties || "",
      englishLevel: employee.englishLevel ?? 3,
      baseSalary: employee.baseSalary.startsWith("••••")
        ? ""
        : employee.baseSalary,
      resumeFile: employee.resumeFile || "",
      avatarUrl: employee.avatarUrl || "",
      status: employee.status || "Active",
    });
  }, [employee, includeOrganizationFields]);

  useEffect(() => {
    if (managerSelectionEmployeeId.current !== employee?.id) {
      managerSelectionEmployeeId.current = employee?.id;
      managerSelectionDirty.current = false;
    }
    if (!includeOrganizationFields || managerSelectionDirty.current) return;
    const selected = employee
      ? getManagedOrganizationNodeIds(organizationNodes, employee.id)
      : [];
    setManagedOrganizationNodes((current) =>
      current.length === selected.length &&
      current.every((id, index) => id === selected[index])
        ? current
        : selected,
    );
    setFormData((current) => {
      const isManager = selected.length > 0;
      return current.isManager === isManager
        ? current
        : { ...current, isManager };
    });
  }, [employee?.id, includeOrganizationFields, organizationNodes]);

  const handleChange = (field: keyof Employee, value: unknown) => {
    setFormData((previous) => {
      const next = { ...previous, [field]: value };
      if (field === "weeklyWorkingDays" || field === "workingHours") {
        next.weeklyWorkingHours = calculateWeeklyWorkingHours(
          Number(next.weeklyWorkingDays ?? 5),
          String(next.workingHours || "08:00 - 16:00"),
        );
      }
      return next;
    });
  };
  const handleFieldChange = (
    event: ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const field = event.currentTarget.dataset.field as
      | keyof Employee
      | undefined;
    if (!field) return;
    const input = event.currentTarget as HTMLInputElement;
    const valueType = input.dataset.valueType;
    const value =
      valueType === "number"
        ? Number(input.value)
        : valueType === "checkbox"
          ? input.checked
          : input.value;
    handleChange(field, value);
  };
  const handleManagedOrganizationNodesChange = (nodeIds: string[]) => {
    managerSelectionDirty.current = true;
    setManagedOrganizationNodes(nodeIds);
    handleChange("isManager", nodeIds.length > 0);
  };
  const handleOrganizationNodeChange = (
    event: ChangeEvent<HTMLSelectElement>,
  ) => {
    handleChange("organizationNodeId", event.currentTarget.value);
  };
  const valueChangeHandlers = {
    avatarUrl: (value: string) => handleChange("avatarUrl", value),
    certificateFile: (value: string) => handleChange("certificateFile", value),
    resumeFile: (value: string) => handleChange("resumeFile", value),
  };
  const handleAssetsOptionChange = (event: ChangeEvent<HTMLInputElement>) =>
    setOpenAssetsAfterSave(event.currentTarget.checked);
  const dutiesPreview = useMemo(
    () =>
      formData.jobDuties
        ? formData.jobDuties
            .split(/[,،]/)
            .map((duty) => duty.trim())
            .filter(Boolean)
        : [],
    [formData.jobDuties],
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!formData.fullName || !formData.jobTitle) {
      setError(
        getTranslation("ui.inline.please_fill_in_required_fields_full_name_and_job", isRtl ? "ar" : "en"),
      );
      return;
    }
    setIsSubmitting(true);
    try {
      const saved = await onSave(
        formData,
        openAssetsAfterSave,
        includeOrganizationFields ? managedOrganizationNodes : undefined,
      );
      if (saved) {
        onSaved();
      } else {
        setError(
          getTranslation("ui.inline.failed_to_save_employee_check_server_response_or", isRtl ? "ar" : "en"),
        );
      }
    } catch (saveError) {
      setError((saveError as Error)?.message || saveErrorFallback);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    isEdit,
    formData,
    handleChange,
    handleFieldChange,
    handleManagedOrganizationNodesChange,
    managedOrganizationNodes,
    handleOrganizationNodeChange,
    valueChangeHandlers,
    handleAssetsOptionChange,
    handleSubmit,
    openAssetsAfterSave,
    setOpenAssetsAfterSave,
    isSubmitting,
    error,
    dutiesPreview,
  };
}
