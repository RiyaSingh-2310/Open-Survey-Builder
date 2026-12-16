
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
    <Card className="w-full border border-abyss min-h-fit h-auto">
      <CardContent className="space-y-4 p-6">
        <h1 className="text-2xl font-semibold text-abyss">{thankYouTitle}</h1>

        {thankYouMessage && (
          <p className="text-gray-700 text-base">{thankYouMessage}</p>
        )}

        {safeRedirectUrl ? (
          <a
            href={safeRedirectUrl}
            className="inline-block rounded-md bg-abyss px-4 py-2 text-white hover:bg-abyss/90 transition"
            target="_blank"
            rel="noopener noreferrer"
          >
            {thankYouButtonText || "Go to site"}
          </a>
        ) : (
          <p className="text-sm text-muted-foreground">You can now close this tab</p>
        )}
      </CardContent>
    </Card>
  );
};
