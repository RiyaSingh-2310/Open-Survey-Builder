
import React from 'react';

interface NoResponsesViewProps {
  totalResponses: number;
  hasFilteredResponses: boolean;
  /** Respondents who were screened out (terminated); they are listed under Submissions only. */
  terminatedCount?: number;
}

export const NoResponsesView: React.FC<NoResponsesViewProps> = ({ totalResponses, hasFilteredResponses, terminatedCount = 0 }) => {
  if (totalResponses === 0 && terminatedCount > 0) {
    return (
      <div className="text-center py-16 rounded-[24px] border border-border/70 bg-background">
        <p className="text-sm text-muted-foreground">
          No completed responses yet. {terminatedCount} respondent{terminatedCount === 1 ? ' was' : 's were'} screened out
          and {terminatedCount === 1 ? 'is' : 'are'} listed under Submissions.
        </p>
      </div>
    );
  }

  if (totalResponses > 0 && !hasFilteredResponses) {
    return (
      <div className="text-center py-16 rounded-[24px] border border-border/70 bg-background">
        <p className="text-sm text-muted-foreground">No responses match your filter criteria.</p>
      </div>
    );
  }
  
  if (totalResponses === 0) {
    return (
      <div className="text-center py-16 rounded-[24px] border border-border/70 bg-background">
        <p className="text-sm text-muted-foreground">No responses have been collected for this survey yet.</p>
      </div>
    );
  }
  
  return null;
};
