import { Moon, Sun } from "lucide-react";
import { motion } from "framer-motion";
import { usePlayerStore } from "@/stores/playerStore";

export function ThemeToggle() {
  const theme = usePlayerStore((s) => s.theme);
  const toggleTheme = usePlayerStore((s) => s.toggleTheme);
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      className="btn-icon relative w-9 h-9"
      onClick={toggleTheme}
      aria-label={isDark ? "ライトモード" : "ダークモード"}
    >
      <motion.div
        key={theme}
        initial={{ rotate: -30, opacity: 0, scale: 0.8 }}
        animate={{ rotate: 0, opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
      >
        {isDark ? (
          <Moon className="w-4 h-4 text-lumina-400" />
        ) : (
          <Sun className="w-4 h-4 text-amber-500" />
        )}
      </motion.div>
    </button>
  );
}