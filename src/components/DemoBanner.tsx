import { resetDemo } from "@/demo/db"
import { exitDemo, isDemoActive } from "@/demo/mode"
import { Button } from "@/components/ui/button"

export function DemoBanner() {
  if (!isDemoActive()) return null

  const repoUrl = import.meta.env.VITE_REPO_URL as string | undefined

  return (
    <div className="border-b border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p>
          <span className="font-semibold">Mode demo</span> · data contoh hanya tersimpan di browser
          ini, dan harga saham disimulasikan.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={resetDemo}>
            Reset demo
          </Button>
          <Button size="sm" variant="outline" onClick={exitDemo}>
            Keluar dari demo
          </Button>
          {repoUrl && (
            <a
              href={repoUrl}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-primary hover:underline"
            >
              Pasang sendiri →
            </a>
          )}
        </div>
      </div>
    </div>
  )
}