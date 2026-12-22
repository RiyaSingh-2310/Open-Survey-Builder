import React, { useEffect, useRef } from 'react';
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useParams } from 'react-router-dom';

interface SurveyTitleProps {
  title: string;
  description: string;
  onTitleChange: (title: string) => void;
  onDescriptionChange: (description: string) => void;
}

/**
 * A complete, always-visible border on all four sides (also while focused) so the fields read as inputs instead of
 * floating text. `ring-offset-0` avoids the clipped corner arcs that the shared field styles paint on focus.
 */
const FIELD_FRAME_CLASS =
  'rounded-2xl border border-border bg-background shadow-none transition-colors hover:border-foreground/30 focus-visible:border-foreground/50 focus-visible:ring-2 focus-visible:ring-foreground/10 focus-visible:ring-offset-0';

const SurveyTitle: React.FC<SurveyTitleProps> = ({
  title,
  description,
  onTitleChange,
  onDescriptionChange,
}) => {
  const titleInputRef = useRef<HTMLInputElement>(null);
  const { id: surveyId } = useParams();

  useEffect(() => {
    if (title === "Untitled Survey" && titleInputRef.current) {
      titleInputRef.current.select();
    }
  }, [title]);

  const handleTitleChange = (newTitle: string) => {
    onTitleChange(newTitle);
    document.title = newTitle;
  };

  return (
    <div className="w-full rounded-[32px] border border-border/70 bg-background px-8 py-7 shadow-[0_10px_40px_rgba(15,15,15,0.05)]">
      <Input
        ref={titleInputRef}
        value={title}
        onChange={(e) => handleTitleChange(e.target.value)}
        placeholder="Survey Title"
        aria-label="Survey title"
        data-testid="survey-title-input"
        className={FIELD_FRAME_CLASS + ' h-auto min-h-[56px] px-4 py-2 text-3xl font-semibold tracking-tight'}
      />
      <Textarea
        value={description}
        onChange={(e) => onDescriptionChange(e.target.value)}
        placeholder="Add a description or instructions for respondents..."
        aria-label="Survey description and instructions for respondents"
        data-testid="survey-description-input"
        className={FIELD_FRAME_CLASS + ' mt-4 min-h-[96px] resize-none px-4 py-3 text-base leading-7 text-muted-foreground'}
        rows={3}
      />
    </div>
  );
};

export default SurveyTitle;
