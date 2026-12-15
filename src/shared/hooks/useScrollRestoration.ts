import { useLayoutEffect, type RefObject } from "react";

export function useScrollRestoration(
  containerRef: RefObject<HTMLElement | null>,
  storageKey: string,
) {
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const storedPosition = Number(localStorage.getItem(storageKey) ?? 0);
    const savedPosition =
      Number.isFinite(storedPosition) && storedPosition > 0
        ? storedPosition
        : 0;
    let restoring = savedPosition > 0;
    let userInteracted = false;
    let lastScrollTop = savedPosition;
    let saveFrame = 0;
    let restoreFrame = 0;

    const savePosition = (position = lastScrollTop) => {
      localStorage.setItem(storageKey, String(position));
    };
    const restorePosition = () => {
      if (!restoring || userInteracted) return;
      const maxScroll = Math.max(
        0,
        container.scrollHeight - container.clientHeight,
      );
      container.scrollTop = Math.min(savedPosition, maxScroll);
      if (maxScroll >= savedPosition) restoring = false;
    };
    const handleScroll = () => {
      if (restoring && !userInteracted) return;
      lastScrollTop = container.scrollTop;
      if (saveFrame) window.cancelAnimationFrame(saveFrame);
      saveFrame = window.requestAnimationFrame(() => {
        savePosition();
        saveFrame = 0;
      });
    };
    const cancelRestoreForUserInput = () => {
      if (!restoring) return;
      userInteracted = true;
      restoring = false;
      lastScrollTop = container.scrollTop;
      savePosition(lastScrollTop);
    };

    restorePosition();
    container.addEventListener("scroll", handleScroll, { passive: true });
    container.addEventListener("wheel", cancelRestoreForUserInput, {
      passive: true,
    });
    container.addEventListener("touchstart", cancelRestoreForUserInput, {
      passive: true,
    });

    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(restorePosition);
    const observeChildren = () => {
      for (const child of Array.from(container.children)) {
        if (child instanceof HTMLElement) resizeObserver?.observe(child);
      }
    };
    observeChildren();

    const mutationObserver = new MutationObserver(() => {
      observeChildren();
      if (restoreFrame) window.cancelAnimationFrame(restoreFrame);
      restoreFrame = window.requestAnimationFrame(restorePosition);
    });
    mutationObserver.observe(container, { childList: true });

    return () => {
      container.removeEventListener("scroll", handleScroll);
      container.removeEventListener("wheel", cancelRestoreForUserInput);
      container.removeEventListener("touchstart", cancelRestoreForUserInput);
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
      if (saveFrame) window.cancelAnimationFrame(saveFrame);
      if (restoreFrame) window.cancelAnimationFrame(restoreFrame);
      if (restoring && !userInteracted) {
        localStorage.setItem(storageKey, String(savedPosition));
      } else {
        savePosition(lastScrollTop);
      }
    };
  }, [containerRef, storageKey]);
}
