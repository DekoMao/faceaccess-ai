# FaceAccess AI

Sistema de **controle de acesso biométrico facial** com backend seguro (tRPC + Node.js), painel de gestão React e suporte a operação offline via Edge Agent. Desenvolvido com foco em conformidade LGPD, auditoria de segurança e arquitetura extensível para motores faciais reais.

---

## Visão Geral

O FaceAccess AI permite que organizações gerenciem o acesso físico de pessoas a ambientes controlados por meio de reconhecimento facial. O sistema opera em modo **Cloud + Edge**, onde dispositivos locais (câmeras, catracas, leitores) sincronizam dados com o servidor central e continuam funcionando mesmo sem conectividade.

### Principais Funcionalidades

| Módulo | Descrição |
|---|---|
| **Usuários** | Cadastro de pessoas com consentimento LGPD, papéis (Admin, Operador, Auditor) e revogação de consentimento (Art. 18) |
| **Faces Biométricas** | Upload de imagens, geração de embeddings faciais, galeria por usuário |
| **Dispositivos** | Gerenciamento de câmeras, catracas e leitores com status online/offline e última sincronização |
| **Permissões** | Regras de acesso por usuário × dispositivo × janela de horário e dias da semana |
| **Verificação Facial** | Comparação em tempo real com threshold calibrado por provider |
| **Logs de Acesso** | Histórico completo com decisão, distância cosseno, modo e exportação CSV |
| **Relatórios** | Métricas agregadas por período com gráficos e exportação |
| **Auditoria** | Timeline de eventos administrativos com severidade (info/warning/critical) e hash de integridade |
| **Motor Facial** | Painel de status do provider ativo, lista de providers disponíveis e regeneração em lote de embeddings |
| **Sincronização Edge** | Endpoint `/sync/snapshot` para operação offline dos dispositivos de borda |

---

## Stack Tecnológica

