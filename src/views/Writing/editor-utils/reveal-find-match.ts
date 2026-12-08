/** 按实际高亮的第一行定位，不依赖焦点，也不滚动正文以外的容器。 */
export function revealFindMatch(pane: HTMLElement, match: Element, dialog: HTMLElement | null) {
  const line = match.getClientRects()[0]
  if (!line) return
  const frame = pane.getBoundingClientRect()
  const popup = dialog?.getBoundingClientRect()
  const centered = pane.scrollTop + (line.top + line.bottom) / 2
  if (!popup || !dialog?.parentElement || line.right <= popup.left || line.left >= popup.right) {
    pane.scrollTop = centered - (frame.top + frame.bottom) / 2
    return
  }

  const gap = 8
  const bands = [
    { top: frame.top, bottom: Math.min(frame.bottom, popup.top - gap) },
    { top: Math.max(frame.top, popup.bottom + gap), bottom: frame.bottom },
  ].sort((a, b) => (b.bottom - b.top) - (a.bottom - a.top))
  const maxScroll = pane.scrollHeight - pane.clientHeight
  for (const { top, bottom } of bands) {
    const scroll = Math.max(0, Math.min(maxScroll, centered - (top + bottom) / 2))
    const delta = scroll - pane.scrollTop
    if (line.top - delta >= top && line.bottom - delta <= bottom) {
      pane.scrollTop = scroll
      return
    }
  }

  // 章首或章末可能已经滚到边界。此时若仍被遮住，只把浮窗挪开必要的距离。
  pane.scrollTop = centered - (frame.top + frame.bottom) / 2
  const visibleLine = match.getClientRects()[0]
  if (visibleLine.bottom <= popup.top || visibleLine.top >= popup.bottom) return
  const shifts = [
    { x: visibleLine.left - gap - popup.right, y: 0 },
    { x: visibleLine.right + gap - popup.left, y: 0 },
    { x: 0, y: visibleLine.top - gap - popup.bottom },
    { x: 0, y: visibleLine.bottom + gap - popup.top },
  ]
  const bounds = dialog.parentElement.getBoundingClientRect()
  const shift = shifts
    .filter(({ x, y }) => popup.left + x >= bounds.left && popup.right + x <= bounds.right
      && popup.top + y >= bounds.top && popup.bottom + y <= bounds.bottom)
    .sort((a, b) => Math.abs(a.x) + Math.abs(a.y) - Math.abs(b.x) - Math.abs(b.y))[0]
  // offsetLeft/Top 不含拖动的 transform，保留用户的拖动偏移。
  if (shift) return { x: dialog.offsetLeft + shift.x, y: dialog.offsetTop + shift.y }
}
