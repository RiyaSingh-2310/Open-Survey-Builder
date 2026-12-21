import React from 'react';
import { Question } from '@/types/survey';
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from '@/lib/utils';
import { normalizeQuestionOptions } from '@/lib/question-normalization';

interface CheckboxesRendererProps {
  question: Question;
  selectedValues: string[];
  onChange: (values: string[]) => void;
}

export const CheckboxesRenderer: React.FC<CheckboxesRendererProps> = ({
  question,
  selectedValues,
  onChange
}) => {
  const options = normalizeQuestionOptions(question.options, 'option');
  const badgeType = question.badgeType ?? 'letters';

  const getBadge = (index: number) => {
    if (badgeType === 'off') {
      return null;
    }
    if (badgeType === 'numbers') {
      return String(index + 1);
    }
    return String.fromCharCode(65 + index);
  };

  const handleCheckboxChange = (optionId: string, checked: boolean | 'indeterminate') => {
    const isChecked = checked === true;

    if (!isChecked) {
      onChange(selectedValues.filter(id => id !== optionId));
      return;
    }
    
    if (question.maxSelections === 1) {
      onChange([optionId]);
      return;
    }
    
    if (question.maxSelections && selectedValues.length >= question.maxSelections) {
      return;
    }
    
    if (!selectedValues.includes(optionId)) {
      onChange([...selectedValues, optionId]);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-3">
      {options.map((option, index) => {
        const isSelected = selectedValues.includes(option.id);
        const badge = getBadge(index);

        return (
          <div key={option.id} className="relative">
            <label 
              htmlFor={`response-${question.id}-${option.id}`}
              className={cn(
                "group relative flex items-center p-4 rounded-2xl border transition-all cursor-pointer",
                isSelected 
                  ? "bg-primary/5 border-primary/20 ring-1 ring-primary/20" 
                  : "bg-muted/10 border-transparent hover:bg-muted/20 hover:border-border/50"
              )}
            >
              <div className="pointer-events-none flex items-center gap-4 flex-1">
                {badge && (
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 transition-colors",
                    isSelected 
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" 
                      : "bg-muted text-muted-foreground/40 group-hover:bg-muted/40 group-hover:text-muted-foreground/60"
                  )}>
                    {badge}
                  </div>
                )}
                
                <div className="flex-1">
                  <span className={cn(
                    "text-lg font-bold transition-colors",
                    isSelected ? "text-foreground" : "text-foreground/70 group-hover:text-foreground"
                  )}>
                    {option.text}
                  </span>
                  {option.media && (
                    <div className="mt-4">
                      {option.media.type === 'image' || option.media.type === 'gif' ? (
                        <img 
                          src={option.media.url} 
                          alt={option.text} 
                          className="max-h-48 w-auto object-contain rounded-xl" 
                        />
                      ) : (
                        <video 
                          src={option.media.url} 
                          controls 
                          className="max-h-48 w-auto rounded-xl"
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>

              <Checkbox
                id={`response-${question.id}-${option.id}`}
                checked={isSelected}
                onCheckedChange={(checked) => handleCheckboxChange(option.id, checked)}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                aria-label={option.text}
              />
            </label>
          </div>
        );
      })}
    </div>
  );
};
