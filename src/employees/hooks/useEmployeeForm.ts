import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import type {
  Employee,
  OrganizationCountry,
  OrganizationProject,
} from "../../types/index.js";
import { calculateWeeklyWorkingHours } from "../../utils/workingHours.js";
import { getEmployeeProjectManagerAssignmentKeys } from "../../utils/projectManagerAssignments.js";

interface UseEmployeeFormOptions {
  employee?: Employee | null;
  onSave: (
    formData: Partial<Employee>,
    andOpenAssets?: boolean,
    managedProjectAssignments?: string[],
  ) => Promise<boolean>;
  onSaved: () => void;
  isRtl: boolean;
  includeOrganizationFields?: boolean;
  countries?: OrganizationCountry[];
  projects?: OrganizationProject[];
  saveErrorFallback?: string;
}

export function useEmployeeForm({
  employee,
  onSave,
  onSaved,
  isRtl,
  includeOrganizationFields = false,
  countries = [],
  projects = [],
  saveErrorFallback = "Error occurred while saving.",
}: UseEmployeeFormOptions) {
  const isEdit = Boolean(employee);
  const [formData, setFormData] = useState<Partial<Employee>>(() => ({
    fullName: "",
    ...(includeOrganizationFields
      ? {
          countryId: "",
          cityId: "",
          officeId: "",
          projectId: "",
          subProjectId: "",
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
    section: includeOrganizationFields
      ? ""
      : "التعليم وتطوير المناهج (Education & Curriculum)",
    officeProject: includeOrganizationFields
      ? ""
      : "المقر الرئيسي (Central HQ)",
    workingPlace: "الرياض - العليا (Riyadh - Al Olaya)",
    officeLocation: "المبنى الرئيسي، جناح 402",
    jobTitle: "",
    employmentType: "Permanent",
    academicDegree: "بكالوريوس (Bachelor Degree)",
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
  const [managedProjectAssignments, setManagedProjectAssignments] = useState<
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
            countryId: employee.countryId || "",
            country: employee.country || "",
            cityId: employee.cityId || "",
            city: employee.city || "",
            officeId: employee.officeId || "",
            projectId: employee.projectId || "",
            subProjectId: employee.subProjectId || "",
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
    const selectedAssignments = employee
      ? getEmployeeProjectManagerAssignmentKeys(projects, employee.id)
      : [];
    setManagedProjectAssignments((current) =>
      current.length === selectedAssignments.length &&
      current.every((id, index) => id === selectedAssignments[index])
        ? current
        : selectedAssignments,
    );
    const isManager = Boolean(
      employee?.isManager || selectedAssignments.length > 0,
    );
    setFormData((current) =>
      current.isManager === isManager ? current : { ...current, isManager },
    );
  }, [employee?.id, employee?.isManager, includeOrganizationFields, projects]);

  useEffect(() => {
    if (!employee || !includeOrganizationFields) return;
    setFormData((current) => {
      const country = countries.find(
        (item) =>
          item.id === current.countryId || item.name === current.country,
      );
      const cityEntries = countries.flatMap((item) =>
        item.cities.map((city) => ({ ...city, countryId: item.id })),
      );
      const city =
        cityEntries.find((item) => item.id === current.cityId) ||
        cityEntries.find(
          (item) =>
            (!country || item.countryId === country.id) &&
            (item.name === current.city || item.name === current.workingPlace),
        );
      const office =
        city?.offices.find((item) => item.id === current.officeId) ||
        city?.offices.find((item) => item.name === current.officeLocation);
      const project = projects.find(
        (item) =>
          item.id === current.projectId || item.name === current.officeProject,
      );
      const next = {
        ...current,
        countryId: current.countryId || country?.id || "",
        cityId: current.cityId || city?.id || "",
        officeId: current.officeId || office?.id || "",
        projectId: current.projectId || project?.id || "",
      };
      return next.countryId === current.countryId &&
        next.cityId === current.cityId &&
        next.officeId === current.officeId &&
        next.projectId === current.projectId
        ? current
        : next;
    });
  }, [employee, includeOrganizationFields, countries, projects]);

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
  const handleManagerChange = (isManager: boolean) => {
    managerSelectionDirty.current = true;
    handleChange("isManager", isManager);
    if (!isManager) setManagedProjectAssignments([]);
  };
  const handleManagedProjectsChange = (assignments: string[]) => {
    managerSelectionDirty.current = true;
    setManagedProjectAssignments(assignments);
    if (assignments.length > 0) handleChange("isManager", true);
  };
  const valueChangeHandlers = {
    avatarUrl: (value: string) => handleChange("avatarUrl", value),
    certificateFile: (value: string) => handleChange("certificateFile", value),
    resumeFile: (value: string) => handleChange("resumeFile", value),
  };
  const handleProjectChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const project = projects.find(
      (item) => item.id === event.currentTarget.value,
    );
    handleChange("projectId", event.currentTarget.value);
    handleChange("subProjectId", "");
    handleChange("section", project?.name || "");
    handleChange("officeProject", "");
  };
  const handleSubProjectChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const subProject = selectedProject?.subProjects?.find(
      (item) => item.id === event.currentTarget.value,
    );
    handleChange("subProjectId", event.currentTarget.value);
    handleChange("officeProject", subProject?.name || "");
  };
  const handleCountryChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const country = countries.find(
      (item) => item.id === event.currentTarget.value,
    );
    handleChange("countryId", event.currentTarget.value);
    handleChange("country", country?.name || "");
    handleChange("cityId", "");
    handleChange("city", "");
    handleChange("workingPlace", "");
    handleChange("officeId", "");
    handleChange("officeLocation", "");
  };
  const handleCityChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const city = selectedCountry?.cities.find(
      (item) => item.id === event.currentTarget.value,
    );
    handleChange("cityId", event.currentTarget.value);
    handleChange("city", city?.name || "");
    handleChange("officeId", "");
    handleChange("officeLocation", "");
    handleChange("workingPlace", city?.name || "");
  };
  const handleOfficeChange = (event: ChangeEvent<HTMLSelectElement>) => {
    handleChange("officeId", event.currentTarget.value);
    const office = selectedCity?.offices.find(
      (item) => item.id === event.currentTarget.value,
    );
    handleChange("officeLocation", office?.name || "");
  };
  const handleAssetsOptionChange = (event: ChangeEvent<HTMLInputElement>) =>
    setOpenAssetsAfterSave(event.currentTarget.checked);
  const selectedCountry = countries.find(
    (country) => country.id === formData.countryId,
  );
  const selectedCity = selectedCountry?.cities.find(
    (city) => city.id === formData.cityId,
  );
  const selectedProject = projects.find(
    (project) => project.id === formData.projectId,
  );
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
        isRtl
          ? "يرجى تعبئة الحقول الإلزامية: الاسم الكامل والمسمى الوظيفي."
          : "Please fill in required fields: Full Name and Job Title.",
      );
      return;
    }
    setIsSubmitting(true);
    try {
      const saved = await onSave(
        formData,
        openAssetsAfterSave,
        includeOrganizationFields ? managedProjectAssignments : undefined,
      );
      if (saved) {
        onSaved();
      } else {
        setError(
          isRtl
            ? "تعذر حفظ سجل الموظف. تحقق من اتصال الخادم أو صلاحيات الدور."
            : "Failed to save employee. Check server response or role permissions.",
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
    handleManagerChange,
    handleManagedProjectsChange,
    managedProjectAssignments,
    valueChangeHandlers,
    handleAssetsOptionChange,
    handleProjectChange,
    handleSubProjectChange,
    handleCountryChange,
    handleCityChange,
    handleOfficeChange,
    handleSubmit,
    openAssetsAfterSave,
    setOpenAssetsAfterSave,
    isSubmitting,
    error,
    dutiesPreview,
    selectedCountry,
    selectedCity,
    selectedProject,
  };
}
