import React, { useMemo } from 'react';
import { Question } from '@/types/survey';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { ensureQuestionOptionsForDisplay } from '@/lib/question-normalization';

interface LikertScaleRendererProps {
  question: Question;
  value: string;
  onChange: (value: string) => void;
}

export const LikertScaleRenderer: React.FC<LikertScaleRendererProps> = ({
  question,
  value,
  onChange
}) => {
  const isMobile = useIsMobile();
  const displayQuestion = useMemo(() => ensureQuestionOptionsForDisplay(question), [question]);

  return (
    <div className="mt-8">
      <RadioGroup 
        name={`likert-${displayQuestion.id}`}
        value={value}
        onValueChange={onChange}
        className={cn(
          "grid gap-3",
          isMobile ? "grid-cols-1" : "grid-cols-2 md:grid-cols-5"
        )}
      >
        {displayQuestion.options.map((option, index) => {
          const isSelected = value === option.id;
          return (
            <div key={option.id} className="relative">
              <label 
                htmlFor={`likert-${displayQuestion.id}-${option.id}`}
                className={cn(
                  "group relative flex flex-col items-center justify-center p-6 rounded-2xl border transition-all cursor-pointer h-full text-center",
                  isSelected 
                    ? "bg-primary/5 border-primary/20 ring-1 ring-primary/20" 
                    : "bg-muted/10 border-transparent hover:bg-muted/20 hover:border-border/50"
                )}
              >
                <div className={cn(
                  "pointer-events-none w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm mb-4 transition-colors",
                  isSelected 
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" 
                    : "bg-muted text-muted-foreground/40 group-hover:bg-muted/40 group-hover:text-muted-foreground/60"
                )}>
                  {/^\d+$/.test(option.text.trim()) ? option.text.trim() : index + 1}
                </div>
                
                <span className={cn(
                  "pointer-events-none text-sm font-bold leading-tight transition-colors",
                  isSelected ? "text-foreground" : "text-foreground/70 group-hover:text-foreground"
                )}>
                  {option.text}
                </span>

                <RadioGroupItem
                  value={option.id}
                  id={`likert-${displayQuestion.id}-${option.id}`}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  aria-label={option.text}
                />
              </label>
            </div>
          );
        })}
      </RadioGroup>
      {(displayQuestion.scaleLeftLabel || displayQuestion.scaleCenterLabel || displayQuestion.scaleRightLabel) && (
        <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-muted-foreground/70">
          <div className="text-left">{displayQuestion.scaleLeftLabel || ''}</div>
          <div className="text-center">{displayQuestion.scaleCenterLabel || ''}</div>
          <div className="text-right">{displayQuestion.scaleRightLabel || ''}</div>
        </div>
      )}
    </div>
  );
};
