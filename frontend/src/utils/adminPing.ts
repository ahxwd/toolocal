let cachedAdminPromise: Promise<boolean> | null = null

/**
 * Check whether the current client has admin access via `api/admin/ping`.
 * Result is cached in memory for the current page session so switching between
 * tools does not trigger repeated ping requests.
 */
export function checkIsAdmin(): Promise<boolean> {
  if (!cachedAdminPromise) {
    cachedAdminPromise = fetch('api/admin/ping')
      .then((res) => res.ok)
      .catch(() => false)
  }
  return cachedAdminPromise
}
