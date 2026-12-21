import React from 'react';
import { cn } from '@/lib/utils';
import type { getProgressState } from '@/features/survey-response/lib/public-survey-theme';

type ProgressState = NonNullable<ReturnType<typeof getProgressState>>;

interface PublicSurveyProgressBarProps {
  progressState: ProgressState;
  className?: string;
}

export const PublicSurveyProgressBar: React.FC<PublicSurveyProgressBarProps> = ({
  progressState,
  className,
}) => (
  <div
    aria-label="Form progress"
    data-progress-position={progressState.position}
    className={cn('w-full', className)}
  >
    <div
      className="mb-2 flex items-center justify-between gap-4 text-[11px] font-semibold uppercase tracking-[0.18em]"
      style={{ color: 'var(--survey-text)', opacity: 0.72 }}
    >
      <span>{progressState.summaryLabel}</span>
      <span>{progressState.valueLabel}</span>
    </div>
    <div
      role="progressbar"
      aria-label="Survey progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progressState.value}
      aria-valuetext={progressState.valueLabel}
      className="h-2 overflow-hidden rounded-full"
      style={{ background: 'var(--survey-border)' }}
    >
      <div
        className="h-full rounded-full transition-all"
        style={{
          width: `${progressState.value}%`,
          background: 'var(--survey-progress)',
        }}
      />
    </div>
  </div>
);
