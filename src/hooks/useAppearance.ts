import { useEffect } from "react";
import { usePlayerStore } from "@/stores/playerStore";
import { applyAppearance } from "@/lib/appearance";

export function useAppearanceInit() {
  const theme = usePlayerStore((s) => s.theme);
  const typography = usePlayerStore((s) => s.appSettings.typography);
  const colors = usePlayerStore((s) => s.appSettings.colors);

  useEffect(() => {
    applyAppearance(theme, typography, colors);
  }, [theme, typography, colors]);
}