"use client";

import {
  useEffect, useMemo, useState } from "react";
import {
  Search, Play, Plus, Check, Menu, X, Home, Compass, Bookmark, UserRound, Settings, Bell, ChevronRight, Sparkles, ShieldCheck, ArrowLeft, Clapperboard
} from "lucide-react";
import MediaCard from "@/components/MediaCard";
import { catalog, categories, searchCatalog } from "@/lib/catalog";
import type { MediaCategory, MediaItem, Playlist, WatchProgress } from "@/types/media";

type ActiveView = "home" | "browse" | "my-list" | "account" | "admin";

const STORAGE_PROGRESS = "streamsphere.watch-progress.v1";
const STORAGE_PLAYLISTS = "streamsphere.playlists.v1";

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function HomePage() {
  const [view, setView] = useState<ActiveView>("home");
  const [category, setCategory] = useState<MediaCategory>("All");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [playerItem, setPlayerItem] = useState<MediaItem | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [progress, setProgress] = useState<WatchProgress[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [notice, setNotice] = useState("");
  const [adminTitle, setAdminTitle] = useState("");
  const [adminGenre, setAdminGenre] = useState("Drama");
  const [adminMessage, setAdminMessage] = useState("");

  useEffect(() => {
    // Hydrate browser-persisted state after mount; localStorage is unavailable during server rendering.

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProgress(readStorage(STORAGE_PROGRESS, []));
    setPlaylists(readStorage(STORAGE_PLAYLISTS, [
      {
        id: "watch-later",
        name: "My Watchlist",
        mediaIds: ["ss-002", "ss-005"],
        createdAt: new Date().toISOString()
      }
    ]));
  }, []);

  useEffect(() => {
    if (progress.length) {
      window.localStorage.setItem(STORAGE_PROGRESS, JSON.stringify(progress));
    }
  }, [progress]);

  useEffect(() => {
    if (playlists.length) {
      window.localStorage.setItem(STORAGE_PLAYLISTS, JSON.stringify(playlists));
    }
  }, [playlists]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filteredCatalog = useMemo(
    () => searchCatalog(catalog, query, category),
    [query, category]
  );

  const featured = catalog.find((item) => item.featured) ?? catalog[0];
  const watchlist = playlists.flatMap((playlist) =>
    playlist.mediaIds
      .map((id) => catalog.find((item) => item.id === id))
      .filter((item): item is MediaItem => Boolean(item))
  );

  const continueWatching = catalog.filter((item) => {
    const saved = progress.find((entry) => entry.mediaId === item.id);
    return Boolean(saved && saved.positionSeconds > 0);
  });

  function navigate(nextView: ActiveView) {
    setView(nextView);
    setMobileMenuOpen(false);
    setQuery("");
    setCategory("All");
    setSelected(null);
  }

  function togglePlaylist(item: MediaItem) {
    setPlaylists((current) => {
      const primary = current[0] ?? {
        id: "watch-later",
        name: "My Watchlist",
        mediaIds: [],
        createdAt: new Date().toISOString()
      };
      const exists = primary.mediaIds.includes(item.id);
      const updated = {
        ...primary,
        mediaIds: exists
          ? primary.mediaIds.filter((id) => id !== item.id)
          : [...primary.mediaIds, item.id]
      };
      const remaining = current.filter((playlist) => playlist.id !== primary.id);
      return [updated, ...remaining];
    });
    setNotice("Watchlist updated");
  }

  function isSaved(item: MediaItem) {
    return playlists.some((playlist) => playlist.mediaIds.includes(item.id));
  }

  function saveProgress(item: MediaItem, position: number, duration: number) {
    setProgress((current) => {
      const updated: WatchProgress = {
        mediaId: item.id,
        positionSeconds: Math.max(0, position),
        durationSeconds: Math.max(0, duration),
        updatedAt: new Date().toISOString()
      };
      return [...current.filter((entry) => entry.mediaId !== item.id), updated];
    });
  }

  function handleAdminSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (adminTitle.trim().length < 3) {
      setAdminMessage("Title must contain at least 3 characters.");
      return;
    }
    setAdminMessage(
      "Demo submission recorded locally. Publishing and media ingestion require the backend service."
    );
    setAdminTitle("");
  }

  const navItems = [
    { id: "home" as const, label: "Home", icon: Home },
    { id: "browse" as const, label: "Discover", icon: Compass },
    { id: "my-list" as const, label: "My List", icon: Bookmark },
    { id: "account" as const, label: "Account", icon: UserRound },
    { id: "admin" as const, label: "Studio", icon: Settings }
  ];

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark"><Play size={18} fill="currentColor" /></span>
          <span>stream<span className="brand-accent">sphere</span></span>
          <button className="mobile-close icon-button" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <div className="profile-mini">
          <div className="avatar">S</div>
          <div>
            <strong>Sample Viewer</strong>
            <span>Demo account</span>
          </div>
          <span className="online-dot" />
        </div>

        <p className="nav-heading">MENU</p>
        <nav className="side-nav" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-link ${view === item.id ? "active" : ""}`}
                onClick={() => navigate(item.id)}
              >
                <Icon size={19} strokeWidth={1.8} />
                <span>{item.label}</span>
                {item.id === "my-list" && watchlist.length > 0 && (
                  <span className="nav-count">{watchlist.length}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-plan">
          <div className="plan-icon"><Sparkles size={18} /></div>
          <strong>Explore Premium</strong>
          <p>Enjoy an uninterrupted entertainment experience.</p>
          <button onClick={() => navigate("account")}>View plans <ChevronRight size={14} /></button>
        </div>

        <div className="sidebar-footer">
          <ShieldCheck size={15} />
          <span>Demo environment Â· Synthetic catalog</span>
        </div>
      </aside>

      {mobileMenuOpen && <button className="mobile-backdrop" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation" />}

      <section className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu icon-button" onClick={() => setMobileMenuOpen(true)} aria-label="Open menu">
              <Menu size={21} />
            </button>
            <div className="breadcrumb">StreamSphere <span>/</span> {navItems.find((item) => item.id === view)?.label}</div>
          </div>
          <div className="topbar-actions">
            <label className="search-box">
              <Search size={17} />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  if (view === "home") setView("browse");
                }}
                placeholder="Search movies, shows..."
                aria-label="Search content"
              />
              {query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={15} /></button>}
            </label>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => setNotice("You are all caught up.")}>
              <Bell size={19} /><span />
            </button>
            <button className="top-avatar" onClick={() => navigate("account")} aria-label="Open account">S</button>
          </div>
        </header>

        <div className="content-area">
          {view === "home" && (
            <>
              <section className="hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(9,12,23,.98) 0%, rgba(9,12,23,.77) 44%, rgba(9,12,23,.12) 100%), linear-gradient(0deg, #0b0e18 0%, transparent 45%), url("${featured.backdrop}")` }}>
                <div className="hero-content">
                  <div className="eyebrow"><span className="eyebrow-dot" /> STREAMSPHERE ORIGINAL</div>
                  <h1>{featured.title}</h1>
                  <div className="hero-meta">
                    <span className="rating">â˜… {featured.rating}</span>
                    <span>{featured.year}</span>
                    <span>{featured.duration}</span>
                    <span className="maturity">{featured.maturity}</span>
                  </div>
                  <p>{featured.description}</p>
                  <div className="hero-actions">
                    <button className="primary-button" onClick={() => setPlayerItem(featured)}>
                      <Play size={17} fill="currentColor" /> Play now
                    </button>
                    <button className="secondary-button" onClick={() => setSelected(featured)}>
                      More info <ChevronRight size={16} />
                    </button>
                  </div>
                  <div className="hero-caption"><span /> FEATURED TITLE</div>
                </div>
              </section>

              {continueWatching.length > 0 && (
                <section className="catalog-section">
                  <div className="section-heading">
                    <div><span className="section-kicker">PICK UP WHERE YOU LEFT OFF</span><h2>Continue Watching</h2></div>
                  </div>
                  <div className="media-grid">
                    {continueWatching.map((item) => (
                      <MediaCard key={item.id} item={{ ...item, progress: Math.round((progress.find((entry) => entry.mediaId === item.id)?.positionSeconds ?? 0) / Math.max(1, progress.find((entry) => entry.mediaId === item.id)?.durationSeconds ?? 1) * 100) }} onPlay={setPlayerItem} onDetails={setSelected} isInPlaylist={isSaved(item)} onPlaylistToggle={togglePlaylist} />
                    ))}
                  </div>
                </section>
              )}

              <section className="catalog-section">
                <div className="section-heading">
                  <div><span className="section-kicker">HANDPICKED FOR YOU</span><h2>Trending this week</h2></div>
                  <button className="text-link" onClick={() => { navigate("browse"); setCategory("Trending"); }}>View all <ChevronRight size={16} /></button>
                </div>
                <div className="media-grid">
                  {catalog.filter((item) => item.trending).map((item) => (
                    <MediaCard key={item.id} item={item} onPlay={setPlayerItem} onDetails={setSelected} isInPlaylist={isSaved(item)} onPlaylistToggle={togglePlaylist} />
                  ))}
                </div>
              </section>

              <section className="catalog-section">
                <div className="section-heading">
                  <div><span className="section-kicker">EXPLORE THE COLLECTION</span><h2>Popular on StreamSphere</h2></div>
                  <button className="text-link" onClick={() => navigate("browse")}>Explore catalog <ChevronRight size={16} /></button>
                </div>
                <div className="media-grid">
                  {catalog.slice(0, 5).map((item) => (
                    <MediaCard key={item.id} item={item} onPlay={setPlayerItem} onDetails={setSelected} isInPlaylist={isSaved(item)} onPlaylistToggle={togglePlaylist} />
                  ))}
                </div>
              </section>
            </>
          )}

          {view === "browse" && (
            <section className="page-section">
              <div className="page-title-block">
                <span className="section-kicker">YOUR NEXT FAVOURITE STARTS HERE</span>
                <h1>Discover content</h1>
                <p>Explore movies, series and documentaries from the StreamSphere collection.</p>
              </div>
              <div className="category-row" role="group" aria-label="Filter by category">
                {categories.map((item) => (
                  <button key={item} className={`category-chip ${category === item ? "selected" : ""}`} onClick={() => setCategory(item)}>
                    {item}
                  </button>
                ))}
              </div>
              <div className="results-summary">
                <span>{query ? `Search results for "${query}"` : category === "All" ? "All titles" : category}</span>
                <span>{filteredCatalog.length} titles</span>
              </div>
              {filteredCatalog.length > 0 ? (
                <div className="media-grid">
                  {filteredCatalog.map((item) => (
                    <MediaCard key={item.id} item={item} onPlay={setPlayerItem} onDetails={setSelected} isInPlaylist={isSaved(item)} onPlaylistToggle={togglePlaylist} />
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <Search size={34} />
                  <h3>No titles found</h3>
                  <p>Try a different search term or category.</p>
                  <button className="secondary-button" onClick={() => { setQuery(""); setCategory("All"); }}>Clear filters</button>
                </div>
              )}
            </section>
          )}

          {view === "my-list" && (
            <section className="page-section">
              <div className="page-title-block">
                <span className="section-kicker">YOUR PERSONAL COLLECTION</span>
                <h1>My Watchlist</h1>
                <p>Keep the titles you want to watch in one place.</p>
              </div>
              {watchlist.length > 0 ? (
                <div className="media-grid">
                  {watchlist.map((item) => (
                    <MediaCard key={item.id} item={item} onPlay={setPlayerItem} onDetails={setSelected} isInPlaylist onPlaylistToggle={togglePlaylist} />
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <Bookmark size={34} />
                  <h3>Your watchlist is empty</h3>
                  <p>Save a movie or show and it will appear here.</p>
                  <button className="primary-button" onClick={() => navigate("browse")}>Discover titles</button>
                </div>
              )}
            </section>
          )}

          {view === "account" && (
            <section className="page-section">
              <div className="page-title-block">
                <span className="section-kicker">PROFILE AND MEMBERSHIP</span>
                <h1>Your account</h1>
                <p>Manage your demo profile and review subscription interface concepts.</p>
              </div>
              <div className="account-grid">
                <div className="account-card profile-card">
                  <div className="large-avatar">S</div>
                  <div><h2>Sample Viewer</h2><p>viewer@streamsphere.demo</p><span className="status-pill">Demo profile</span></div>
                  <div className="account-divider" />
                  <div className="account-row"><span>Account role</span><strong>Viewer</strong></div>
                  <div className="account-row"><span>Watchlist titles</span><strong>{watchlist.length}</strong></div>
                  <div className="account-row"><span>Saved progress</span><strong>{progress.length} titles</strong></div>
                </div>
                <div className="account-card subscription-card">
                  <div className="subscription-top"><Sparkles size={22} /><span className="status-pill demo-pill">DEMO ONLY</span></div>
                  <span className="section-kicker">MEMBERSHIP PREVIEW</span>
                  <h2>StreamSphere Plus</h2>
                  <p className="subscription-price">â‚¹299 <span>/ month (sample price)</span></p>
                  <ul>
                    <li><Check size={16} /> High-quality playback interface</li>
                    <li><Check size={16} /> Personal watchlist</li>
                    <li><Check size={16} /> Watch progress on this browser</li>
                  </ul>
                  <button className="primary-button full-button" onClick={() => setNotice("Subscription checkout is not connected in this frontend assessment.")}>Explore plan</button>
                  <p className="fine-print">No payment is collected. Subscription and entitlement enforcement will be implemented by the backend assessments.</p>
                </div>
              </div>
            </section>
          )}

          {view === "admin" && (
            <section className="page-section">
              <div className="page-title-block">
                <span className="section-kicker">CONTENT OPERATIONS</span>
                <h1>Content Studio</h1>
                <p>Frontend preview of the media administration workflow.</p>
              </div>
              <div className="admin-layout">
                <div className="account-card admin-form-card">
                  <div className="admin-heading"><Clapperboard size={21} /><div><h2>Add a catalog draft</h2><p>Submit a local demo draft for the future content API.</p></div></div>
                  <form onSubmit={handleAdminSubmit} className="admin-form">
                    <label>Content title<input value={adminTitle} onChange={(event) => setAdminTitle(event.target.value)} placeholder="Enter a title" minLength={3} maxLength={100} required /></label>
                    <label>Genre<select value={adminGenre} onChange={(event) => setAdminGenre(event.target.value)}><option>Drama</option><option>Adventure</option><option>Science Fiction</option><option>Documentary</option><option>Animation</option><option>Thriller</option></select></label>
                    <button className="primary-button" type="submit"><Plus size={16} /> Save draft</button>
                    {adminMessage && <p className="form-message" role="status">{adminMessage}</p>}
                  </form>
                </div>
                <div className="account-card admin-info-card">
                  <span className="section-kicker">MEDIA PIPELINE</span>
                  <h2>Publishing workflow</h2>
                  <div className="pipeline-step"><span>01</span><div><strong>Metadata entry</strong><p>Title, description, genre and artwork.</p></div></div>
                  <div className="pipeline-step"><span>02</span><div><strong>Asset upload</strong><p>Secure media upload and validation.</p></div></div>
                  <div className="pipeline-step"><span>03</span><div><strong>Processing</strong><p>Transcoding and thumbnail generation.</p></div></div>
                  <div className="pipeline-step"><span>04</span><div><strong>Publish</strong><p>Review and catalog availability.</p></div></div>
                  <p className="fine-print">This screen is a frontend workflow preview. It does not upload or publish media.</p>
                </div>
              </div>
            </section>
          )}

          <footer className="app-footer">
            <span>Â© 2026 StreamSphere Â· Educational project</span>
            <span>Demo media Â· No real subscriptions or payments</span>
          </footer>
        </div>
      </section>

      {selected && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
          <section className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title">
            <button className="modal-close icon-button" onClick={() => setSelected(null)} aria-label="Close details"><X size={21} /></button>
            <div className="detail-backdrop" style={{ backgroundImage: `linear-gradient(0deg, #141827 0%, rgba(20,24,39,.1) 100%), url("${selected.backdrop}")` }} />
            <div className="detail-body">
              <span className="section-kicker">{selected.category} Â· {selected.genre}</span>
              <h2 id="detail-title">{selected.title}</h2>
              <div className="hero-meta"><span className="rating">â˜… {selected.rating}</span><span>{selected.year}</span><span>{selected.duration}</span><span className="maturity">{selected.maturity}</span></div>
              <p>{selected.description}</p>
              <div className="hero-actions">
                <button className="primary-button" onClick={() => { setPlayerItem(selected); setSelected(null); }}><Play size={16} fill="currentColor" /> Play title</button>
                <button className="secondary-button" onClick={() => togglePlaylist(selected)}>{isSaved(selected) ? <Check size={16} /> : <Plus size={16} />}{isSaved(selected) ? "In watchlist" : "Add to watchlist"}</button>
              </div>
            </div>
          </section>
        </div>
      )}

      {playerItem && (
        <div className="player-overlay">
          <div className="player-topbar">
            <button className="player-back" onClick={() => setPlayerItem(null)}><ArrowLeft size={19} /> Back to StreamSphere</button>
            <span>{playerItem.title}</span>
            <span className="player-demo-label">DEMO PLAYER</span>
          </div>
          <div className="player-stage">
            <video
              key={playerItem.id}
              controls
              autoPlay
              playsInline
              poster={playerItem.backdrop}
              onTimeUpdate={(event) => {
                const video = event.currentTarget;
                if (Number.isFinite(video.duration)) {
                  saveProgress(playerItem, video.currentTime, video.duration);
                }
              }}
              onError={() => setNotice("Demo video could not load. Check your internet connection or try again later.")}
            >
              <source src={playerItem.videoUrl} type="video/mp4" />
              Your browser does not support HTML video.
            </video>
          </div>
          <div className="player-details">
            <div><span className="section-kicker">NOW PLAYING</span><h2>{playerItem.title}</h2><p>{playerItem.description}</p></div>
            <div className="player-note"><ShieldCheck size={17} /><span>Sample media playback. Server-side playback authorization and signed tokens are part of Assessment 04 and 07.</span></div>
          </div>
        </div>
      )}

      {notice && <div className="toast-message" role="status">{notice}</div>}
    </main>
  );
}



