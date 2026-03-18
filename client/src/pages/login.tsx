import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await login(username, password);
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Error de acceso",
        description: err.message?.includes("401") ? "Credenciales incorrectas" : err.message,
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[hsl(199,100%,28%)] via-[hsl(199,80%,22%)] to-[hsl(210,30%,12%)] p-4">
      <Card className="w-full max-w-md border-0 shadow-2xl bg-white dark:bg-card">
        <CardContent className="pt-10 pb-8 px-8">
          <div className="text-center mb-8">
            {/* Logo SVG */}
            <svg viewBox="0 0 240 50" className="w-56 mx-auto mb-3" aria-label="ONCONOR logo">
              <text x="120" y="38" textAnchor="middle" fontFamily="Roboto, sans-serif" fontWeight="900" fontSize="40" fill="#005F8E" letterSpacing="4">
                ONCONOR
              </text>
            </svg>
            <p className="text-sm font-medium" style={{ color: "#16BFBB" }}>
              Contigo en la lucha
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Sistema de Gestión Gerencial
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Usuario</Label>
              <Input
                id="username"
                data-testid="input-username"
                type="text"
                placeholder="Ingrese su usuario"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                data-testid="input-password"
                type="password"
                placeholder="Ingrese su contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={loading}
              data-testid="button-login"
            >
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Iniciar Sesión
            </Button>
          </form>

          <p className="text-center text-[10px] text-muted-foreground mt-6">
            <a href="https://www.perplexity.ai/computer" target="_blank" rel="noopener noreferrer">
              Created with Perplexity Computer
            </a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
