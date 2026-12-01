# Sprint 1 — Plan de trabajo autorizado (11/11/2026)

**Autorización:** usuario, 2026-11-11. Alcance: Plan de seis horas de
implementación incremental; sin cron de ejecución autónoma.
**Punto de partida:** PR #13 draft, `feat/plantops-api-foundation`.
No mezclar PR, no fusionar `main`, no modificar otros repositorios.

## Entregables apilados

1. ADR propuesta de identidad: alternativas, amenazas, permisos y pruebas.
2. Esquema PostgreSQL inicial (users, organizations, memberships, assets,
   incidents) y migración revisable; **no aplicar migraciones a datos reales**.
3. Resolución de contexto autorizable: comprobar identidad/membresías;
   tests unitarios de negación y selección contextual; sin login mock público.
4. Repositorios de activos con `organization_id` obligado y tests que
   demuestren ausencia de filtros omitidos; integración PostgreSQL sólo
   si hay base de pruebas aislada y disponible.

## Puertas de seguridad

- ADR-0002/0003 están aceptados, pero el proveedor de login y el diseño
  físico detallado no; registrar los supuestos y no declararlos cerrados.
- Aislamiento DB: FK compuesta `(org_id, asset_id)` para impedir incidencias
  que referencian activos de otros tenants, además de filtros de lectura.
- Sin identidad autenticada ni contexto derivado de membresía, no se
  publicarán rutas de negocio: rechazar la identidad inventada del cliente.
- Cada PR tendrá pruebas reales, evidencia, cambios de menos de 400 líneas
  por archivo manual, y documentación de bloqueos.
- Si el worktree está ocupado por otra sesión, no continuar en paralelo.

## Registro

