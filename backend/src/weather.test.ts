import { afterEach, describe, expect, it, vi } from 'vitest';
import { SingaporeWeatherClient } from './weather.js';

const twoHourPayload = {
  code: 0,
  data: {
    area_metadata: [
      { name: 'Ang Mo Kio', label_location: { latitude: 1.375, longitude: 103.839 } },
      { name: 'Bishan', label_location: { latitude: 1.351, longitude: 103.848 } },
    ],
    items: [
      {
        update_timestamp: '2026-12-09T20:07:15+08:00',
        timestamp: '2026-12-09T20:00:00+08:00',
        valid_period: { start: '2026-12-09T20:00:00+08:00', end: '2026-12-09T22:00:00+08:00', text: '8.00 pm to 10.00 pm' },
        forecasts: [
          { area: 'Ang Mo Kio', forecast: 'Cloudy' },
          { area: 'Bishan', forecast: 'Fair' },
        ],
      },
    ],
  },
};

describe('SingaporeWeatherClient.snapshotFromPayload', () => {
  const client = new SingaporeWeatherClient();

  it('uses the forecast for the nearest area', () => {
    const snapshot = client.snapshotFromPayload(twoHourPayload, 1.35, 103.85);

    expect(snapshot.condition).toBe('Fair');
    expect(snapshot.area).toBe('Bishan');
    expect(snapshot.valid_period_text).toBe('8.00 pm to 10.00 pm');
    expect(snapshot.observed_at).toBe('2026-12-09T20:07:15+08:00');
  });

  it('throws when the provider reports an error code', () => {
    expect(() =>
      client.snapshotFromPayload({ code: 24, errorMsg: 'Rate limit exceeded' }, 1.35, 103.85),
    ).toThrow('Rate limit exceeded');
  });
});

function readingPayload(stationId: string, value: number) {
  return {
    code: 0,
    data: {
      stations: [
        { id: 'S1', name: 'Far', location: { latitude: 1.5, longitude: 104 } },
        { id: stationId, name: 'Near', location: { latitude: 1.351, longitude: 103.848 } },
      ],
      readings: [{ timestamp: '2026-12-09T20:18:00+08:00', data: [{ stationId: 'S1', value: 1 }, { stationId, value }] }],
    },
  };
}

const psiPayload = {
  code: 0,
  data: {
    regionMetadata: [
      { name: 'north', labelLocation: { latitude: 1.41803, longitude: 103.82 } },
      { name: 'central', labelLocation: { latitude: 1.35735, longitude: 103.82 } },
    ],
    items: [
      {
        timestamp: '2026-12-09T20:00:00+08:00',
        updatedTimestamp: '2026-12-09T20:30:38+08:00',
        readings: { psi_twenty_four_hourly: { north: 51, central: 54 } },
      },
    ],
  },
};

const pm25Payload = {
  code: 0,
  data: {
    regionMetadata: [
      { name: 'north', labelLocation: { latitude: 1.41803, longitude: 103.82 } },
      { name: 'central', labelLocation: { latitude: 1.35735, longitude: 103.82 } },
    ],
    items: [
      {
        timestamp: '2026-12-09T20:00:00+08:00',
        updatedTimestamp: '2026-12-09T20:30:38+08:00',
        readings: { pm25_one_hourly: { north: 8, central: 15 } },
      },
    ],
  },
};

const twentyFourHourPayload = {
  code: 0,
  data: {
    records: [
      {
        updatedTimestamp: '2026-12-09T19:01:25+08:00',
        general: { temperature: { high: 34, low: 25 } },
        periods: [
          {
            timePeriod: { text: '6 pm 09 Dec to 6 am 10 Dec' },
            regions: { central: { text: 'Cloudy' }, north: { text: 'Showers' } },
          },
          {
            timePeriod: { text: '6 am to 12 pm 10 Dec' },
            regions: { central: { text: 'Fair' }, north: { text: 'Cloudy' } },
          },
        ],
      },
    ],
  },
};

