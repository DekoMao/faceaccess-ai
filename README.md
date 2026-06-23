<div align="center">

# FaceAccess AI

**Sistema de controle de acesso biométrico facial com conformidade LGPD**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![tRPC](https://img.shields.io/badge/tRPC-11-2596BE?style=flat-square&logo=trpc&logoColor=white)](https://trpc.io/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle-ORM-C5F74F?style=flat-square&logo=drizzle&logoColor=black)](https://orm.drizzle.team/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.x-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Tests-68%20passing-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

[Funcionalidades](#-funcionalidades) · [Screenshots](#-screenshots) · [Arquitetura](#-arquitetura) · [Início Rápido](#-início-rápido) · [LGPD](#-conformidade-lgpd) · [Testes](#-testes)

</div>

---

## Sobre o Projeto

O **FaceAccess AI** é uma plataforma completa de **controle de acesso físico por reconhecimento facial**, projetada para organizações que precisam gerenciar o acesso de pessoas a ambientes controlados com rastreabilidade, segurança e conformidade legal.

O sistema opera em modo **Cloud + Edge**: dispositivos locais (câmeras, catracas, leitores) sincronizam dados com o servidor central e continuam funcionando mesmo sem conectividade, via endpoint de snapshot para agentes de borda.

O motor de reconhecimento facial é **plugável** — em desenvolvimento usa um provider simulado determinístico; em produção conecta a um microserviço Python com [DeepFace](https://github.com/serengil/deepface) (Facenet512, 512 dimensões), com caminho de migração para InsightFace/ArcFace para uso comercial.

---

## Screenshots

<table>
  <tr>
    <td align="center"><strong>Dashboard</strong></td>
    <td align="center"><strong>Motor Facial</strong></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/dashboard.png" alt="Dashboard" width="100%"/></td>
    <td><img src="docs/screenshots/face-engine.png" alt="Motor Facial" width="100%"/></td>
  </tr>
  <tr>
    <td align="center"><strong>Gestão de Usuários</strong></td>
    <td align="center"><strong>Verificação Facial</strong></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/users.png" alt="Usuários" width="100%"/></td>
    <td><img src="docs/screenshots/verify.png" alt="Verificação Facial" width="100%"/></td>
  </tr>
</table>

---

## Funcionalidades

| Módulo | Descrição |
|---|---|
| **Dashboard** | 8 KPIs em tempo real, gráfico de acessos por hora, eventos recentes, status de dispositivos e motor facial |
| **Usuários** | Cadastro com consentimento LGPD, papéis (Admin/Operador/Auditor), revogação de consentimento (Art. 18) |
| **Faces Biométricas** | Upload de imagens, geração de embeddings, galeria por usuário, stepper de 5 etapas |
| **Dispositivos** | Gerenciamento de câmeras/catracas/leitores, status online/offline, última sincronização |
| **Permissões** | Regras de acesso por usuário × dispositivo × janela de horário e dias da semana |
| **Verificação Facial** | Estação de verificação com dropzone, orientações, histórico da sessão e simulação de decisões |
| **Logs de Acesso** | Histórico completo com decisão, distância cosseno, modo, filtros e exportação CSV |
| **Relatórios** | Métricas agregadas por período com gráficos e exportação |
| **Auditoria** | Timeline de eventos com severidade (info/warning/critical) e hash de integridade SHA-256 |
| **Motor Facial** | Status do provider ativo, lista de providers disponíveis, regeneração em lote de embeddings |

---

## Arquitetura

### Stack

```
Frontend                    Backend                     Banco de Dados
─────────────────────       ─────────────────────       ─────────────────
React 19 + TypeScript       Node.js + TypeScript        MySQL / TiDB
Tailwind CSS 4 (OKLCH)      tRPC 11 (end-to-end types)  Drizzle ORM
shadcn/ui + Recharts        Express 4                   7 tabelas
wouter (routing)            Manus OAuth + JWT            Drizzle migrations
```

### Motor Facial (Provider Abstrato)

A troca de motor não requer alteração nos routers de negócio — basta definir `FACE_ENGINE`:

```
FACE_ENGINE env var
       │
       ├── "simulated"    → SimulatedProvider   (128d · threshold 0.40) ← padrão dev
       ├── "deepface"     → DeepFaceProvider    (512d · threshold 0.30) ← Facenet512
       └── "insightface"  → InsightFaceProvider (512d · threshold 0.25) ← ArcFace (futuro)
```

### Estrutura de Arquivos

```
faceaccess-ai/
├── client/src/
│   ├── pages/              ← 10 telas (Dashboard, Users, Faces, Devices, Permissions,
│   │                          Verify, Logs, Reports, Audit, FaceEngine)
│   ├── components/         ← DashboardLayout, shadcn/ui, componentes reutilizáveis
│   └── App.tsx             ← Roteamento frontend
├── server/
│   ├── routers/            ← 9 routers tRPC (appUsers, faces, devices, permissions,
│   │                          access, sync, dashboard, reports, faceEngine)
│   ├── faceProviders/      ← Provider abstrato + SimulatedProvider + DeepFaceProvider
│   ├── db.ts               ← Query helpers (Drizzle)
│   ├── faceaccess.test.ts  ← Testes de integração (39 testes)
│   └── faceProviders.test.ts ← Testes do motor facial (28 testes)
├── drizzle/schema.ts       ← Schema das 7 tabelas
├── face_service/           ← Microserviço Python FastAPI + DeepFace
└── shared/types.ts         ← Tipos compartilhados frontend/backend
```

---

## Início Rápido

### Pré-requisitos

- Node.js 22+
- pnpm 9+
- MySQL 8+ ou TiDB (para produção)
- Python 3.10+ (opcional, para DeepFace)

### Instalação

```bash
# Clonar o repositório
git clone https://github.com/DekoMao/faceaccess-ai.git
cd faceaccess-ai

# Instalar dependências
pnpm install

# Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com DATABASE_URL e JWT_SECRET

# Iniciar em modo desenvolvimento
pnpm dev
```

O servidor estará disponível em `http://localhost:3000`.

### Ativar Motor Facial Real (DeepFace)

```bash
# 1. Instalar dependências Python
cd face_service
pip install -r requirements.txt

# 2. Iniciar o microserviço
uvicorn main:app --host 0.0.0.0 --port 8001

# 3. Configurar no .env do projeto principal
FACE_ENGINE=deepface
DEEPFACE_SERVICE_URL=http://localhost:8001

# 4. Regenerar embeddings pelo painel Motor Facial
# Acesse /face-engine → "Regenerar Todos os Embeddings"
```

---

## Variáveis de Ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `DATABASE_URL` | — | String de conexão MySQL/TiDB |
| `JWT_SECRET` | — | Segredo para assinatura de cookies de sessão |
| `FACE_ENGINE` | `simulated` | Provider: `simulated` · `deepface` · `insightface` |
| `DEEPFACE_SERVICE_URL` | `http://localhost:8001` | URL do microserviço Python (apenas para `deepface`) |

---

## Controle de Acesso (RBAC)

| Papel | Permissões |
|---|---|
| **Admin** | Acesso total — CRUD completo, regeneração de embeddings, revogação de consentimento LGPD |
| **Operador** | Verificação facial, consulta de logs, cadastro de usuários e faces |
| **Auditor** | Leitura de logs de acesso, auditoria e relatórios (somente leitura) |

---

## Conformidade LGPD

O sistema implementa os seguintes artigos da Lei Geral de Proteção de Dados (Lei 13.709/2018):

| Artigo | Implementação |
|---|---|
| **Art. 11** | Tratamento de dados biométricos com consentimento explícito no cadastro de faces |
| **Art. 16** | Retenção de dados por 5 anos após revogação (`dataRetentionUntil`) |
| **Art. 18** | Endpoint `appUsers.revokeConsent` para revogação com registro de motivo e data (`consentRevokedAt`, `consentRevokedReason`) |

O Dashboard exibe alertas de usuários sem consentimento LGPD vigente.

---

## Testes

```bash
pnpm test
```

**68 testes Vitest** distribuídos em 3 arquivos:

| Arquivo | Testes | Cobertura |
|---|---|---|
| `server/faceProviders.test.ts` | 28 | SimulatedProvider, DeepFaceProvider, `getEmbeddingProvider`, `cosineDistance`, thresholds, singleton, fallback por env var |
| `server/faceaccess.test.ts` | 39 | RBAC, CRUD de usuários/dispositivos/permissões, sync snapshot, dashboard, `faceEngine.status`, `faceEngine.regenerateAll` |
| `server/auth.logout.test.ts` | 1 | Logout de sessão |

---

## Banco de Dados

Schema gerenciado via Drizzle ORM em `drizzle/schema.ts`:

| Tabela | Descrição |
|---|---|
| `app_users` | Pessoas cadastradas com campos LGPD (`consentRevokedAt`, `consentRevokedReason`, `dataRetentionUntil`) |
| `faces` | Imagens faciais vinculadas a usuários (referência S3) |
| `face_embeddings` | Vetores de embedding com modelo, dimensão e chave S3 |
| `devices` | Dispositivos de controle de acesso |
| `permissions` | Regras de acesso com janela de horário e dias da semana |
| `access_logs` | Histórico de verificações com decisão, distância cosseno e modo |
| `audit_logs` | Eventos administrativos com `severity`, `integrityHash`, `ipAddress`, `userAgent` |

---

## Sincronização Edge Agent

O endpoint `/sync/snapshot` retorna um snapshot completo para operação offline:

```
GET /api/trpc/sync.snapshot
```

Inclui: usuários ativos, dispositivos, permissões vigentes e embeddings faciais — permitindo que dispositivos de borda continuem autorizando acessos sem conectividade com o servidor central.

---

## Roadmap

- [ ] Implementação real do InsightFace/ArcFace (licença comercial)
- [ ] Campo `consentHash` (SHA-256) para integridade do consentimento LGPD
- [ ] WebSocket para notificações em tempo real de acessos
- [ ] Suporte multi-tenant (múltiplas organizações)
- [ ] App mobile para captura facial nos dispositivos de borda

---

## Licença

Distribuído sob a licença MIT. Veja [`LICENSE`](LICENSE) para mais informações.

---

<div align="center">
  Desenvolvido com React · tRPC · Drizzle · DeepFace
</div>
