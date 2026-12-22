/**
 * A <label for="..."> forwards a click on its text to the control it names. For a plain input or checkbox that is
 * what people expect, but for a dropdown trigger (Radix Select, font picker, any `aria-haspopup` button) it makes
 * the list pop open when someone merely clicks the caption next to it. Dropdowns should only open when the
 * control itself is used, so a click on the surrounding label focuses the control and does nothing else.
 */
const POPUP_CONTROL_SELECTOR = '[aria-haspopup]:not([aria-haspopup="false"]), [role="combobox"]';

export const isPopupControl = (element: Element | null | undefined): boolean => (
  Boolean(element && element.matches(POPUP_CONTROL_SELECTOR))
);

/** Returns true when the click landed on a label whose control is a dropdown trigger (and was not on the control). */
export const shouldSuppressLabelActivation = (event: Pick<MouseEvent, 'target'>): boolean => {
  const target = event.target;
  if (!(target instanceof Element)) return false;
  const label = target.closest('label');
  const control = label && 'control' in label ? (label as HTMLLabelElement).control : null;
  if (!control || !isPopupControl(control)) return false;
  return !control.contains(target);
};

export const installPopupLabelGuard = (doc: Document = document): (() => void) => {
  const handler = (event: MouseEvent) => {
    if (!shouldSuppressLabelActivation(event)) return;
    event.preventDefault();
    const label = (event.target as Element).closest('label') as HTMLLabelElement | null;
    label?.control?.focus({ preventScroll: true });
  };
  doc.addEventListener('click', handler, true);
  return () => doc.removeEventListener('click', handler, true);
};
