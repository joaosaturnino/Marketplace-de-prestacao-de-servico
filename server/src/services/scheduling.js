export function validateScheduledAt(value, now = new Date()) {
  if (!value) return { ok: false, message: 'Informe a data e o horário do atendimento.' };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { ok: false, message: 'Informe uma data de atendimento válida.' };
  if (date.getTime() < now.getTime() + 30 * 60 * 1000) {
    return { ok: false, message: 'O atendimento deve ser agendado com pelo menos 30 minutos de antecedência.' };
  }
  return { ok: true, date };
}

export async function checkScheduleAvailability(connection, { providerId, scheduledAt, durationMinutes = 60, excludeRequestId = null }) {
  const validation = validateScheduledAt(scheduledAt);
  if (!validation.ok) return validation;

  const duration = Math.max(15, Math.min(Number(durationMinutes) || 60, 1440));
  const [configuredRows] = await connection.execute(
    'SELECT COUNT(*) AS total FROM provider_availability WHERE provider_id = ?',
    [providerId]
  );

  if (Number(configuredRows[0]?.total || 0) > 0) {
    const [availabilityRows] = await connection.execute(
      `SELECT id
      FROM provider_availability
      WHERE provider_id = ?
        AND weekday = DAYOFWEEK(?) - 1
        AND is_active = TRUE
        AND TIME(?) >= start_time
        AND TIME(TIMESTAMPADD(MINUTE, ?, ?)) <= end_time
      LIMIT 1`,
      [providerId, scheduledAt, scheduledAt, duration, scheduledAt]
    );
    if (!availabilityRows[0]) {
      return { ok: false, message: 'O horário escolhido está fora da disponibilidade do prestador.' };
    }
  }

  const params = [providerId, scheduledAt, duration, scheduledAt];
  let exclusion = '';
  if (excludeRequestId) {
    exclusion = 'AND sr.id <> ?';
    params.push(excludeRequestId);
  }
  const [conflicts] = await connection.execute(
    `SELECT sr.id
    FROM service_requests sr
    JOIN services s ON s.id = sr.service_id
    WHERE sr.provider_id = ?
      AND sr.status IN ('SOLICITADO', 'ACEITO', 'EM_ANDAMENTO')
      AND sr.scheduled_at IS NOT NULL
      AND ? < TIMESTAMPADD(MINUTE, COALESCE(s.duration_minutes, 60), sr.scheduled_at)
      AND TIMESTAMPADD(MINUTE, ?, ?) > sr.scheduled_at
      ${exclusion}
    LIMIT 1`,
    params
  );
  if (conflicts[0]) {
    return { ok: false, message: 'O prestador já possui outro atendimento neste intervalo.' };
  }

  return { ok: true, date: validation.date };
}
