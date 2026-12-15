import React, { useId } from "react";
import {
  getStoredFileName,
  useEmployeeFileInput,
} from "../hooks/useEmployeeFileInput.js";

interface EmployeeFileInputProps {
  label: string;
  value: string;
  accept: string;
  allowedTypes: string[];
  isRtl: boolean;
  className: string;
  previewImage?: boolean;
  onChange: (value: string) => void;
}

export const EmployeeFileInput: React.FC<EmployeeFileInputProps> = ({
  label,
  value,
  accept,
  allowedTypes,
  isRtl,
  className,
  previewImage = false,
  onChange,
}) => {
  const inputId = useId();
  const {
    inputRef,
    selectedFileName,
    error,
    storedFileName,
    handleFileChange,
    clearFile,
  } = useEmployeeFileInput(value, allowedTypes, isRtl, onChange);

  return (
    <div>
      <label htmlFor={inputId} className="mb-1 block font-semibold">
        {label}
      </label>
      {previewImage && value.startsWith("data:image/") && (
        <img
          src={value}
          alt={isRtl ? "معاينة الصورة الشخصية" : "Profile photo preview"}
          className="mb-2 h-16 w-16 rounded-full border border-slate-300 object-cover dark:border-slate-700"
        />
      )}
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className={className}
      />
      <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
        {isRtl
          ? "الحد الأقصى لحجم الملف 4 ميغابايت."
          : "Maximum file size: 4 MB."}
      </p>
      {(value || selectedFileName) && (
        <div className="mt-1 flex items-center justify-between gap-2">
          <span className="truncate text-[11px] text-cyan-700 dark:text-cyan-400">
            {selectedFileName ||
              storedFileName ||
              (isRtl ? "ملف محفوظ" : "Saved file")}
          </span>
          <button
            type="button"
            onClick={clearFile}
            className="shrink-0 text-[11px] text-rose-600 hover:underline dark:text-rose-400"
          >
            {isRtl ? "إزالة" : "Remove"}
          </button>
        </div>
      )}
      {error && (
        <p
          role="alert"
          className="mt-1 text-[11px] text-rose-600 dark:text-rose-400"
        >
          {error}
        </p>
      )}
    </div>
  );
};

export const EmployeeFileLink: React.FC<{
  value: string;
  isRtl: boolean;
}> = ({ value, isRtl }) => {
  if (!value) return <>—</>;

  const fileName = getStoredFileName(value);
  if (!value.startsWith("data:")) {
    return <span className="truncate">{value}</span>;
  }

  return (
    <a
      href={value}
      download={fileName || (isRtl ? "ملف الموظف" : "employee-file")}
      target="_blank"
      rel="noreferrer"
      className="truncate text-cyan-600 hover:underline dark:text-cyan-400"
    >
      {fileName || (isRtl ? "تنزيل الملف" : "Download file")}
    </a>
  );
};
