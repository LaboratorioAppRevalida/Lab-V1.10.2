import { useState, useCallback, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Palette,
  Upload,
  ImageIcon,
  Stethoscope,
  Zap,
  RefreshCw,
  Save,
  Loader2,
  SlidersHorizontal,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { usePlatformTheme } from "@/contexts/PlatformThemeContext";
import { upsertPlatformConfig, PLATFORM_CONFIG_DEFAULTS } from "@/lib/platformConfigService";
import { uploadFile } from "@/lib/storageService";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

type ColorTokens = {
  bgColor: string;
  glassColor: string;
  accentColor: string;
};

const DEFAULT_TOKENS: ColorTokens = {
  bgColor: PLATFORM_CONFIG_DEFAULTS.bgColor,
  glassColor: PLATFORM_CONFIG_DEFAULTS.glassColor,
  accentColor: PLATFORM_CONFIG_DEFAULTS.accentColor,
};

function hexToRgba(hex: string, alpha: number) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function ColorRow({
  id,
  label,
  value,
  onChange,
  glow,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  glow?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label className="text-cyan-200/60 text-xs font-medium uppercase tracking-wide">
        {label}
      </Label>
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-lg border border-cyan-400/20 shrink-0 cursor-pointer shadow-inner transition-shadow"
          style={{
            background: value,
            boxShadow: glow ? `0 0 14px ${value}55` : undefined,
          }}
          onClick={() => document.getElementById(id)?.click()}
        />
        <input
          id={id}
          type="color"
          value={value}
          onChange={e => onChange(e.target.value)}
          className="sr-only"
        />
        <Input value={value} onChange={e => onChange(e.target.value)} className="font-mono text-sm" />
      </div>
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-cyan-200/60 text-xs font-medium uppercase tracking-wide">{label}</span>
        <span className="text-cyan-400 text-xs font-mono tabular-nums">
          {value}{unit ?? ""}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer
          bg-white/10
          [&::-webkit-slider-thumb]:appearance-none
          [&::-webkit-slider-thumb]:w-4
          [&::-webkit-slider-thumb]:h-4
          [&::-webkit-slider-thumb]:rounded-full
          [&::-webkit-slider-thumb]:bg-cyan-400
          [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(6,182,212,0.6)]
          [&::-webkit-slider-thumb]:transition-shadow
          [&::-webkit-slider-thumb]:hover:shadow-[0_0_14px_rgba(6,182,212,0.8)]
          [&::-moz-range-thumb]:w-4
          [&::-moz-range-thumb]:h-4
          [&::-moz-range-thumb]:rounded-full
          [&::-moz-range-thumb]:bg-cyan-400
          [&::-moz-range-thumb]:border-0"
        style={{
          background: `linear-gradient(to right, #06b6d4 ${((value - min) / (max - min)) * 100}%, rgba(255,255,255,0.1) ${((value - min) / (max - min)) * 100}%)`,
        }}
      />
    </div>
  );
}

export default function AdminPersonalizacao() {
  const { user } = useAuth();
  const { config, setConfig } = usePlatformTheme();

  // Color tokens (hex)
  const [tokens, setTokens] = useState<ColorTokens>(DEFAULT_TOKENS);

  // Background image: file pending upload, blob preview, and already-saved URL
  const [bgImageFile, setBgImageFile] = useState<File | null>(null);
  const [bgImagePreview, setBgImagePreview] = useState<string | null>(null);
  const [savedBgImageUrl, setSavedBgImageUrl] = useState<string | null>(null);

  // Advanced image controls
  const [imgOpacity, setImgOpacity] = useState(PLATFORM_CONFIG_DEFAULTS.bgImageOpacity);
  const [imgBlur, setImgBlur] = useState(PLATFORM_CONFIG_DEFAULTS.bgImageBlur);
  const [imgScale, setImgScale] = useState(PLATFORM_CONFIG_DEFAULTS.bgImageScale);
  const [imgX, setImgX] = useState(PLATFORM_CONFIG_DEFAULTS.bgImageX);
  const [imgY, setImgY] = useState(PLATFORM_CONFIG_DEFAULTS.bgImageY);

  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Pre-fill from global context on mount
  useEffect(() => {
    setTokens({
      bgColor: config.bgColor,
      glassColor: config.glassColor,
      accentColor: config.accentColor,
    });
    setSavedBgImageUrl(config.bgImageUrl);
    setImgOpacity(config.bgImageOpacity);
    setImgBlur(config.bgImageBlur);
    setImgScale(config.bgImageScale);
    setImgX(config.bgImageX);
    setImgY(config.bgImageY);
  }, [config]);

  // Active preview URL: prefer local blob (unsaved), fall back to saved
  const previewBgImage = bgImagePreview ?? savedBgImageUrl;

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    // Revoke previous preview to avoid memory leaks
    setBgImagePreview(prev => { if (prev) URL.revokeObjectURL(prev); return null; });
    const url = URL.createObjectURL(file);
    setBgImageFile(file);
    setBgImagePreview(url);
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const removeImage = useCallback(() => {
    if (bgImagePreview) URL.revokeObjectURL(bgImagePreview);
    setBgImageFile(null);
    setBgImagePreview(null);
    setSavedBgImageUrl(null);
  }, [bgImagePreview]);

  const resetToDefaults = useCallback(() => {
    setTokens(DEFAULT_TOKENS);
    setImgOpacity(PLATFORM_CONFIG_DEFAULTS.bgImageOpacity);
    setImgBlur(PLATFORM_CONFIG_DEFAULTS.bgImageBlur);
    setImgScale(PLATFORM_CONFIG_DEFAULTS.bgImageScale);
    setImgX(PLATFORM_CONFIG_DEFAULTS.bgImageX);
    setImgY(PLATFORM_CONFIG_DEFAULTS.bgImageY);
    removeImage();
  }, [removeImage]);

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    setIsSaving(true);
    try {
      let finalBgImageUrl = savedBgImageUrl;

      // Upload new image file if one was selected
      if (bgImageFile && user?.id) {
        // Delete previous background asset to avoid stale storage accumulation
        if (savedBgImageUrl) {
          const oldMatch = savedBgImageUrl.match(/\/object\/public\/([^/?#]+)\/(.+?)(\?[^#]*)?$/);
          if (oldMatch) {
            const oldBucket = oldMatch[1];
            const oldPath = decodeURIComponent(oldMatch[2]);
            await supabase.storage.from(oldBucket).remove([oldPath]);
          }
        }

        const result = await uploadFile({
          file: bgImageFile,
          bucket: "resumos-media",
          userId: user.id,
          slug: `platform-bg-${Date.now()}`,
        });
        if (result.error) {
          toast.error(`Erro ao fazer upload da imagem: ${result.error}`);
          setIsSaving(false);
          return;
        }
        finalBgImageUrl = result.publicUrl;
        setSavedBgImageUrl(result.publicUrl);
        // Switch preview from blob to stable URL
        if (bgImagePreview) URL.revokeObjectURL(bgImagePreview);
        setBgImagePreview(null);
        setBgImageFile(null);
      }

      const newConfig = {
        bgColor: tokens.bgColor,
        glassColor: tokens.glassColor,
        accentColor: tokens.accentColor,
        bgImageUrl: finalBgImageUrl,
        bgImageOpacity: imgOpacity,
        bgImageBlur: imgBlur,
        bgImageScale: imgScale,
        bgImageX: imgX,
        bgImageY: imgY,
      };

      const { error } = await upsertPlatformConfig(newConfig);
      if (error) {
        toast.error(`Erro ao salvar: ${error}`);
        return;
      }

      // Propagate globally
      setConfig(newConfig);
      toast.success("Configurações de tema salvas com sucesso!");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="px-1 pt-2 pb-1"
      >
        <div className="flex items-center gap-3">
          <Palette className="w-7 h-7 text-cyan-400" strokeWidth={1.5} />
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">Personalização</h1>
            <p className="text-cyan-200/50 mt-0.5 font-medium">
              Customização de cores, temas e imagens de fundo
            </p>
          </div>
        </div>
      </motion.div>

      {/* ── Two-column layout ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

        {/* ─ LEFT: Controls ──────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="flex flex-col gap-4"
        >
          {/* Color tokens */}
          <Card className="p-5 flex flex-col gap-5">
            <h2 className="text-sm font-semibold text-white uppercase tracking-wider">
              Tokens de cor
            </h2>
            <ColorRow
              id="pick-bg"
              label="Cor de fundo da tela"
              value={tokens.bgColor}
              onChange={v => setTokens(p => ({ ...p, bgColor: v }))}
            />
            <ColorRow
              id="pick-glass"
              label="Sobreposição do painel de vidro"
              value={tokens.glassColor}
              onChange={v => setTokens(p => ({ ...p, glassColor: v }))}
            />
            <ColorRow
              id="pick-accent"
              label="Cor de destaque / neon"
              value={tokens.accentColor}
              onChange={v => setTokens(p => ({ ...p, accentColor: v }))}
              glow
            />
          </Card>

          {/* Image upload */}
          <Card className="p-5 flex flex-col gap-4">
            <h2 className="text-sm font-semibold text-white uppercase tracking-wider">
              Imagem de fundo
            </h2>

            <div
              onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              className={[
                "relative flex flex-col items-center justify-center gap-3 p-8 rounded-xl border-2 border-dashed cursor-pointer transition-all",
                isDragging
                  ? "border-cyan-400 bg-cyan-400/10 shadow-[0_0_24px_rgba(6,182,212,0.2)]"
                  : "border-cyan-400/25 hover:border-cyan-400/50 hover:bg-cyan-400/5",
              ].join(" ")}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
                className="hidden"
              />

              {previewBgImage ? (
                <>
                  <img
                    src={previewBgImage}
                    alt="Fundo selecionado"
                    className="w-full max-h-28 object-cover rounded-lg opacity-70"
                  />
                  <p className="text-xs text-cyan-300/60">Clique ou arraste para substituir</p>
                  {bgImageFile && (
                    <span className="text-[10px] text-cyan-400/60 font-mono">
                      ● arquivo novo — salve para confirmar
                    </span>
                  )}
                </>
              ) : (
                <>
                  <div className="w-12 h-12 rounded-full bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center">
                    <Upload className="w-5 h-5 text-cyan-400" strokeWidth={1.5} />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-white">Arraste uma imagem aqui</p>
                    <p className="text-xs text-cyan-200/50 mt-0.5">
                      ou clique para selecionar · PNG, JPG, WebP
                    </p>
                  </div>
                </>
              )}
            </div>

            {previewBgImage && (
              <Button
                variant="secondary"
                className="w-full text-xs gap-2"
                onClick={e => { e.stopPropagation(); removeImage(); }}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Remover imagem de fundo
              </Button>
            )}
          </Card>

          {/* Advanced image controls */}
          <Card className="p-5 flex flex-col gap-5">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-cyan-400" strokeWidth={1.5} />
              <h2 className="text-sm font-semibold text-white uppercase tracking-wider">
                Ajustes Avançados da Imagem
              </h2>
            </div>

            <SliderRow
              label="Opacidade da Imagem"
              value={imgOpacity}
              min={0}
              max={100}
              unit="%"
              onChange={setImgOpacity}
            />
            <SliderRow
              label="Desfoque / Blur"
              value={imgBlur}
              min={0}
              max={20}
              unit="px"
              onChange={setImgBlur}
            />
            <SliderRow
              label="Zoom / Escala"
              value={imgScale}
              min={100}
              max={200}
              unit="%"
              onChange={setImgScale}
            />
            <SliderRow
              label="Posição Horizontal X"
              value={imgX}
              min={0}
              max={100}
              unit="%"
              onChange={setImgX}
            />
            <SliderRow
              label="Posição Vertical Y"
              value={imgY}
              min={0}
              max={100}
              unit="%"
              onChange={setImgY}
            />
          </Card>

          {/* Restore defaults */}
          <Button
            variant="secondary"
            onClick={resetToDefaults}
            className="w-full gap-2"
            disabled={isSaving}
          >
            <RefreshCw className="w-4 h-4" />
            Restaurar padrões
          </Button>

          {/* ── Save button ── */}
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-medium text-white text-sm
              bg-gradient-to-b from-cyan-400 to-cyan-600
              shadow-[0_0_20px_rgba(6,182,212,0.25)]
              hover:brightness-110 active:brightness-95
              transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {isSaving ? "Salvando…" : "Salvar Alterações"}
          </button>
        </motion.div>

        {/* ─ RIGHT: Live sandbox ─────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="flex flex-col gap-4"
        >
          <Card className="p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white uppercase tracking-wider">
                Pré-visualização
              </h2>
              <span className="text-[10px] text-cyan-400 border border-cyan-400/25 rounded px-2 py-0.5 font-mono animate-pulse">
                LIVE
              </span>
            </div>

            {/* Sandbox viewport */}
            <div
              className="relative rounded-xl overflow-hidden flex items-center justify-center"
              style={{ minHeight: 400, backgroundColor: tokens.bgColor }}
            >
              {/* Background image layer — isolated so controls only affect the image */}
              {previewBgImage && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundImage: `url(${previewBgImage})`,
                    backgroundSize: "cover",
                    backgroundPosition: `${imgX}% ${imgY}%`,
                    opacity: imgOpacity / 100,
                    filter: imgBlur > 0 ? `blur(${imgBlur}px)` : undefined,
                    transform: imgScale !== 100 ? `scale(${imgScale / 100})` : undefined,
                    transformOrigin: "center",
                  }}
                />
              )}

              {/* Ambient glow */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `radial-gradient(ellipse at 30% 20%, ${tokens.accentColor}20 0%, transparent 60%)`,
                }}
              />

              {/* Sample glass card */}
              <div
                className="relative w-64 rounded-2xl p-5 flex flex-col gap-3 shadow-2xl"
                style={{
                  background: hexToRgba(tokens.glassColor, 0.25),
                  backdropFilter: "blur(24px)",
                  border: `1px solid ${tokens.accentColor}33`,
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                    style={{
                      background: `${tokens.accentColor}20`,
                      border: `1px solid ${tokens.accentColor}40`,
                    }}
                  >
                    <Stethoscope className="w-4 h-4" style={{ color: tokens.accentColor }} strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white leading-tight">Iniciar treino</p>
                    <p className="text-[11px] leading-tight" style={{ color: `${tokens.accentColor}99` }}>
                      Estação prática
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-[10px]">
                    <span style={{ color: `${tokens.accentColor}80` }}>Nível 4 · Residente</span>
                    <span className="text-white/40">1.200 / 2.000 XP</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full w-[60%]"
                      style={{
                        background: `linear-gradient(90deg, ${tokens.accentColor}, ${tokens.accentColor}80)`,
                        boxShadow: `0 0 6px ${tokens.accentColor}60`,
                      }}
                    />
                  </div>
                </div>

                <div className="flex gap-2 flex-wrap">
                  {["Clínica Médica", "Cirurgia"].map(area => (
                    <span
                      key={area}
                      className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                      style={{
                        color: tokens.accentColor,
                        background: `${tokens.accentColor}15`,
                        border: `1px solid ${tokens.accentColor}30`,
                      }}
                    >
                      {area}
                    </span>
                  ))}
                </div>

                <div
                  className="mt-1 py-2 rounded-lg text-center text-sm font-semibold text-white"
                  style={{
                    background: `linear-gradient(to bottom, ${tokens.accentColor}cc, ${tokens.accentColor}88)`,
                    boxShadow: `0 0 18px ${tokens.accentColor}30`,
                  }}
                >
                  Entrar na estação
                </div>
              </div>

              {/* Streak chip */}
              <div
                className="absolute bottom-4 right-4 flex items-center gap-2 rounded-full px-3 py-1.5"
                style={{
                  background: hexToRgba(tokens.glassColor, 0.45),
                  backdropFilter: "blur(12px)",
                  border: `1px solid ${tokens.accentColor}33`,
                }}
              >
                <Zap className="w-3.5 h-3.5 fill-current" style={{ color: tokens.accentColor }} />
                <span className="text-white text-xs font-bold">7 dias</span>
              </div>

              {/* Spec label */}
              <div className="absolute top-3 left-3 flex items-center gap-1.5 text-[10px] text-white/30 font-mono">
                <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: tokens.bgColor }} />
                {tokens.bgColor}
              </div>
            </div>

            <p className="text-[11px] text-cyan-200/35 text-center">
              Pré-visualização em tempo real · Pressione "Salvar Alterações" para persistir
            </p>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
