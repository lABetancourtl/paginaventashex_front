export const contentKeys = {
  all: ['content'] as const,
  settings: ['content', 'settings'] as const,
  links: ['content', 'links'] as const,
  page: (slug: string) => ['content', 'page', slug] as const,
  admin: ['content', 'admin', 'pages'] as const,
}
