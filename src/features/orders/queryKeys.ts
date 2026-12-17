export const orderKeys = {
  all: ['orders'] as const,
  detail: (id: number) => ['orders', id] as const,
}
