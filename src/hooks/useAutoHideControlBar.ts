import { useCallback, useEffect, useRef, useState } from "react";

export function useAutoHideControlBar(
  enabled: boolean,
  delaySec: number
): { visible: boolean; reveal: () => void } {
  const [visible, setVisible] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const scheduleHide = useCallback(() => {
    clearTimer();
    if (!enabled) return;
    timerRef.current = setTimeout(() => setVisible(false), delaySec * 1000);
  }, [enabled, delaySec]);

  const reveal = useCallback(() => {
    setVisible(true);
    scheduleHide();
  }, [scheduleHide]);

  useEffect(() => {
    if (!enabled) {
      clearTimer();
      setVisible(true);
      return;
    }
    setVisible(true);
    scheduleHide();

    const onActivity = () => reveal();
    const fsTarget = document;
    window.addEventListener("mousemove", onActivity, { passive: true });
    window.addEventListener("keydown", onActivity);
    fsTarget.addEventListener("fullscreenchange", onActivity);

    return () => {
      window.removeEventListener("mousemove", onActivity);
      window.removeEventListener("keydown", onActivity);
      fsTarget.removeEventListener("fullscreenchange", onActivity);
      clearTimer();
    };
  }, [enabled, reveal, scheduleHide]);

  return { visible, reveal };
}