import { useRef, useState } from "react";
import type { ChangeEvent } from "react";

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024;

export function getStoredFileName(value: string): string | undefined {
  const match = value.match(/;name=([^;,]+)/i);
  if (!match) return undefined;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () =>
      reject(reader.error ?? new Error("Unable to read selected file."));
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Unable to read selected file."));
        return;
      }
      resolve(
        reader.result.replace(
          ";base64,",
          `;name=${encodeURIComponent(file.name)};base64,`,
        ),
      );
    };
    reader.readAsDataURL(file);
  });
}

export function useEmployeeFileInput(
  value: string,
  allowedTypes: string[],
  isRtl: boolean,
  onChange: (value: string) => void,
) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFileName, setSelectedFileName] = useState("");
  const [error, setError] = useState("");
  const storedFileName = getStoredFileName(value);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    if (!allowedTypes.includes(file.type)) {
      setError(
        isRtl ? "نوع الملف غير مدعوم." : "This file type is not supported.",
      );
      event.target.value = "";
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError(
        isRtl
          ? "يجب ألا يتجاوز حجم الملف 4 ميغابايت."
          : "File size must not exceed 4 MB.",
      );
      event.target.value = "";
      return;
    }
    try {
      onChange(await readFile(file));
      setSelectedFileName(file.name);
      event.target.value = "";
    } catch {
      setError(
        isRtl
          ? "تعذرت قراءة الملف المحدد."
          : "Unable to read the selected file.",
      );
    }
  };

  const clearFile = () => {
    onChange("");
    setSelectedFileName("");
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  return {
    inputRef,
    selectedFileName,
    error,
    storedFileName,
    handleFileChange,
    clearFile,
  };
}
