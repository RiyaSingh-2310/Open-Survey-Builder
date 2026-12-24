import React, { useEffect, useRef } from 'react';
import { CheckCircle2, CircleSlash, Lock, ShieldAlert, UsersRound, type LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { getSafeHttpUrl } from '@/lib/safe-url';
import {
  getResultCopy,
  isRtlResultLocale,
  resultFontFamily,
  type ResultLocale,
  type ResultOutcome,
} from '@/features/survey-response/lib/result-copy';

interface OutcomeStyle {
  icon: LucideIcon;
  /** Soft tint used behind the icon and as the card accent. */
  tint: string;
  ink: string;
}

const OUTCOME_STYLES: Record<ResultOutcome, OutcomeStyle> = {
  completed: { icon: CheckCircle2, tint: 'rgba(22, 163, 74, 0.12)', ink: '#15803d' },
  terminated: { icon: CircleSlash, tint: 'rgba(100, 116, 139, 0.14)', ink: '#475569' },
  over_quota: { icon: UsersRound, tint: 'rgba(37, 99, 235, 0.12)', ink: '#1d4ed8' },
  quality: { icon: ShieldAlert, tint: 'rgba(217, 119, 6, 0.14)', ink: '#b45309' },
  closed: { icon: Lock, tint: 'rgba(71, 85, 105, 0.14)', ink: '#334155' },
};

export interface SurveyResultPageProps {
  outcome: ResultOutcome;
  title: string;
  message: string;
  locale: ResultLocale;
  /** Short id of the stored response, shown so a respondent can quote it to the survey owner. */
  referenceId?: string | null;
  /** Optional call-to-action (the survey's completion redirect). */
  actionHref?: string;
  actionLabel?: string;
  /** Preview mode only: lets the author go back and try a different answer. */
  onRestartPreview?: () => void;
}

/**
 * One result screen for every way a respondent can leave a survey: completed, terminated (screen-out),
 * over quota, quality termination and closed. Each outcome has its own icon, tone and `data-outcome`.
 */
export const SurveyResultPage: React.FC<SurveyResultPageProps> = ({
  outcome,
  title,
  message,
  locale,
  referenceId,
  actionHref,
  actionLabel,
  onRestartPreview,
}) => {
  const copy = getResultCopy(locale);
  const style = OUTCOME_STYLES[outcome];
  const Icon = style.icon;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const safeHref = actionHref ? getSafeHttpUrl(actionHref) : '';

  // Move focus to the result so screen-reader users hear it and the page does not stay scrolled mid-form.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo?.({ top: 0 });
  }, [outcome]);

  return (
    <section
      className="mx-auto flex w-full max-w-[560px] flex-col items-center rounded-[28px] border px-6 py-12 text-center shadow-[0_18px_55px_rgba(15,15,15,0.06)] sm:px-10"
      role="status"
      aria-live="polite"
      data-testid={`survey-result-${outcome}`}
      data-outcome={outcome}
      lang={locale}
      dir={isRtlResultLocale(locale) ? 'rtl' : 'ltr'}
      style={{
        borderColor: 'var(--survey-border, hsl(var(--border)))',
        background: 'var(--survey-card-background, hsl(var(--card)))',
        color: 'var(--survey-text, hsl(var(--foreground)))',
        fontFamily: resultFontFamily(locale),
      }}
    >
      <div
        className="mb-6 flex h-16 w-16 items-center justify-center rounded-full"
        style={{ background: style.tint }}
        aria-hidden="true"
      >
        <Icon className="h-8 w-8" style={{ color: style.ink }} strokeWidth={1.75} />
      </div>

      <h1
        ref={headingRef}
        tabIndex={-1}
        className="text-2xl font-semibold tracking-tight outline-none sm:text-3xl"
        style={{ fontFamily: resultFontFamily(locale) }}
      >
        {title}
      </h1>

      {message && (
        <p className="mt-3 max-w-md text-base leading-7 opacity-80">{message}</p>
      )}

      {safeHref && (
        <Button asChild className="mt-8">
          <a href={safeHref} target="_blank" rel="noopener noreferrer">
            {actionLabel || copy.continueButton}
          </a>
        </Button>
      )}

      {onRestartPreview && (
        <Button
          type="button"
          variant="outline"
          className="mt-6"
          onClick={onRestartPreview}
          data-testid="restart-preview"
        >
          {copy.previewBack}
        </Button>
      )}

      <p className="mt-8 text-sm opacity-60">{copy.closeHint}</p>

      {referenceId && (
        <p className="mt-3 rounded-full border px-3 py-1 text-xs tabular-nums opacity-70" style={{ borderColor: 'var(--survey-border, hsl(var(--border)))' }}>
          {copy.reference}: {referenceId}
        </p>
      )}
    </section>
  );
};
