'use client';
import { useEffect, useMemo, useState } from "react";

const CINEMAS = ["Majestic Meaux", "My Ciné Claye-Souilly", "CGR Torcy", "Pathé Disney Village"];
function defaultDate() {
  const d = new Date(); d.setDate(d.getDate()+2);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
const titleOf = s => s.movie?.title || s.movie?.rawTitle || "Titre non renseigné";
const versionOf = v => ({VF:"VF", VO:"VO", VOST:"VOST", VFST:"VF sous-titrée", UNKNOWN:"Version non précisée"}[v] || "Version non précisée");

export default function Home() {
  const [date,setDate] = useState(defaultDate);
  const [cinema,setCinema] = useState("Tous les cinémas");
  const [search,setSearch] = useState("");
  const [mode,setMode] = useState("film");
  const [showtimes,setShowtimes] = useState([]);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const [updated,setUpdated] = useState("");
  const [missing,setMissing] = useState([]);
  useEffect(() => {
    let live = true;
    (async () => {
      setLoading(true); setError("");
      try {
        const response = await fetch(`/api/showtimes?date=${encodeURIComponent(date)}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Erreur de récupération du programme.");
        if (live) { setShowtimes(data.showtimes || []); setUpdated(data.fetchedAt || ""); setMissing(data.missingCinemas || []); }
      } catch (e) { if (live) setError(e.message); }
      finally { if (live) setLoading(false); }
    })();
    return () => { live = false; };
  },[date]);

  const filtered = useMemo(() => showtimes.filter(s => {
    const cinemaName = s.cinema?.name || s._requestedCinema || "";
    return (cinema === "Tous les cinémas" || cinemaName === cinema) &&
      titleOf(s).toLocaleLowerCase("fr").includes(search.toLocaleLowerCase("fr"));
  }),[showtimes,cinema,search]);

  const groups = useMemo(() => {
    const map = new Map();
    for (const s of filtered) {
      const key = mode === "film" ? titleOf(s) : (s.cinema?.name || s._requestedCinema || "Cinéma non identifié");
      if (!map.has(key)) map.set(key,[]);
      map.get(key).push(s);
    }
    return [...map.entries()].sort((a,b)=>a[0].localeCompare(b[0],"fr"));
  },[filtered,mode]);

  return <main>
    <header className="hero">
      <div className="eyebrow">VOTRE PROGRAMME CINÉMA</div>
      <h1>🎬 Cinémas du coin</h1>
      <p>Les séances de vos quatre cinémas, réunies au même endroit.</p>
      <div className="filters">
        <label>Date des séances<input type="date" value={date} onChange={e=>setDate(e.target.value)} /></label>
        <label>Cinéma<select value={cinema} onChange={e=>setCinema(e.target.value)}>
          <option>Tous les cinémas</option>{CINEMAS.map(n=><option key={n}>{n}</option>)}
        </select></label>
        <label className="search">Rechercher un film<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Ex. : comédie, Dune…" /></label>
      </div>
      <div className="switch">
        <button className={mode==="film"?"selected":""} onClick={()=>setMode("film")}>Par film</button>
        <button className={mode==="cinema"?"selected":""} onClick={()=>setMode("cinema")}>Par cinéma</button>
      </div>
    </header>
    <section className="content">
      {loading && <p className="notice">Chargement des séances…</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && missing.length>0 && <p className="warning">Cinémas à vérifier dans le catalogue : {missing.join(", ")}.</p>}
      {!loading && !error && groups.length===0 && <p className="notice">Aucune séance trouvée pour cette date ou ce filtre. Cela peut aussi signifier qu'un cinéma n'est pas encore correctement identifié dans le catalogue.</p>}
      {groups.map(([heading,items])=><article className="group" key={heading}>
        <h2>{heading}</h2>
        <div className="sessions">{items.sort((a,b)=>(a.startsAt||"").localeCompare(b.startsAt||"")).map((s,i)=>{
          const m=s.movie||{};
          const cinemaName=s.cinema?.name || s._requestedCinema || "Cinéma";
          const time=s.startsAt?.slice(11,16) || "Horaire indisponible";
          const booking=s.bookingLink || s.bookingUrl;
          return <div className="session" key={s.id || `${heading}-${i}`}>
            {m.posterUrl ? <img className="poster" src={m.posterUrl} alt={`Affiche de ${titleOf(s)}`} loading="lazy" /> : null}
            <div className="time">{time}</div>
            <div className="cinemaName">{cinemaName}</div>
            <div className="meta">{versionOf(s.version)}{s.format && s.format!=="UNKNOWN" ? ` · ${s.format}` : ""}</div>
            {m.durationMin ? <div className="meta">{m.durationMin} min</div> : null}
            {m.genres?.length ? <div className="meta">{m.genres.join(" · ")}</div> : null}
            {booking ? <a className="booking" href={booking} target="_blank" rel="noreferrer">Réserver ↗</a> : null}
          </div>;
        })}</div>
      </article>)}
      {updated && <p className="updated">Données récupérées le {new Date(updated).toLocaleString("fr-FR")}. Les horaires sont ceux publiés dans le catalogue API Cinéma.</p>}
      <p className="footer">Cinémas du coin · Les horaires peuvent évoluer : vérifiez les informations sur la billetterie avant de vous déplacer.</p>
    </section>
  </main>;
}
