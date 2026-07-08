# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Estado del proyecto

Scaffold de Next.js ya inicializado (ver package.json). Este documento es la especificación funcional y técnica aprobada como punto de partida para "control-gastos", una app personal de control de gastos, deudas y gamificación financiera. No hay implementación aún — lo que sigue es el plan de construcción.

## Regla de avance por fases (no negociable)

El usuario controla el ritmo del proyecto. **Nunca asumas luz verde automática** para pasar de una fase a la siguiente del roadmap (sección 7), y en particular **nunca despliegues a producción final** sin aprobación explícita del usuario en ese turno. Al completar una fase, preséntala para revisión y espera confirmación antes de continuar con la siguiente.

## Contexto del usuario y dispositivos objetivo

- Usuario: Data Engineer / Full-Stack Developer, construye la app para uso personal (no multiusuario en el MVP).
- Dispositivos: iPhone 15 Pro (uso diario, PWA instalable) y MacBook Pro M5 (uso desktop/web).
- Dirección estética: dark-first, inspirada en Linear, Vercel, Apple (HIG), Arc Browser y Stripe. Profesional y precisa, no infantil pese a la gamificación.
- Funcionalidad núcleo: ingresos, egresos, deudas por pagar y por cobrar (tarjetas, personas, entidades financieras) con cuotas de monto y fecha independientes entre sí, recordatorios por email configurables, y gamificación real ligada a comportamiento financiero (no cosmética).

---

## 1. Stack tecnológico recomendado

| Capa | Tecnología | Por qué | Costo |
|---|---|---|---|
| Frontend + backend | Next.js 14 (App Router) + TypeScript | SSR/ISR, API routes como backend serverless, ecosistema PWA maduro, despliegue nativo en Vercel | Gratis |
| UI / diseño | Tailwind CSS + shadcn/ui + Lucide icons | Sistema de diseño dark-first personalizable, coherente con estética Linear/Vercel sin reinventar componentes | Gratis |
| Animaciones | Framer Motion | Transiciones y refuerzos visuales de gamificación (progreso, logros) sin sacrificar rendimiento | Gratis |
| PWA | Serwist (sucesor de next-pwa) | Instalable en iPhone (home screen, offline shell), necesario para experiencia nativa-like sin App Store | Gratis |
| Estado / datos remotos | TanStack Query + Zustand | Cache de queries a Supabase + estado global ligero (tema, sesión de gamificación) | Gratis |
| Base de datos | Supabase (PostgreSQL) | Postgres completo con Row Level Security, Auth y Storage incluidos en un solo free tier | Gratis (500MB DB) |
| ORM | Drizzle ORM | Type-safe, ligero, buen soporte edge/serverless, migraciones simples | Gratis |
| Auth | Supabase Auth | Email/password o magic link; suficiente para un solo usuario, escalable si luego se comparte con otra persona | Gratis |
| Storage de imágenes | Supabase Storage | Íconos/imágenes personalizadas de deudas y cuentas | Gratis (1GB) |
| Envío de emails | Resend + React Email | API simple, plantillas como componentes React, buen free tier | Gratis (3,000/mes, 100/día) |
| Jobs programados (recordatorios) | Supabase pg_cron / Scheduled Edge Functions | Evita las restricciones de cron del plan gratuito de Vercel; vive junto a los datos | Gratis |
| Gráficos dashboard | Tremor o Recharts | Visualizaciones financieras con estética consistente al stack (Tremor está pensado para dashboards tipo SaaS) | Gratis |
| Hosting | Vercel (Hobby) | Deploy automático desde GitHub, HTTPS, dominio `*.vercel.app`, límites generosos para uso personal | Gratis |
| CI | GitHub Actions | Lint/test antes de cada deploy | Gratis |
| Testing | Vitest + Testing Library + Playwright | Unit/integration y e2e para flujos críticos (pagos, cuotas) | Gratis |

**Justificación central:** todo el stack converge en dos proveedores (Vercel + Supabase) más Resend para email. Esto minimiza superficie de configuración, evita mantener un backend separado, y cada pieza tiene un free tier que cubre uso de una sola persona por años.

---

## 2. Modelo de datos

