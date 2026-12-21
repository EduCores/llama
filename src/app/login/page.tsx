"use client";
import { Suspense, useEffect, useState } from "react";
import { getProviders, signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  AccessDenied: "Acceso denegado. No se autorizó el inicio de sesión con Google.",
  OAuthCallback: "No se pudo completar la respuesta de Google. Verifica tu URI de redirección autorizada.",
  OAuthSignin: "No se pudo iniciar la conexión con Google. Revisa GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET.",
  Configuration: "Hay un problema de configuración en NextAuth. Revisa .env.local y reinicia el servidor.",
  OAuthAccountNotLinked: "Este correo ya está registrado con otro método de inicio de sesión.",
  Default: "No se pudo iniciar sesión. Intenta nuevamente.",
};

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get("registered");
  const oauthError = searchParams.get("error");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState<boolean | null>(null);
  const [showGoogleConfigNotice, setShowGoogleConfigNotice] = useState(false);

  useEffect(() => {
    let active = true;
    getProviders()
      .then((providers) => {
        if (active) setGoogleEnabled(Boolean(providers?.google));
      })
      .catch(() => {
        if (active) setGoogleEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleGoogleSignIn = async () => {
    setErr("");
    if (googleEnabled === false) {
      setShowGoogleConfigNotice(true);
      return;
    }
    setShowGoogleConfigNotice(false);
    setGoogleLoading(true);
    try {
      await signIn("google", { callbackUrl: "/" });
    } catch {
      setErr("No se pudo iniciar sesión con Google.");
      setGoogleLoading(false);
    }
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") || "");
    const password = String(fd.get("password") || "");

    const res = await signIn("credentials", { email, password, redirect: false });
    if (res?.error) {
      setErr("Email o clave incorrectos");
      setLoading(false);
      return;
    }
    router.push("/");
    router.refresh();
  };

  const oauthErrorText = oauthError
    ? OAUTH_ERROR_MESSAGES[oauthError] ?? OAUTH_ERROR_MESSAGES.Default
    : "";

  return (
    <>
      {registered && (
        <div className="mt-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-sm rounded-lg p-3">
          ¡Cuenta creada! Ahora inicia sesión.
        </div>
      )}

      {oauthErrorText && (
        <div className="mt-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300 text-sm rounded-lg p-3">
          {oauthErrorText}
        </div>
      )}

      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={googleLoading}
        className="mt-6 w-full flex items-center justify-center gap-2.5 bg-white dark:bg-[#10213A] border border-slate-300 dark:border-blue-800/70 rounded-lg py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] disabled:opacity-60 transition-colors shadow-sm"
      >
        <GoogleIcon />
        {googleLoading ? "Conectando con Google..." : "Continuar con Google"}
      </button>

      {showGoogleConfigNotice && (
        <div className="mt-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs rounded-lg p-3 leading-relaxed">
          Falta configurar las credenciales de Google OAuth. Agrega{" "}
          <code className="font-semibold">GOOGLE_CLIENT_ID</code> y{" "}
          <code className="font-semibold">GOOGLE_CLIENT_SECRET</code> en{" "}
          <code className="font-semibold">.env.local</code> y reinicia el servidor.
        </div>
      )}

      <div className="mt-4 flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500">
        <span className="flex-1 h-px bg-slate-200 dark:bg-blue-900/50" />
        <span>o</span>
        <span className="flex-1 h-px bg-slate-200 dark:bg-blue-900/50" />
      </div>

      <form
        onSubmit={onSubmit}
        className="mt-4 space-y-4 bg-white dark:bg-[#10213A] border border-slate-200 dark:border-blue-900/50 rounded-lg p-6 shadow-sm"
      >
        <div>
          <label className="text-sm font-medium text-slate-800 dark:text-slate-200">Email</label>
          <Input
            name="email"
            type="email"
            required
            className="mt-1 bg-white dark:bg-[#0B172A] border-slate-300 dark:border-blue-800/70"
            placeholder="empresa@correo.cl"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-800 dark:text-slate-200">Clave</label>
          <Input
            name="password"
            type="password"
            required
            className="mt-1 bg-white dark:bg-[#0B172A] border-slate-300 dark:border-blue-800/70"
          />
        </div>

        {err && (
          <p className="text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded p-2">
            {err}
          </p>
        )}

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Ingresando..." : "Ingresar"}
        </Button>

        <p className="text-sm text-center text-slate-500 dark:text-slate-400">
          ¿No tienes cuenta?{" "}
          <Link href="/registro" className="text-[#1E4E8C] dark:text-[#F5C542] font-medium hover:underline">
            Crear cuenta
          </Link>
        </p>
      </form>
    </>
  );
}

export default function LoginPage() {
  return (
    <div className="container py-10 px-4 max-w-md">
      <h1 className="text-2xl font-black text-slate-900 dark:text-white">Iniciar sesión</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
        Accede a tu cuenta Llama Import para ver pedidos, cotizaciones y precios mayoristas.
      </p>

      <Suspense fallback={<div className="mt-6 text-sm text-slate-500 dark:text-slate-400">Cargando...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
