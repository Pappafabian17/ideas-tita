export function pageSwipeDirection(start, end, width) {
  const horizontal = end.x - start.x
  const vertical = end.y - start.y
  const threshold = Math.max(42, Math.min(width * .16, 72))
  if (Math.abs(horizontal) < threshold || Math.abs(horizontal) < Math.abs(vertical) * 1.25) return 0
  return horizontal < 0 ? 1 : -1
}
