"use client";

import Image from "next/image";
import { Play, Plus, Check } from "lucide-react";
import type { MediaItem } from "@/types/media";

type Props = {
  item: MediaItem;
  onPlay: (item: MediaItem) => void;
  onDetails: (item: MediaItem) => void;
  isInPlaylist?: boolean;
  onPlaylistToggle?: (item: MediaItem) => void;
};

export default function MediaCard({
  item,
  onPlay,
  onDetails,
  isInPlaylist = false,
  onPlaylistToggle
}: Props) {
  return (
    <article className="media-card group">
      <button
        className="poster-button"
        onClick={() => onDetails(item)}
        aria-label={`View details for ${item.title}`}
      >
        <div className="poster-image-wrap">
          <Image
            src={item.poster}
            alt={`${item.title} poster`}
            fill
            sizes="(max-width: 600px) 45vw, (max-width: 1000px) 30vw, 18vw"
            className="poster-image"
            unoptimized
          />
          <div className="poster-overlay">
            <span className="poster-play"><Play size={22} fill="currentColor" /></span>
          </div>
          {item.trending && <span className="card-badge">TRENDING</span>}
        </div>
      </button>

      {typeof item.progress === "number" && item.progress > 0 && (
        <div className="progress-track">
          <span style={{ width: `${Math.min(item.progress, 100)}%` }} />
        </div>
      )}

      <div className="card-info">
        <div className="card-title-row">
          <button className="card-title" onClick={() => onDetails(item)}>
            {item.title}
          </button>
          {onPlaylistToggle && (
            <button
              className={`icon-button small ${isInPlaylist ? "saved" : ""}`}
              onClick={() => onPlaylistToggle(item)}
              aria-label={isInPlaylist ? `Remove ${item.title} from playlist` : `Add ${item.title} to playlist`}
              title={isInPlaylist ? "Remove from playlist" : "Add to playlist"}
            >
              {isInPlaylist ? <Check size={15} /> : <Plus size={15} />}
            </button>
          )}
        </div>
        <p className="card-meta">{item.year} · {item.genre} · {item.rating} ★</p>
        <button className="card-watch-link" onClick={() => onPlay(item)}>
          <Play size={12} fill="currentColor" /> Watch now
        </button>
      </div>
    </article>
  );
}