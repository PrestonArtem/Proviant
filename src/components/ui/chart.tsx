"use client";

import * as React from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  BarChart,
  Bar,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";

// Заглушки для отсутствующих компонентов Shadcn UI Chart
// В реальном приложении эти компоненты должны быть импортированы из соответствующих файлов Shadcn UI
// или определены здесь, если они являются частью этого файла.
// Поскольку их определения не были предоставлены, создаем минимальные заглушки.

export type ChartConfig = Record<string, {
  label?: string;
  color?: string;
  icon?: React.ElementType;
}>;

export const ChartContainer = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    config?: ChartConfig;
    className?: string;
  }
>(({ children, ...props }, ref) => (
  <div ref={ref} {...props}>
    {children}
  </div>
));
ChartContainer.displayName = "ChartContainer";

export const ChartTooltip = ({ ...props }) => <Tooltip {...props} />;
export const ChartTooltipContent = ({ ...props }) => <div {...props} />;


export {
  CartesianGrid,
  Line,
  LineChart,
  BarChart,
  Bar,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  Legend,
  // ChartConfig, // Уже экспортируется как тип
  // ChartContainer, // Уже экспортируется выше
  // ChartTooltip, // Уже экспортируется выше
  // ChartTooltipContent, // Уже экспортируется выше
};