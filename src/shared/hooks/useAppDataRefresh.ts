import { useEffect, useRef } from "react";

const APP_DATA_REFRESH_EVENT = "iqra:refresh-data";

export function dispatchAppDataRefresh(): void {
  window.dispatchEvent(new Event(APP_DATA_REFRESH_EVENT));
}

export function useAppDataRefresh(
  refetch: () => void | Promise<void>,
): void {
  const refetchRef = useRef(refetch);

  useEffect(() => {
    refetchRef.current = refetch;
  }, [refetch]);

  useEffect(() => {
    const handleRefresh = () => {
      void refetchRef.current();
    };
    window.addEventListener(APP_DATA_REFRESH_EVENT, handleRefresh);
    return () =>
      window.removeEventListener(APP_DATA_REFRESH_EVENT, handleRefresh);
  }, []);
}
