export type MediaCategory =
  | "All"
  | "Trending"
  | "Movies"
  | "Series"
  | "Documentary"
  | "Animation";

export type MediaItem = {
  id: string;
  title: string;
  description: string;
  category: Exclude<MediaCategory, "All" | "Trending">;
  genre: string;
  year: number;
  duration: string;
  rating: string;
  maturity: string;
  poster: string;
  backdrop: string;
  featured?: boolean;
  trending?: boolean;
  progress?: number;
  videoUrl: string;
};

export type WatchProgress = {
  mediaId: string;
  positionSeconds: number;
  durationSeconds: number;
  updatedAt: string;
};

export type Playlist = {
  id: string;
  name: string;
  mediaIds: string[];
  createdAt: string;
};