export function validateScheduledAt(value, now = new Date()) {
  if (!value) return { ok: false, message: 'Informe a data e o horário do atendimento.' };
  const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(Z|[+-]\d{2}:?\d{2})?$/i.exec(String(value));
  if (!match) return { ok: false, message: 'Informe uma data de atendimento válida.' };
  const [, yearText, monthText, dayText, hourText, minuteText, secondText = '00'] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const calendarDate = new Date(Date.UTC(year, month - 1, day));
  if (
    year < 1000
    || calendarDate.getUTCFullYear() !== year
    || calendarDate.getUTCMonth() !== month - 1
    || calendarDate.getUTCDate() !== day
    || hour > 23
    || minute > 59
    || second > 59
  ) {
    return { ok: false, message: 'Informe uma data de atendimento válida.' };
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { ok: false, message: 'Informe uma data de atendimento válida.' };
  if (date.getTime() < now.getTime() + 30 * 60 * 1000) {
    return { ok: false, message: 'O atendimento deve ser agendado com pelo menos 30 minutos de antecedência.' };
  }
  return { ok: true, date };
}

export function validateAvailabilityBlockInput({ startsAt, endsAt, reason = '' } = {}, now = new Date()) {
  const dateTimeLocalPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
  const parseDateTimeLocal = (value) => {
    if (typeof value !== 'string' || !dateTimeLocalPattern.test(value)) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    const normalized = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')
    ].join('-') + `T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    return normalized === value ? date : null;
  };
  const start = parseDateTimeLocal(startsAt);
  const end = parseDateTimeLocal(endsAt);

  if (!start || !end) {
    return { ok: false, message: 'Informe início e fim válidos para o bloqueio.' };
  }
  if (start < now) {
    return { ok: false, message: 'O bloqueio deve começar no presente ou no futuro.' };
  }
  if (end <= start) {
    return { ok: false, message: 'O fim do bloqueio deve ser posterior ao início.' };
  }
  if (typeof reason !== 'string' || reason.trim().length > 160) {
    return { ok: false, message: 'O motivo do bloqueio deve ter até 160 caracteres.' };
  }

  return {
    ok: true,
    value: {
      startsAt: `${startsAt.replace('T', ' ')}:00`,
      endsAt: `${endsAt.replace('T', ' ')}:00`,
      reason: reason.trim() || null
    }
  };
}

export function validateWeeklyAvailability(slots) {
  if (!Array.isArray(slots) || slots.length !== 7) {
    return { ok: false, message: 'Informe horários válidos para todos os dias da semana.' };
  }

  const malformed = slots.some((slot) => (
    !slot || typeof slot !== 'object' || Array.isArray(slot)
    || slot.weekday === null || slot.weekday === undefined
    || typeof slot.isActive !== 'boolean'
  ));
  const normalized = slots.map((slot) => {
    const source = slot && typeof slot === 'object' ? slot : {};
    return {
      weekday: Number(source.weekday),
      startTime: String(source.startTime || ''),
      endTime: String(source.endTime || ''),
      isActive: source.isActive === true
    };
  });
  const uniqueDays = new Set(normalized.map((slot) => slot.weekday));
  const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  const invalid = malformed || normalized.some((slot) => (
    !Number.isInteger(slot.weekday)
    || slot.weekday < 0
    || slot.weekday > 6
    || !timePattern.test(slot.startTime)
    || !timePattern.test(slot.endTime)
    || slot.startTime >= slot.endTime
  ));
  if (uniqueDays.size !== 7 || invalid) {
    return { ok: false, message: 'Informe horários válidos para todos os dias da semana.' };
  }

  return { ok: true, slots: normalized };
}

export async function lockProviderSchedule(connection, providerId) {
  const [providers] = await connection.execute(
    "SELECT id FROM users WHERE id = ? AND role = 'PRESTADOR' LIMIT 1 FOR UPDATE",
    [providerId]
  );
  return Boolean(providers[0]);
}

export async function checkScheduleAvailability(connection, { providerId, scheduledAt, durationMinutes = 60, excludeRequestId = null }) {
  const validation = validateScheduledAt(scheduledAt);
  if (!validation.ok) return validation;

  if (!await lockProviderSchedule(connection, providerId)) {
    return { ok: false, message: 'Prestador não encontrado ou indisponível.' };
  }

  const duration = Math.max(15, Math.min(Number(durationMinutes) || 60, 1440));
  const [blockedRows] = await connection.execute(
    `SELECT id
    FROM provider_availability_blocks
    WHERE provider_id = ?
      AND starts_at < TIMESTAMPADD(MINUTE, ?, ?)
      AND ends_at > ?
    LIMIT 1`,
    [providerId, duration, scheduledAt, scheduledAt]
  );
  if (blockedRows[0]) {
    return { ok: false, message: 'O prestador bloqueou esse horário para novos atendimentos.' };
  }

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
