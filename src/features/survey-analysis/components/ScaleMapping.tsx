
import React, { useState } from 'react';
import { Scale } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface ResponseData {
  answer: string;
  count: number;
  percentage?: number;
}

interface ResponseGroup {
  questionId: string;
  question: string;
  responses: ResponseData[];
  likert: boolean;
}

interface ScaleValues {
  [key: string]: number;
}

interface ScaleMappingProps {
  responseData: ResponseGroup;
  scaleValues: ScaleValues;
  setScaleValues: React.Dispatch<React.SetStateAction<ScaleValues>>;
}

export const ScaleMapping: React.FC<ScaleMappingProps> = ({ 
  responseData, 
  scaleValues, 
  setScaleValues 
}) => {
  const [initializing, setInitializing] = useState(true);

  const handleScaleValueChange = (answer: string, value: string) => {
    const numericValue = parseFloat(value) || 0;
    setScaleValues(prev => ({
      ...prev,
      [answer]: numericValue
    }));
    
    if (initializing) {
      setInitializing(false);
    }
  };

  const calculateWeightedAverage = () => {
    let totalWeightedSum = 0;
    let totalCount = 0;
    
    responseData.responses.forEach(response => {
      const numericValue = scaleValues[response.answer] || 0;
      totalWeightedSum += numericValue * response.count;
      totalCount += response.count;
    });
    
    return totalCount > 0 ? (totalWeightedSum / totalCount).toFixed(2) : 'N/A';
  };

  const resetToDefault = () => {
    const defaultValues: ScaleValues = {};
    responseData.responses.forEach((response, index) => {
      defaultValues[response.answer] = index + 1;
    });
    setScaleValues(defaultValues);
    setInitializing(true);
  };

  const resetToCustom = () => {
    const customValues: ScaleValues = {};
    const step = 100 / (responseData.responses.length - 1 || 1);
    
    responseData.responses.forEach((response, index) => {
      customValues[response.answer] = Math.round(index * step);
    });
    
    setScaleValues(customValues);
    setInitializing(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-muted/[0.14] p-4 rounded-md border border-border/70">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <Scale className="h-4 w-4 mr-2 text-muted-foreground" />
            <h4 className="font-medium text-sm">Scale Value Mapping</h4>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" size="sm" onClick={resetToDefault}>
              Sequential
            </Button>
            <Button variant="outline" size="sm" onClick={resetToCustom}>
              0-100 Scale
            </Button>
          </div>
        </div>
        
        <p className="text-sm text-muted-foreground mb-4">
          Assign numeric values to each answer option to calculate statistics.
          {initializing && " Default values are assigned based on position."}
        </p>
        
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Answer Option</TableHead>
              <TableHead>Numeric Value</TableHead>
              <TableHead>Responses</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {responseData.responses.map(response => (
              <TableRow key={response.answer}>
                <TableCell>{response.answer}</TableCell>
                <TableCell>
                  <Input
                    type="number"
                    value={scaleValues[response.answer] || 0}
                    onChange={(e) => handleScaleValueChange(response.answer, e.target.value)}
                    className="w-20 h-8"
                    min="0"
                    step="0.1"
                  />
                </TableCell>
                <TableCell>{response.count}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        
        <div className="mt-4 pt-4 border-t border-border/60">
          <div className="font-medium mb-2">Calculated Statistics</div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-background p-3 rounded border border-border/70">
              <div className="text-sm text-muted-foreground">Weighted Average</div>
              <div className="text-lg font-semibold">{calculateWeightedAverage()}</div>
            </div>
            <div className="bg-background p-3 rounded border border-border/70">
              <div className="text-sm text-muted-foreground">Scale Range</div>
              <div className="text-lg font-semibold">
                {Math.min(...Object.values(scaleValues))} - {Math.max(...Object.values(scaleValues))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
