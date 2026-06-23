import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import { useEffect } from "react";
import { useLocation } from "wouter";
import { Shield, Scan, Lock, Activity, Users, Cpu } from "lucide-react";

export default function Home() {
  const { isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground text-sm">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border/50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
              <Scan className="w-5 h-5 text-primary" />
            </div>
            <span className="text-lg font-semibold text-foreground">FaceAccess AI</span>
          </div>
          <a href={getLoginUrl()}>
            <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
              Entrar
            </Button>
          </a>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-20">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-sm font-medium">
            <Shield className="w-4 h-4" />
            Sistema Inteligente de Controle de Acesso
          </div>

          {/* Title */}
          <h1 className="text-5xl sm:text-6xl font-bold text-foreground leading-tight">
            Controle de Acesso
            <br />
            <span className="text-primary">Biométrico Facial</span>
          </h1>

          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Plataforma corporativa com reconhecimento facial em tempo real, operação offline via Edge Agent, 
            conformidade LGPD e auditoria completa de acessos.
          </p>

          {/* CTA */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href={getLoginUrl()}>
              <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 glow-primary px-8">
                <Lock className="w-5 h-5 mr-2" />
                Acessar Painel
              </Button>
            </a>
          </div>

          {/* Features grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-16 text-left">
            {[
              { icon: Scan, title: "Reconhecimento Facial", desc: "Embeddings biométricos com distância cosseno e threshold configurável" },
              { icon: Cpu, title: "Edge Agent Offline", desc: "Operação local sem internet com sincronização automática na nuvem" },
              { icon: Activity, title: "Auditoria Completa", desc: "Logs de acesso, eventos administrativos e relatórios exportáveis" },
              { icon: Users, title: "RBAC Avançado", desc: "Papéis Admin, Operador e Auditor com controle granular de acesso" },
              { icon: Shield, title: "Conformidade LGPD", desc: "Consentimento explícito, minimização de dados e exclusão sob demanda" },
              { icon: Lock, title: "Segurança JWT", desc: "Autenticação segura com tokens, CORS restrito e rate limiting" },
            ].map((f) => (
              <div key={f.title} className="p-5 rounded-xl border border-border/50 bg-card/50 hover:border-primary/30 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-primary/15 border border-primary/20 flex items-center justify-center mb-3">
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-1">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="border-t border-border/50 py-6 text-center text-sm text-muted-foreground">
        FaceAccess AI — Controle de Acesso Biométrico Facial · Conformidade LGPD
      </footer>
    </div>
  );
}
