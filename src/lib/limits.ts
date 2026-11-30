// Gönderi uzunluk sınırları. Yöneticiler pratikte sınırsız yazabilir.
export const POST_LIMIT = 300;
export const ADMIN_POST_LIMIT = 20000;
export const postLimitFor = (user: { isAdmin?: boolean } | null | undefined) =>
  user?.isAdmin ? ADMIN_POST_LIMIT : POST_LIMIT;
