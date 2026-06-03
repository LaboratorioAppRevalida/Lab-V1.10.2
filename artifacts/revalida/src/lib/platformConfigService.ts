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
};

export async function fetchPlatformConfig(): Promise<PlatformConfig> {
  const { data, error } = await supabase
    .from("platform_config")
    .select(
      "bg_color, glass_color, accent_color, bg_image_url, bg_image_opacity, bg_image_blur, bg_image_scale, bg_image_x, bg_image_y",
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

/**
 * Injects platform color tokens into the document's CSS variables so
 * Tailwind-resolved classes (bg-background, text-primary, etc.) pick them up.
 */
export function applyConfigToRoot(cfg: PlatformConfig) {
  const root = document.documentElement;
  root.style.setProperty("--background", hexToHsl(cfg.bgColor));
  root.style.setProperty("--primary", hexToHsl(cfg.accentColor));
  root.style.setProperty("--platform-bg-image", cfg.bgImageUrl ? `url(${cfg.bgImageUrl})` : "none");
}
