import { supabase } from "./supabase";

export type PlatformConfig = {
  bgColor: string;
  glassColor: string;
  accentColor: string;
  bgImageUrl: string | null;
  bgImageOpacity: number;
  bgImageBlur: number;
  bgImageScale: number;
  bgImageX: number;
  bgImageY: number;
  bgMediaType: string;
  bgVideoUrl: string | null;
  bgImageAnimation: string;
  bgImageAnimationSpeed: number;
  // ── Login screen (independent) ────────────────────────────────────────────
  loginBgColor: string;
  loginGlassColor: string;
  loginAccentColor: string;
  loginBgImageUrl: string | null;
  loginBgImageOpacity: number;
  loginBgImageBlur: number;
  loginBgImageScale: number;
  loginBgImageX: number;
  loginBgImageY: number;
  loginBgMediaType: string;
  loginBgVideoUrl: string | null;
  loginBgImageAnimation: string;
  loginBgImageAnimationSpeed: number;
  loginLogoUrl: string | null;
};

export const PLATFORM_CONFIG_DEFAULTS: PlatformConfig = {
  bgColor: "#03161a",
  glassColor: "#06181d",
  accentColor: "#06b6d4",
  bgImageUrl: null,
  bgImageOpacity: 20,
  bgImageBlur: 0,
  bgImageScale: 100,
  bgImageX: 50,
  bgImageY: 50,
  bgMediaType: "image",
  bgVideoUrl: null,
  bgImageAnimation: "none",
  bgImageAnimationSpeed: 60,
  loginBgColor: "#03161a",
  loginGlassColor: "#06181d",
  loginAccentColor: "#06b6d4",
  loginBgImageUrl: null,
  loginBgImageOpacity: 30,
  loginBgImageBlur: 0,
  loginBgImageScale: 100,
  loginBgImageX: 50,
  loginBgImageY: 50,
  loginBgMediaType: "image",
  loginBgVideoUrl: null,
  loginBgImageAnimation: "none",
  loginBgImageAnimationSpeed: 60,
  loginLogoUrl: null,
};

export async function fetchPlatformConfig(): Promise<PlatformConfig> {
  const { data, error } = await supabase
    .from("platform_config")
    .select(
      "bg_color, glass_color, accent_color, bg_image_url, bg_image_opacity, bg_image_blur, bg_image_scale, bg_image_x, bg_image_y, " +
      "bg_media_type, bg_video_url, bg_image_animation, bg_image_animation_speed, " +
      "login_bg_color, login_glass_color, login_accent_color, login_bg_image_url, login_bg_image_opacity, login_bg_image_blur, login_bg_image_scale, login_bg_image_x, login_bg_image_y, " +
      "login_bg_media_type, login_bg_video_url, login_bg_image_animation, login_bg_image_animation_speed, login_logo_url",
    )
    .eq("id", 1)
    .maybeSingle();

  if (error || !data) return { ...PLATFORM_CONFIG_DEFAULTS };

  return {
    bgColor: data.bg_color ?? PLATFORM_CONFIG_DEFAULTS.bgColor,
    glassColor: data.glass_color ?? PLATFORM_CONFIG_DEFAULTS.glassColor,
    accentColor: data.accent_color ?? PLATFORM_CONFIG_DEFAULTS.accentColor,
    bgImageUrl: (data.bg_image_url as string | null) ?? null,
    bgImageOpacity: (data.bg_image_opacity as number | null) ?? PLATFORM_CONFIG_DEFAULTS.bgImageOpacity,
    bgImageBlur: (data.bg_image_blur as number | null) ?? PLATFORM_CONFIG_DEFAULTS.bgImageBlur,
    bgImageScale: (data.bg_image_scale as number | null) ?? PLATFORM_CONFIG_DEFAULTS.bgImageScale,
    bgImageX: (data.bg_image_x as number | null) ?? PLATFORM_CONFIG_DEFAULTS.bgImageX,
    bgImageY: (data.bg_image_y as number | null) ?? PLATFORM_CONFIG_DEFAULTS.bgImageY,
    bgMediaType: (data.bg_media_type as string | null) ?? PLATFORM_CONFIG_DEFAULTS.bgMediaType,
    bgVideoUrl: (data.bg_video_url as string | null) ?? null,
    bgImageAnimation: (data.bg_image_animation as string | null) ?? PLATFORM_CONFIG_DEFAULTS.bgImageAnimation,
    bgImageAnimationSpeed: (data.bg_image_animation_speed as number | null) ?? PLATFORM_CONFIG_DEFAULTS.bgImageAnimationSpeed,
    loginBgColor: (data.login_bg_color as string | null) ?? PLATFORM_CONFIG_DEFAULTS.loginBgColor,
    loginGlassColor: (data.login_glass_color as string | null) ?? PLATFORM_CONFIG_DEFAULTS.loginGlassColor,
    loginAccentColor: (data.login_accent_color as string | null) ?? PLATFORM_CONFIG_DEFAULTS.loginAccentColor,
    loginBgImageUrl: (data.login_bg_image_url as string | null) ?? null,
    loginBgImageOpacity: (data.login_bg_image_opacity as number | null) ?? PLATFORM_CONFIG_DEFAULTS.loginBgImageOpacity,
    loginBgImageBlur: (data.login_bg_image_blur as number | null) ?? PLATFORM_CONFIG_DEFAULTS.loginBgImageBlur,
    loginBgImageScale: (data.login_bg_image_scale as number | null) ?? PLATFORM_CONFIG_DEFAULTS.loginBgImageScale,
    loginBgImageX: (data.login_bg_image_x as number | null) ?? PLATFORM_CONFIG_DEFAULTS.loginBgImageX,
    loginBgImageY: (data.login_bg_image_y as number | null) ?? PLATFORM_CONFIG_DEFAULTS.loginBgImageY,
    loginBgMediaType: (data.login_bg_media_type as string | null) ?? PLATFORM_CONFIG_DEFAULTS.loginBgMediaType,
    loginBgVideoUrl: (data.login_bg_video_url as string | null) ?? null,
    loginBgImageAnimation: (data.login_bg_image_animation as string | null) ?? PLATFORM_CONFIG_DEFAULTS.loginBgImageAnimation,
    loginBgImageAnimationSpeed: (data.login_bg_image_animation_speed as number | null) ?? PLATFORM_CONFIG_DEFAULTS.loginBgImageAnimationSpeed,
    loginLogoUrl: (data.login_logo_url as string | null) ?? null,
  };
}

