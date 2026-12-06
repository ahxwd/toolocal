let cachedAdminPromise: Promise<boolean> | null = null

/**
 * Check whether the current client has admin access via `api/admin/ping`.
 * Result is cached in memory for the current page session so switching between
 * tools does not trigger repeated ping requests.
 */
export function checkIsAdmin(): Promise<boolean> {
  if (!cachedAdminPromise) {
    const base = window.location.pathname.replace(/\/admin\/?$/, '/')
    const pingUrl = `${base.endsWith('/') ? base : `${base}/`}api/admin/ping`
    cachedAdminPromise = fetch(pingUrl)
      .then((res) => res.ok)
      .catch(() => false)
  }
  return cachedAdminPromise
}
