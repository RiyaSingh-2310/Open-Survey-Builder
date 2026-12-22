import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Trash2, FileText, Pencil, FolderClosed, GripVertical, Copy, MoreHorizontal } from 'lucide-react';
import { Survey } from '@/types/survey-organization';
import { SidebarMenuItem, SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useMutateSurvey } from '@/hooks/survey/useMutateSurvey';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { MoveSurveyDialog } from './MoveSurveyDialog';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  ContextMenuSeparator,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface DraggableSurveyItemProps {
  survey: Survey;
  onDelete: () => void;
  onUpdateOrder: (activeId: string, overId?: string, targetFolderId?: string | null) => void;
  folderId?: string;
  isCollapsed?: boolean;
  folders?: { id: string; name: string }[];
}

export function DraggableSurveyItem({
  survey,
  onDelete,
  onUpdateOrder,
  folderId,
  isCollapsed = false,
  folders = []
}: DraggableSurveyItemProps) {
  const { id: currentSurveyId } = useParams();
  const isCurrent = currentSurveyId === survey.id;
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(survey.name);
  const [isMoveDialogOpen, setIsMoveDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { updateSurvey, duplicateSurvey } = useMutateSurvey();
  const queryClient = useQueryClient();
  const { setOpen } = useSidebar();

  // Listen for updates to this survey in the cache
  useEffect(() => {
    setName(survey.name);
  }, [survey.name]);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
    index,
    active,
  } = useSortable({
    id: survey.id,
    data: {
      type: 'survey',
      surveyId: survey.id,
      folderId: folderId ?? null,
    }
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 30 : undefined,
  };

  // Drop indicator: a line on the edge where the dragged project will land (below when moving down, above otherwise).
  const activeIndex = (active?.data.current as { sortable?: { index?: number } } | undefined)?.sortable?.index;
  const sameList = (active?.data.current as { folderId?: string | null } | undefined)?.folderId === (folderId ?? null);
  const showDropIndicator = Boolean(isOver && !isDragging && active);
  const dropBelow = showDropIndicator && sameList && typeof activeIndex === 'number' && activeIndex < index;

  const handleEdit = async () => {
    setIsEditing(false);
    if (name !== survey.name) {
      try {
        await updateSurvey({
          surveyId: survey.id,
          updates: {
            title: name,
          },
        });

        // Keep both editor (title) and sidebar (name) caches aligned.
        queryClient.setQueriesData({ queryKey: ['survey', survey.id] }, (oldData: Survey | undefined) => {
          if (!oldData) return oldData;
          return {
            ...oldData,
            title: name,
            name,
          };
        });

        queryClient.setQueriesData({ queryKey: ['surveys'] }, (oldData: unknown) => {
          if (!Array.isArray(oldData)) return oldData;
          return oldData.map((item) =>
            item && typeof item === 'object' && 'id' in item && (item as { id: string }).id === survey.id
              ? { ...item, name, title: name }
              : item,
          );
        });

        queryClient.invalidateQueries({ queryKey: ['surveys'] });

      } catch (error) {
        setName(survey.name);
      }
    }
  };

  const handleSurveyClick = () => {
    // If sidebar is collapsed, open it first
    if (isCollapsed) {
      setOpen(true);
    }
    navigate(`/survey/${survey.id}`);
  };

  const handleDoubleClick = () => {
    setIsEditing(true);
  };

  const handleRename = () => {
    setIsEditing(true);
    // The menu hands focus back to its trigger as it closes, which would blur (and so commit) the field at once.
    // Re-focus it after that has happened.
    window.setTimeout(() => {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }, 0);
  };

  const handleMoveSurvey = () => {
    setIsMoveDialogOpen(true);
  };

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            ref={setNodeRef}
            style={style}
            data-testid="project-row"
            data-survey-id={survey.id}
            data-current={isCurrent ? 'true' : undefined}
            data-dragging={isDragging ? 'true' : undefined}
            className={cn(
              "flex items-center w-full group cursor-pointer relative rounded-md",
              isCurrent && "bg-accent font-medium text-accent-foreground before:pointer-events-none before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-full before:bg-foreground",
              // Lifted row while dragging: solid surface, outline and shadow instead of a faded ghost.
              isDragging && "bg-background shadow-lg ring-1 ring-border",
              showDropIndicator && "after:pointer-events-none after:absolute after:inset-x-1 after:h-0.5 after:rounded-full after:bg-foreground/70",
              showDropIndicator && (dropBelow ? "after:-bottom-[3px]" : "after:-top-[3px]"),
            )}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            {/* Drag Handle - only visible on hover and positioned properly */}
            <div
              {...attributes}
              {...listeners}
              aria-label={`Reorder ${survey.name || 'survey'}`}
              data-testid="project-drag-handle"
              className={cn(
                // touch-none keeps a finger drag on the handle from scrolling the sidebar instead; the handle is
                // always visible on touch screens (no hover) and slightly wider there.
                "absolute left-0 top-0 bottom-0 z-10 flex w-4 touch-none cursor-grab items-center justify-center transition-opacity active:cursor-grabbing",
                "[@media(hover:none)]:w-6 [@media(hover:none)]:opacity-60",
                isHovered || isDragging ? "opacity-60 hover:opacity-100" : "opacity-0 focus-visible:opacity-100"
              )}
              onClick={(e) => e.stopPropagation()}
            >
              <GripVertical className="h-3 w-3" />
            </div>

            <SidebarMenuItem className="ml-4 flex-1 min-w-0 [@media(hover:none)]:ml-6">
              <SidebarMenuButton
                className="w-full min-w-0"
                aria-current={isCurrent ? 'page' : undefined}
                onClick={handleSurveyClick}
                onDoubleClick={handleDoubleClick}
              >
                <div className="flex w-full min-w-0 items-center justify-between">
                  {isEditing ? (
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      onBlur={handleEdit}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleEdit();
                        if (e.key === 'Escape') {
                          setName(survey.name);
                          setIsEditing(false);
                        }
                      }}
                      className="h-8"
                      ref={renameInputRef}
                      autoFocus
                    />
                  ) : (
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <FileText className="h-4 w-4 flex-shrink-0" />
                      {!isCollapsed && <span className={cn("min-w-0 flex-1 truncate", (isHovered || isMenuOpen) && "pr-6", "[@media(hover:none)]:pr-8")}>{name}</span>}
                    </div>
                  )}
                </div>
              </SidebarMenuButton>
            </SidebarMenuItem>

            {/* More menu: shown on hover / keyboard focus / while open, and always on touch screens. It renders in a
                portal, so the sidebar's overflow never clips it. */}
            {!isEditing && !isCollapsed && (
              <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`More actions for ${survey.name || 'survey'}`}
                    data-testid="project-more-button"
                    className={cn(
                      "absolute right-1 top-1/2 z-10 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-opacity hover:bg-foreground/10 hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      "[@media(hover:none)]:h-8 [@media(hover:none)]:w-8 [@media(hover:none)]:opacity-70",
                      isHovered || isMenuOpen ? "opacity-100" : "opacity-0",
                    )}
                    onClick={(e) => e.stopPropagation()}
                    onDoubleClick={(e) => e.stopPropagation()}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  side="right"
                  sideOffset={6}
                  collisionPadding={8}
                  className="w-48"
                  data-testid="project-more-menu"
                  onCloseAutoFocus={(e) => e.preventDefault()}
                >
                  <DropdownMenuItem onSelect={handleRename}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={handleMoveSurvey}>
                    <FolderClosed className="mr-2 h-4 w-4" />
                    Move to...
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => duplicateSurvey(survey.id)}>
                    <Copy className="mr-2 h-4 w-4" />
                    Duplicate
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => setIsDeleteDialogOpen(true)} className="text-red-600 focus:text-red-600">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent className="w-48">
          <ContextMenuItem onClick={handleRename}>
            <Pencil className="mr-2 h-4 w-4" />
            Rename
          </ContextMenuItem>
          <ContextMenuItem onClick={handleMoveSurvey}>
            <FolderClosed className="mr-2 h-4 w-4" />
            Move to...
          </ContextMenuItem>
          <ContextMenuItem onClick={() => duplicateSurvey(survey.id)}>
            <Copy className="mr-2 h-4 w-4" />
            Duplicate
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem onClick={() => setIsDeleteDialogOpen(true)} className="text-red-600 focus:text-red-600">
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{survey.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This survey and all its responses will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={onDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <MoveSurveyDialog
        isOpen={isMoveDialogOpen}
        onClose={() => setIsMoveDialogOpen(false)}
        surveyId={survey.id}
        currentFolderId={folderId}
        folders={folders}
      />
    </>
  );
}
