// Test stub for `next/cache`: the real cacheLife/cacheTag require the Next.js
// runtime, so integration tests run the underlying functions without caching.
export function cacheLife() {}
export function cacheTag() {}
export function revalidateTag() {}
export function updateTag() {}
export function revalidatePath() {}
export function refresh() {}
export function unstable_cache<T>(fn: T): T {
  return fn;
}
export function unstable_noStore() {}
