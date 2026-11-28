import { useEffect, useState } from "react";

export function useFullscreenActive(target?: HTMLElement | null): boolean {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const sync = () => {
      const el = document.fullscreenElement;
      setActive(!!el && (!target || el === target));
    };
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, [target]);

  return active;
}