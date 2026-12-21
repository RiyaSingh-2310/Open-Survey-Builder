
import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { getSafeHttpUrl } from "@/lib/safe-url";

interface Props {
  thankYouTitle: string;
  thankYouMessage: string;
  thankYouButtonText: string;
  redirectUrl: string;
}

export const ThankYouPage: React.FC<Props> = ({
  thankYouTitle,
  thankYouMessage,
  thankYouButtonText,
  redirectUrl
}) => {
  const safeRedirectUrl = getSafeHttpUrl(redirectUrl);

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
          {thankYouTitle}
        </h1>

        {thankYouMessage && (
          <p className="text-base opacity-90">{thankYouMessage}</p>
        )}

        {safeRedirectUrl ? (
          <a
            href={safeRedirectUrl}
            className="inline-block rounded-md px-4 py-2 font-medium transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            style={{
              background: 'var(--survey-primary, hsl(var(--primary)))',
              color: 'var(--survey-primary-foreground, hsl(var(--primary-foreground)))',
            }}
            target="_blank"
            rel="noopener noreferrer"
          >
            {thankYouButtonText || "Go to site"}
          </a>
        ) : (
          <p className="text-sm opacity-70">You can now close this tab</p>
        )}
      </CardContent>
    </Card>
  );
};