const fourDayPayload = {
  items: [
    {
      update_timestamp: '2026-12-09T18:01:57+08:00',
      timestamp: '2026-12-09T17:53:00+08:00',
      forecasts: [
        {
          date: '2026-12-10',
          forecast: 'Afternoon thundery showers',
          temperature: { high: 34, low: 25 },
        },
        {
          date: '2026-12-11',
          forecast: 'Fair',
          temperature: { high: 33, low: 24 },
        },
      ],
    },
  ],
};

const uvPayload = {
  code: 0,
  data: { records: [{ updatedTimestamp: '2026-12-09T19:20:31+08:00', index: [{ hour: '2026-12-09T19:00:00+08:00', value: 6 }] }] },
};

function stubProvider(overrides: Record<string, unknown>) {
  const responses: Record<string, unknown> = {
    'two-hr-forecast': twoHourPayload,
    'air-temperature': readingPayload('S2', 25.8),
    'relative-humidity': readingPayload('S2', 94.2),
    rainfall: readingPayload('S2', 0.4),
    'wind-speed': readingPayload('S2', 3.8),
    'wind-direction': readingPayload('S2', 298),
    uv: uvPayload,
    psi: psiPayload,
    pm25: pm25Payload,
    'twenty-four-hr-forecast': twentyFourHourPayload,
    ...overrides,
  };
  return vi.stubGlobal(
    'fetch',
    async (url: string) => {
      if (url.includes('/v1/environment/4-day-weather-forecast')) {
        return new Response(JSON.stringify(fourDayPayload), { status: 200 });
      }
      const key = url.split('/v2/real-time/api/')[1];
      const body = responses[key];
      if (body instanceof Error) throw body;
      return new Response(JSON.stringify(body), { status: 200 });
    },
  );
}

describe('SingaporeWeatherClient.getCurrentWeather', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('fills temperature, humidity, rainfall, wind, and UV from their endpoints', async () => {
    stubProvider({});
    const snapshot = await new SingaporeWeatherClient().getCurrentWeather(1.35, 103.85);

    expect(snapshot.temperature_c).toBe(25.8);
    expect(snapshot.humidity_percent).toBe(94.2);
    expect(snapshot.rainfall_mm).toBe(0.4);
    expect(snapshot.wind_speed_knots).toBe(3.8);
    expect(snapshot.wind_direction_degrees).toBe(298);
    expect(snapshot.uv_index).toBe(6);
    expect(snapshot.psi_twenty_four_hourly).toBe(54);
    expect(snapshot.pm25_one_hourly).toBe(15);
    expect(snapshot.air_quality_region).toBe('central');
    expect(snapshot.forecast_high_c).toBe(34);
    expect(snapshot.forecast_low_c).toBe(25);
    expect(snapshot.forecast_periods).toEqual([
      { label: '6 pm 09 Dec to 6 am 10 Dec', forecast: 'Cloudy' },
      { label: '6 am to 12 pm 10 Dec', forecast: 'Fair' },
    ]);
    expect(snapshot.daily_forecast).toEqual([
      { date: '2026-12-10', forecast: 'Afternoon thundery showers', temperature_low_c: 25, temperature_high_c: 34 },
      { date: '2026-12-11', forecast: 'Fair', temperature_low_c: 24, temperature_high_c: 33 },
    ]);
    expect(snapshot.condition).toBe('Fair');
  });

  it('leaves a metric null when its endpoint fails without dropping the others', async () => {
    stubProvider({ rainfall: new Error('network down') });
    const snapshot = await new SingaporeWeatherClient().getCurrentWeather(1.35, 103.85);

    expect(snapshot.rainfall_mm).toBeNull();
    expect(snapshot.temperature_c).toBe(25.8);
    expect(snapshot.condition).toBe('Fair');
  });
});
