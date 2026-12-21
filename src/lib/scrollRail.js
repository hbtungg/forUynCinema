/**
 * Item-aware horizontal rail pagination:
 * - Scrolling right brings the first partially cut-off (or next off-screen) card
 *   flush to the left edge so no card is ever skipped.
 * - Scrolling left brings the previous partially cut-off card flush to the right
 *   edge and snaps cleanly to a full card on the left.
 */
export function scrollRailByPage(container, direction) {
  if (!container || !direction) return;

  const directItems = Array.from(container.children);
  const items =
    directItems.length === 1 && directItems[0].children.length > 0
      ? Array.from(directItems[0].children)
      : directItems;

  if (items.length === 0) {
    container.scrollBy({ left: direction * container.clientWidth * 0.85, behavior: 'smooth' });
    return;
  }

  const containerRect = container.getBoundingClientRect();
  const padLeft = parseFloat(window.getComputedStyle(container).paddingLeft) || 0;
  const scrollLeft = container.scrollLeft;
  const clientWidth = container.clientWidth;
  const maxScroll = Math.max(0, container.scrollWidth - clientWidth);
  const tolerance = 4;

  const metrics = items.map((el) => {
    const rect = el.getBoundingClientRect();
    return {
      left: rect.left - containerRect.left + scrollLeft,
      right: rect.right - containerRect.left + scrollLeft,
    };
  });

  let targetLeft = scrollLeft;

  if (direction > 0) {
    const visibleRight = scrollLeft + clientWidth - tolerance;
    const firstClippedIdx = metrics.findIndex((m) => m.right > visibleRight);

    if (firstClippedIdx === -1) {
      targetLeft = maxScroll;
    } else {
      let candidate = Math.max(0, metrics[firstClippedIdx].left - padLeft);
      if (candidate <= scrollLeft + tolerance && firstClippedIdx + 1 < metrics.length) {
        candidate = Math.max(0, metrics[firstClippedIdx + 1].left - padLeft);
      }
      targetLeft = Math.min(maxScroll, candidate);
    }
  } else {
    const visibleLeft = scrollLeft + padLeft + tolerance;
    let lastClippedIdx = -1;
    for (let i = metrics.length - 1; i >= 0; i -= 1) {
      if (metrics[i].left < visibleLeft) {
        lastClippedIdx = i;
        break;
      }
    }

    if (lastClippedIdx <= 0) {
      targetLeft = 0;
    } else {
      const desiredLeft = metrics[lastClippedIdx].right - clientWidth + padLeft;
      if (desiredLeft <= tolerance) {
        targetLeft = 0;
      } else {
        const snapItem = metrics.find((m) => m.left >= desiredLeft - tolerance);
        let candidate = snapItem ? Math.max(0, snapItem.left - padLeft) : Math.max(0, desiredLeft);
        if (candidate >= scrollLeft - tolerance) {
          candidate = Math.max(0, metrics[lastClippedIdx].left - padLeft);
        }
        targetLeft = candidate;
      }
    }
  }

  container.scrollTo({ left: targetLeft, behavior: 'smooth' });
}
