/**
 * Whether the browser brought this page back, by a reload or by Back or Forward, rather than the
 * visitor opening its address. False where the browser does not say.
 */
export function cameBack(): boolean {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  return entry?.type === 'reload' || entry?.type === 'back_forward';
}
