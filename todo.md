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
