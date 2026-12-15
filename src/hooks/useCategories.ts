export interface Category {
  id: string;
  name: string;
  slug: string;
  catalog?: string | null;
  created_at?: string;
}

export function invalidateCategoryCache(): void {}
