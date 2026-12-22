import React from 'react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import {
  buildNpsOptions,
  DEFAULT_NPS_LEFT_LABEL,
  DEFAULT_NPS_RIGHT_LABEL,
  getNpsCategory,
  getNpsFollowUpPrompt,
  NPS_CATEGORY_LABELS,
  parseNpsScore,
} from '@/lib/nps';
import { cn } from '@/lib/utils';
import type { Question } from '@/types/survey';

interface NpsQuestionRendererProps {
  question: Question;
  value: string;
  followUpValue: string;
  onChange: (value: string) => void;
  onFollowUpChange: (value: string) => void;
}

export const NpsQuestionRenderer: React.FC<NpsQuestionRendererProps> = ({
  question,
  value,
  followUpValue,
  onChange,
  onFollowUpChange,
}) => {
  const options = buildNpsOptions();
  const score = parseNpsScore(value);
  const followUpEnabled = question.npsFollowUp?.enabled === true;
  const category = score === null ? null : getNpsCategory(score);

  return (
    <div className="mt-6" data-testid="nps-question">
      <RadioGroup
        name={`nps-${question.id}`}
        value={value}
        onValueChange={onChange}
        className="grid grid-cols-6 gap-2 sm:grid-cols-11"
      >
        {options.map((option) => {
          const isSelected = value === option.id;
          return (
            <div key={option.id} className="relative">
              <label
                htmlFor={`nps-${question.id}-${option.id}`}
                className={cn(
                  'flex h-14 cursor-pointer items-center justify-center rounded-2xl border text-lg font-bold transition-all',
                  isSelected
                    ? 'border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                    : 'border-border/60 bg-muted/10 text-foreground/70 hover:border-border hover:bg-muted/30 hover:text-foreground',
                )}
              >
                <span className="pointer-events-none">{option.text}</span>
                <RadioGroupItem
                  value={option.id}
                  id={`nps-${question.id}-${option.id}`}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  aria-label={`${option.text} out of 10`}
                />
              </label>
            </div>
          );
        })}
      </RadioGroup>

      <div className="mt-3 flex justify-between gap-4 text-xs text-muted-foreground">
        <span>{question.scaleLeftLabel?.trim() || DEFAULT_NPS_LEFT_LABEL}</span>
        <span className="text-right">{question.scaleRightLabel?.trim() || DEFAULT_NPS_RIGHT_LABEL}</span>
      </div>

      {followUpEnabled && category && (
        <div className="mt-8 space-y-3" data-testid="nps-follow-up">
          <p className="text-lg font-semibold text-foreground">
            {getNpsFollowUpPrompt(question, category)}
            {question.npsFollowUp?.required && (
              <>
                <span className="ml-1 text-red-500" aria-hidden="true">*</span>
                <span className="sr-only"> (required)</span>
              </>
            )}
          </p>
          <p className="sr-only">{NPS_CATEGORY_LABELS[category]}</p>
          <Textarea
            value={followUpValue}
            onChange={(event) => onFollowUpChange(event.target.value)}
            placeholder="Type your answer here..."
            className="min-h-[110px] rounded-2xl"
            aria-label={getNpsFollowUpPrompt(question, category)}
          />
        </div>
      )}
    </div>
  );
};
