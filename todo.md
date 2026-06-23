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

## Alinhamento Figma — Fase 3

### Layout Global
- [x] Sidebar: logo "FaceAccess / AI" com ícone circular azul
- [x] Sidebar: item "Faces Biométricas" (renomear de "Faces")
- [x] Sidebar: avatar do usuário no rodapé com nome, papel e botão "Sair" com ícone seta
- [x] Header: ícone de notificação + avatar CA no canto superior direito
- [x] Header: breadcrumb "FaceAccess AI / NomePágina"

### Dashboard
- [x] Saudação personalizada "Bom dia/tarde/noite, [nome]" com data e status do sistema
- [x] Banner de alerta de dispositivo offline (vermelho, com link "Ver dispositivos")
- [x] Ações rápidas como botões outline com ícone (não cards coloridos)
- [x] Gráfico de linha dupla: Autorizados (azul) vs Negados (vermelho)
- [x] Seção "Eventos Recentes" como coluna lateral com lista de 5 eventos
- [x] Seção "Estado dos Dispositivos" com lista inline de todos os dispositivos

### Usuários
- [x] 4 KPI cards: Total, Ativos, Inativos, Sem Consentimento LGPD
- [x] Avatar colorido com iniciais (2 letras) gerado automaticamente
- [x] Colunas: Usuário (avatar+nome+email), Departamento, Papel (badge), Status, LGPD, Ações
- [x] Badges de papel: Admin (azul), Operador (verde), Auditor (roxo)
- [x] Badge LGPD OK (verde) vs Sem LGPD (laranja)
- [x] Filtros: Status e Papel como dropdowns no topo direito

### Faces Biométricas
- [x] Banner LGPD laranja no topo com texto do Art. 11
- [x] Stepper 5 etapas horizontal: Selecionar Usuário → Enviar Imagem → Validar Qualidade → Gerar Embedding → Confirmar
- [x] Painel lateral "Faces Cadastradas" com avatares, nome e badge "Embedding ativo"

### Dispositivos
- [x] 4 KPI cards: Total, Online, Offline, Manutenção
- [x] Colunas: Dispositivo (dot colorido + nome), Código, Localização, Tipo, Status (badge), Última Sincronização, Ações
- [x] Status Manutenção com badge laranja/amarelo

### Permissões
- [x] Tabela simples sem KPIs
- [x] Avatar com iniciais na coluna Usuário
- [x] Coluna "Regra de Acesso" legível: "Seg a Sex, 07:00–20:00"
- [x] Coluna "Validade" com data ou "Sem vencimento"
- [x] Ações: editar, duplicar, excluir (3 ícones)

### Verificação Facial
- [x] Layout 2 colunas: Captura (esquerda) + Resultado/Aguardando (direita)
- [x] Orientações para imagem ideal (4 bullets verdes)
- [x] Botões de simulação: Autorizado (verde), Negado (vermelho), Erro (laranja)
- [x] Histórico recente com badge Autorizado/Negado/Erro, nome, local e hora

### Logs de Acesso
- [x] Tabela com colunas: Data/Hora, Decisão, Usuário, Dispositivo, Motivo, Dist., Modo, Ações
- [x] Filtros: Decisão + Dispositivo como dropdowns no topo direito
- [x] Botão "Exportar CSV" no topo direito
- [x] Badge "Erro" laranja além de Autorizado/Negado

### Relatórios
- [x] 4 KPI cards no topo: Total, Autorizados, Negados, Erros
- [x] Gráfico de barras por dia da semana (azul ciano)
- [x] Seção "Prévia dos Dados" com tabela de registros
- [x] Botão "Exportar N registros" com contagem dinâmica

### Auditoria
- [x] Timeline vertical com bullet colorido por tipo de ação
- [x] Badges de tipo: Criação (verde), Ação Sensível (laranja), Exclusão (vermelho), Login/Logout (cinza), Atualização (azul)
- [x] Descrição detalhada + metadados inline (quem fez, entidade, ID)
- [x] Filtro "Tipo de ação" como dropdown no topo direito

## Motor Facial Real — Fase 4

- [x] Provider abstrato FaceEmbeddingProvider (interface TypeScript)
- [x] Implementação SimulatedProvider (mantém comportamento atual como fallback/dev)
- [x] Implementação DeepFaceProvider (chama microserviço Python via HTTP)
- [x] Factory getEmbeddingProvider() com seleção por FACE_ENGINE env var
- [x] Microserviço Python FastAPI com DeepFace (face_service/main.py)
- [x] Endpoint POST /embed — recebe base64, retorna embedding 512d + modelo usado
- [x] Endpoint GET /health — status do motor e modelo carregado
- [x] Integrar provider ao faces.ts (upload) e access.ts (verify)
- [x] Endpoint POST /faces/regenerate-embeddings — regera todos os embeddings com motor atual
- [x] Threshold calibrado: 0.40 simulado → 0.30 DeepFace Facenet512
- [x] LGPD: campo consentHash (SHA-256), consentRevokedAt, retentionExpiresAt
- [x] Auditoria: campos ipAddress, userAgent, severity (info/warning/critical), integrityHash
- [x] Migração SQL para novos campos LGPD e auditoria
- [x] UI: card de status do motor facial no Dashboard
- [x] UI: página /face-engine com status do provider, lista de providers e regeneração
- [x] Testes Vitest: 32/32 passando (inclui cosineDistance, RBAC, sync, dashboard)
- [x] Documentação do microserviço Python (README face_service/)

## Melhorias Identificadas — Fase 4 (pós-entrega)

- [x] LGPD: consentRevokedAt, consentRevokedReason, dataRetentionUntil implementados (Art. 18/16). consentHash — backlog futuro (não era requisito da Fase 5)
- [x] Criar testes Vitest específicos para `getEmbeddingProvider`, thresholds por provider e fallback simulado
- [x] Criar testes Vitest para DeepFaceProvider (timeout, erro HTTP, healthCheck sem serviço)
- [x] Criar testes Vitest para faceEngine.status (autenticado, não-autenticado, providers, threshold)
- [x] Criar testes Vitest para faceEngine.regenerateAll (bloqueio não-admin, não-autenticado, retorno)
- [x] UI de seleção de provider via env var documentada na página /face-engine (decisão de design: troca de motor requer reinicialização do servidor, env var é o método correto)
