import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
  AppWindow,
  LogIn,
  Mail,
  Lock,
  Film,
  Image,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { usePlatformTheme } from "@/contexts/PlatformThemeContext";
import { upsertPlatformConfig, PLATFORM_CONFIG_DEFAULTS } from "@/lib/platformConfigService";
import { uploadFile, uploadVideoFile } from "@/lib/storageService";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

type Tab = "app" | "login";

type ColorTokens = {
  bgColor: string;
  glassColor: string;
  accentColor: string;
};

const DEFAULT_APP_TOKENS: ColorTokens = {
  bgColor: PLATFORM_CONFIG_DEFAULTS.bgColor,
  glassColor: PLATFORM_CONFIG_DEFAULTS.glassColor,
  accentColor: PLATFORM_CONFIG_DEFAULTS.accentColor,
};

const DEFAULT_LOGIN_TOKENS: ColorTokens = {
  bgColor: PLATFORM_CONFIG_DEFAULTS.loginBgColor,
  glassColor: PLATFORM_CONFIG_DEFAULTS.loginGlassColor,
  accentColor: PLATFORM_CONFIG_DEFAULTS.loginAccentColor,
};

const ANIMATION_OPTIONS = [
  { value: "none",       label: "Nenhum" },
  { value: "spin-slow",  label: "🌀 Rotação Orbital Lenta" },
  { value: "pan-slow",   label: "↔️ Panorâmica" },
  { value: "pulse-slow", label: "💫 Pulsação" },
];

function hexToRgba(hex: string, alpha: number) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// ─── Shared sub-components ────────────────────────────────────────────────────

function ColorRow({ id, label, value, onChange, glow }: {
  id: string; label: string; value: string;
  onChange: (v: string) => void; glow?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label className="text-cyan-200/60 text-xs font-medium uppercase tracking-wide">{label}</Label>
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-lg border border-cyan-400/20 shrink-0 cursor-pointer shadow-inner transition-shadow"
          style={{ background: value, boxShadow: glow ? `0 0 14px ${value}55` : undefined }}
          onClick={() => document.getElementById(id)?.click()}
        />
        <input id={id} type="color" value={value} onChange={e => onChange(e.target.value)} className="sr-only" />
        <Input value={value} onChange={e => onChange(e.target.value)} className="font-mono text-sm" />
      </div>
    </div>
  );
}

function SliderRow({ label, value, min, max, unit, onChange }: {
  label: string; value: number; min: number; max: number; unit?: string;
  onChange: (v: number) => void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-cyan-200/60 text-xs font-medium uppercase tracking-wide">{label}</span>
        <span className="text-cyan-400 text-xs font-mono tabular-nums">{value}{unit ?? ""}</span>
      </div>
      <input
        type="range" min={min} max={max} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer
          [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
          [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyan-400
          [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(6,182,212,0.6)]
          [&::-webkit-slider-thumb]:hover:shadow-[0_0_14px_rgba(6,182,212,0.8)]
          [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4
          [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-cyan-400 [&::-moz-range-thumb]:border-0"
        style={{ background: `linear-gradient(to right, #06b6d4 ${pct}%, rgba(255,255,255,0.1) ${pct}%)` }}
      />
    </div>
  );
}

function MediaTypeToggle({ value, onChange }: {
  value: string; onChange: (v: string) => void;
}) {
  return (
    <div className="flex gap-2">
      {([
        { val: "image", icon: Image, label: "Imagem Estática" },
        { val: "video", icon: Film,  label: "Vídeo em Loop" },
      ] as const).map(({ val, icon: Icon, label }) => (
        <button
          key={val}
          onClick={() => onChange(val)}
          className={[
            "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium transition-all duration-200 border",
            value === val
              ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.15)]"
              : "text-cyan-200/50 border-cyan-400/15 hover:text-cyan-200/80 hover:bg-white/5",
          ].join(" ")}
        >
          <Icon className="w-3.5 h-3.5" strokeWidth={1.5} />
          {label}
        </button>
      ))}
    </div>
  );
}

function ImageUploadArea({ previewBgImage, bgImageFile, isDragging, fileInputRef, onDragOver, onDragLeave, onDrop, onClick, onFileChange, onRemove }: {
  previewBgImage: string | null; bgImageFile: File | null; isDragging: boolean;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onDragOver: (e: React.DragEvent) => void; onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void; onClick: () => void;
  onFileChange: (f: File) => void; onRemove: (e: React.MouseEvent) => void;
}) {
  return (
    <>
      <div
        onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop} onClick={onClick}
        className={[
          "relative flex flex-col items-center justify-center gap-3 p-8 rounded-xl border-2 border-dashed cursor-pointer transition-all",
          isDragging ? "border-cyan-400 bg-cyan-400/10 shadow-[0_0_24px_rgba(6,182,212,0.2)]"
                     : "border-cyan-400/25 hover:border-cyan-400/50 hover:bg-cyan-400/5",
        ].join(" ")}
      >
        <input ref={fileInputRef} type="file" accept="image/*,.jfif" onChange={e => { const f = e.target.files?.[0]; if (f) onFileChange(f); }} className="hidden" />
        {previewBgImage ? (
          <>
            <img src={previewBgImage} alt="Fundo" className="w-full max-h-28 object-cover rounded-lg opacity-70" />
            <p className="text-xs text-cyan-300/60">Clique ou arraste para substituir</p>
            {bgImageFile && <span className="text-[10px] text-cyan-400/60 font-mono">● arquivo novo — salve para confirmar</span>}
          </>
        ) : (
          <>
            <div className="w-12 h-12 rounded-full bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center">
              <Upload className="w-5 h-5 text-cyan-400" strokeWidth={1.5} />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-white">Arraste uma imagem aqui</p>
              <p className="text-xs text-cyan-200/50 mt-0.5">ou clique · PNG, JPG, WebP, JFIF</p>
            </div>
          </>
        )}
      </div>
      {previewBgImage && (
        <Button variant="secondary" className="w-full text-xs gap-2" onClick={e => { e.stopPropagation(); onRemove(e); }}>
          <ImageIcon className="w-3.5 h-3.5" />Remover imagem de fundo
        </Button>
      )}
    </>
  );
}

function VideoUploadArea({ videoFile, savedVideoUrl, isDragging, fileInputRef, onDragOver, onDragLeave, onDrop, onClick, onFileChange, onRemove }: {
  videoFile: File | null; savedVideoUrl: string | null; isDragging: boolean;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onDragOver: (e: React.DragEvent) => void; onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void; onClick: () => void;
  onFileChange: (f: File) => void; onRemove: (e: React.MouseEvent) => void;
}) {
  const hasVideo = !!(videoFile || savedVideoUrl);
  return (
    <>
      <div
        onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop} onClick={onClick}
        className={[
          "relative flex flex-col items-center justify-center gap-3 p-8 rounded-xl border-2 border-dashed cursor-pointer transition-all",
          isDragging ? "border-cyan-400 bg-cyan-400/10 shadow-[0_0_24px_rgba(6,182,212,0.2)]"
                     : "border-cyan-400/25 hover:border-cyan-400/50 hover:bg-cyan-400/5",
        ].join(" ")}
      >
        <input ref={fileInputRef} type="file" accept="video/mp4,video/webm" onChange={e => { const f = e.target.files?.[0]; if (f) onFileChange(f); }} className="hidden" />
        {hasVideo ? (
          <>
            <Film className="w-8 h-8 text-cyan-400/70" strokeWidth={1.5} />
            <p className="text-xs text-cyan-300/60 text-center">
              {videoFile ? `● ${videoFile.name}` : "Vídeo salvo"}
            </p>
            {videoFile && <span className="text-[10px] text-cyan-400/60 font-mono">● arquivo novo — salve para confirmar</span>}
          </>
        ) : (
          <>
            <div className="w-12 h-12 rounded-full bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center">
              <Film className="w-5 h-5 text-cyan-400" strokeWidth={1.5} />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-white">Arraste um vídeo aqui</p>
              <p className="text-xs text-cyan-200/50 mt-0.5">ou clique · MP4, WebM · máx 200 MB</p>
            </div>
          </>
        )}
      </div>
      {hasVideo && (
        <Button variant="secondary" className="w-full text-xs gap-2" onClick={e => { e.stopPropagation(); onRemove(e); }}>
          <Film className="w-3.5 h-3.5" />Remover vídeo de fundo
        </Button>
      )}
    </>
  );
}