```
User
  id, email, created_at
  (single-user en MVP; RLS ya preparado para multiusuario futuro)

GamificationProfile
  id, user_id -> User
  level, xp, streak_count, last_positive_action_at

Category
  id, user_id, name, type [income | expense], icon, color

Entity                          -- tarjeta / persona / entidad financiera
  id, user_id, name
  kind [tarjeta | persona | entidad_financiera]
  icon, color, image_url, notes

Transaction                     -- ingresos y egresos
  id, user_id
  type [income | expense]
  amount, currency, date
  category_id -> Category
  entity_id -> Entity (nullable)
  notes

Debt                            -- deuda por pagar o por cobrar
  id, user_id
  direction [payable | receivable]
  entity_id -> Entity
  title, total_amount, start_date
  status [active | paid | defaulted]
  icon, color, image_url, notes
  reminder_days_before (default configurable)

Installment                     -- cuota de una deuda (monto y fecha independientes)
  id, debt_id -> Debt
  sequence_number
  amount_due, due_date
  status [pending | paid | overdue]
  paid_amount, paid_date
  reminder_days_before (override opcional del valor de Debt)

Achievement
  id, code, name, description, icon, xp_reward
  criteria (regla evaluable, ej: "debt.fully_paid_on_time")

UserAchievement
  id, user_id, achievement_id -> Achievement, unlocked_at

NotificationLog
  id, user_id, installment_id -> Installment (nullable)
  channel [email]
  sent_at, type [reminder | overdue | receivable_reminder]
```

Notas de diseño:
- `Installment` es la entidad clave para el caso real (pagaré a 10 meses): cada fila tiene su propio `amount_due` y `due_date`, totalmente independientes entre cuotas.
- La personalización (imagen, color, ícono, notas) vive en `Entity` y se hereda visualmente en `Debt`, evitando duplicar assets por cada deuda del mismo acreedor/deudor.
- RLS de Supabase se activa desde el día uno aunque haya un solo usuario, para no tener que migrar políticas de seguridad después.

---

## 3. Especificación de gamificación

**Mecánicas:**
- **XP y niveles**: curva de XP creciente por nivel (ej. `xp_requerido(n) = 100 * n^1.3`). El nivel es cosmético/motivacional, no desbloquea funcionalidad.
- **Rachas (streaks)**: días o ciclos consecutivos de comportamiento positivo (pagar a tiempo, no exceder presupuesto). Se rompen ante un evento negativo, no ante inactividad simple.
- **Logros/medallas**: eventos discretos con criterio verificable (ver tabla).
- **Barra de progreso**: por deuda (cuotas pagadas / total) y por nivel (XP actual / XP siguiente nivel).
- **Recompensas**: cosméticas (temas de color, íconos especiales desbloqueables), nunca simuladas como dinero real, para no distorsionar la percepción financiera del usuario.

**Eventos que disparan gamificación:**

| Evento | Efecto |
|---|---|
| `transaction.created` (categorizada) | +XP pequeño |
| `installment.paid` antes o en la fecha de vencimiento | +XP, `streak_count += 1` |
| `installment.paid` después del vencimiento | Rompe racha, sin XP |
| `installment.overdue` (cron detecta vencida sin pago) | Rompe racha |
| `debt.fully_paid` | +XP grande, desbloquea logro "Deuda saldada" |
| `budget_semanal.no_excedido` (si se configura presupuesto) | +XP |
| `debt.receivable_collected` | +XP, logro si es la primera cobranza completa |

---

## 4. Pantallas clave (wireframe textual)

**Dashboard (home)**
```
[Saludo + racha actual 🔥]      [Nivel + barra XP]
--------------------------------------------------
[Balance del mes: ingresos - egresos]
[Gráfico de flujo (Tremor) últimos 30 días]
--------------------------------------------------
Próximos vencimientos (3 más cercanos)
  > [ícono entidad] Tarjeta X — $Y — vence en 2 días
--------------------------------------------------
[Resumen deudas por pagar]   [Resumen deudas por cobrar]
```

**Detalle de deuda**
```
[Imagen/ícono/color de la Entity]  [Título deuda]  [Estado]
Progreso: [========------] 8/10 cuotas pagadas
--------------------------------------------------
Lista de cuotas:
  #1  $120,000  15/03  ✅ Pagada
  #2  $95,000   15/04  ⚠️ Vence en 3 días
  #3  $110,000  15/05  ⏳ Pendiente
--------------------------------------------------
[Notas]  [Editar]  [Marcar cuota como pagada]
```

