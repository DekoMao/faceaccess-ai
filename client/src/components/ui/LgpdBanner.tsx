import { Shield, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface LgpdBannerProps {
  variant?: "info" | "warning" | "biometric";
  className?: string;
}

export function LgpdBanner({ variant = "info", className }: LgpdBannerProps) {
  const configs = {
    info: {
      icon: Shield,
      title: "Conformidade LGPD",
      text: "Os dados pessoais coletados são tratados conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018). O consentimento do titular é obrigatório.",
      className: "bg-blue-500/10 border-blue-500/30 text-blue-300",
    },
    warning: {
      icon: Info,
      title: "Atenção — Dados Sensíveis",
      text: "Este registro contém dados pessoais. Certifique-se de que o titular foi informado e consentiu com o tratamento.",
      className: "bg-amber-500/10 border-amber-500/30 text-amber-300",
    },
    biometric: {
      icon: Shield,
      title: "Dados Biométricos — LGPD Art. 11",
      text: "Dados biométricos são dados sensíveis conforme a LGPD. O cadastro de faces requer consentimento explícito, específico e destacado do titular dos dados.",
      className: "bg-purple-500/10 border-purple-500/30 text-purple-300",
    },
  };

  const cfg = configs[variant];
  const Icon = cfg.icon;

  return (
    <div className={cn("flex items-start gap-3 rounded-lg border p-3 text-xs", cfg.className, className)}>
      <Icon className="h-4 w-4 flex-shrink-0 mt-0.5" />
      <div>
        <p className="font-semibold mb-0.5">{cfg.title}</p>
        <p className="opacity-80 leading-relaxed">{cfg.text}</p>
      </div>
    </div>
  );
}
