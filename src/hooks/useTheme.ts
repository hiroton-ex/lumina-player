import { useEffect } from "react";
import { usePlayerStore } from "@/stores/playerStore";

export function useThemeInit() {
  const theme = usePlayerStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);
}