**Nueva deuda (formulario con cuotas variables)**
```
Paso 1: Entidad (tarjeta/persona/entidad financiera) — crear o seleccionar existente
Paso 2: Dirección (por pagar / por cobrar), título, monto total
Paso 3: Generador de cuotas
  [+ Agregar cuota]  monto: ____  fecha: ____
  (repetir N veces; cada cuota independiente, sin monto fijo forzado)
  [Autocompletar N cuotas iguales] (atajo opcional, editable después)
Paso 4: Antelación de recordatorio (default heredado, override por cuota)
```

**Calendario de pagos**
```
Vista mensual, cada día con puntos de color = cuotas que vencen ese día.
Click en día -> lista de cuotas del día con acceso directo a "marcar pagada".
```

**Centro de notificaciones**
```
Lista cronológica de recordatorios enviados/pendientes:
  [Email enviado] Recordatorio cuota #2 Tarjeta X — hace 1 día
  [Programado] Recordatorio deuda por cobrar Juan — en 2 días
Configuración global de antelación por defecto.
```

---

## 5. Plan de notificaciones por email

- **Motor**: Resend + plantillas React Email, disparadas por un job programado (Supabase pg_cron / Edge Function) que corre diariamente y consulta `Installment` con `due_date - reminder_days_before = hoy`.
- **Triggers**:
  - Recordatorio previo (antelación configurable por deuda o por cuota, default 3 días).
  - Recordatorio el día del vencimiento.
  - Escalamiento por mora: 1 día después de vencida, luego semanal mientras siga `pending`.
- **Contenido por tipo**:
  - Deuda por pagar (tarjeta/entidad financiera): monto, fecha límite, mínimo si aplica, CTA "marcar como pagada".
  - Deuda por pagar (persona): monto, fecha, nombre de la persona, nota si existe.
  - Deuda por cobrar: recordatorio orientado a "hacer seguimiento con [persona]", monto pendiente.
- Cada envío se registra en `NotificationLog` para evitar duplicados y alimentar el centro de notificaciones.

---

## 6. Plan de despliegue gratuito

1. Crear proyecto en Supabase (free tier) → define `DATABASE_URL`, habilita RLS desde la primera migración.
2. Crear proyecto en Vercel (Hobby) conectado al repo de GitHub → deploy automático en cada push a `main`.
3. Verificar dominio remitente en Resend (o usar el dominio de pruebas de Resend mientras no haya dominio propio) → variable `RESEND_API_KEY`.
4. Configurar pg_cron en Supabase para el job diario de recordatorios (evita las limitaciones de cron jobs del plan gratuito de Vercel).
5. Variables de entorno replicadas en Vercel (producción) y `.env.local` (desarrollo).

**Límites del free tier y cuándo migrar:**

| Servicio | Límite gratuito | Señal para migrar |
|---|---|---|
| Supabase | 500MB DB, 1GB storage, proyecto se pausa tras 7 días sin actividad | Uso real no debería acercarse al límite de DB en años; la pausa por inactividad se mitiga con el propio cron diario, que mantiene el proyecto activo |
| Vercel Hobby | 100GB bandwidth/mes, límites de ejecución de funciones | Solo relevante si se comparte la app con más usuarios |
| Resend | 3,000 emails/mes, 100/día | Suficiente incluso con recordatorios diarios de varias deudas activas |

---

## 7. Roadmap por fases (con checkpoints de aprobación)

- **Fase 0 — Setup**: scaffold Next.js, proyecto Supabase, proyecto Vercel, tokens de diseño (dark theme, tipografía, paleta). ⛔ Checkpoint: usuario aprueba stack y estructura antes de escribir el modelo de datos.
- **Fase 1 — MVP funcional**: transacciones (ingresos/egresos), deudas por pagar/cobrar con cuotas, dashboard básico. Sin gamificación ni emails todavía. ⛔ Checkpoint: usuario prueba el flujo completo de crear una deuda con cuotas variables antes de continuar.
- **Fase 2 — Gamificación**: XP, niveles, rachas, logros, barras de progreso. ⛔ Checkpoint: aprobación antes de integrar notificaciones.
- **Fase 3 — Notificaciones por email**: integración Resend, cron de recordatorios, centro de notificaciones. ⛔ Checkpoint: aprobación antes de testing.
- **Fase 4 — Testing**: unit/e2e de flujos críticos (registro de pagos, cálculo de cuotas, disparo de recordatorios), revisión de políticas RLS. ⛔ Checkpoint: aprobación antes de producción.
- **Fase 5 — Producción**: deploy final, verificación de dominio de email, monitoreo básico. **Requiere aprobación explícita del usuario en ese turno — nunca se asume automáticamente.**
