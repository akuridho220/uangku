import { Monitor, Moon, Sun } from "lucide-react"
import { useTheme } from "@/components/ThemeProvider"
import type { Theme } from "@/lib/theme"
import { Button } from "@/components/ui/button"

const ORDER: Theme[] = ["system", "light", "dark"]
const LABEL: Record<Theme, string> = {
  system: "Ikuti perangkat",
  light: "Terang",
  dark: "Gelap",
}

export function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const { theme, setTheme } = useTheme()
  const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length]
  const Icon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor
  const title = `Tampilan: ${LABEL[theme]} (ketuk untuk beralih ke ${LABEL[next].toLowerCase()})`

  if (withLabel) {
    return (
      <Button
        variant="ghost"
        className="w-full justify-start gap-3"
        onClick={() => setTheme(next)}
        title={title}
      >
        <Icon className="size-4" />
        Tema: {LABEL[theme]}
      </Button>
    )
  }

  return (
    <Button variant="ghost" size="icon" onClick={() => setTheme(next)} aria-label={title} title={title}>
      <Icon className="size-4" />
    </Button>
  )
}