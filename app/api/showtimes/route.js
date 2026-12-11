import { NextResponse } from "next/server";

export const runtime = "nodejs";
const API_ROOT = "https://api.api-cinema.com/v1";

// Correspondances provisoires par nom et ville : à confirmer avec les réponses du compte API.
const TARGETS = [
  { label: "Majestic Meaux", query: "Majestic", city: "Meaux", test: c => /majestic/i.test(c.name || "") },
  { label: "My Ciné Claye-Souilly", query: "My Ciné", city: "Claye-Souilly", test: c => /my.?cin[eé]/i.test(c.name || "") },
  { label: "CGR Torcy", query: "CGR", city: "Torcy", test: c => /cgr/i.test(c.name || "") },
  { label: "Pathé Disney Village", query: "Disney", city: "Chessy", test: c => /disney|path[eé]|gaumont/i.test(c.name || "") }
];

async function apiGet(path, key, revalidateSeconds) {
  const response = await fetch(`${API_ROOT}${path}`, {
    headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
    next: { revalidate: revalidateSeconds }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.error?.message || payload?.message || `API Cinéma : erreur ${response.status}`;
    throw new Error(message);
  }
  return payload;
}
function list(payload) {
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return Array.isArray(payload) ? payload : [];
}

async function getCinema(target, key) {
  const params = new URLSearchParams({ q: target.query, city: target.city, country: "FR", limit: "50" });
  const payload = await apiGet(`/cinemas?${params}`, key, 86400);
  const cinemas = list(payload);
  return cinemas.find(target.test) || cinemas.find(c => (c.city || "").toLowerCase() === target.city.toLowerCase()) || null;
}

export async function GET(request) {
  const key = process.env.API_CINEMA_KEY;
  if (!key) return NextResponse.json({ error: "La clé API Cinéma n'est pas encore configurée dans Vercel." }, { status: 503 });
  const date = new URL(request.url).searchParams.get("date");
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Date invalide. Format attendu : AAAA-MM-JJ." }, { status: 400 });
  }
  try {
    const found = await Promise.all(TARGETS.map(async target => {
      const cinema = await getCinema(target, key);
      if (!cinema?.id && !cinema?.slug) return { target, cinema: null, sessions: [] };
      const id = encodeURIComponent(cinema.id || cinema.slug);
      const params = new URLSearchParams({ date, limit: "50", include: "movie,cinema" });
      const payload = await apiGet(`/cinemas/${id}/showtimes?${params}`, key, 14400);
      return { target, cinema, sessions: list(payload).map(s => ({ ...s, _requestedCinema: target.label })) };
    }));
    const showtimes = found.flatMap(x => x.sessions).sort((a,b) => (a.startsAt || "").localeCompare(b.startsAt || ""));
    return NextResponse.json({
      showtimes,
      missingCinemas: found.filter(x => !x.cinema).map(x => x.target.label),
      date,
      fetchedAt: new Date().toISOString()
    });
  } catch (error) {
    return NextResponse.json({ error: error.message || "Impossible de contacter API Cinéma." }, { status: 502 });
  }
}
