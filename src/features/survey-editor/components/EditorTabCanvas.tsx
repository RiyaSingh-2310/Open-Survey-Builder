import React from 'react';

import { cn } from '@/lib/utils';

interface EditorTabCanvasProps {
  children: React.ReactNode;
  width?: 'document' | 'wide' | 'full';
  className?: string;
  contentClassName?: string;
  onCanvasClick?: () => void;
}

export const EditorTabCanvas: React.FC<EditorTabCanvasProps> = ({
  children,
  width = 'document',
  className,
  contentClassName,
  onCanvasClick,
}) => {
  return (
    <div
      data-editor-scroll
      className={cn(
        'relative h-full min-h-0 w-full flex-1 overflow-x-hidden overflow-y-auto overscroll-contain bg-[#f6f5f3]',
        className,
      )}
      onClick={onCanvasClick}
    >
      <div
        className={cn(
          'box-border w-full px-4 py-6 pb-10 sm:px-8 sm:py-8 lg:px-10',
          width === 'full' && 'max-w-none',
          width === 'wide' && 'mx-auto max-w-6xl',
          width === 'document' && 'mx-auto max-w-3xl',
          contentClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
};
