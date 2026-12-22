import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LoadingSpinnerProps {
    text?: string;
    className?: string;
    /** Centre in the whole viewport (route-level loaders). Uses dvh so mobile browser bars don't push it off-centre. */
    fullScreen?: boolean;
    /** Centre in the parent pane: fills it when the parent has a height, otherwise at least `min-h-[12rem]`. */
    fill?: boolean;
    /** Centre in the nearest positioned ancestor (`relative`) regardless of its content. */
    overlay?: boolean;
    /** Centre in the viewport itself even inside an app shell with a sidebar / header (non-blocking overlay). */
    viewport?: boolean;
}

export function LoadingSpinner({
    text = 'Loading...',
    className = '',
    fullScreen = false,
    fill = false,
    overlay = false,
    viewport = false,
}: LoadingSpinnerProps) {
    const content = (
        <div
            className={cn(
                'flex flex-col items-center justify-center gap-3',
                fill && 'h-full min-h-[12rem] w-full',
                overlay && 'absolute inset-0',
                viewport && 'pointer-events-none fixed inset-0 z-10',
                className,
            )}
            role="status"
            aria-live="polite"
        >
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            {text && <p className="text-sm font-medium text-muted-foreground">{text}</p>}
        </div>
    );

    if (fullScreen) {
        return (
            <div className="flex min-h-dvh w-full items-center justify-center bg-background">
                {content}
            </div>
        );
    }

    return content;
}
