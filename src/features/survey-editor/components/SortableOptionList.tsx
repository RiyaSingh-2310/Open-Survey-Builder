import React from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { QuestionOption } from '@/types/survey';
import { pointerFirstCollision } from '@/features/survey-editor/lib/dnd-collision';
import { reorderOptions } from '@/features/survey-editor/lib/option-order';

interface SortableOptionListProps {
  items: QuestionOption[];
  onReorder: (next: QuestionOption[]) => void;
  /** Names the handles for assistive tech, e.g. "option", "row", "column". */
  itemLabel: string;
  children: (item: QuestionOption, index: number, handle: React.ReactNode) => React.ReactNode;
  className?: string;
}

const SortableRow: React.FC<{
  item: QuestionOption;
  index: number;
  itemLabel: string;
  children: SortableOptionListProps['children'];
}> = ({ item, index, itemLabel, children }) => {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      onClick={(event) => event.stopPropagation()}
      className="flex h-8 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground/50 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
      title={`Drag to reorder ${itemLabel}`}
      aria-label={`Drag to reorder ${itemLabel} ${index + 1}`}
      data-testid="option-drag-handle"
    >
      <GripVertical className="h-4 w-4" />
    </button>
  );

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn('relative', isDragging && 'z-10 opacity-80 shadow-lg')}
      data-option-id={item.id}
    >
      {children(item, index, handle)}
    </div>
  );
};

/**
 * Vertical list whose rows can be reordered by dragging a six-dot handle (mouse, touch or keyboard:
 * focus the handle, press Space, use the arrow keys, press Space again). It reports the new order through
 * `onReorder`; the caller stores it, so the order is saved with the survey like any other edit.
 */
export const SortableOptionList: React.FC<SortableOptionListProps> = ({
  items,
  onReorder,
  itemLabel,
  children,
  className,
}) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }
    const next = reorderOptions(items, String(active.id), String(over.id));
    if (next !== items) {
      onReorder(next);
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerFirstCollision}
      modifiers={[restrictToVerticalAxis]}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
        <div className={cn('space-y-2', className)}>
          {items.map((item, index) => (
            <SortableRow key={item.id} item={item} index={index} itemLabel={itemLabel}>
              {children}
            </SortableRow>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
};
