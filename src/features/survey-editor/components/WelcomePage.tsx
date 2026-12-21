import { debugLog, debugWarn } from '@/lib/logger';

import React from 'react';
import { Card, CardContent } from "@/components/ui/card";

interface Props {
  welcomeTitle: string;
  welcomeMessage: string;
  welcomeInstructions: string;
  welcomeButtonText: string;
  onStart?: () => void;
}

export const WelcomePage: React.FC<Props> = ({
  welcomeTitle,
  welcomeMessage,
  welcomeInstructions,
  welcomeButtonText,
  onStart
}) => {
  debugLog('WelcomePage props received:', {
    welcomeTitle,
    welcomeMessage,
    welcomeInstructions,
    welcomeButtonText,
    hasOnStart: !!onStart
  });

  // Use fallbacks for empty strings but show content if it exists
  const displayTitle = welcomeTitle?.trim() || 'Welcome';
  const hasMessage = welcomeMessage?.trim();
  const hasInstructions = welcomeInstructions?.trim();
  const displayButtonText = welcomeButtonText?.trim() || 'Start';

  return (
    <Card
      className="w-full min-h-fit h-auto bg-transparent shadow-none"
      style={{ borderColor: 'var(--survey-border, hsl(var(--border)))', color: 'var(--survey-text, hsl(var(--foreground)))' }}
    >
      <CardContent className="space-y-4 p-6">
        <h1
          className="text-2xl font-semibold"
          style={{ fontFamily: 'var(--survey-font-heading, inherit)' }}
        >
          {displayTitle}
        </h1>

        {hasMessage && (
          <p className="text-base opacity-90">{welcomeMessage}</p>
        )}

        {hasInstructions && (
          <p className="text-sm opacity-70">{welcomeInstructions}</p>
        )}

        <button
          className="mt-4 inline-block rounded-md px-4 py-2 font-medium transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50"
          style={{
            background: 'var(--survey-primary, hsl(var(--primary)))',
            color: 'var(--survey-primary-foreground, hsl(var(--primary-foreground)))',
          }}
          onClick={onStart}
          disabled={!onStart}
        >
          {displayButtonText}
        </button>
      </CardContent>
    </Card>
  );
};
