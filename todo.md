# FaceAccess AI — TODO

## Banco de Dados / Schema
- [x] Estender schema Drizzle: tabelas appUsers, faces, faceEmbeddings, devices, permissions, accessLogs, auditLogs
- [x] Gerar e aplicar migração SQL

## Backend — Routers tRPC
- [x] Router: auth (login com RBAC, seed admin, me, logout)
- [x] Router: appUsers (CRUD com consentimento LGPD)
- [x] Router: faces (upload S3, geração de embedding simulado, listagem, exclusão)
- [x] Router: devices (CRUD, status online/offline)
- [x] Router: permissions (CRUD com janela de horário e dias da semana)
- [x] Router: access (verificação facial, log de acesso)
- [x] Router: sync (/sync/snapshot com users, devices, permissions, face_embeddings)
- [x] Router: reports (listagem filtrada de logs, exportação CSV)
- [x] Router: dashboard (métricas: taxa autorização/negação, tempo médio, dispositivos offline)
- [x] Router: auditLogs (registro de eventos administrativos)

## Frontend — Layout e Autenticação
- [x] Tema dark/tech com paleta azul/ciano
- [x] DashboardLayout com sidebar e navegação por módulo
- [x] Página de Login com formulário JWT
- [x] Proteção de rotas por papel (Admin, Operador, Auditor)

## Frontend — Módulo Usuários
- [x] Listagem de usuários com filtros
- [x] Formulário de cadastro/edição com campos LGPD
- [x] Exclusão com confirmação

## Frontend — Módulo Faces
- [x] Listagem de faces por usuário
- [x] Upload de imagem com preview
- [x] Indicador de embedding gerado

## Frontend — Módulo Dispositivos
- [x] Listagem de dispositivos com status online/offline
- [x] Formulário de cadastro/edição
- [x] Indicador de última sincronização

## Frontend — Módulo Permissões
- [x] Listagem de permissões (usuário × dispositivo)
- [x] Formulário com janela de horário e dias da semana
- [x] Exclusão com confirmação

## Frontend — Verificação Facial
- [x] Upload de imagem para verificação
- [x] Exibição do resultado (autorizado/negado) com distância e threshold
- [x] Seleção de dispositivo para teste

## Frontend — Logs e Auditoria
- [x] Listagem de logs de acesso com filtros (período, usuário, dispositivo)
- [x] Exportação CSV dos logs
- [x] Listagem de logs de auditoria administrativa

## Frontend — Dashboard
- [x] Cards de métricas (total acessos, taxa autorização, taxa negação, dispositivos offline)
- [x] Gráfico de acessos por hora/dia (Recharts)
- [x] Gráfico de distribuição autorizado/negado
- [x] Lista de últimos eventos

## Testes
- [x] Testes Vitest: regras de autorização facial
- [x] Testes Vitest: validação de permissão por horário
- [x] Testes Vitest: RBAC (papéis Admin, Operador, Auditor)
- [x] Testes Vitest: sync snapshot

## Redesign UX/UI — SDD Fase 2

### Design System Global
- [x] Atualizar index.css com tokens OKLCH, tipografia Inter, focus ring, variáveis semânticas
- [x] Criar componentes: StatusBadge, EmptyState, PageHeader, MetricCard, DataToolbar, FilterChip
- [x] Criar componentes: ConfirmActionDialog, DetailsDrawer, Stepper, Dropzone, LgpdBanner
- [x] Criar componentes: DaySelector, TimeRangePicker, ConfidenceBar, SyncIndicator, QuickActions
- [x] Criar lib/strings.ts com microcopy PT-BR centralizado

### Layout Global
- [x] DashboardLayout: sidebar com grupos (Operação, Cadastros, Monitoramento, Governança)
- [x] DashboardLayout: header com nome da tela, breadcrumb e perfil do usuário
- [x] DashboardLayout: logout em PT-BR "Sair"
- [x] Home/Landing Page: hero objetivo, CTA "Acessar Painel", cards de benefícios, footer

### Telas Redesenhadas
- [x] Dashboard: KPIs 8 cards, ações rápidas, filtros Hoje/7d/30d, gráficos melhorados
- [x] Usuários: wizard 4 etapas, toolbar, chips de filtro, drawer lateral, LGPD visível
- [x] Faces: stepper 5 etapas, dropzone profissional, galeria, alerta LGPD biometria
- [x] Dispositivos: cards resumo, SyncIndicator relativo, drawer, ações rápidas
- [x] Permissões: wizard 6 etapas, DaySelector visual, alertas de conflito, linguagem humana
- [x] Verificação Facial: layout estação, ConfidenceBar, histórico recente, modo operacional
- [x] Logs: toolbar completa com filtros usuário/dispositivo, chips ativos, drawer de detalhe
- [x] Relatórios: presets de período, preview de dados, exportação com feedback
- [x] Auditoria: severidade visual, drawer com detalhes, timeline de eventos
