import { useState, type FormEvent } from "react"
import { isDemoActive } from "@/demo/mode"
import { useAuth } from "@/lib/auth"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const HOST_NAME = (import.meta.env.VITE_HOST_NAME as string | undefined) || "pemilik aplikasi ini"

function translate(message: string) {
  if (/different from the old/i.test(message)) return "Password baru harus berbeda dari yang lama."
  if (/at least/i.test(message)) return "Password terlalu pendek."
  if (/weak/i.test(message)) return "Password terlalu mudah ditebak. Gunakan kombinasi yang lebih panjang."
  return message
}

export function AccountSecurity() {
  const { session } = useAuth()
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  if (isDemoActive()) return null

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setMessage(null)

    if (password.length < 8) return setError("Password minimal 8 karakter.")
    if (password !== confirm) return setError("Konfirmasi password tidak sama.")

    setSaving(true)
    const { error } = await supabase.auth.updateUser({ password })
    setSaving(false)

    if (error) return setError(translate(error.message))
    setPassword("")
    setConfirm("")
    setMessage("Password berhasil diubah.")
  }

  return (
    <section className="space-y-5 rounded-lg border p-4">
      <div>
        <h2 className="font-semibold">Akun</h2>
        <p className="text-sm text-muted-foreground">Masuk sebagai {session?.user.email}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <p className="text-sm font-medium">Ubah password</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="new-password">Password baru</Label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Ulangi password baru</Label>
            <Input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {message && <p className="text-sm text-green-600">{message}</p>}
        <Button type="submit" disabled={saving}>
          {saving ? "Menyimpan…" : "Simpan password"}
        </Button>
      </form>

      <div className="space-y-1 rounded-lg bg-muted/50 p-3 text-sm">
        <p className="font-medium">Tentang datamu</p>
        <p className="text-muted-foreground">
          Aplikasi ini berjalan di server yang dikelola {HOST_NAME}. Datamu terpisah dari pengguna
          lain oleh aturan keamanan database, tetapi pengelola server secara teknis memiliki akses ke
          database. Karena itu, catat hanya yang perlu (nama, nominal, keterangan singkat); jangan
          memasukkan nomor rekening, PIN, atau kata sandi. Unduh cadangan secara berkala di bagian
          bawah halaman ini.
        </p>
      </div>
    </section>
  )
}