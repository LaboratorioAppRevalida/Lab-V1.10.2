import { motion } from "framer-motion";
import { ClipboardList, BookOpen, Newspaper, Settings, Activity, ArrowRight, Users, Medal, Palette } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useLocation } from "wouter";

export default function AdminHome() {
  const [, setLocation] = useLocation();

  const cards = [
    {
      title: "Checklists",
      subtitle: "Gerencie estações da prova prática",
      icon: ClipboardList,
      colorClass: "border-blue-500",
      iconColor: "text-blue-500",
      action: () => setLocation("/admin/checklists"),
    },
    {
      title: "Resumos",
      subtitle: "Conteúdo de estudo",
      icon: BookOpen,
      colorClass: "border-cyan-500",
      iconColor: "text-cyan-500",
      action: () => setLocation("/admin/resumos"),
    },
    {
      title: "Notícias",
      subtitle: "Avisos e atualizações",
      icon: Newspaper,
      colorClass: "border-violet-500",
      iconColor: "text-violet-500",
      action: () => setLocation("/admin/noticias"),
    },
    {
      title: "Observabilidade",
      subtitle: "Métricas, eventos e feedback",
      icon: Activity,
      colorClass: "border-emerald-500",
      iconColor: "text-emerald-500",
      action: () => setLocation("/admin/observabilidade"),
    },
    {
      title: "Gerenciar usuários",
      subtitle: "Perfis, suspensões e advertências",
      icon: Users,
      colorClass: "border-orange-500",
      iconColor: "text-orange-500",
      action: () => setLocation("/admin/usuarios"),
    },
    {
      title: "Gamificação",
      subtitle: "Missões, níveis, títulos e eventos",
      icon: Medal,
      colorClass: "border-rose-500",
      iconColor: "text-rose-500",
      action: () => setLocation("/admin/gamificacao"),
    },
    {
      title: "Configurações",
      subtitle: "Preferências da plataforma",
      icon: Settings,
      colorClass: "border-gray-500",
      iconColor: "text-gray-500",
      action: () => setLocation("/admin/configuracoes"),
    },
    {
      title: "Personalização",
      subtitle: "Customização de cores, temas e imagens de fundo",
      icon: Palette,
      colorClass: "border-cyan-400",
      iconColor: "text-cyan-400",
      action: () => setLocation("/admin/personalizacao"),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="px-1 pt-2 pb-1"
      >
        <h1 className="text-3xl font-bold tracking-tight text-white">Painel administrativo</h1>
        <p className="text-cyan-200/50 mt-1 font-medium">Gerencie o conteúdo da plataforma Revalida</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 + i * 0.05 }}
            >
              <Card
                className="relative p-6 flex flex-col hover:-translate-y-0.5 hover:shadow-[0_0_20px_rgba(6,182,212,0.1)] hover:border-cyan-400/40 transition-all cursor-pointer group"
                onClick={card.action}
              >
                <div className={`absolute top-0 left-0 w-full h-[3px] border-t-[3px] ${card.colorClass} rounded-t-2xl`} />
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-3">
                    <Icon className={`w-6 h-6 ${card.iconColor}`} strokeWidth={1.5} />
                    <h2 className="text-lg font-medium text-white leading-tight">{card.title}</h2>
                  </div>
                  <ArrowRight className="w-5 h-5 text-cyan-200/30 group-hover:text-cyan-300 group-hover:translate-x-1 transition-all" />
                </div>
                <p className="text-sm font-medium text-cyan-200/50 mt-2">{card.subtitle}</p>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
