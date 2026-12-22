import { useEffect, useRef } from 'react';

/**
 * Menus rendered by Radix inside another popover (select lists, dropdown menus, nested popovers) live in their own
 * portal, outside the DOM subtree of the popover that owns them. A press there is "inside" for the user.
 */
const NESTED_LAYER_SELECTOR = '[data-radix-popper-content-wrapper], [data-radix-select-viewport], [role="listbox"], [role="menu"], [role="dialog"]';

interface OutsidePressOptions {
  open: boolean;
  onDismiss: () => void;
  /** Elements that count as inside (the popover content and its trigger). */
  insideRefs: Array<React.RefObject<HTMLElement | null>>;
}

/**
 * Closes a popover when the pointer is pressed anywhere outside it.
 *
 * Radix Popover defers its own outside-press handling to the `click` that follows, and treats a click that some
 * ancestor stops (`onClick={(e) => e.stopPropagation()}`, which the editor canvas does everywhere) as "already
 * handled", so the popover stayed open. Listening to the press itself, in the capture phase, does not depend on
 * what the rest of the page does with the click.
 */
export function useOutsidePressDismiss({ open, onDismiss, insideRefs }: OutsidePressOptions) {
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;
  const refsRef = useRef(insideRefs);
  refsRef.current = insideRefs;

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handlePress = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (refsRef.current.some((ref) => ref.current?.contains(target))) return;
      if (target instanceof Element && target.closest(NESTED_LAYER_SELECTOR)) return;
      dismissRef.current();
    };

    document.addEventListener('pointerdown', handlePress, true);
    return () => document.removeEventListener('pointerdown', handlePress, true);
  }, [open]);
}
