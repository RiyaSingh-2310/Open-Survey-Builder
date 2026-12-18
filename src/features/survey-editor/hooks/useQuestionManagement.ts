
import { useToast } from "@/hooks/use-toast";
import { createQuestionFromBlock } from '@/features/survey-editor/lib/editor-blocks';
import { Question, QuestionBlockType } from '@/types/survey';
import { useState } from 'react';

export const useQuestionManagement = (initialQuestions: Question[] = []) => {
  const [questions, setQuestions] = useState<Question[]>(initialQuestions);
  const { toast } = useToast();

  const addQuestion = (blockType: QuestionBlockType = 'shortText', insertIndex?: number) => {
    const newQuestion = createQuestionFromBlock(blockType);

    setQuestions((prev) => {
      if (insertIndex === undefined || insertIndex < 0 || insertIndex > prev.length) {
        return [...prev, newQuestion];
      }
      const next = [...prev];
      next.splice(insertIndex, 0, newQuestion);
      return next;
    });

    return newQuestion;
  };

  const updateQuestion = (updatedQuestion: Question) => {
    // Validate the question structure
    if (!updatedQuestion.id) {
      console.error("Cannot update question without an ID");
      return;
    }

    setQuestions(prev => 
      prev.map(q => q.id === updatedQuestion.id ? updatedQuestion : q)
    );
  };

  const deleteQuestion = (questionId: string) => {
    if (!questionId) {
      console.error("Cannot delete question without an ID");
      return;
    }
    
    setQuestions(prev => prev.filter(q => q.id !== questionId));
  };

  const duplicateQuestion = (questionToDuplicate: Question) => {
    if (!questionToDuplicate.id) {
      console.error("Cannot duplicate question without an ID");
      return questionToDuplicate;
    }

    const newQuestion: Question = {
      ...questionToDuplicate,
      id: crypto.randomUUID(),
      options: (questionToDuplicate.options || []).map((option) => ({
        ...option,
        id: crypto.randomUUID(),
      })),
      ...(questionToDuplicate.matrixColumns
        ? {
            matrixColumns: questionToDuplicate.matrixColumns.map((column) => ({
              ...column,
              id: crypto.randomUUID(),
            })),
          }
        : {}),
    };

    setQuestions(prev => {
      const questionIndex = prev.findIndex(q => q.id === questionToDuplicate.id);
      if (questionIndex === -1) {
        // If not found, just append to the end
        return [...prev, newQuestion];
      }
      
      const updatedQuestions = [...prev];
      updatedQuestions.splice(questionIndex + 1, 0, newQuestion);
      return updatedQuestions;
    });

    toast({
      title: "Question duplicated",
      description: "The question has been duplicated successfully.",
    });

    return newQuestion;
  };

  return {
    questions,
    setQuestions,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    duplicateQuestion
  };
};
