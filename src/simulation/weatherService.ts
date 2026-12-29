import { LiveWeatherData, WeatherKind } from '../types/farm';

const CACHE_KEY = 'woollydesk_weather_cache_v1';

function mapWmoToWeather(code: number): WeatherKind {
  if (code === 0 || code === 1) return 'sunny';
  if (code === 2 || code === 3 || code === 45 || code === 48) return 'cloudy';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  return 'sunny';
}

function parseIsoHour(isoString?: string): number | null {
  if (!isoString) return null;
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return null;
  return d.getHours() + d.getMinutes() / 60;
}

export function loadCachedWeather(): LiveWeatherData | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LiveWeatherData;
  } catch {
    return null;
  }
}

function saveCachedWeather(data: LiveWeatherData) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

async function geocodeCity(city: string): Promise<{ lat: number; lon: number; name: string } | null> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    city.trim()
  )}&count=1&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const json = await res.json();
  const first = json?.results?.[0];
  if (!first) return null;
  return {
    lat: Math.round(first.latitude * 10) / 10, // rounded ~10 km for privacy like WoollyDesk
    lon: Math.round(first.longitude * 10) / 10,
    name: first.name,
  };
}

async function detectApproximateLocation(): Promise<{ lat: number; lon: number; name: string }> {
  try {
    const res = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      const data = await res.json();
      if (typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        return {
          lat: Math.round(data.latitude * 10) / 10,
          lon: Math.round(data.longitude * 10) / 10,
          name: data.city || 'Local',
        };
      }
    }
  } catch {
    // Fallback to browser geolocation or Kyiv/Warsaw center if blocked
  }
  return { lat: 50.4, lon: 30.5, name: 'Local' };
}

export async function fetchRealWeather(cityQuery: string): Promise<LiveWeatherData | null> {
  try {
    let coords: { lat: number; lon: number; name: string } | null = null;
    if (cityQuery.trim().length > 0) {
      coords = await geocodeCity(cityQuery);
      if (!coords) return null;
    } else {
      coords = await detectApproximateLocation();
    }

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,weather_code&daily=sunrise,sunset&timezone=auto&forecast_days=1`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return loadCachedWeather();
    const json = await res.json();

    const temp = Math.round(json?.current?.temperature_2m ?? 18);
    const code = Number(json?.current?.weather_code ?? 0);
    const sunrise = parseIsoHour(json?.daily?.sunrise?.[0]) ?? 6.5;
    const sunset = parseIsoHour(json?.daily?.sunset?.[0]) ?? 19.5;

    const result: LiveWeatherData = {
      weather: mapWmoToWeather(code),
      temperatureC: temp,
      locationLabel: coords.name,
      sunriseHour: sunrise,
      sunsetHour: sunset,
      fetchedAt: Date.now(),
    };
    saveCachedWeather(result);
    return result;
  } catch {
    return loadCachedWeather();
  }
}
