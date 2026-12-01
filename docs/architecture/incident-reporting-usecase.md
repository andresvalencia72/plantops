# Reportar incidencia: primer caso de uso interno

**Estado:** caso de uso transaccional vinculado a
`POST /organizations/:organizationId/incidents` desde PR #49, integrado en
`main` a través de PR #50; endurecimiento del contrato en PR #51, pendiente
de fusión remota. No publicado. **Revisión:** 2026-12-01.
**Evolución:** PR #20 (caso de uso), #21 (índice SQL), #22 (reintentos), #23 (concurrencia).

## Entrada y límites

`reportIncident(database, context, { assetId, title, description, idempotencyKey })` sólo
acepta un `TenantContext` obtenido tras validar una sesión real y su
membresía ACTIVE. **Registro histórico (11/11/2026):** al redactarse el
caso de uso, aún no se había elegido proveedor de sesiones y no se
registraba en ningún controlador NestJS. **Actualización (23/11/2026):**
se decidió OIDC por invitación y sesión PostgreSQL; entonces todavía no
se había conectado el caso de uso a HTTP.
**Actualización (01/12/2026):** se invoca desde `IncidentsController`
con el guard global de sesiones PostgreSQL y el control CSRF global.

La frontera HTTP exige `Content-Type: application/json` (admite parámetros
como `charset=utf-8`); ausente o distinto implica 415 sin ejecutar el
comando. El body contiene exactamente `assetId`, `title` y `description`;
la clave UUIDv4 se recibe en `Idempotency-Key`. Véase el
[contrato HTTP de reporte](incident-reporting-http.md).

Los campos se normalizan y validan en el servidor: `assetId` se canoniza
a minúsculas para calcular la huella de reintento; título 3–160 caracteres,
descripción 10–4000, UUID del activo y clave UUIDv4 de reintento. Los límites superiores son una
**propuesta técnica** por revisar antes de publicar el contrato HTTP.

## Integridad y autorización

1. Comprueba permiso para reportar incidencia.
2. Inicia transacción PostgreSQL.
3. Vuelve a consultar y bloquea `memberships` activa mediante `FOR SHARE`;
   si la membresía o el rol cambió desde la resolución del contexto, deniega.
4. Antes de consultar el activo, busca un reporte previamente confirmado
   con `(organization_id, membership_id, idempotency_key)`. Si el hash
   SHA-256 de los campos normalizados coincide, devuelve el mismo recurso.
   Si no coincide, lanza `ConflictException`.
5. Para una clave nueva busca activo habilitado (`active = true`) y de la
   misma organización, con `FOR SHARE` para evitar desactivación concurrente
   durante la transacción. Activo inexistente, ajeno o inactivo implica 404.
6. Inserta `REPORTED`, **sin aceptar `organizationId` del cliente**.
7. PostgreSQL comprueba las FKs compuestas y la restricción `UNIQUE` del
   actor+tenant+clave. Con `ON CONFLICT DO NOTHING`, una solicitud paralela
   espera al ganador y lo consulta en una nueva sentencia `READ COMMITTED`.
   No se devuelve el hash guardado.

**Semántica:** mismo actor, tenant, clave y contenido normalizado ⇒ mismo
ID con HTTP 201 (incluido en replays); clave reutilizada con contenido distinto ⇒ 409; otra clave ⇒ acción
independiente. El replay devuelve la representación *actual* del incidente
(no una respuesta HTTP original cacheada). Se bloquean los replays de
membresías suspendidas antes de consultar el incidente.

La migración nueva permite nulos en `idempotency_key`/`request_hash` para
registros anteriores; el caso de uso nuevo exige siempre un UUIDv4.

**Decisión MVP:** las claves no caducan temporalmente y permanecen asociadas
a la incidencia; no existe tabla externa de deduplicación. Antes de
producción se revisarán retención, crecimiento y política de eliminación,
sin purgar claves que puedan permitir duplicados.

**El endpoint está integrado en main, pero NO publicado.** La PR #51
endurece el contrato; sigue pendiente de fusión remota. Los límites de
entrada y las reglas de activos del contrato candidato deben revisarse
antes del despliegue, sin debilitar el aislamiento.

## Verificación

- Las pruebas de integración utilizan PostgreSQL 17 efímero de GitHub Actions.
- Casos: reporte válido, activo ajeno, activo inactivo, membresía suspendida,
  cambio de rol, datos inválidos, replay, conflicto de contenido y activo
  desactivado después de un reporte exitoso.
- Concurrencia real en PostgreSQL 17: ocho reintentos simultáneos con la
  misma clave generan una única fila; dos payloads diferentes compitiendo
  por la clave dan un éxito y un 409; claves y miembros distintos no se
  bloquean mutuamente por identidad lógica.
- Pendiente de evaluar: extremo de carrera entre replay en vuelo y
  desactivación del activo justo después del primer commit, timeout real
  entre navegador y servidor, política de retención antes de producción y
  comportamiento HTTP bajo esas condiciones.
- No tocar datos persistentes ni dar por completo el Sprint 1 hasta probar
  sesiones OIDC auténticas y verificar el flujo conectado por API con E2E
  de autorización.

Documentación relacionada: [modelo de dominio](../product/domain-model.md),
[ADR-0004](../adr/0004-authentication-and-session.md) y
[plan de Sprint 1](../plan/2026-11-11-sprint1-implementation.md).

## Puerta pendiente antes de publicar la escritura HTTP

- El corte actual **no inserta un evento de auditoría** al crear la incidencia.
  La puerta de seguridad de Sprint 1 exige auditar el reporte dentro de la
  misma transacción. Añadir y probar el evento (o una prueba explícita
  equivalente aprobada) antes de exponer escrituras reales a usuarios.
- Este caso de uso interno no constituye autorización para habilitar HTTP;
  también exige sesión verificada, CSRF, permisos, idempotencia y pruebas A/B.
- Antes de producción: límites de uso, HTTPS, políticas administrativas,
  revisión del contrato OpenAPI y las puertas de seguridad de
  [pruebas](../quality/testing.md).
