import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface RespondentIdentityStepProps {
  field: 'name' | 'email';
  value: string;
  error?: string | null;
  required: boolean;
  onChange: (value: string) => void;
  onNext: () => void;
  onPrevious?: () => void;
}

export const RespondentIdentityStep: React.FC<RespondentIdentityStepProps> = ({
  field,
  value,
  error,
  required,
  onChange,
  onNext,
  onPrevious,
}) => {
  const inputId = field === 'name' ? 'respondent-name' : 'respondent-email';
  const errorId = `${inputId}-error`;
  const title = field === 'name' ? 'What is your name?' : 'What is your email address?';
  const placeholder = field === 'name' ? 'Your name' : 'you@example.com';

  return (
    <form
      className="space-y-8"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onNext();
      }}
    >
      <div className="space-y-4">
        <h3 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
          {title}
          {required ? (
            <>
              <span className="ml-1 text-red-500" aria-hidden="true">*</span>
              <span className="sr-only"> (required)</span>
            </>
          ) : null}
        </h3>
        <p className="text-base text-muted-foreground">
          {field === 'name'
            ? 'This helps the survey owner identify your response.'
            : 'We use this only for this survey response. It is not shown publicly.'}
        </p>
      </div>

      <div>
        <Input
          id={inputId}
          name={field}
          type={field === 'email' ? 'email' : 'text'}
          autoComplete={field === 'email' ? 'email' : 'name'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-14 rounded-[24px] border-border/70 bg-muted/10 px-5 text-base shadow-none"
        />
        {error ? (
          <p id={errorId} role="alert" className="mt-2 text-sm text-destructive" data-testid={`${inputId}-error`}>
            {error}
          </p>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-3" data-testid="survey-navigation">
        {onPrevious ? (
          <Button type="button" variant="outline" onClick={onPrevious}>
            Previous
          </Button>
        ) : (
          <span aria-hidden="true" />
        )}
        <div className="flex items-center gap-2">
          {!required ? (
            <Button type="button" variant="ghost" onClick={onNext} data-testid="identity-skip">
              Skip
            </Button>
          ) : null}
          <Button key="identity-next" type="submit">
            Next
          </Button>
        </div>
      </div>
    </form>
  );
};
