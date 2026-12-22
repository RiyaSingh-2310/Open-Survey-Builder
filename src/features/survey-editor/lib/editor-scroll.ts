/**
 * Scrolls the editor canvas (`[data-editor-scroll]`) and nothing else.
 * `Element.scrollIntoView` also scrolls every ancestor that can scroll - including the app shell - which pushed the
 * whole layout up and left white space at the bottom, so the editor computes the offset itself.
 */
export const scrollWithinEditor = (
  node: HTMLElement,
  options: { align?: 'start' | 'nearest'; behavior?: ScrollBehavior; margin?: number } = {},
) => {
  const { align = 'start', behavior = 'smooth', margin = 24 } = options;
  const scroller = node.closest<HTMLElement>('[data-editor-scroll]');
  if (!scroller) return;

  const nodeRect = node.getBoundingClientRect();
  const scrollerRect = scroller.getBoundingClientRect();
  const offsetTop = nodeRect.top - scrollerRect.top + scroller.scrollTop;

  if (align === 'start') {
    scroller.scrollTo({ top: Math.max(0, offsetTop - margin), behavior });
    return;
  }

  if (nodeRect.top < scrollerRect.top + margin) {
    scroller.scrollTo({ top: Math.max(0, offsetTop - margin), behavior });
  } else if (nodeRect.bottom > scrollerRect.bottom - margin) {
    scroller.scrollTo({ top: Math.max(0, offsetTop + nodeRect.height - scroller.clientHeight + margin), behavior });
  }
};
