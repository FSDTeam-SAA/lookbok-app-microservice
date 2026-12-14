export type PostType = "photo" | "video" | "text" | "quote";
export type MediaKind = "image" | "video" | "audio";

export interface Post {
  id: string;
  type: PostType;
  caption: string;
  quoteAuthor?: string;
  mediaUrl?: string;
  mediaType?: "image" | "video";
  mediaWidth?: number;
  mediaHeight?: number;
  category: string | null; // category id
  tags: string[];
  views: number;
  postedAt: string; // ISO
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  order: number;
  coverImageUrl?: string;
  icon: string;
  gradientFrom: string;
  gradientTo: string;
}

export interface Profile {
  name: string;
  bio: string;
  avatarUrl?: string;
  musicUrl?: string;
  musicEnabled: boolean;
}

export interface SiteData {
  profile: Profile;
  categories: Category[];
  totalVisits: number;
}

export interface PostPage {
  posts: Post[];
  nextCursor: string | null;
}

export interface PostFilter {
  category?: string; // slug
  tag?: string;
}
