import {
  ProfileDto,
  SensorDto,
  SettingsDto,
  StationStateDto,
  buildReading,
  buildSeries,
  buildSnapshot,
  mapVentilation,
  parseHistory,
  selectProfile,
  selectSensors,
  sensorKind,
  toSettingsWrite,
} from './fan-station-dto';

function sensor(
  id: number,
  name: string,
  order: number | null = null,
  isActive = true,
  typeName: string | null = null,
): SensorDto {
  return {
    id,
    name,
    isActive,
    order,
    type: typeName === null ? null : { id: 1, name: typeName },
    typeId: 1,
  };
}

function profile(id: number, isActive: boolean, order: number | null = null): ProfileDto {
  return { id, name: `Профиль ${id}`, isActive, order };
}

const settings: SettingsDto = {
  id: 1,
  profileId: 1,
  name: 'Стандартные',
  givenTemperature: 25.5,
  maxSpeed: 14,
  periodUpdete: 60,
  isAuto: true,
  minDelta: 0,
  maxDelta: 3,
  maxDeltaExternal: 5,
  minExternal: 5,
  topDelteRoom: 3,
  minRoom: -1,
};

const stationState: StationStateDto = {
  id: 3,
  power: 1,
  direction: 1,
  speed: 5,
  servoPosition: 0,
  date: '2026-11-22T22:30:01.020709',
};

describe('selectProfile', () => {
  it('returns the active profile', () => {
    const result = selectProfile([profile(1, false), profile(2, true)]);

    expect(result?.id).toBe(2);
  });

  it('falls back to the first profile and handles an empty list', () => {
    expect(selectProfile([profile(3, false), profile(4, false)])?.id).toBe(3);
    expect(selectProfile([])).toBeNull();
  });
});

describe('selectSensors', () => {
  it('keeps active sensors ordered by order and then id', () => {
    const result = selectSensors([
      sensor(3, 'Комната 2'),
      sensor(1, 'Улица'),
      sensor(4, 'Скрытый', null, false),
      sensor(2, 'Комната 1', -1),
      sensor(5, 'Комната 3'),
    ]);

    expect(result.map((item) => item.id)).toEqual([2, 1, 3, 5]);
  });
});

describe('sensorKind', () => {
  it('recognizes external and internal types regardless of case', () => {
    expect(sensorKind(sensor(1, 'Улица', null, true, 'external'))).toBe('external');
    expect(sensorKind(sensor(2, 'Комната 1', null, true, ' Internal '))).toBe('internal');
  });

  it('treats missing or unknown types as unknown', () => {
    expect(sensorKind(sensor(3, 'Датчик 3'))).toBe('unknown');
    expect(sensorKind(sensor(4, 'Датчик 4', null, true, 'garage'))).toBe('unknown');
  });

  it('passes the type into a series', () => {
    expect(buildSeries(sensor(1, 'Улица', null, true, 'external'), [])).toEqual({
      id: 1,
      label: 'Улица',
      kind: 'external',
      points: [],
    });
  });
});

describe('parseHistory', () => {
  it('sorts by time, removes duplicates and skips invalid entries', () => {
    const result = parseHistory([
      { id: 1, sensorId: 1, date: '2026-11-01T12:00:00', value: 20 },
      { id: 2, sensorId: 1, date: '2026-11-01T10:00:00', value: 18 },
      { id: 3, sensorId: 1, date: '2026-11-01T12:00:00', value: 21 },
      { id: 4, sensorId: 1, date: 'not-a-date', value: 99 },
      { id: 5, sensorId: 1, date: '2026-11-01T11:00:00', value: Number.NaN },
    ]);

    expect(result).toHaveLength(2);
    expect(result.map((point) => point.value)).toEqual([18, 21]);
  });

  it('keeps a single point intact', () => {
    const result = parseHistory([
      { id: 1, sensorId: 1, date: '2026-11-01T17:37:09.695418', value: -11.19 },
    ]);

    expect(result).toHaveLength(1);
    expect(result[0].value).toBe(-11.19);
  });

  it('limits a series to the configured number of recent points', () => {
    const result = parseHistory(
      [
        { id: 1, sensorId: 1, date: '2026-11-01T12:00:00', value: 20 },
        { id: 2, sensorId: 1, date: '2026-11-01T10:00:00', value: 18 },
        { id: 3, sensorId: 1, date: '2026-11-01T11:00:00', value: 19 },
      ],
      2,
    );

    expect(result.map((point) => point.value)).toEqual([19, 20]);
  });
});