| Bloque | Rama/PR | Resultado | Pruebas/bloqueos |
| --- | --- | --- | --- |
| 1 Identidad | `docs/plantops-auth-boundaries` · [PR #14](https://github.com/andresvalencia72/plantops/pull/14) | ADR-0004 propuesta; commit `619f798` | Sin login ficticio ni elección de proveedor |
| 2 Modelo SQL | `feat/plantops-s1-database-schema` (sólo rama local) | **BLOQUEADO**, sin archivos ni commit | `npm install` → ENOSPC (sin espacio), 2026-11-11 10:43 CET |
| 3 Autorización | pendiente | pendiente | pendiente |
| 4 Repositorios | pendiente | pendiente | pendiente |

## Bloqueo histórico del entorno — 2026-11-11, 10:43 CET

- Al instalar Drizzle/pg en `apps/api`, npm falló con `ENOSPC`.
- `df -h` en Mac: volumen de datos de 228 GiB, **124 MiB libres**,
  100% de capacidad reportada. Verificación de cachés de solo lectura:
  `~/.npm/_cacache` ≈1,7 GiB y `~/.npm/_npx` ≈1,9 GiB.
- `apps/api/package.json` y lockfile **no fueron alterados**; Git limpio;
  no hay migraciones, cambios en BD ni procesos Nest iniciados.
- Por los criterios de parada, **no continuar instalaciones ni pruebas**.
  No borrar cachés, archivos ni dependencias sin autorización.
- Remediación pendiente: recuperar al menos varios GiB de espacio;
  verificar `df -h`, estado limpio de Git e instalar con Node 26 compatible.
  `~/.npm/_npx` contiene el Node 26 temporal utilizado en el proyecto,
  por lo que tampoco debe borrarse indiscriminadamente.
- Los bloques 2–4 quedan **sin implementar**. El diseño de sesiones de
  ADR-0004 sigue propuesto, pendiente de elección del mecanismo real.

## Reanudación y resultados — registro histórico 2026-11-11

- Usuario autorizó limpiar caché descargable npm y basura inequívoca solo
  en Descargas. Ejecutado `npm cache clean --force`: el espacio disponible
  subió de ≈4,4 a ≈6,2 GiB. Descargas inspeccionada (≈778 MiB), **sin
  borrados** porque predominan materiales de Razonko y documentos útiles.
  `~/.npm/_npx` quedó intacto para preservar Node 26 temporal.
- Instalados Drizzle ORM `0.45.4`, Drizzle Kit `0.31.11` y pg `8.23.1`.
  Modelo SQL mínimo con 5 tablas y FKs compuestas de tenant.
- El generador `drizzle-kit generate` creó la migración inicial; `db:check`
  validó las migraciones. El snapshot JSON generado supera 400 líneas,
  por lo que el chequeo excluye **únicamente** snapshots generados Drizzle;
  continúa aplicando el límite a archivos escritos a mano.
- Corregido el lockfile por dependencias opcionales WASM ausentes en Linux;
  PR #15 API CI y web CI verdes; PR #16 y #17 API CI verdes.
- PR #18 ejecuta 5 escenarios sobre PostgreSQL 17 efímero de GitHub Actions:
  contexto A/B, listado restringido, rechazo de FK cruzada de activo,
  rechazo de FK cruzada de autor y reporte legítimo. CI verde.
- **Estado de 11/11 (no vigente):** aún no existía login ni API privada: ADR-0004 seguía propuesto; sesiones
  y credenciales reales no están elegidas. PostgreSQL no se desplegó en Mac,
  ni se aplicó migración sobre datos persistentes; ningún cambio en `main`.
- El trabajo autorizado se entrega en PR draft encadenadas #14 → #15 →
  #16 → #17 → #18, con commits verificables. Los siguientes pasos
  requieren revisión del proveedor de identidad, modelo físico y permisos
  antes de conectar endpoints privados y frontend.

## Continuación de Sprint 1 — registro histórico 2026-11-11

- [PR #19 — pruebas de membresía](https://github.com/andresvalencia72/plantops/pull/19)
  (commit `b2d4537`): nuevos escenarios PostgreSQL de cambio de empresa
  con doble membresía, revocación efectiva en siguiente resolución de
  contexto y denegación sin sesión. [CI #43001555040](https://github.com/andresvalencia72/plantops/actions/runs/43001555040):
  **SUCCESS**. Se comprueba resolución de membresía, no revocación completa
  de una sesión gestionada por un proveedor real.
- [PR #20 — reporte interno](https://github.com/andresvalencia72/plantops/pull/20)
  (commits `31dae57`, `3044afe`): caso de uso `reportIncident`
  transaccional, revalidación de membresía/rol, activo propio y activo
  habilitado, más validación de entrada. Se usan bloqueos SQL `FOR SHARE`
  antes de insertar. [CI #43001988246](https://github.com/andresvalencia72/plantops/actions/runs/43001988246):
  **SUCCESS**, incluidos seis escenarios adicionales con PostgreSQL 17
  efímero y el job estándar de compilación/tests.
- Se mantiene el contrato de seguridad: **sin endpoint HTTP privado, login
  ficticio ni migración aplicada a datos persistentes**. Los límites de
  longitud del comando son provisionales hasta revisar el contrato.
- **Siguiente puerta de decisión entonces (resuelta después):** seleccionar proveedor de identidad y
  sesiones en ADR-0004 y revisar la propuesta de modelo físico antes de
  conectar frontend y API. Ninguna PR draft fue fusionada; `main` intacta.

## Resistencia a reintentos y concurrencia — registro histórico 2026-11-11

- [PR #21](https://github.com/andresvalencia72/plantops/pull/21):
  migración `0001` con `idempotency_key`, `request_hash` e índice único
  compuesto por organización, membresía y clave. Campos nullable para
  compatibilidad con filas anteriores; el flujo nuevo exige clave UUIDv4.
  CI [#43003127769](https://github.com/andresvalencia72/plantops/actions/runs/43003127769) SUCCESS.
- [PR #22](https://github.com/andresvalencia72/plantops/pull/22):
  hash del payload normalizado, replay de la misma incidencia, conflicto
  al cambiar contenido de una clave existente; respeta suspensión y
  revalidación del miembro. CI
  [#43003401612](https://github.com/andresvalencia72/plantops/actions/runs/43003401612) SUCCESS.
- [PR #23](https://github.com/andresvalencia72/plantops/pull/23):
  5 pruebas nuevas sobre 8 reintentos simultáneos, payloads en conflicto,
  claves distintas, miembros distintos y replay tras suspensión. CI
  [#43003597780](https://github.com/andresvalencia72/plantops/actions/runs/43003597780) SUCCESS.
- **Contrato público no aprobado:** cabecera `Idempotency-Key`, estados
  HTTP para el primer commit/replay, retención de claves y manejo de
  cambios de activo durante una carrera extrema necesitan revisión.
  En este corte histórico `ADR-0004` seguía propuesto y aún no había
  endpoints privados ni fusiones en `main`; la dirección OIDC y los
  merges posteriores se registraron aparte el 23/11/2026.

## Fundación de sesiones PostgreSQL — registro histórico 11/11/2026

- Aprobado por el usuario: almacenar sesiones del lado del servidor con
  `@nestjs/authentication` 0.1.5 / NestJS 12 y cookies HttpOnly/Secure/SameSite.
  Se actualizaron ADR-0004 e índice sin aceptar aún el primer factor.
- [PR #25](https://github.com/andresvalencia72/plantops/pull/25):
  esquema y migración PostgreSQL de sesiones; clave foránea UUID a usuarios,
  índices, metadatos y validación MFA. No aplicada a BD persistente.
  Dependencias WASM de lockfile reparadas para `npm ci` Linux.
- [PR #26](https://github.com/andresvalencia72/plantops/pull/26):
  `SessionStore` con operaciones CRUD, avance monotónico de lastActiveAt,
  revocación por usuario y borrado atómico; pruebas en PostgreSQL efímero.
- [PR #27](https://github.com/andresvalencia72/plantops/pull/27):
  `SessionService` oficial verifica hash SHA-256 Base64URL, vencimiento
  absoluto/inactividad, rotación y revocación; las pruebas usan usuarios
  ficticios, nunca credenciales de producción.
- **Frontera:** aún no se activa `AuthenticationModule` en `AppModule`,
  no existen formularios/endpoints de login ni cookie real emitida. Falta
  elegir primer factor de login, invitaciones, recuperación, TTL y CSRF;
  OIDC por invitación se aprobó posteriormente y no se implementa aquí.
  No dar por entregada autenticación real ni conectar React hasta cerrar
  ese diseño y realizar E2E de protección HTTP. `main` intacta.

## OIDC y primeros GET — registro histórico 2026-11-11

- En esa fecha histórica el Mac llegó a ~20 GiB libres sin borrar Descargas.
  En aquel momento `main` seguía intacta y las PR se entregaron draft.
- [PR #30](https://github.com/andresvalencia72/plantops/pull/30):
  migración `0003` (tablas `oidc_accounts`, `invitations`, `oidc_states`)
  y restricciones de identidad y expiración.
- [PR #31](https://github.com/andresvalencia72/plantops/pull/31):
  `OidcStateStore` PostgreSQL con nonce/PKCE, consumo único
  `DELETE RETURNING`, expiración y límite de pendientes.
- [PR #32](https://github.com/andresvalencia72/plantops/pull/32):
  `OidcAccountResolver` exige identidad por (`provider`,`subject`) o
  invitación con email verificado, vigente y no revocada. Rechaza enlace de
  cuentas por email. Acepta membresías multiempresa en transacción.
- [PR #33](https://github.com/andresvalencia72/plantops/pull/33):
  rutas OIDC Google/Microsoft condicionales, callback HTTPS fijo,
  configuración explícita y validaciones negativas. Sin credenciales
  reales no hay endpoints de login, no se ha llamado a ningún IdP externo.
- [PR #34](https://github.com/andresvalencia72/plantops/pull/34):
  pruebas concurrentes de consumo de invitación/callback, bloqueo de
  nueva alta para una identidad suspendida y límite del OIDC state bajo
  concurrencia. CI con PostgreSQL efímero: **SUCCESS**.
- [PR #35](https://github.com/andresvalencia72/plantops/pull/35):
  `GET /me` y `GET /me/organizations` sobre sesión verificada,
  no filtran empresas con membresía suspendida; pruebas HTTP.
- [PR #36](https://github.com/andresvalencia72/plantops/pull/36):
  `GET /organizations/:id/assets` y `.../:assetId`; comprueba
  membresía ACTIVE, 401/403/404 y no filtra otros tenants; pruebas HTTP
  sobre PostgreSQL temporal.
- **Bloqueos siguientes:** clientes Google/Microsoft reales, políticas de
  invitación y provisioning, Microsoft `emailVerified` no garantizado,
  deploy PostgreSQL + HTTPS/CORS/CSRF revisados, E2E contra proveedores
  reales, contrato de POST incidente aún sin aprobar. No conectar mocks
  React a login no verificado. Ver
  [guía OIDC](../architecture/oidc-invitation-flow.md).

## Piloto de invitaciones y login real — registro histórico 2026-11-11

- [PR #38](https://github.com/andresvalencia72/plantops/pull/38):
  API **interna** para emitir/revocar/listar invitaciones, caducidad acotada
  1–30 días, emails normalizados y rechazo de duplicados/concurrencia.
  No crea endpoints HTTP ni permisos de administración dentro del producto.
- [PR #39](https://github.com/andresvalencia72/plantops/pull/39):
  CLI de operador con dry-run por defecto, confirmación de organización y
  nombre esperado de BD, correos enmascarados en listados; ninguna invitación
  real creada. No se imprime DATABASE_URL.
- [PR #40](https://github.com/andresvalencia72/plantops/pull/40):
  una cuenta ya verificada puede aceptar invitaciones a otras empresas
  sin duplicarse; no revive membresías suspendidas. Tests PostgreSQL.
- [PR #41](https://github.com/andresvalencia72/plantops/pull/41):
  Docker Compose PostgreSQL 17 en loopback con base efímera en tmpfs,
  script de migración solo para DB local `plantops_dev` con `--apply`.
  Docker Desktop estaba instalado pero su daemon apagado, así que no se
  ha creado contenedor ni migrado DB de Mac.
- [PR #42](https://github.com/andresvalencia72/plantops/pull/42):
  guía de puesta en marcha y registro de clientes Google/Entra sin secretos,
  pruebas manuales esperadas y bloqueo específico `email_verified` Microsoft.
- **Pendiente para login realmente probado (a esa fecha):** crear clientes OAuth en las
  consolas de los proveedores, aportar secretos mediante .env local seguro,
  abrir Docker Desktop y completar el callback en un navegador. Docker fue
  recuperado después; no se ha demostrado el login real. No reclamar
  validación de IdP real hasta disponer de evidencia; ninguna PR fusionada.

## TODO aplazado — login local y diagnóstico Docker (2026-11-11)

- El usuario decidió **aplazar** la prueba del callback localhost de Google,
  cookies Secure en Chrome/Safari y el login real; no habilitar soluciones
  inseguras ni cambiar el contrato para evitar la prueba.
- Diagnóstico de solo lectura en Mac: Docker Desktop instalado 4.64.0,
  macOS 26.5.2 arm64; el backend persistía desde hacía 16 días con rutas de
  log en `~/.Trash/Containers/com.docker.docker` (ubicación ausente ahora).
  El contenedor de app activo en `~/Library/Containers/com.docker.docker`
  sólo contiene logs, y falta `~/.docker/run/docker.sock`.
  `open -g -a Docker` devolvió error `-1712` (tiempo de espera).
- **No se han terminado procesos, limpiado volúmenes, borrado datos ni
  reseteado la instalación.** Revisar copias del disco VM antes de
  recuperación; Docker puede contener datos que el usuario necesite.
  Guía y evidencia resumidas en
  [piloto OIDC](../architecture/oidc-local-validation.md).

## Recuperación de Docker Desktop — 2026-11-11

- El usuario autorizó borrar/reiniciar Docker si fuera necesario y no
  recuerda tener datos de Docker importantes.
- Tras comprobar que `com.docker.backend` antiguo (PID 64827) apuntaba
  con descriptores abiertos a `~/.Trash/Containers/com.docker.docker/Data`
  y no existía el socket, se intentó cierre `SIGTERM` (sin respuesta).
- Solo entonces se aplicó `SIGKILL` al proceso Docker antiguo y se lanzó
  `open -g -a /Applications/Docker.app`. El nuevo backend quedó operativo.
  `docker desktop status` = running; `docker info` informa Engine 29.2.1
  y 0 contenedores; socket de Docker presente.
- **No se borró nada, no se reinició macOS, no se reinstaló ni reseteó
  Docker, no se creó contenedor ni ejecutó migración PlantOps.**
- El piloto OAuth con callback local Google / cookies Secure continúa
  **aplazado por decisión del usuario**. La guía de OIDC fue actualizada.

## Verificación local con Docker real — evidencia histórica 2026-11-11

- Aprobado continuar con trabajo independiente del login externo. Docker
  Desktop ya recuperado y operativo, se inició `api-postgres-1` con
  `postgres:17-alpine`, solo puerto loopback 55432 y `tmpfs`.
  `apps/api/.env` ignorado por Git, modo 0600 y credencial aleatoria
  no expuesta.
- Migración con `scripts/migrate-dev.mjs --apply` exclusivamente contra
  `plantops_dev` descartable: 9 tablas y 4 migraciones registradas.
  Una BD **separada** `plantops_test` alojó 66/66 pruebas de integración
  exitosas (12 archivos Vitest), sin tocar datos persistentes.
- API NestJS iniciada solo en `127.0.0.1:3001`. Smoke HTTP: health 200;
  `/auth/session`, `/me`, `/me/organizations` y activos sin
  cookie 401; login Google no configurado y ruta raíz 404.
- Comando añadido `npm run dev:smoke`: read-only SQL + siete controles
  HTTP. Rechaza URL de BD externa o de producción antes de conectarse;
  TypeScript, lint, 25 unit tests, 4 HTTP E2E y límite 400 líneas OK.
- **No se ha activado OAuth Google/Microsoft**, no se han emitido
  invitaciones ni creado usuarios reales en `plantops_dev`. Mantener
  pendiente el TODO de callback localhost y cookies Secure.

## Incidencias: GET y paginación — registro histórico 2026-11-11

- [PR #44](https://github.com/andresvalencia72/plantops/pull/44)
  (entonces draft sobre #43, integrada más tarde): `GET /organizations/:id/incidents`
  con `limit` 1–50, cursor opaco y keyset por `reportedAt DESC, id DESC`,
  y `GET /organizations/:id/incidents/:incidentId`.
- Cada petición obtiene usuario de sesión válida y consulta membresía ACTIVE
  contra PostgreSQL; ninguna fila de otra empresa puede entrar al listado.
  Detalle extranjero 404, organización no autorizada 403, anónimo 401.
  No se envían campos internos `requestHash`, `idempotencyKey` ni
  `reportedByMembershipId` al cliente.
- Migración Drizzle `0004` genera índice
  `(organization_id, reported_at DESC, id DESC)` para los listados;
  se aplicó **solo** a `plantops_dev` descartable (5 migraciones totales).
- Cinco escenarios HTTP PostgreSQL nuevos; las pruebas antiguas de OIDC
  ahora utilizan emails distintos por ejecución para que no se filtren
  fixtures de invocaciones anteriores. Pruebas completas: 71/71
  **repetidas dos veces sin borrar `plantops_test`**, además de 26 unitarias,
  lint y typecheck correctos.
- `npm run dev:smoke` requiere al menos 5 migraciones tras este cambio.
  OAuth real sigue como TODO y el POST de incidencias no se publicó.

## Frontend: lector React de API — evidencia histórica 2026-11-11

- En esa fecha existía una PR draft apilada sobre #44:
  `feat/plantops-api-read-preview`. La demo React anterior se mantiene
  inalterada en `/` con datos ficticios identificados.
- Modo API explícito en desarrollo con `/?source=api`, link discreto
  en el topbar; en build de producción no se habilita.
- Adaptador HTTP exclusivo de GET same-origin `/api` (Vite proxy local
  a Nest 127.0.0.1:3001); solicita perfil y organizaciones del usuario
  autenticado. Sesión ausente ⇒ 401 y vista bloqueada, **sin datos demo**.
- Vista de solo lectura para empresa autorizada: activos, 20 incidencias
  por página mediante cursor de servidor, detalle de incidencia y estados
  vacíos, carga, error y reintento; sin crear incidencias ni campos inventados.
  Se cancelan consultas pendientes al cambiar de empresa.
- Pruebas: 28 unitarias/UI React, 7 Playwright sobre navegador (mock API
  explícito en CI), 1 E2E adicional con 401 real contra Nest local, build
  y typecheck correctos. Lint mantiene 2 advertencias previas de
  `shadcn` por export de variantes, sin errores.
- TODO OIDC/cookies Secure mantenido; no hay credenciales nuevas ni
  despliegue de una API pública, frontend prod todavía desconectado.

## OIDC Google y React — evidencia histórica 2026-11-11

- El propietario aprobó retomar Google OIDC mientras está disponible
  para usar Chrome; Microsoft Entra seguirá en la siguiente fase.
- En aquel momento, rama draft `feat/plantops-google-oidc-local-flow`, apilada sobre
  #45: Vite proxy `/auth/oidc` al Nest local en 127.0.0.1:3001 y
  callback Google para UI `http://127.0.0.1:5184/auth/oidc/google/callback`.
- La API expone `GET /auth/oidc/providers` con **solo nombres**
  cuando hay configuración válida; sin OAuth permanece 404.
  El frontend descubre proveedores después de un 401 y ofrece
  «Continuar con Google» solo si está habilitado. Redirige a
  `/?source=api` al terminar.
- Se creó una empresa ficticia «PlantOps OAuth Pilot» en
  `plantops_dev` **descartable**, con cero usuarios o invitaciones.
  Hace falta identificar la cuenta verificada por Google antes de emitir
  una invitación (sin guardar su email en código/Notion).
- Script `apps/api/scripts/import-google-oidc.mjs` valida el
  client_secret JSON tipo Web y callback exacto; dry-run por defecto,
  `--apply` actualiza exclusivamente `.env` privado en modo 0600.
  Pruebas del importador con credenciales sintéticas en directorio
  temporal. No se han importado credenciales reales.
- Verificaciones: 72/72 integración PostgreSQL local, 26 unitarias
  backend, 4 E2E HTTP, 30 UI React y 8 Playwright; sin errores
  TypeScript/lint, sin desactivar cookies seguras. **El login real
  aún no está verificado** y la consola Google debe entregar el
  cliente OAuth antes del E2E manual.

## Google OIDC realmente validado en Chrome — 2026-11-11

- Primera respuesta real `403 account not allowed` **procedía del
  resolver de PlantOps** tras un callback correcto: PostgreSQL piloto
  tenía 1 organización pero 0 invitaciones/usuarios.
- Se emitió una invitación interna `MEMBER` de 7 días al correo
  verificado del propietario mediante CLI privada (`--apply` y confirmación
  de BD/organización). No se escribe el email en el repositorio.
- Login repetido en el Chrome real: callback llegó a `/?source=api`;
  se creó 1 usuario, 1 `oidc_accounts` Google, 1 membresía
  `ACTIVE` y 1 sesión, y la única invitación pasó a consumida.
- Se comprobaron las relaciones por joins SQL y la UI mostrando perfil,
  organización y rol. Tras recargar la pestaña de Chrome siguió
  autenticado. Activos e incidencias de la BD piloto: 0, correctamente.
- No hubo cambios de código para permitir el acceso: se cumplió el
  requisito de invitación previsto. Cookies `Secure` y CSRF intactos.
- Sin OAuth codes, cookies, correo personal, credenciales ni capturas
  versionados. Google solo verificado **localmente**: quedan logout
  E2E, Safari, Microsoft y endurecimiento de despliegue HTTPS/CSRF.

## Mensaje seguro en acceso OIDC denegado — 2026-11-11

- En lugar de devolver JSON 403 al usuario por una cuenta autenticada
  pero no invitada, el callback transforma **solo**
  `ForbiddenException('account not allowed')` en redirect 303 a
  `/?source=api&auth=access-denied`. React informa que se requiere
  invitación vigente sin mencionar correos ni confirmar usuarios.
- Los demás fallos OAuth, de cookie/estado o CSRF siguen devolviendo
  el error original: no se suaviza ninguna barrera del protocolo.
- Pruebas directas con `OidcService.finish` simulado en PostgreSQL
  descartable y pruebas de React/Playwright separadas; sesión real
  del usuario no modificada. PR draft apilada sobre #46.

## Logout seguro sin intervenir en la sesión personal — 2026-11-11

- PR draft `feat/plantops-session-logout` apilada sobre la UI de rechazo:
  `POST /auth/logout` con guard global y CSRF de NestJS;
  `SignInService.signOut()` oficial revoca **solo** la sesión actual en BD
  y expira la cookie con `HttpOnly/Secure`.
- React expone «Cerrar sesión» en el área autenticada; usa
  `POST /api/auth/logout` mismo origen, revalida `/me` tras 204
  y no conserva datos de tenants tras logout; si falla, mantiene
  sesión/pantalla y avisa sin anunciar éxito.
- Test PostgreSQL de dos sesiones aisladas (logout una, conservar otra),
  anónimo 401, cross-site 403 y sesión todavía válida. Pruebas UI
  logout exitoso y fallo, y Playwright simulado.
- Se evitó cerrar la sesión personal del propietario; la base
  `plantops_dev` y el Chrome real no se tocaron por estos tests.

## Nota de revisión — 23/11/2026

El bloqueo ENOSPC y los bloques pendientes descritos arriba son una
**instantánea histórica del 11/11/2026**, no el estado actual del Sprint 1.
La [PR #15](https://github.com/andresvalencia72/plantops/pull/15) existe
como propuesta de esquema PostgreSQL; todavía exige revisión del modelo,
migraciones en PostgreSQL de prueba y evidencias de aislamiento A/B.
La dirección de identidad se seleccionó después: OIDC Google/Microsoft,
acceso por invitación y sesiones persistidas en PostgreSQL. No hay licencia
para publicar endpoints privados sin verificaciones de autenticación, CSRF,
autorización y revocación.

## HTTP POST de incidencias — borrador para revisar (2026-11-11)

- Rama `feat/plantops-incidents-http-report` apilada sobre #48:
  usa el caso de uso transaccional existente, sesión PostgreSQL y
  autorización multiempresa en cada petición, con CSRF global.
- Contrato propuesto `POST /organizations/:organizationId/incidents`
  e `Idempotency-Key` UUIDv4; `201` también para replay idéntico;
  `409` clave conflictiva. Body estricto, sin campos de autoridad.
- Pruebas HTTP reales solamente contra `plantops_test`: concurrencia,
  reintentos, rol, suspensión, activo extranjero/inactivo y cross-site.
  No conectar todavía el formulario React ni fusionar sin revisión.
- Fuente: [contrato HTTP](../architecture/incident-reporting-http.md).

## Integración local PR #49 — 01/12/2026

- Base de integración: `origin/main` (`53795eda`), que incluye #48; HEAD inicial de #49: `ba2d2c4`.
- Se conserva el POST de reporte, con identidad de sesión, CSRF, membresía ACTIVE, activo habilitado del tenant y clave UUIDv4; replay idéntico 201, contenido conflictivo 409.
- La nota del 23/11 es histórica; la validación Google OIDC descrita arriba fue solo piloto local, no autorización de despliegue.
- La integración local no implica fusión remota, publicación, ni nueva validación de OAuth. Las verificaciones de esta misión se registran por separado.