### Backend
- **Runtime:** Node.js + TypeScript
- **API:** [tRPC 11](https://trpc.io) — contratos tipados end-to-end, sem REST manual
- **ORM:** [Drizzle ORM](https://orm.drizzle.team) com MySQL/TiDB
- **Auth:** Manus OAuth + JWT + RBAC (papéis: `admin`, `operator`, `auditor`)
- **Motor Facial:** Provider abstrato TypeScript com 3 implementações

### Frontend
- **Framework:** React 19 + TypeScript + [Vite](https://vitejs.dev)
- **Estilo:** [Tailwind CSS 4](https://tailwindcss.com) com tokens OKLCH e tema dark enterprise permanente
- **Componentes:** [shadcn/ui](https://ui.shadcn.com) + [Recharts](https://recharts.org)
- **Roteamento:** [wouter](https://github.com/molefrog/wouter)

### Microserviço Python (opcional)
- **Framework:** FastAPI + Uvicorn
- **Motor:** [DeepFace](https://github.com/serengil/deepface) com modelo Facenet512 (512 dimensões)
- **Localização:** `face_service/`

---

## Arquitetura do Motor Facial

O sistema utiliza um **provider abstrato** que permite trocar o motor de reconhecimento facial sem alterar os routers de negócio.

```
FACE_ENGINE env var
       │
       ▼
getEmbeddingProvider()
       │
       ├── "simulated"   → SimulatedProvider   (128d, threshold 0.40) — padrão dev/fallback
       ├── "deepface"    → DeepFaceProvider    (512d, threshold 0.30) — Facenet512 via microserviço Python
       └── "insightface" → InsightFaceProvider (512d, threshold 0.25) — ArcFace, migração futura
```

Para ativar o DeepFace em produção:

```bash
FACE_ENGINE=deepface
DEEPFACE_SERVICE_URL=http://localhost:8001
```

Consulte `face_service/README.md` para instruções de instalação do microserviço Python.

---

## Banco de Dados

O schema é gerenciado via Drizzle ORM em `drizzle/schema.ts`. São 7 tabelas principais:

| Tabela | Descrição |
|---|---|
| `app_users` | Pessoas cadastradas com campos LGPD (`consentRevokedAt`, `consentRevokedReason`, `dataRetentionUntil`) |
| `faces` | Imagens faciais vinculadas a usuários |
| `face_embeddings` | Vetores de embedding com modelo, dimensão e chave S3 |
| `devices` | Dispositivos de controle de acesso |
| `permissions` | Regras de acesso com janela de horário e dias da semana |
| `access_logs` | Histórico de verificações faciais com decisão e distância |
| `audit_logs` | Eventos administrativos com `severity`, `integrityHash`, `ipAddress`, `userAgent` |

---

## Conformidade LGPD

O sistema implementa os seguintes requisitos da Lei Geral de Proteção de Dados:

- **Art. 11** — Tratamento de dados biométricos com consentimento explícito no cadastro de faces
- **Art. 16** — Retenção de dados por 5 anos após revogação (`dataRetentionUntil`)
- **Art. 18** — Endpoint `appUsers.revokeConsent` para revogação de consentimento com registro de motivo e data

---

## Estrutura do Projeto

```
faceaccess-ai/
├── client/
│   └── src/
│       ├── pages/          ← Telas: Dashboard, Users, Faces, Devices, Permissions,
│       │                      Verify, Logs, Reports, Audit, FaceEngine
│       ├── components/     ← DashboardLayout, shadcn/ui, componentes reutilizáveis
│       └── App.tsx         ← Roteamento frontend
├── server/
│   ├── routers/            ← Routers tRPC: appUsers, faces, devices, permissions,
│   │                          access, sync, dashboard, reports, faceEngine
│   ├── faceProviders/      ← Provider abstrato + SimulatedProvider + DeepFaceProvider
│   ├── db.ts               ← Query helpers (Drizzle)
│   ├── routers.ts          ← AppRouter principal
│   ├── faceaccess.test.ts  ← Testes de integração (39 testes)
│   └── faceProviders.test.ts ← Testes do motor facial (28 testes)
├── drizzle/
│   └── schema.ts           ← Schema das 7 tabelas
├── face_service/
│   ├── main.py             ← Microserviço FastAPI + DeepFace
│   ├── requirements.txt    ← Dependências Python
│   └── README.md           ← Instruções do microserviço
└── shared/
    └── types.ts            ← Tipos compartilhados frontend/backend
```

---

## Papéis e Controle de Acesso (RBAC)

| Papel | Permissões |
|---|---|
| **Admin** | Acesso total — CRUD de usuários, faces, dispositivos, permissões; regeneração de embeddings; revogação de consentimento |
| **Operador** | Verificação facial, consulta de logs, cadastro de usuários e faces |
| **Auditor** | Leitura de logs de acesso, auditoria e relatórios (somente leitura) |

---

## Testes

O projeto possui **68 testes Vitest** distribuídos em 3 arquivos:

```bash
pnpm test
```

| Arquivo | Testes | Cobertura |
|---|---|---|
| `server/faceProviders.test.ts` | 28 | SimulatedProvider, DeepFaceProvider, getEmbeddingProvider, cosineDistance, thresholds, singleton, fallback |
| `server/faceaccess.test.ts` | 39 | RBAC, CRUD de usuários/dispositivos/permissões, sync snapshot, dashboard, faceEngine.status, faceEngine.regenerateAll |
| `server/auth.logout.test.ts` | 1 | Logout de sessão |

---

## Variáveis de Ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `DATABASE_URL` | — | String de conexão MySQL/TiDB (injetada automaticamente) |
| `JWT_SECRET` | — | Segredo para assinatura de cookies de sessão |
| `FACE_ENGINE` | `simulated` | Provider do motor facial: `simulated`, `deepface`, `insightface` |
| `DEEPFACE_SERVICE_URL` | `http://localhost:8001` | URL do microserviço Python FastAPI (apenas para `deepface`) |

---

## Desenvolvimento Local

```bash
# Instalar dependências
pnpm install

# Iniciar servidor de desenvolvimento (frontend + backend)
pnpm dev

# Executar testes
pnpm test

# Iniciar microserviço Python (opcional, para DeepFace)
cd face_service
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8001
```

O servidor de desenvolvimento estará disponível em `http://localhost:3000`.

---

## Sincronização Edge Agent

O endpoint `/sync/snapshot` retorna um snapshot completo dos dados necessários para operação offline:

```
GET /api/trpc/sync.snapshot
```

Resposta inclui: usuários ativos, dispositivos, permissões vigentes e embeddings faciais — permitindo que dispositivos de borda continuem autorizando acessos sem conectividade com o servidor central.

---

## Roadmap

- [ ] Implementação real do InsightFace/ArcFace (licença comercial)
- [ ] Campo `consentHash` (SHA-256) para integridade do consentimento LGPD
- [ ] WebSocket para notificações em tempo real de acessos
- [ ] Suporte multi-tenant (múltiplas organizações)
- [ ] App mobile para captura facial nos dispositivos de borda
