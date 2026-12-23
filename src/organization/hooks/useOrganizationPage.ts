import { useCallback, useEffect, useMemo, useState } from "react";
import type React from "react";
import type {
  OrganizationCity,
  OrganizationCountry,
  OrganizationManager,
  OrganizationOffice,
  OrganizationProject,
} from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { useAppDataRefresh } from "../../shared/hooks/useAppDataRefresh.js";

const makeId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function useOrganizationPage() {
  const { authFetch, user } = useAuth();
  const { t } = useLanguage();
  const canManage =
    user?.permissions.includes("users:manage") || user?.role === "super_admin";
  const [countries, setCountries] = useState<OrganizationCountry[]>([]);
  const [projects, setProjects] = useState<OrganizationProject[]>([]);
  const [managers, setManagers] = useState<OrganizationManager[]>([]);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<"structure" | "projects">("structure");

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const response = await authFetch("/api/organization");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t("org.load_error"));
      setCountries(data.countries ?? []);
      setProjects(data.projects ?? []);
      setManagers(data.managers ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("org.load_error"));
    } finally {
      setBusy(false);
    }
  }, [authFetch, t]);
  useEffect(() => {
    void load();
  }, [load]);

  useAppDataRefresh(load);

  const updateCountry = (
    countryId: string,
    update: Partial<OrganizationCountry>,
  ) =>
    setCountries((prev) =>
      prev.map((country) =>
        country.id === countryId ? { ...country, ...update } : country,
      ),
    );
  const updateCity = (
    countryId: string,
    cityId: string,
    update: Partial<OrganizationCity>,
  ) =>
    setCountries((prev) =>
      prev.map((country) =>
        country.id !== countryId
          ? country
          : {
              ...country,
              cities: country.cities.map((city) =>
                city.id === cityId ? { ...city, ...update } : city,
              ),
            },
      ),
    );
  const updateOffice = (
    countryId: string,
    cityId: string,
    officeId: string,
    update: Partial<OrganizationOffice>,
  ) =>
    setCountries((prev) =>
      prev.map((country) =>
        country.id !== countryId
          ? country
          : {
              ...country,
              cities: country.cities.map((city) =>
                city.id !== cityId
                  ? city
                  : {
                      ...city,
                      offices: city.offices.map((office) =>
                        office.id === officeId
                          ? { ...office, ...update }
                          : office,
                      ),
                    },
              ),
            },
      ),
    );

  const addCountry = () =>
    setCountries((prev) => [...prev, { id: makeId(), name: "", cities: [] }]);
  const addCity = (countryId: string) => {
    const country = countries.find((item) => item.id === countryId);
    if (country) {
      updateCountry(countryId, {
        cities: [...country.cities, { id: makeId(), name: "", offices: [] }],
      });
    }
  };
  const addOffice = (countryId: string, cityId: string) => {
    const city = countries
      .find((country) => country.id === countryId)
      ?.cities.find((item) => item.id === cityId);
    if (city) {
      updateCity(countryId, cityId, {
        offices: [...city.offices, { id: makeId(), name: "" }],
      });
    }
  };
  const cityOptions = useMemo(
    () =>
      countries.flatMap((country) =>
        country.cities.map((city) => ({
          ...city,
          countryName: country.name,
        })),
      ),
    [countries],
  );
  const saveStructure = async () => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      if (
        countries.some(
          (country) =>
            !country.name.trim() ||
            country.cities.some(
              (city) =>
                !city.name.trim() ||
                !city.offices.length ||
                city.offices.some((office) => !office.name.trim()),
            ),
        )
      ) {
        throw new Error(t("org.structure_validation"));
      }
      const response = await authFetch("/api/organization/structure", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countries }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t("org.save_error"));
      setCountries(data.countries);
      const projectResponse = await authFetch("/api/organization/projects", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projects }),
      });
      const projectData = await projectResponse.json();
      if (!projectResponse.ok) {
        throw new Error(projectData.error || t("org.save_error"));
      }
      setProjects(projectData.projects ?? []);
      setNotice(t("org.saved"));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("org.save_error"));
    } finally {
      setSaving(false);
    }
  };

  const handleStructureTabClick = () => setTab("structure");
  const handleProjectsTabClick = () => setTab("projects");
  const handleSaveStructureClick = () => {
    void saveStructure();
  };
  const handleCountryNameChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const countryId = event.currentTarget.dataset.countryId;
    if (countryId)
      updateCountry(countryId, { name: event.currentTarget.value });
  };
  const handleRemoveCountryClick = (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    const countryId = event.currentTarget.dataset.countryId;
    if (countryId) {
      setCountries((current) =>
        current.filter((country) => country.id !== countryId),
      );
    }
  };
  const handleCityNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { countryId, cityId } = event.currentTarget.dataset;
    if (countryId && cityId) {
      updateCity(countryId, cityId, { name: event.currentTarget.value });
    }
  };
  const handleRemoveCityClick = (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    const { countryId, cityId } = event.currentTarget.dataset;
    if (!countryId || !cityId) return;
    const country = countries.find((item) => item.id === countryId);
    if (country) {
      updateCountry(countryId, {
        cities: country.cities.filter((city) => city.id !== cityId),
      });
    }
    setProjects((current) =>
      current.map((project) => ({
        ...project,
        cityAssignments: project.cityAssignments.filter(
          (assignment) => assignment.cityId !== cityId,
        ),
      })),
    );
  };
  const handleOfficeNameChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const { countryId, cityId, officeId } = event.currentTarget.dataset;
    if (countryId && cityId && officeId) {
      updateOffice(countryId, cityId, officeId, {
        name: event.currentTarget.value,
      });
    }
  };
  const handleRemoveOfficeClick = (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    const { countryId, cityId, officeId } = event.currentTarget.dataset;
    if (!countryId || !cityId || !officeId) return;
    const city = countries
      .find((country) => country.id === countryId)
      ?.cities.find((item) => item.id === cityId);
    if (city) {
      updateCity(countryId, cityId, {
        offices: city.offices.filter((office) => office.id !== officeId),
      });
    }
  };
  const handleAddOfficeClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const { countryId, cityId } = event.currentTarget.dataset;
    if (countryId && cityId) addOffice(countryId, cityId);
  };
  const handleAddCityClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const countryId = event.currentTarget.dataset.countryId;
    if (countryId) addCity(countryId);
  };

  return {
    canManage,
    countries,
    setCountries,
    projects,
    setProjects,
    managers,
    busy,
    saving,
    error,
    notice,
    tab,
    setTab,
    updateCountry,
    updateCity,
    updateOffice,
    addCountry,
    addCity,
    addOffice,
    cityOptions,
    saveStructure,
    handleStructureTabClick,
    handleProjectsTabClick,
    handleSaveStructureClick,
    handleCountryNameChange,
    handleRemoveCountryClick,
    handleCityNameChange,
    handleRemoveCityClick,
    handleOfficeNameChange,
    handleRemoveOfficeClick,
    handleAddOfficeClick,
    handleAddCityClick,
  };
}

export type OrganizationPageState = ReturnType<typeof useOrganizationPage>;
