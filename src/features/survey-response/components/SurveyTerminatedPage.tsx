import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface SurveyTerminatedPageProps {
  title: string;
  message: string;
  /** Preview mode only: lets the author go back and try a different answer. */
  onRestartPreview?: () => void;
}

/** End screen shown when a termination rule fires. It has no way to continue the survey. */
export const SurveyTerminatedPage: React.FC<SurveyTerminatedPageProps> = ({
  title,
  message,
  onRestartPreview,
}) => (
  <Card className="w-full border border-border/70" data-testid="survey-terminated" role="status">
    <CardContent className="space-y-4 p-8">
      <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
      {message && <p className="text-base leading-7 text-muted-foreground">{message}</p>}
      <p className="text-sm text-muted-foreground">You can now close this tab.</p>
      {onRestartPreview && (
        <Button type="button" variant="outline" onClick={onRestartPreview} data-testid="restart-preview">
          Back to the survey (preview only)
        </Button>
      )}
    </CardContent>
  </Card>
);
