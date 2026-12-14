import type { MediaCategory, MediaItem } from "@/types/media";

export const DEMO_VIDEO_URL =
  "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

export const catalog: MediaItem[] = [
  {
    id: "ss-001",
    title: "Beyond the Horizon",
    description: "A determined explorer sets out across a mysterious landscape and discovers that the greatest journey is the one within.",
    category: "Movies",
    genre: "Adventure",
    year: 2025,
    duration: "2h 08m",
    rating: "8.7",
    maturity: "U/A 13+",
    poster: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=800&q=85",
    backdrop: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=1800&q=90",
    featured: true,
    trending: true,
    progress: 0,
    videoUrl: DEMO_VIDEO_URL
  },
  {
    id: "ss-002",
    title: "The Last Signal",
    description: "A remote research team receives a transmission that changes everything they know about their mission.",
    category: "Movies",
    genre: "Science Fiction",
    year: 2024,
    duration: "1h 54m",
    rating: "8.4",
    maturity: "U/A 16+",
    poster: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=800&q=85",
    backdrop: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=1800&q=90",
    trending: true,
    videoUrl: DEMO_VIDEO_URL
  },
  {
    id: "ss-003",
    title: "Wild Earth",
    description: "An intimate look at the extraordinary wildlife and fragile ecosystems that make our planet unique.",
    category: "Documentary",
    genre: "Nature",
    year: 2025,
    duration: "52m",
    rating: "9.1",
    maturity: "U",
    poster: "https://images.unsplash.com/photo-1472396961693-142e6e269027?w=800&q=85",
    backdrop: "https://images.unsplash.com/photo-1472396961693-142e6e269027?w=1800&q=90",
    trending: true,
    videoUrl: DEMO_VIDEO_URL
  },
  {
    id: "ss-004",
    title: "City of Dreams",
    description: "Ambition, friendship and unexpected turns collide in a fast-moving modern city.",
    category: "Series",
    genre: "Drama",
    year: 2025,
    duration: "8 Episodes",
    rating: "8.2",
    maturity: "U/A 13+",
    poster: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=800&q=85",
    backdrop: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1800&q=90",
    progress: 42,
    videoUrl: DEMO_VIDEO_URL
  },
  {
    id: "ss-005",
    title: "Ocean Unknown",
    description: "Dive beneath the waves to explore the mysterious world hidden in the deepest oceans.",
    category: "Documentary",
    genre: "Science",
    year: 2024,
    duration: "1h 12m",
    rating: "8.9",
    maturity: "U",
    poster: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=800&q=85",
    backdrop: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=1800&q=90",
    videoUrl: DEMO_VIDEO_URL
  },
  {
    id: "ss-006",
    title: "Neon Nights",
    description: "A musician tries to find her voice while navigating the underground music scene.",
    category: "Movies",
    genre: "Music",
    year: 2023,
    duration: "1h 46m",
    rating: "7.9",
    maturity: "U/A 16+",
    poster: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=800&q=85",
    backdrop: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1800&q=90",
    videoUrl: DEMO_VIDEO_URL
  },
  {
    id: "ss-007",
    title: "Parallel Worlds",
    description: "Two strangers discover that their lives are connected across realities.",
    category: "Series",
    genre: "Fantasy",
    year: 2025,
    duration: "6 Episodes",
    rating: "8.5",
    maturity: "U/A 13+",
    poster: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=800&q=85",
    backdrop: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=1800&q=90",
    trending: true,
    videoUrl: DEMO_VIDEO_URL
  },
  {
    id: "ss-008",
    title: "Little Big Adventures",
    description: "A group of unlikely friends set off on a colourful journey full of surprises.",
    category: "Animation",
    genre: "Family",
    year: 2024,
    duration: "1h 31m",
    rating: "8.1",
    maturity: "U",
    poster: "https://images.unsplash.com/photo-1535223289827-42f1e9919769?w=800&q=85",
    backdrop: "https://images.unsplash.com/photo-1535223289827-42f1e9919769?w=1800&q=90",
    videoUrl: DEMO_VIDEO_URL
  },
  {
    id: "ss-009",
    title: "The Green Frontier",
    description: "Scientists and local communities work together to protect an endangered wilderness.",
    category: "Documentary",
    genre: "Environment",
    year: 2023,
    duration: "48m",
    rating: "8.6",
    maturity: "U",
    poster: "https://images.unsplash.com/photo-1448375240586-882707db888b?w=800&q=85",
    backdrop: "https://images.unsplash.com/photo-1448375240586-882707db888b?w=1800&q=90",
    videoUrl: DEMO_VIDEO_URL
  },
  {
    id: "ss-010",
    title: "Midnight Run",
    description: "A courier takes one unusual assignment that turns an ordinary night into a race against time.",
    category: "Movies",
    genre: "Thriller",
    year: 2025,
    duration: "1h 58m",
    rating: "8.0",
    maturity: "U/A 16+",
    poster: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=800&q=85",
    backdrop: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1800&q=85",
    videoUrl: DEMO_VIDEO_URL
  }
];

export const categories: MediaCategory[] = [
  "All",
  "Trending",
  "Movies",
  "Series",
  "Documentary",
  "Animation"
];

export function searchCatalog(
  items: MediaItem[],
  query: string,
  category: MediaCategory
): MediaItem[] {
  const normalizedQuery = query.trim().toLowerCase();

  return items.filter((item) => {
    const matchesCategory =
      category === "All" ||
      (category === "Trending" ? Boolean(item.trending) : item.category === category);

    const searchableText = [
      item.title,
      item.description,
      item.genre,
      item.category,
      String(item.year)
    ].join(" ").toLowerCase();

    return matchesCategory && (!normalizedQuery || searchableText.includes(normalizedQuery));
  });
}

export function getMediaById(id: string): MediaItem | undefined {
  return catalog.find((item) => item.id === id);
}