export async function upsertPlatformConfig(
  cfg: PlatformConfig,
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("platform_config").upsert(
    {
      id: 1,
      bg_color: cfg.bgColor,
      glass_color: cfg.glassColor,
      accent_color: cfg.accentColor,
      bg_image_url: cfg.bgImageUrl,
      bg_image_opacity: cfg.bgImageOpacity,
      bg_image_blur: cfg.bgImageBlur,
      bg_image_scale: cfg.bgImageScale,
      bg_image_x: cfg.bgImageX,
      bg_image_y: cfg.bgImageY,
      bg_media_type: cfg.bgMediaType,
      bg_video_url: cfg.bgVideoUrl,
      bg_image_animation: cfg.bgImageAnimation,
      bg_image_animation_speed: cfg.bgImageAnimationSpeed,
      login_bg_color: cfg.loginBgColor,
      login_glass_color: cfg.loginGlassColor,
      login_accent_color: cfg.loginAccentColor,
      login_bg_image_url: cfg.loginBgImageUrl,
      login_bg_image_opacity: cfg.loginBgImageOpacity,
      login_bg_image_blur: cfg.loginBgImageBlur,
      login_bg_image_scale: cfg.loginBgImageScale,
      login_bg_image_x: cfg.loginBgImageX,
      login_bg_image_y: cfg.loginBgImageY,
      login_bg_media_type: cfg.loginBgMediaType,
      login_bg_video_url: cfg.loginBgVideoUrl,
      login_bg_image_animation: cfg.loginBgImageAnimation,
      login_bg_image_animation_speed: cfg.loginBgImageAnimationSpeed,
      login_logo_url: cfg.loginLogoUrl,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  return { error: error?.message ?? null };
}

// ─── CSS variable helpers ─────────────────────────────────────────────────────

function hexToHsl(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function applyConfigToRoot(cfg: PlatformConfig) {
  const root = document.documentElement;
  root.style.setProperty("--background", hexToHsl(cfg.bgColor));
  root.style.setProperty("--primary", hexToHsl(cfg.accentColor));
  root.style.setProperty("--platform-bg-image", cfg.bgImageUrl ? `url(${cfg.bgImageUrl})` : "none");
}
