import { useCallback, useEffect, useMemo, useState } from "react";
import type React from "react";
import Docxtemplater from "docxtemplater";
import PizZip from "pizzip";
import clearanceTemplateUrl from "../../sources/clearance_form.docx?url";
import type {
  ClearanceApprovalRole,
  ClearanceForm,
} from "../../types/index.js";
import { useAuth } from "../../context/AuthContext.js";
import { useLanguage } from "../../context/LanguageContext.js";
import { useAppDataRefresh } from "../../shared/hooks/useAppDataRefresh.js";

const approvalRoles: {
  role: ClearanceApprovalRole;
  userField:
    | "issuerId"
    | "representativeUserId"
    | "administrativeAffairsUserId"
    | "accountantUserId";
}[] = [
  { role: "employee", userField: "issuerId" },
  { role: "representative", userField: "representativeUserId" },
  { role: "administrativeAffairs", userField: "administrativeAffairsUserId" },
  { role: "accountant", userField: "accountantUserId" },
];

export function isComplete(form: ClearanceForm): boolean {
  return approvalRoles.every((item) => Boolean(form.approvals[item.role]));
}

function formatDocumentDate(value: string): string {
  const [year, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

function formatApproval(approvedAt: string, userName: string): string {
  return `${userName} — ${approvedAt.slice(0, 16).replace("T", " ")}`;
}

function escapeFilename(value: string): string {
  return value.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").trim() || "employee";
}

function templateValues(form: ClearanceForm, t: (key: string) => string) {
  const answer = (value: boolean) => t(value ? "common.yes" : "common.no");
  const employeeApproval = form.approvals.employee;
  const representativeApproval = form.approvals.representative;
  const affairsApproval = form.approvals.administrativeAffairs;
  const accountantApproval = form.approvals.accountant;
  if (
    !employeeApproval ||
    !representativeApproval ||
    !affairsApproval ||
    !accountantApproval
  ) {
    throw new Error(
      "All clearance approvals are required before generating the form.",
    );
  }

  return {
    issuer_name: form.issuerName,
    employee_name: form.employeeName,
    work_start_date: formatDocumentDate(form.workStartDate),
    work_end_date: formatDocumentDate(form.workEndDate),
    dropping_reason: form.droppingReason,
    id_returned: answer(form.idReturned),
    stamp_returned: answer(form.stampReturned),
    devices_returned: answer(form.devicesReturned),
    docs_returned: answer(form.docsReturned),
    sns_returned: answer(form.snsReturned),
    wp_tg_groups_left: answer(form.wpTgGroupsLeft),
    privacy_consent: answer(form.privacyConsent),
    numbers_emails_returned: answer(form.numbersEmailsReturned),
    cash_invoices_returned: answer(form.cashInvoicesReturned),
    paid_org_debt: answer(form.paidOrgDebt),
    employee_rights_received: answer(form.employeeRightsReceived),
    org_representative_name: form.representativeName,
    administrative_affairs_name: form.administrativeAffairsName,
    accountant_name: form.accountantName,
    rep_signature: formatApproval(
      representativeApproval.approvedAt,
      representativeApproval.userName,
    ),
    emp_signature: `${t("clearance.approved_on_behalf")} ${formatApproval(
      employeeApproval.approvedAt,
      employeeApproval.userName,
    )}`,
    affairs_signature: formatApproval(
      affairsApproval.approvedAt,
      affairsApproval.userName,
    ),
    acc_signature: formatApproval(
      accountantApproval.approvedAt,
      accountantApproval.userName,
    ),
    clearance_date: formatDocumentDate(form.clearanceDate),
  };
}

export function useClearances(focusId?: string) {
  const { authFetch } = useAuth();
  const { t } = useLanguage();
  const [forms, setForms] = useState<ClearanceForm[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadForms = useCallback(async () => {
    setError("");
    setIsLoading(true);
    try {
      const response = await authFetch("/api/clearances");
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || t("clearance.load_error"));
      if (!Array.isArray(data.forms))
        throw new Error(t("clearance.load_error"));
      setForms(data.forms);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : t("clearance.load_error"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [authFetch, t]);

  useEffect(() => {
    void loadForms();
  }, [loadForms]);

  useAppDataRefresh(loadForms);

  useEffect(() => {
    if (!focusId) return;
    document.getElementById(`clearance-${focusId}`)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [focusId, forms]);

  const pendingCount = useMemo(
    () => forms.filter((form) => !isComplete(form)).length,
    [forms],
  );

  const approve = async (
    form: ClearanceForm,
    role: Exclude<ClearanceApprovalRole, "employee">,
  ) => {
    setBusyId(form.id);
    setError("");
    setNotice("");
    try {
      const response = await authFetch(`/api/clearances/${form.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || t("clearance.approval_error"));
      if (!data.form) throw new Error(t("clearance.approval_error"));
      setForms((current) =>
        current.map((item) => (item.id === form.id ? data.form : item)),
      );
      setNotice(t("clearance.approved"));
    } catch (approvalError) {
      setError(
        approvalError instanceof Error
          ? approvalError.message
          : t("clearance.approval_error"),
      );
    } finally {
      setBusyId("");
    }
  };

  const downloadForm = async (form: ClearanceForm) => {
    setBusyId(form.id);
    setError("");
    try {
      const response = await fetch(clearanceTemplateUrl);
      if (!response.ok) throw new Error(t("clearance.template_error"));
      const zip = new PizZip(new Uint8Array(await response.arrayBuffer()));
      const doc = new Docxtemplater(zip, {
        delimiters: { start: "[", end: "]" },
        linebreaks: true,
        paragraphLoop: true,
      });
      doc.render(templateValues(form, t));
      const blob = doc.getZip().generate({
        type: "blob",
        mimeType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
      const url = URL.createObjectURL(blob);
      const link = window.document.createElement("a");
      link.href = url;
      link.download = `clearance_${escapeFilename(form.employeeName)}_${form.clearanceDate}.docx`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (downloadError) {
      setError(
        downloadError instanceof Error
          ? downloadError.message
          : t("clearance.template_error"),
      );
    } finally {
      setBusyId("");
    }
  };

  const handleApproveClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const { formId, role } = event.currentTarget.dataset;
    const form = forms.find((item) => item.id === formId);
    if (
      form &&
      (role === "representative" ||
        role === "administrativeAffairs" ||
        role === "accountant")
    ) {
      void approve(form, role);
    }
  };

  const handleDownloadClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const form = forms.find(
      (item) => item.id === event.currentTarget.dataset.formId,
    );
    if (form) void downloadForm(form);
  };

  const handleRefreshClick = () => {
    void loadForms();
  };

  return {
    forms,
    isLoading,
    busyId,
    error,
    notice,
    pendingCount,
    loadForms,
    handleRefreshClick,
    approve,
    downloadForm,
    handleApproveClick,
    handleDownloadClick,
  };
}
