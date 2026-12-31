export interface TocItem {
  id: string
  text: string
  depth: 2 | 3 | 4
}

export interface SocialLink {
  name: string
  icon: string
  url: string
}

export interface HeroAvatarLayer {
  url: string
  depth: number
  overflow?: boolean
}

export interface SiteSettingsData {
  siteName: string
  heroTitle: string
  heroSlogan: string
  heroBio: string
  heroAvatar: string
  heroLayers: HeroAvatarLayer[]
  logoUrl: string
  startDate: string
  footerCopyright: string
  defaultLicense: string
  aboutContentMd: string
  aboutContentHtml: string
  aboutToc: TocItem[]
  commentRequireApproval: boolean
  socials: SocialLink[]
}

export interface CategorySummary {
  id: number
  name: string
  slug: string
  description: string | null
  sortOrder: number
  postCount?: number
}

export interface TagSummary {
  id: number
  name: string
  slug: string
  postCount?: number
}

export interface PostListItem {
  id: string
  slug: string
  title: string
  summary: string
  coverUrl: string | null
  license: string | null
  status: 'draft' | 'published' | 'archived'
  isPinned: boolean
  viewsCount: number
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  category: CategorySummary | null
  tags: TagSummary[]
}

export interface PostDetail extends PostListItem {
  contentMd: string
  contentHtml: string
  toc: TocItem[]
}

export interface CommentNode {
  id: string
  postId: string
  parentId: string | null
  rootId: string | null
  authorName: string
  authorUrl: string | null
  avatarHash: string
  isAdmin: boolean
  contentHtml: string
  status: 'approved' | 'pending' | 'spam'
  createdAt: string
  replies: CommentNode[]
}

export interface ProjectItem {
  id: number
  title: string
  description: string
  url: string
  coverUrl: string | null
  featured: boolean
  sortOrder: number
}

export interface FriendItem {
  id: number
  name: string
  description: string
  url: string
  avatarUrl: string | null
  status: 'active' | 'hidden'
  sortOrder: number
}

export interface MediaItem {
  id: string
  r2Key: string
  url: string
  filename: string
  mimeType: string
  size: number
  createdAt: string
}
