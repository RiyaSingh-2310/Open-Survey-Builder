
import React from 'react';
import { 
  BarChart, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  Bar, 
  ResponsiveContainer,
  CartesianGrid,
  Cell,
  PieChart,
  Pie
} from 'recharts';

import { axisProps, chartColor, gridProps, legendProps, seriesColor, tooltipProps } from '@/lib/chart-theme';

interface ResponseData {
  answer: string;
  count: number;
  percentage?: number;
}

interface ResponseChartRendererProps {
  chartType: 'bar' | 'pie';
  data: ResponseData[];
  isLikert: boolean;
}

export const ResponseChartRenderer: React.FC<ResponseChartRendererProps> = ({
  chartType,
  data,
  isLikert
}) => {
  // Calculate summary statistics for text description
  const totalResponses = data.reduce((sum, item) => sum + item.count, 0);
  const mostSelected = data.reduce((max, item) => 
    item.count > max.count ? item : max, data[0] || { answer: '', count: 0, percentage: 0 }
  );
  const leastSelected = data.reduce((min, item) => 
    item.count < min.count ? item : min, data[0] || { answer: '', count: 0, percentage: 0 }
  );

  const chartId = `chart-${chartType}-${Math.random().toString(36).substr(2, 9)}`;
  const summaryId = `summary-${chartId}`;

  // Text summary for screen readers and accessibility
  const getTextSummary = () => {
    if (data.length === 0) return "No data available for this chart.";
    
    return `Chart showing ${totalResponses} total responses across ${data.length} answer options. ` +
           `Most selected answer: ${mostSelected.answer} with ${mostSelected.count} responses (${mostSelected.percentage}%). ` +
           `Least selected answer: ${leastSelected.answer} with ${leastSelected.count} responses (${leastSelected.percentage}%).`;
  };

  if (chartType === 'bar') {
    return (
      <div className="space-y-4">
        <div 
          role="img" 
          aria-labelledby={chartId}
          aria-describedby={summaryId}
          tabIndex={0}
          className="rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ResponsiveContainer width="100%" height={300}>
            <BarChart 
              data={data} 
              layout={isLikert ? "vertical" : "horizontal"}
              margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid {...gridProps} vertical={isLikert} horizontal={!isLikert} />
              <XAxis 
                {...axisProps}
                dataKey={isLikert ? "count" : "answer"} 
                type={isLikert ? "number" : "category"}
                aria-label={isLikert ? "Response count" : "Answer options"}
              />
              <YAxis 
                {...axisProps}
                dataKey={isLikert ? "answer" : "count"} 
                type={isLikert ? "category" : "number"}
                width={isLikert ? 150 : undefined}
                allowDecimals={false}
                aria-label={isLikert ? "Answer options" : "Response count"}
              />
              <Tooltip 
                {...tooltipProps}
                formatter={(value, name, props) => {
                  return [`${value} responses (${props.payload.percentage}%)`, 'Count'];
                }}
              />
              <Legend {...legendProps} />
              <Bar
                dataKey="count"
                fill={chartColor.primary}
                name="Responses"
                radius={isLikert ? [0, 6, 6, 0] : [6, 6, 0, 0]}
                aria-label="Response data bars"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Text summary for accessibility */}
        <div 
          id={summaryId}
          className="rounded-xl border border-border/70 bg-muted/[0.14] p-3 text-sm"
          role="region"
          aria-label="Chart summary"
        >
          <h4 className="mb-2 font-medium text-foreground">Chart Summary</h4>
          <ul className="space-y-1 text-muted-foreground">
            <li>• <strong>Most selected:</strong> {mostSelected.answer} ({mostSelected.count} responses, {mostSelected.percentage}%)</li>
            <li>• <strong>Least selected:</strong> {leastSelected.answer} ({leastSelected.count} responses, {leastSelected.percentage}%)</li>
            <li>• <strong>Total responses:</strong> {totalResponses}</li>
            <li>• <strong>Answer options:</strong> {data.length}</li>
          </ul>
          <p className="sr-only">{getTextSummary()}</p>
        </div>
      </div>
    );
  } else {
    return (
      <div className="space-y-4">
        <div 
          role="img" 
          aria-labelledby={chartId}
          aria-describedby={summaryId}
          tabIndex={0}
          className="rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={100}
                stroke={chartColor.surface}
                strokeWidth={2}
                dataKey="count"
                nameKey="answer"
                label={({ name, percent, x, y, textAnchor }) => (
                  <text x={x} y={y} textAnchor={textAnchor} dominantBaseline="central" fill={chartColor.axis} fontSize={11}>
                    {`${name}: ${(percent * 100).toFixed(0)}%`}
                  </text>
                )}
                aria-label="Pie chart showing response distribution"
              >
                {data.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={seriesColor(index)}
                    aria-label={`${entry.answer}: ${entry.count} responses, ${entry.percentage}%`}
                  />
                ))}
              </Pie>
              <Tooltip 
                {...tooltipProps}
                formatter={(value, name, entry) => {
                  const dataEntry = entry && entry.payload ? entry.payload : {};
                  const percentage = dataEntry.percentage || 0;
                  return [`${value} responses (${percentage}%)`, name];
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Text summary for accessibility */}
        <div 
          id={summaryId}
          className="rounded-xl border border-border/70 bg-muted/[0.14] p-3 text-sm"
          role="region"
          aria-label="Chart summary"
        >
          <h4 className="mb-2 font-medium text-foreground">Chart Summary</h4>
          <ul className="space-y-1 text-muted-foreground">
            <li>• <strong>Most selected:</strong> {mostSelected.answer} ({mostSelected.count} responses, {mostSelected.percentage}%)</li>
            <li>• <strong>Least selected:</strong> {leastSelected.answer} ({leastSelected.count} responses, {leastSelected.percentage}%)</li>
            <li>• <strong>Total responses:</strong> {totalResponses}</li>
            <li>• <strong>Answer options:</strong> {data.length}</li>
          </ul>
          <p className="sr-only">{getTextSummary()}</p>
        </div>
      </div>
    );
  }
};