function AnimationControls({ animation, onAnimation, speed, onSpeed }: {
  animation: string; onAnimation: (v: string) => void;
  speed: number; onSpeed: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <span className="text-cyan-200/60 text-xs font-medium uppercase tracking-wide">Tipo de Animação</span>
        <select
          value={animation}
          onChange={e => onAnimation(e.target.value)}
          className="w-full rounded-lg px-3 py-2 text-sm text-white bg-transparent border border-cyan-400/20 focus:border-cyan-400/50 focus:outline-none cursor-pointer"
          style={{ background: "rgba(6, 24, 29, 0.8)" }}
        >
          {ANIMATION_OPTIONS.map(o => (
            <option key={o.value} value={o.value} style={{ background: "#06181d" }}>{o.label}</option>
          ))}
        </select>
      </div>
      {animation !== "none" && (
        <SliderRow
          label="Velocidade (duração do ciclo)"
          value={speed} min={10} max={120} unit="s"
          onChange={onSpeed}
        />
      )}
      {animation !== "none" && (
        <p className="text-[10px] text-cyan-200/30 leading-relaxed">
          ℹ️ Durante animação, o Zoom/Escala é gerenciado automaticamente pelo efeito selecionado.
        </p>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function AdminPersonalizacao() {
  const { user } = useAuth();
  const { config, setConfig } = usePlatformTheme();

  const [activeTab, setActiveTab] = useState<Tab>("app");

  // ── App state ─────────────────────────────────────────────────────────────
  const [tokens, setTokens] = useState<ColorTokens>(DEFAULT_APP_TOKENS);
  const [bgMediaType, setBgMediaType] = useState(PLATFORM_CONFIG_DEFAULTS.bgMediaType);
  const [bgImageFile, setBgImageFile] = useState<File | null>(null);
  const [bgImagePreview, setBgImagePreview] = useState<string | null>(null);
  const [savedBgImageUrl, setSavedBgImageUrl] = useState<string | null>(null);
  const [imgOpacity, setImgOpacity] = useState(PLATFORM_CONFIG_DEFAULTS.bgImageOpacity);
  const [imgBlur, setImgBlur] = useState(PLATFORM_CONFIG_DEFAULTS.bgImageBlur);
  const [imgScale, setImgScale] = useState(PLATFORM_CONFIG_DEFAULTS.bgImageScale);
  const [imgX, setImgX] = useState(PLATFORM_CONFIG_DEFAULTS.bgImageX);
  const [imgY, setImgY] = useState(PLATFORM_CONFIG_DEFAULTS.bgImageY);
  const [bgAnimation, setBgAnimation] = useState(PLATFORM_CONFIG_DEFAULTS.bgImageAnimation);
  const [bgAnimationSpeed, setBgAnimationSpeed] = useState(PLATFORM_CONFIG_DEFAULTS.bgImageAnimationSpeed);
  const [bgVideoFile, setBgVideoFile] = useState<File | null>(null);
  const [bgVideoPreviewUrl, setBgVideoPreviewUrl] = useState<string | null>(null);
  const [savedBgVideoUrl, setSavedBgVideoUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isVideoDragging, setIsVideoDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bgVideoInputRef = useRef<HTMLInputElement>(null);

  // ── Login state ───────────────────────────────────────────────────────────
  const [loginTokens, setLoginTokens] = useState<ColorTokens>(DEFAULT_LOGIN_TOKENS);
  const [loginBgMediaType, setLoginBgMediaType] = useState(PLATFORM_CONFIG_DEFAULTS.loginBgMediaType);
  const [loginBgImageFile, setLoginBgImageFile] = useState<File | null>(null);
  const [loginBgImagePreview, setLoginBgImagePreview] = useState<string | null>(null);
  const [loginSavedBgImageUrl, setLoginSavedBgImageUrl] = useState<string | null>(null);
  const [loginImgOpacity, setLoginImgOpacity] = useState(PLATFORM_CONFIG_DEFAULTS.loginBgImageOpacity);
  const [loginImgBlur, setLoginImgBlur] = useState(PLATFORM_CONFIG_DEFAULTS.loginBgImageBlur);
  const [loginImgScale, setLoginImgScale] = useState(PLATFORM_CONFIG_DEFAULTS.loginBgImageScale);
  const [loginImgX, setLoginImgX] = useState(PLATFORM_CONFIG_DEFAULTS.loginBgImageX);
  const [loginImgY, setLoginImgY] = useState(PLATFORM_CONFIG_DEFAULTS.loginBgImageY);
  const [loginBgAnimation, setLoginBgAnimation] = useState(PLATFORM_CONFIG_DEFAULTS.loginBgImageAnimation);
  const [loginBgAnimationSpeed, setLoginBgAnimationSpeed] = useState(PLATFORM_CONFIG_DEFAULTS.loginBgImageAnimationSpeed);
  const [loginBgVideoFile, setLoginBgVideoFile] = useState<File | null>(null);
  const [loginBgVideoPreviewUrl, setLoginBgVideoPreviewUrl] = useState<string | null>(null);
  const [loginSavedBgVideoUrl, setLoginSavedBgVideoUrl] = useState<string | null>(null);
  const [loginIsDragging, setLoginIsDragging] = useState(false);
  const [loginIsVideoDragging, setLoginIsVideoDragging] = useState(false);
  const loginFileInputRef = useRef<HTMLInputElement>(null);
  const loginVideoInputRef = useRef<HTMLInputElement>(null);
  const [loginLogoFile, setLoginLogoFile] = useState<File | null>(null);
  const [loginLogoPreview, setLoginLogoPreview] = useState<string | null>(null);
  const [loginSavedLogoUrl, setLoginSavedLogoUrl] = useState<string | null>(null);
  const [loginLogoDragging, setLoginLogoDragging] = useState(false);
  const loginLogoInputRef = useRef<HTMLInputElement>(null);

  const [isSaving, setIsSaving] = useState(false);

  // ── Video object URL lifecycle ────────────────────────────────────────────
  useEffect(() => {
    if (!bgVideoFile) { setBgVideoPreviewUrl(null); return; }
    const url = URL.createObjectURL(bgVideoFile);
    setBgVideoPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [bgVideoFile]);

  useEffect(() => {
    if (!loginBgVideoFile) { setLoginBgVideoPreviewUrl(null); return; }
    const url = URL.createObjectURL(loginBgVideoFile);
    setLoginBgVideoPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [loginBgVideoFile]);

  // ── Pre-fill from context ─────────────────────────────────────────────────
  useEffect(() => {
    setTokens({ bgColor: config.bgColor, glassColor: config.glassColor, accentColor: config.accentColor });
    setBgMediaType(config.bgMediaType);
    setSavedBgImageUrl(config.bgImageUrl);
    setImgOpacity(config.bgImageOpacity);
    setImgBlur(config.bgImageBlur);
    setImgScale(config.bgImageScale);
    setImgX(config.bgImageX);
    setImgY(config.bgImageY);
    setBgAnimation(config.bgImageAnimation);
    setBgAnimationSpeed(config.bgImageAnimationSpeed);
    setSavedBgVideoUrl(config.bgVideoUrl);

    setLoginTokens({ bgColor: config.loginBgColor, glassColor: config.loginGlassColor, accentColor: config.loginAccentColor });
    setLoginBgMediaType(config.loginBgMediaType);
    setLoginSavedBgImageUrl(config.loginBgImageUrl);
    setLoginImgOpacity(config.loginBgImageOpacity);
    setLoginImgBlur(config.loginBgImageBlur);
    setLoginImgScale(config.loginBgImageScale);
    setLoginImgX(config.loginBgImageX);
    setLoginImgY(config.loginBgImageY);
    setLoginBgAnimation(config.loginBgImageAnimation);
    setLoginBgAnimationSpeed(config.loginBgImageAnimationSpeed);
    setLoginSavedBgVideoUrl(config.loginBgVideoUrl);
    setLoginSavedLogoUrl(config.loginLogoUrl);
  }, [config]);

  const previewBgImage = bgImagePreview ?? savedBgImageUrl;
  const loginPreviewBgImage = loginBgImagePreview ?? loginSavedBgImageUrl;
  const activeVideoUrl = bgVideoPreviewUrl ?? savedBgVideoUrl;
  const activeLoginVideoUrl = loginBgVideoPreviewUrl ?? loginSavedBgVideoUrl;
  const loginLogoPreviewUrl = loginLogoPreview ?? loginSavedLogoUrl;

  // ── Image handlers: App ───────────────────────────────────────────────────
  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    setBgImagePreview(prev => { if (prev) URL.revokeObjectURL(prev); return null; });
    setBgImageFile(file);
    setBgImagePreview(URL.createObjectURL(file));
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files[0]; if (file) handleFile(file);
  }, [handleFile]);

  const removeImage = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    setBgImagePreview(prev => { if (prev) URL.revokeObjectURL(prev); return null; });
    setBgImageFile(null); setSavedBgImageUrl(null);
  }, []);

  // ── Video handlers: App ───────────────────────────────────────────────────
  const handleBgVideoFile = useCallback((file: File) => {
    if (!["video/mp4", "video/webm"].includes(file.type)) { toast.error("Use MP4 ou WebM."); return; }
    setBgVideoFile(file);
  }, []);

  const onBgVideoDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsVideoDragging(false);
    const file = e.dataTransfer.files[0]; if (file) handleBgVideoFile(file);
  }, [handleBgVideoFile]);

  const removeBgVideo = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation(); setBgVideoFile(null); setSavedBgVideoUrl(null);
  }, []);

  // ── Image handlers: Login ─────────────────────────────────────────────────
  const handleLoginFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    setLoginBgImagePreview(prev => { if (prev) URL.revokeObjectURL(prev); return null; });
    setLoginBgImageFile(file);
    setLoginBgImagePreview(URL.createObjectURL(file));
  }, []);

  const onLoginDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setLoginIsDragging(false);
    const file = e.dataTransfer.files[0]; if (file) handleLoginFile(file);
  }, [handleLoginFile]);

  const removeLoginImage = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    setLoginBgImagePreview(prev => { if (prev) URL.revokeObjectURL(prev); return null; });
    setLoginBgImageFile(null); setLoginSavedBgImageUrl(null);
  }, []);

  // ── Video handlers: Login ─────────────────────────────────────────────────
  const handleLoginBgVideoFile = useCallback((file: File) => {
    if (!["video/mp4", "video/webm"].includes(file.type)) { toast.error("Use MP4 ou WebM."); return; }
    setLoginBgVideoFile(file);
  }, []);

  const onLoginBgVideoDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setLoginIsVideoDragging(false);
    const file = e.dataTransfer.files[0]; if (file) handleLoginBgVideoFile(file);
  }, [handleLoginBgVideoFile]);

  const removeLoginBgVideo = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation(); setLoginBgVideoFile(null); setLoginSavedBgVideoUrl(null);
  }, []);

  // ── Logo handlers: Login ──────────────────────────────────────────────────
  const handleLoginLogoFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    setLoginLogoPreview(prev => { if (prev) URL.revokeObjectURL(prev); return null; });
    setLoginLogoFile(file);
    setLoginLogoPreview(URL.createObjectURL(file));
  }, []);

  const onLoginLogoDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setLoginLogoDragging(false);
    const file = e.dataTransfer.files[0]; if (file) handleLoginLogoFile(file);
  }, [handleLoginLogoFile]);

  const removeLoginLogo = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    setLoginLogoPreview(prev => { if (prev) URL.revokeObjectURL(prev); return null; });
    setLoginLogoFile(null); setLoginSavedLogoUrl(null);
  }, []);

  // ── Reset ─────────────────────────────────────────────────────────────────
  const resetToDefaults = useCallback(() => {
    setTokens(DEFAULT_APP_TOKENS);
    setBgMediaType(PLATFORM_CONFIG_DEFAULTS.bgMediaType);
    setImgOpacity(PLATFORM_CONFIG_DEFAULTS.bgImageOpacity);
    setImgBlur(PLATFORM_CONFIG_DEFAULTS.bgImageBlur);
    setImgScale(PLATFORM_CONFIG_DEFAULTS.bgImageScale);
    setImgX(PLATFORM_CONFIG_DEFAULTS.bgImageX);
    setImgY(PLATFORM_CONFIG_DEFAULTS.bgImageY);
    setBgAnimation(PLATFORM_CONFIG_DEFAULTS.bgImageAnimation);
    setBgAnimationSpeed(PLATFORM_CONFIG_DEFAULTS.bgImageAnimationSpeed);
    removeImage(); removeBgVideo();

    setLoginTokens(DEFAULT_LOGIN_TOKENS);
    setLoginBgMediaType(PLATFORM_CONFIG_DEFAULTS.loginBgMediaType);
    setLoginImgOpacity(PLATFORM_CONFIG_DEFAULTS.loginBgImageOpacity);
    setLoginImgBlur(PLATFORM_CONFIG_DEFAULTS.loginBgImageBlur);
    setLoginImgScale(PLATFORM_CONFIG_DEFAULTS.loginBgImageScale);
    setLoginImgX(PLATFORM_CONFIG_DEFAULTS.loginBgImageX);
    setLoginImgY(PLATFORM_CONFIG_DEFAULTS.loginBgImageY);
    setLoginBgAnimation(PLATFORM_CONFIG_DEFAULTS.loginBgImageAnimation);
    setLoginBgAnimationSpeed(PLATFORM_CONFIG_DEFAULTS.loginBgImageAnimationSpeed);
    removeLoginImage(); removeLoginBgVideo(); removeLoginLogo();
  }, [removeImage, removeBgVideo, removeLoginImage, removeLoginBgVideo, removeLoginLogo]);

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    setIsSaving(true);
    try {
      let finalBgImageUrl = savedBgImageUrl;
      let finalBgVideoUrl = savedBgVideoUrl;
      let finalLoginBgImageUrl = loginSavedBgImageUrl;
      let finalLoginBgVideoUrl = loginSavedBgVideoUrl;
      let finalLoginLogoUrl = loginSavedLogoUrl;

      // Upload app background image
      if (bgImageFile && user?.id) {
        if (savedBgImageUrl) {
          const m = savedBgImageUrl.match(/\/object\/public\/([^/?#]+)\/(.+?)(\?[^#]*)?$/);
          if (m) await supabase.storage.from(m[1]).remove([decodeURIComponent(m[2])]);
        }
        const r = await uploadFile({ file: bgImageFile, bucket: "resumos-media", userId: user.id, slug: `platform-bg-${Date.now()}` });
        if (r.error) { toast.error(`Erro ao fazer upload da imagem: ${r.error}`); return; }
        finalBgImageUrl = r.publicUrl;
        setSavedBgImageUrl(r.publicUrl);
        if (bgImagePreview) URL.revokeObjectURL(bgImagePreview);
        setBgImagePreview(null); setBgImageFile(null);
      }

      // Upload app background video
      if (bgVideoFile && user?.id) {
        if (savedBgVideoUrl) {
          const m = savedBgVideoUrl.match(/\/object\/public\/([^/?#]+)\/(.+?)(\?[^#]*)?$/);
          if (m) await supabase.storage.from(m[1]).remove([decodeURIComponent(m[2])]);
        }
        const r = await uploadVideoFile({ file: bgVideoFile, bucket: "resumos-media", userId: user.id, slug: `platform-video-${Date.now()}` });
        if (r.error) { toast.error(`Erro ao fazer upload do vídeo: ${r.error}`); return; }
        finalBgVideoUrl = r.publicUrl;
        setSavedBgVideoUrl(r.publicUrl); setBgVideoFile(null);
      }

      // Upload login background image
      if (loginBgImageFile && user?.id) {
        if (loginSavedBgImageUrl) {
          const m = loginSavedBgImageUrl.match(/\/object\/public\/([^/?#]+)\/(.+?)(\?[^#]*)?$/);
          if (m) await supabase.storage.from(m[1]).remove([decodeURIComponent(m[2])]);
        }
        const r = await uploadFile({ file: loginBgImageFile, bucket: "resumos-media", userId: user.id, slug: `login-bg-${Date.now()}` });
        if (r.error) { toast.error(`Erro ao fazer upload da imagem de login: ${r.error}`); return; }
        finalLoginBgImageUrl = r.publicUrl;
        setLoginSavedBgImageUrl(r.publicUrl);
        if (loginBgImagePreview) URL.revokeObjectURL(loginBgImagePreview);
        setLoginBgImagePreview(null); setLoginBgImageFile(null);
      }

      // Upload login background video
      if (loginBgVideoFile && user?.id) {
        if (loginSavedBgVideoUrl) {
          const m = loginSavedBgVideoUrl.match(/\/object\/public\/([^/?#]+)\/(.+?)(\?[^#]*)?$/);
          if (m) await supabase.storage.from(m[1]).remove([decodeURIComponent(m[2])]);
        }
        const r = await uploadVideoFile({ file: loginBgVideoFile, bucket: "resumos-media", userId: user.id, slug: `login-video-${Date.now()}` });
        if (r.error) { toast.error(`Erro ao fazer upload do vídeo de login: ${r.error}`); return; }
        finalLoginBgVideoUrl = r.publicUrl;
        setLoginSavedBgVideoUrl(r.publicUrl); setLoginBgVideoFile(null);
      }

      // Upload login logo
      if (loginLogoFile && user?.id) {
        if (loginSavedLogoUrl) {
          const m = loginSavedLogoUrl.match(/\/object\/public\/([^/?#]+)\/(.+?)(\?[^#]*)?$/);
          if (m) await supabase.storage.from(m[1]).remove([decodeURIComponent(m[2])]);
        }
        const r = await uploadFile({ file: loginLogoFile, bucket: "resumos-media", userId: user.id, slug: `login-logo-${Date.now()}` });
        if (r.error) { toast.error(`Erro ao fazer upload do logotipo: ${r.error}`); return; }
        finalLoginLogoUrl = r.publicUrl;
        setLoginSavedLogoUrl(r.publicUrl);
        if (loginLogoPreview) URL.revokeObjectURL(loginLogoPreview);
        setLoginLogoPreview(null); setLoginLogoFile(null);
      }

      const newConfig = {
        bgColor: tokens.bgColor, glassColor: tokens.glassColor, accentColor: tokens.accentColor,
        bgImageUrl: finalBgImageUrl,
        bgImageOpacity: imgOpacity, bgImageBlur: imgBlur, bgImageScale: imgScale,
        bgImageX: imgX, bgImageY: imgY,
        bgMediaType, bgVideoUrl: finalBgVideoUrl,
        bgImageAnimation: bgAnimation, bgImageAnimationSpeed: bgAnimationSpeed,
        loginBgColor: loginTokens.bgColor, loginGlassColor: loginTokens.glassColor, loginAccentColor: loginTokens.accentColor,
        loginBgImageUrl: finalLoginBgImageUrl,
        loginBgImageOpacity: loginImgOpacity, loginBgImageBlur: loginImgBlur, loginBgImageScale: loginImgScale,
        loginBgImageX: loginImgX, loginBgImageY: loginImgY,
        loginBgMediaType, loginBgVideoUrl: finalLoginBgVideoUrl,
        loginBgImageAnimation: loginBgAnimation, loginBgImageAnimationSpeed: loginBgAnimationSpeed,
        loginLogoUrl: finalLoginLogoUrl,
      };

      const { error } = await upsertPlatformConfig(newConfig);
      if (error) { toast.error(`Erro ao salvar: ${error}`); return; }
      setConfig(newConfig);
      toast.success("Configurações salvas com sucesso!");
    } finally {
      setIsSaving(false);
    }
  };

  // ── Inline shared slider groups ───────────────────────────────────────────
  function ImageSliders({ opacity, onOpacity, blur, onBlur, scale, onScale, x, onX, y, onY, animation }: {
    opacity: number; onOpacity: (v: number) => void;
    blur: number; onBlur: (v: number) => void;
    scale: number; onScale: (v: number) => void;
    x: number; onX: (v: number) => void;
    y: number; onY: (v: number) => void;
    animation: string;
  }) {
    return (
      <Card className="p-5 flex flex-col gap-5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-cyan-400" strokeWidth={1.5} />
          <h2 className="text-sm font-semibold text-white uppercase tracking-wider">Ajustes da Imagem</h2>
        </div>
        <SliderRow label="Opacidade" value={opacity} min={0} max={100} unit="%" onChange={onOpacity} />
        <SliderRow label="Desfoque / Blur" value={blur} min={0} max={20} unit="px" onChange={onBlur} />
        <SliderRow label="Zoom / Escala" value={scale} min={100} max={200} unit="%" onChange={onScale} />
        {animation === "none" ? (
          <>
            <SliderRow label="Posição Horizontal X" value={x} min={0} max={100} unit="%" onChange={onX} />
            <SliderRow label="Posição Vertical Y" value={y} min={0} max={100} unit="%" onChange={onY} />
          </>
        ) : (
          <p className="text-[10px] text-cyan-200/30">↑ Posição X/Y desativada durante animação</p>
        )}
      </Card>
    );
  }

  function VideoSliders({ opacity, onOpacity, blur, onBlur, scale, onScale }: {
    opacity: number; onOpacity: (v: number) => void;
    blur: number; onBlur: (v: number) => void;
    scale: number; onScale: (v: number) => void;
  }) {
    return (
      <Card className="p-5 flex flex-col gap-5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-cyan-400" strokeWidth={1.5} />
          <h2 className="text-sm font-semibold text-white uppercase tracking-wider">Ajustes do Vídeo</h2>
        </div>
        <SliderRow label="Opacidade" value={opacity} min={0} max={100} unit="%" onChange={onOpacity} />
        <SliderRow label="Desfoque / Blur" value={blur} min={0} max={20} unit="px" onChange={onBlur} />
        <SliderRow label="Zoom / Escala" value={scale} min={100} max={200} unit="%" onChange={onScale} />
      </Card>
    );
  }

  // ── Sandbox bg layer helper ───────────────────────────────────────────────
  function SandboxBgLayer({ mediaType, videoUrl, imageUrl, opacity, blur, scale, x, y, animation, animSpeed }: {
    mediaType: string; videoUrl: string | null; imageUrl: string | null;
    opacity: number; blur: number; scale: number; x: number; y: number;
    animation: string; animSpeed: number;
  }) {
    const hasAnim = animation !== "none";
    if (mediaType === "video" && videoUrl) {
      return (
        <video
          key={videoUrl}
          src={videoUrl}
          muted loop autoPlay playsInline
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          style={{
            opacity: opacity / 100,
            filter: blur > 0 ? `blur(${blur}px)` : undefined,
            transform: scale !== 100 ? `scale(${scale / 100})` : undefined,
            transformOrigin: "center",
          }}
        />
      );
    }
    if (imageUrl) {
      return (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{ opacity: opacity / 100, filter: blur > 0 ? `blur(${blur}px)` : undefined }}
        >
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `url(${imageUrl})`,
              backgroundSize: "cover",
              backgroundPosition: `${x}% ${y}%`,
              transform: !hasAnim && scale !== 100 ? `scale(${scale / 100})` : undefined,
              transformOrigin: "center",
              animationName: hasAnim ? `fundo-vivo-${animation}` : undefined,
              animationDuration: hasAnim ? `${animSpeed}s` : undefined,
              animationTimingFunction: "linear",
              animationIterationCount: hasAnim ? "infinite" : undefined,
              willChange: hasAnim ? "transform" : undefined,
            }}
          />
        </div>
      );
    }
    return null;
  }

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
        className="px-1 pt-2 pb-1 flex flex-col gap-4"
      >
        <div className="flex items-center gap-3">
          <Palette className="w-7 h-7 text-cyan-400" strokeWidth={1.5} />
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">Personalização</h1>
            <p className="text-cyan-200/50 mt-0.5 font-medium">Customização de cores, temas e imagens de fundo</p>
          </div>
        </div>

        {/* Tab bar */}
        <div
          className="inline-flex rounded-xl p-1 gap-1"
          style={{ background: "rgba(6, 24, 29, 0.7)", backdropFilter: "blur(12px)", border: "1px solid rgba(6, 182, 212, 0.15)" }}
        >
          {([
            { key: "app", icon: AppWindow, label: "Área Interna" },
            { key: "login", icon: LogIn, label: "Tela de Login" },
          ] as const).map(({ key, icon: Icon, label }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={[
                "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                activeTab === key
                  ? "bg-cyan-500/20 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.2)] border border-cyan-400/30"
                  : "text-cyan-200/50 hover:text-cyan-200/80 hover:bg-white/5",
              ].join(" ")}
            >
              <Icon className="w-4 h-4" strokeWidth={1.5} />
              {label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* ── Two-column layout ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

        {/* ─ LEFT: Controls ──────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: 0.1 }}
          className="flex flex-col gap-4"
        >
          <AnimatePresence mode="wait">
            {activeTab === "app" ? (
              <motion.div
                key="app-controls"
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col gap-4"
              >
                {/* Color tokens */}
                <Card className="p-5 flex flex-col gap-5">
                  <h2 className="text-sm font-semibold text-white uppercase tracking-wider">Tokens de cor</h2>
                  <ColorRow id="pick-bg" label="Cor de fundo da tela" value={tokens.bgColor} onChange={v => setTokens(p => ({ ...p, bgColor: v }))} />
                  <ColorRow id="pick-glass" label="Sobreposição do painel de vidro" value={tokens.glassColor} onChange={v => setTokens(p => ({ ...p, glassColor: v }))} />
                  <ColorRow id="pick-accent" label="Cor de destaque / neon" value={tokens.accentColor} onChange={v => setTokens(p => ({ ...p, accentColor: v }))} glow />
                </Card>

                {/* Media type + upload */}
                <Card className="p-5 flex flex-col gap-4">
                  <h2 className="text-sm font-semibold text-white uppercase tracking-wider">Tipo de Mídia de Fundo</h2>
                  <MediaTypeToggle value={bgMediaType} onChange={setBgMediaType} />
                  {bgMediaType === "image" ? (
                    <ImageUploadArea
                      previewBgImage={previewBgImage} bgImageFile={bgImageFile} isDragging={isDragging}
                      fileInputRef={fileInputRef}
                      onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={onDrop} onClick={() => fileInputRef.current?.click()}
                      onFileChange={handleFile} onRemove={removeImage}
                    />
                  ) : (
                    <VideoUploadArea
                      videoFile={bgVideoFile} savedVideoUrl={savedBgVideoUrl} isDragging={isVideoDragging}
                      fileInputRef={bgVideoInputRef}
                      onDragOver={e => { e.preventDefault(); setIsVideoDragging(true); }}
                      onDragLeave={() => setIsVideoDragging(false)}
                      onDrop={onBgVideoDrop} onClick={() => bgVideoInputRef.current?.click()}
                      onFileChange={handleBgVideoFile} onRemove={removeBgVideo}
                    />
                  )}
                </Card>

                {/* Sliders */}
                {bgMediaType === "image" ? (
                  <ImageSliders
                    opacity={imgOpacity} onOpacity={setImgOpacity}
                    blur={imgBlur} onBlur={setImgBlur}
                    scale={imgScale} onScale={setImgScale}
                    x={imgX} onX={setImgX}
                    y={imgY} onY={setImgY}
                    animation={bgAnimation}
                  />
                ) : (
                  <VideoSliders
                    opacity={imgOpacity} onOpacity={setImgOpacity}
                    blur={imgBlur} onBlur={setImgBlur}
                    scale={imgScale} onScale={setImgScale}
                  />
                )}

                {/* Animation controls (image only) */}
                {bgMediaType === "image" && (
                  <Card className="p-5 flex flex-col gap-4">
                    <h2 className="text-sm font-semibold text-white uppercase tracking-wider">⚡ Efeitos Dinâmicos (Fundo Vivo)</h2>
                    <AnimationControls
                      animation={bgAnimation} onAnimation={setBgAnimation}
                      speed={bgAnimationSpeed} onSpeed={setBgAnimationSpeed}
                    />
                  </Card>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="login-controls"
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col gap-4"
              >
                {/* Login color tokens */}
                <Card className="p-5 flex flex-col gap-5">
                  <h2 className="text-sm font-semibold text-white uppercase tracking-wider">Tokens de cor · Login</h2>
                  <ColorRow id="pick-login-bg" label="Cor de fundo da tela" value={loginTokens.bgColor} onChange={v => setLoginTokens(p => ({ ...p, bgColor: v }))} />
                  <ColorRow id="pick-login-glass" label="Sobreposição do painel de vidro" value={loginTokens.glassColor} onChange={v => setLoginTokens(p => ({ ...p, glassColor: v }))} />
                  <ColorRow id="pick-login-accent" label="Cor de destaque / neon" value={loginTokens.accentColor} onChange={v => setLoginTokens(p => ({ ...p, accentColor: v }))} glow />
                </Card>

                {/* Login logo upload */}
                <Card className="p-5 flex flex-col gap-4">
                  <h2 className="text-sm font-semibold text-white uppercase tracking-wider">Identidade Visual (Logotipo)</h2>
                  <p className="text-[11px] text-cyan-200/40 -mt-1">
                    Substitui o ícone e texto padrão "Revalida 2ª FASE". Use PNG, JPG ou SVG com fundo transparente para melhor resultado.
                  </p>
                  <div
                    onDragOver={e => { e.preventDefault(); setLoginLogoDragging(true); }}
                    onDragLeave={() => setLoginLogoDragging(false)}
                    onDrop={onLoginLogoDrop}
                    onClick={() => loginLogoInputRef.current?.click()}
                    className={[
                      "relative flex flex-col items-center justify-center gap-3 p-6 rounded-xl border-2 border-dashed cursor-pointer transition-all",
                      loginLogoDragging
                        ? "border-cyan-400 bg-cyan-400/10 shadow-[0_0_24px_rgba(6,182,212,0.2)]"
                        : "border-cyan-400/25 hover:border-cyan-400/50 hover:bg-cyan-400/5",
                    ].join(" ")}
                  >
                    <input
                      ref={loginLogoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/jpg,image/svg+xml"
                      onChange={e => { const f = e.target.files?.[0]; if (f) handleLoginLogoFile(f); }}
                      className="hidden"
                    />
                    {loginLogoPreviewUrl ? (
                      <>
                        <img src={loginLogoPreviewUrl} alt="Logo preview" className="max-h-16 max-w-full object-contain rounded" />
                        <p className="text-xs text-cyan-300/60">Clique ou arraste para substituir</p>
                        {loginLogoFile && <span className="text-[10px] text-cyan-400/60 font-mono">● arquivo novo — salve para confirmar</span>}
                      </>
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-full bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center">
                          <Image className="w-5 h-5 text-cyan-400" strokeWidth={1.5} />
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-medium text-white">Arraste o logotipo aqui</p>
                          <p className="text-xs text-cyan-200/50 mt-0.5">ou clique · PNG, JPG, SVG</p>
                        </div>
                      </>
                    )}
                  </div>
                  {loginLogoPreviewUrl && (
                    <Button variant="secondary" className="w-full text-xs gap-2" onClick={e => { e.stopPropagation(); removeLoginLogo(e); }}>
                      <Image className="w-3.5 h-3.5" />Remover logotipo
                    </Button>
                  )}
                </Card>

                {/* Login media type + upload */}
                <Card className="p-5 flex flex-col gap-4">
                  <h2 className="text-sm font-semibold text-white uppercase tracking-wider">Tipo de Mídia de Fundo · Login</h2>
                  <MediaTypeToggle value={loginBgMediaType} onChange={setLoginBgMediaType} />
                  {loginBgMediaType === "image" ? (
                    <ImageUploadArea
                      previewBgImage={loginPreviewBgImage} bgImageFile={loginBgImageFile} isDragging={loginIsDragging}
                      fileInputRef={loginFileInputRef}
                      onDragOver={e => { e.preventDefault(); setLoginIsDragging(true); }}
                      onDragLeave={() => setLoginIsDragging(false)}
                      onDrop={onLoginDrop} onClick={() => loginFileInputRef.current?.click()}
                      onFileChange={handleLoginFile} onRemove={removeLoginImage}
                    />
                  ) : (
                    <VideoUploadArea
                      videoFile={loginBgVideoFile} savedVideoUrl={loginSavedBgVideoUrl} isDragging={loginIsVideoDragging}
                      fileInputRef={loginVideoInputRef}
                      onDragOver={e => { e.preventDefault(); setLoginIsVideoDragging(true); }}
                      onDragLeave={() => setLoginIsVideoDragging(false)}
                      onDrop={onLoginBgVideoDrop} onClick={() => loginVideoInputRef.current?.click()}
                      onFileChange={handleLoginBgVideoFile} onRemove={removeLoginBgVideo}
                    />
                  )}
                </Card>

                {/* Login sliders */}
                {loginBgMediaType === "image" ? (
                  <ImageSliders
                    opacity={loginImgOpacity} onOpacity={setLoginImgOpacity}
                    blur={loginImgBlur} onBlur={setLoginImgBlur}
                    scale={loginImgScale} onScale={setLoginImgScale}
                    x={loginImgX} onX={setLoginImgX}
                    y={loginImgY} onY={setLoginImgY}
                    animation={loginBgAnimation}
                  />
                ) : (
                  <VideoSliders
                    opacity={loginImgOpacity} onOpacity={setLoginImgOpacity}
                    blur={loginImgBlur} onBlur={setLoginImgBlur}
                    scale={loginImgScale} onScale={setLoginImgScale}
                  />
                )}

                {/* Login animation controls (image only) */}
                {loginBgMediaType === "image" && (
                  <Card className="p-5 flex flex-col gap-4">
                    <h2 className="text-sm font-semibold text-white uppercase tracking-wider">⚡ Efeitos Dinâmicos (Fundo Vivo)</h2>
                    <AnimationControls
                      animation={loginBgAnimation} onAnimation={setLoginBgAnimation}
                      speed={loginBgAnimationSpeed} onSpeed={setLoginBgAnimationSpeed}
                    />
                  </Card>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <Button variant="secondary" onClick={resetToDefaults} className="w-full gap-2" disabled={isSaving}>
            <RefreshCw className="w-4 h-4" />Restaurar padrões
          </Button>

          <button
            onClick={handleSave} disabled={isSaving}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-medium text-white text-sm
              bg-gradient-to-b from-cyan-400 to-cyan-600 shadow-[0_0_20px_rgba(6,182,212,0.25)]
              hover:brightness-110 active:brightness-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isSaving ? "Salvando…" : "Salvar Alterações"}
          </button>
        </motion.div>

        {/* ─ RIGHT: Live sandbox ─────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: 0.15 }}
          className="flex flex-col gap-4"
        >
          <Card className="p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white uppercase tracking-wider">Pré-visualização</h2>
              <span className="text-[10px] text-cyan-400 border border-cyan-400/25 rounded px-2 py-0.5 font-mono animate-pulse">LIVE</span>
            </div>

            <AnimatePresence mode="wait">
              {activeTab === "app" ? (
                <motion.div
                  key="sandbox-app"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
                  className="relative rounded-xl overflow-hidden flex items-center justify-center"
                  style={{ minHeight: 400, backgroundColor: tokens.bgColor }}
                >
                  <SandboxBgLayer
                    mediaType={bgMediaType} videoUrl={activeVideoUrl} imageUrl={previewBgImage}
                    opacity={imgOpacity} blur={imgBlur} scale={imgScale} x={imgX} y={imgY}
                    animation={bgAnimation} animSpeed={bgAnimationSpeed}
                  />
                  <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(ellipse at 30% 20%, ${tokens.accentColor}20 0%, transparent 60%)` }} />
                  {/* Sample glass card */}
                  <div className="relative w-64 rounded-2xl p-5 flex flex-col gap-3 shadow-2xl"
                    style={{ background: hexToRgba(tokens.glassColor, 0.25), backdropFilter: "blur(24px)", border: `1px solid ${tokens.accentColor}33` }}>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: `${tokens.accentColor}20`, border: `1px solid ${tokens.accentColor}40` }}>
                        <Stethoscope className="w-4 h-4" style={{ color: tokens.accentColor }} strokeWidth={1.5} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white leading-tight">Iniciar treino</p>
                        <p className="text-[11px] leading-tight" style={{ color: `${tokens.accentColor}99` }}>Estação prática</p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <div className="flex justify-between text-[10px]">
                        <span style={{ color: `${tokens.accentColor}80` }}>Nível 4 · Residente</span>
                        <span className="text-white/40">1.200 / 2.000 XP</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full rounded-full w-[60%]" style={{ background: `linear-gradient(90deg, ${tokens.accentColor}, ${tokens.accentColor}80)`, boxShadow: `0 0 6px ${tokens.accentColor}60` }} />
                      </div>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      {["Clínica Médica", "Cirurgia"].map(area => (
                        <span key={area} className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                          style={{ color: tokens.accentColor, background: `${tokens.accentColor}15`, border: `1px solid ${tokens.accentColor}30` }}>{area}</span>
                      ))}
                    </div>
                    <div className="mt-1 py-2 rounded-lg text-center text-sm font-semibold text-white"
                      style={{ background: `linear-gradient(to bottom, ${tokens.accentColor}cc, ${tokens.accentColor}88)`, boxShadow: `0 0 18px ${tokens.accentColor}30` }}>
                      Entrar na estação
                    </div>
                  </div>
                  <div className="absolute bottom-4 right-4 flex items-center gap-2 rounded-full px-3 py-1.5"
                    style={{ background: hexToRgba(tokens.glassColor, 0.45), backdropFilter: "blur(12px)", border: `1px solid ${tokens.accentColor}33` }}>
                    <Zap className="w-3.5 h-3.5 fill-current" style={{ color: tokens.accentColor }} />
                    <span className="text-white text-xs font-bold">7 dias</span>
                  </div>
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 text-[10px] text-white/30 font-mono">
                    <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: tokens.bgColor }} />
                    {tokens.bgColor}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="sandbox-login"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
                  className="relative rounded-xl overflow-hidden flex items-center justify-center"
                  style={{ minHeight: 400, backgroundColor: loginTokens.bgColor }}
                >
                  <SandboxBgLayer
                    mediaType={loginBgMediaType} videoUrl={activeLoginVideoUrl} imageUrl={loginPreviewBgImage}
                    opacity={loginImgOpacity} blur={loginImgBlur} scale={loginImgScale}
                    x={loginImgX} y={loginImgY}
                    animation={loginBgAnimation} animSpeed={loginBgAnimationSpeed}
                  />
                  {/* Ambient orbs */}
                  <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    <div className="absolute -top-16 -left-16 w-64 h-64 rounded-full blur-[80px]" style={{ background: `${loginTokens.accentColor}18` }} />
                    <div className="absolute -bottom-16 -right-16 w-64 h-64 rounded-full blur-[80px]" style={{ background: `${loginTokens.accentColor}18` }} />
                  </div>
                  {/* Login card replica */}
                  <div className="relative w-72 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl"
                    style={{ background: hexToRgba(loginTokens.glassColor, 0.7), backdropFilter: "blur(24px)", border: `1px solid ${loginTokens.accentColor}30` }}>
                    <div className="flex flex-col items-center gap-1 mb-1">
                      {loginLogoPreviewUrl ? (
                        <img src={loginLogoPreviewUrl} alt="Logo" className="max-h-10 max-w-[160px] object-contain mb-0.5" />
                      ) : (
                        <>
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${loginTokens.accentColor}20`, border: `1px solid ${loginTokens.accentColor}40` }}>
                            <span className="text-lg font-black" style={{ color: loginTokens.accentColor }}>R</span>
                          </div>
                          <p className="text-white text-sm font-bold tracking-tight">Revalida</p>
                        </>
                      )}
                      <p className="text-[10px]" style={{ color: `${loginTokens.accentColor}80` }}>Acesse sua conta</p>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-medium uppercase tracking-wide" style={{ color: `${loginTokens.accentColor}90` }}>E-mail</span>
                      <div className="flex items-center gap-2 rounded-lg px-3 py-2" style={{ background: "rgba(255,255,255,0.06)", border: `1px solid ${loginTokens.accentColor}25` }}>
                        <Mail className="w-3 h-3 shrink-0" style={{ color: `${loginTokens.accentColor}70` }} />
                        <span className="text-[11px] text-white/30">seu@email.com</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-medium uppercase tracking-wide" style={{ color: `${loginTokens.accentColor}90` }}>Senha</span>
                      <div className="flex items-center gap-2 rounded-lg px-3 py-2" style={{ background: "rgba(255,255,255,0.06)", border: `1px solid ${loginTokens.accentColor}25` }}>
                        <Lock className="w-3 h-3 shrink-0" style={{ color: `${loginTokens.accentColor}70` }} />
                        <span className="text-[11px] text-white/30">••••••••</span>
                      </div>
                    </div>
                    <div className="py-2.5 rounded-xl text-center text-sm font-semibold text-white mt-1"
                      style={{ background: `linear-gradient(to bottom, ${loginTokens.accentColor}dd, ${loginTokens.accentColor}99)`, boxShadow: `0 0 20px ${loginTokens.accentColor}40` }}>
                      Entrar
                    </div>
                  </div>
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 text-[10px] text-white/30 font-mono">
                    <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: loginTokens.bgColor }} />
                    {loginTokens.bgColor}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <p className="text-[11px] text-cyan-200/35 text-center">
              Pré-visualização em tempo real · Pressione "Salvar Alterações" para persistir
            </p>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
