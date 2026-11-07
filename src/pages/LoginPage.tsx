import { useState, type FormEvent } from "react"
import { Navigate } from "react-router-dom"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { DEMO_ENABLED, enterDemo } from "@/demo/mode"

export default function LoginPage() {
  const { session } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError("Email atau password salah.")

    setSubmitting(false)
  }

  if (session) return <Navigate to="/" replace />

  return (
    <div className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Keuangan Pribadi</CardTitle>
          <CardDescription>Masuk untuk melanjutkan</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Masuk…" : "Masuk"}
            </Button>
          </form>
          {DEMO_ENABLED && (
            <div className="mt-4 border-t pt-4 text-center">
              <p className="mb-2 text-sm text-muted-foreground">Ingin melihat fitur-fiturnya dulu?</p>
              <Button type="button" variant="outline" className="w-full" onClick={enterDemo}>
                Coba demo
              </Button>
              <p className="mt-2 text-xs text-muted-foreground">
                Memakai data contoh yang hanya tersimpan di browser-mu. Tidak ada data yang dikirim ke server.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}