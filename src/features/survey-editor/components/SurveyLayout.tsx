
import React from 'react';
import { PenLine, Settings, BarChart2, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type TabType = 'edit' | 'settings' | 'answers' | 'recordings';

interface SurveyLayoutProps {
  children: React.ReactNode;
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
}

const tabs: Array<{ id: TabType; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'edit', label: 'Edit', icon: PenLine },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'answers', label: 'Answers', icon: BarChart2 },
  { id: 'recordings', label: 'Recordings', icon: Video },
];

const SurveyLayout = ({ children, activeTab, setActiveTab }: SurveyLayoutProps) => {
  return (
    <div className="flex h-full min-h-0 flex-col pt-14">
      <div className="flex shrink-0 flex-wrap items-center justify-center gap-1.5 border-b border-border/60 bg-muted/[0.07] px-2 py-3 sm:gap-2 sm:px-6">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Button
              key={tab.id}
              variant="ghost"
              size="sm"
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              className={cn(
                'h-9 rounded-full border border-border/70 px-3 text-sm font-medium shadow-none sm:px-4',
                activeTab === tab.id
                  ? 'bg-foreground text-background hover:bg-foreground/95 hover:text-background'
                  : 'bg-muted/[0.18] text-muted-foreground hover:bg-background hover:text-foreground',
              )}
            >
              <Icon className="mr-1.5 h-4 w-4 sm:mr-2" />
              {tab.label}
            </Button>
          );
        })}
      </div>
      {/* Single scroll owner lives in children (EditorTabCanvas / AnswersTab). */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
};

export default SurveyLayout;
