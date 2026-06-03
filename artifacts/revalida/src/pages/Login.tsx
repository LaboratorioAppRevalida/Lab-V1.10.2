import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "@/contexts/AuthContext";
import { usePlatformTheme } from "@/contexts/PlatformThemeContext";
import { BrandMark } from "@/components/BrandMark";
import { CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const loginSchema = z.object({
  email: z.string().email("E-mail inválido"),
  senha: z.string().min(1, "A senha é obrigatória"),
});

export default function Login() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { config, isLoaded } = usePlatformTheme();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", senha: "" },
  });

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setIsLoading(true);
    const success = await login(values.email, values.senha);
    setIsLoading(false);
    if (success) setLocation("/inicio");
  };

  const ac = config.loginAccentColor;
  const gc = config.loginGlassColor;
  const hasAnim = config.loginBgImageAnimation !== "none";

  function hexToRgba(hex: string, alpha: number) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  return (
    <div
      className="relative min-h-[100dvh] flex items-center justify-center p-4 overflow-hidden"
      style={{ backgroundColor: config.loginBgColor }}
    >
      {/* ── Background media layer — only after DB config is loaded ─────── */}
      {isLoaded && config.loginBgMediaType === "video" && config.loginBgVideoUrl ? (
        <video
          key={config.loginBgVideoUrl}
          src={config.loginBgVideoUrl}
          muted
          loop
          autoPlay
          playsInline
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          style={{
            opacity: config.loginBgImageOpacity / 100,
            filter: config.loginBgImageBlur > 0 ? `blur(${config.loginBgImageBlur}px)` : undefined,
            transform: config.loginBgImageScale !== 100 ? `scale(${config.loginBgImageScale / 100})` : undefined,
            transformOrigin: "center",
          }}
        />
      ) : isLoaded && config.loginBgImageUrl ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: config.loginBgImageOpacity / 100,
            filter: config.loginBgImageBlur > 0 ? `blur(${config.loginBgImageBlur}px)` : undefined,
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `url(${config.loginBgImageUrl})`,
              backgroundSize: "cover",
              backgroundPosition: `${config.loginBgImageX}% ${config.loginBgImageY}%`,
              transform: !hasAnim && config.loginBgImageScale !== 100
                ? `scale(${config.loginBgImageScale / 100})`
                : undefined,
              transformOrigin: "center",
              animationName: hasAnim ? `fundo-vivo-${config.loginBgImageAnimation}` : undefined,
              animationDuration: hasAnim ? `${config.loginBgImageAnimationSpeed}s` : undefined,
              animationTimingFunction: "linear",
              animationIterationCount: hasAnim ? "infinite" : undefined,
              willChange: hasAnim ? "transform" : undefined,
            }}
          />
        </div>
      ) : null}

      {/* Ambient orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full blur-[100px] pointer-events-none" style={{ background: ac, opacity: 0.08 }} />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[100px] pointer-events-none" style={{ background: ac, opacity: 0.08 }} />

      {/* Login card */}
      <div
        className="relative w-full max-w-md z-10 rounded-2xl shadow-2xl"
        style={{ background: hexToRgba(gc, 0.75), backdropFilter: "blur(24px)", border: `1px solid ${ac}30` }}
      >
        <CardHeader className="space-y-6 pb-4">
          {isLoaded && config.loginLogoUrl ? (
            <img
              src={config.loginLogoUrl}
              alt="Logo"
              className="max-h-16 mx-auto object-contain mb-4"
            />
          ) : (
            <BrandMark />
          )}
          <div className="text-center space-y-1.5">
            <h1 className="text-2xl font-bold text-white">Acesse sua conta</h1>
            <p className="text-sm" style={{ color: `${ac}80` }}>Bem-vindo de volta à sua rotina de estudos</p>
          </div>
        </CardHeader>

        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel style={{ color: `${ac}cc` }}>E-mail</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="seu@email.com"
                        {...field}
                        className="h-11 text-white placeholder:text-white/30 border-0 focus-visible:ring-1"
                        style={{ background: "rgba(255,255,255,0.06)", outline: "none", boxShadow: "none" }}
                        onFocus={e => { e.currentTarget.style.outline = `1px solid ${ac}60`; }}
                        onBlur={e => { e.currentTarget.style.outline = "none"; }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="senha"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel style={{ color: `${ac}cc` }}>Senha</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        {...field}
                        className="h-11 text-white placeholder:text-white/30 border-0 focus-visible:ring-1"
                        style={{ background: "rgba(255,255,255,0.06)", outline: "none", boxShadow: "none" }}
                        onFocus={e => { e.currentTarget.style.outline = `1px solid ${ac}60`; }}
                        onBlur={e => { e.currentTarget.style.outline = "none"; }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                className="w-full h-11 text-base font-semibold text-white border-0 mt-6"
                style={{ background: `linear-gradient(to bottom, ${ac}dd, ${ac}99)`, boxShadow: `0 0 24px ${ac}40` }}
                disabled={isLoading}
              >
                {isLoading ? "Entrando..." : "Entrar"}
              </Button>
            </form>
          </Form>

          <div className="mt-4 text-center">
            <Link href="/esqueci-senha" className="text-sm hover:underline transition-colors" style={{ color: `${ac}70` }}>
              Esqueci minha senha
            </Link>
          </div>
          <div className="mt-3 text-center text-sm">
            <span style={{ color: `${ac}60` }}>Não tem conta? </span>
            <Link href="/cadastro" className="font-semibold hover:underline" style={{ color: ac }}>Criar conta</Link>
          </div>
        </CardContent>
      </div>
    </div>
  );
}