describe('buildReading', () => {
  it('reports value, trend and time for a series', () => {
    const reading = buildReading(sensor(1, 'Улица'), [
      { timestamp: 1_000, value: 20 },
      { timestamp: 2_000, value: 21.5 },
    ]);

    expect(reading).toEqual({
      id: 1,
      label: 'Улица',
      value: 21.5,
      trend: 1.5,
      updatedAt: 2_000,
    });
  });

  it('returns nulls when there is no history', () => {
    const reading = buildReading(sensor(2, 'Комната 1'), []);

    expect(reading.value).toBeNull();
    expect(reading.trend).toBeNull();
    expect(reading.updatedAt).toBeNull();
  });

  it('has no trend for a single point', () => {
    const reading = buildReading(sensor(2, 'Комната 1'), [{ timestamp: 1_000, value: 23 }]);

    expect(reading.value).toBe(23);
    expect(reading.trend).toBeNull();
  });
});

describe('mapVentilation', () => {
  it('combines settings with the latest station state', () => {
    expect(mapVentilation(settings, stationState)).toEqual({
      autoMode: true,
      speed: 5,
      targetTemperature: 25.5,
      direction: 'exhaust',
      damper: 'top',
      power: true,
      stateUpdatedAt: Date.parse(stationState.date),
    });
  });

  it('maps supply, exhaust, reversible and damper positions', () => {
    expect(mapVentilation(settings, { ...stationState, direction: 0, servoPosition: 1 })).toEqual({
      autoMode: true,
      speed: 5,
      targetTemperature: 25.5,
      direction: 'supply',
      damper: 'bottom',
      power: true,
      stateUpdatedAt: Date.parse(stationState.date),
    });
    expect(mapVentilation(settings, { ...stationState, direction: 2 }).direction).toBe('reversible');
    expect(mapVentilation(settings, { ...stationState, direction: 9 }).direction).toBeNull();
    expect(mapVentilation(settings, { ...stationState, servoPosition: 9 }).damper).toBeNull();
  });

  it('tolerates a missing station state and settings', () => {
    expect(mapVentilation(settings)).toEqual({
      autoMode: true,
      speed: null,
      targetTemperature: 25.5,
      direction: null,
      damper: null,
      power: null,
      stateUpdatedAt: null,
    });
    expect(mapVentilation(null, null)).toEqual({
      autoMode: false,
      speed: null,
      targetTemperature: null,
      direction: null,
      damper: null,
      power: null,
      stateUpdatedAt: null,
    });
  });
});

describe('buildSnapshot', () => {
  it('combines readings and series into a snapshot', () => {
    const sensors = [
      sensor(1, 'Улица', null, true, 'external'),
      sensor(2, 'Комната 1', null, true, 'internal'),
    ];
    const snapshot = buildSnapshot(
      settings,
      stationState,
      [
        {
          id: 1,
          label: 'Улица',
          kind: 'external',
          points: [{ timestamp: 1_000, value: -11 }],
        },
        { id: 2, label: 'Комната 1', kind: 'internal', points: [] },
      ],
      sensors,
    );

    expect(snapshot.sensors).toHaveLength(2);
    expect(snapshot.sensors[0].value).toBe(-11);
    expect(snapshot.sensors[1].value).toBeNull();
    expect(snapshot.updatedAt).toBe(1_000);
    expect(snapshot.ventilation.autoMode).toBe(true);
    expect(snapshot.ventilation.speed).toBe(5);
    expect(snapshot.ventilation.direction).toBe('exhaust');
    expect(snapshot.ventilation.damper).toBe('top');
    expect(snapshot.online).toBe(true);
  });
});

describe('toSettingsWrite', () => {
  it('keeps every setting and only changes isAuto', () => {
    const payload = toSettingsWrite(settings, false);

    expect(payload).toEqual({
      name: 'Стандартные',
      givenTemperature: 25.5,
      maxSpeed: 14,
      periodUpdete: 60,
      isAuto: false,
      minDelta: 0,
      maxDelta: 3,
      maxDeltaExternal: 5,
      minExternal: 5,
      topDelteRoom: 3,
      minRoom: -1,
      profileId: 1,
    });
  });
});
