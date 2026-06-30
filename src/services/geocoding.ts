export interface GeocodeResult {
  latitude: number;
  longitude: number;
  timezone: string;
  display_name: string;
}

const cache = new Map<string, GeocodeResult>();

export async function geocodePlace(query: string): Promise<GeocodeResult> {
  const key = query.toLowerCase().trim();
  if (cache.has(key)) return cache.get(key)!;

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("addressdetails", "1");

  const res = await fetch(url.toString(), {
    headers: { "User-Agent": "Astro Ananya/1.0 (astrology readings)" },
  });

  if (!res.ok) throw new Error(`Geocoding failed: ${res.statusText}`);

  const data = (await res.json()) as Array<{
    lat: string;
    lon: string;
    display_name: string;
  }>;

  if (!data.length) throw new Error(`Could not find location: ${query}`);

  const lat = parseFloat(data[0].lat);
  const lon = parseFloat(data[0].lon);
  const timezone = await getTimezone(lat, lon);

  const result: GeocodeResult = {
    latitude: lat,
    longitude: lon,
    timezone,
    display_name: data[0].display_name,
  };

  cache.set(key, result);
  return result;
}

async function getTimezone(lat: number, lon: number): Promise<string> {
  try {
    const url = `https://timeapi.io/api/timezone/coordinate?latitude=${lat}&longitude=${lon}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = (await res.json()) as { timeZone: string };
      return data.timeZone;
    }
  } catch {
    // fallback
  }

  // India-centric fallback
  if (lat >= 6 && lat <= 36 && lon >= 68 && lon <= 98) {
    return "Asia/Kolkata";
  }
  return "UTC";
}

export async function searchPlaces(
  query: string,
): Promise<Array<{ label: string; latitude: number; longitude: number; timezone: string }>> {
  if (query.length < 2) return [];

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "5");

  const res = await fetch(url.toString(), {
    headers: { "User-Agent": "Astro Ananya/1.0" },
  });

  if (!res.ok) return [];

  const data = (await res.json()) as Array<{
    lat: string;
    lon: string;
    display_name: string;
  }>;

  return Promise.all(
    data.map(async (item) => {
      const lat = parseFloat(item.lat);
      const lon = parseFloat(item.lon);
      const timezone = await getTimezone(lat, lon);
      return {
        label: item.display_name,
        latitude: lat,
        longitude: lon,
        timezone,
      };
    }),
  );
}
