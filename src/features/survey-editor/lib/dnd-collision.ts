import { closestCenter, pointerWithin, type CollisionDetection } from '@dnd-kit/core';

/**
 * Collision detection for sortable lists whose rows differ a lot in height (question cards).
 *
 * `closestCenter` compares the centre of the *dragged card* with the centres of the others. A tall card (matrix,
 * long option list) grabbed by its handle at the top has its centre hundreds of pixels below the pointer, so it
 * kept being "closest" to itself and could not be dropped above or below its neighbours. Using the pointer
 * position first fixes that; `closestCenter` stays as the fallback for keyboard dragging (no pointer) and for
 * the gaps between rows.
 */
export const pointerFirstCollision: CollisionDetection = (args) => {
  const hits = args.pointerCoordinates ? pointerWithin(args) : [];
  return hits.length > 0 ? hits : closestCenter(args);
};
