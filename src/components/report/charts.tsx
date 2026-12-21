"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const AXIS = { stroke: "var(--muted-foreground)", fontSize: 12 };
const GRID = "var(--border)";

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: { label: string; full: string; score: number } }[] }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="max-w-64 rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="font-medium">{d.full}</p>
      <p className="mt-0.5 tabular-nums text-muted-foreground">
        Score: <span className="font-semibold text-foreground">{d.score}</span> / 10
      </p>
    </div>
  );
}

function TableView({ rows, head }: { rows: { full: string; score: number }[]; head: string }) {
  return (
    <details className="mt-2 text-sm print:hidden">
      <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">Show as table</summary>
      <table className="mt-2 w-full text-left">
        <thead className="text-xs text-muted-foreground">
          <tr>
            <th className="py-1 font-medium">{head}</th>
            <th className="py-1 text-right font-medium">Score</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t">
              <td className="py-1 pr-3">{r.full}</td>
              <td className="py-1 text-right tabular-nums">{r.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** Score per question: one series, one hue, vertical bars on a fixed 0–10 axis. */
export function QuestionScoreChart({ data }: { data: { order: number; text: string; score: number }[] }) {
  const rows = data.map((d) => ({ label: `Q${d.order}`, full: `Q${d.order}. ${d.text}`, score: d.score }));
  return (
    <div>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -20 }} barCategoryGap="30%">
            <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="3 3" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS} />
            <YAxis domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tickLine={false} axisLine={false} tick={AXIS} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.6 }} />
            <Bar dataKey="score" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <TableView rows={rows} head="Question" />
    </div>
  );
}

/** Score per topic: horizontal bars sorted high→low so labels stay readable. */
export function TopicScoreChart({ data }: { data: { topic: string; score: number }[] }) {
  const rows = [...data].sort((a, b) => b.score - a.score).map((d) => ({ label: d.topic, full: d.topic, score: d.score }));
  return (
    <div>
      <div className="w-full" style={{ height: Math.max(140, rows.length * 38 + 30) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 8 }} barCategoryGap="28%">
            <CartesianGrid horizontal={false} stroke={GRID} strokeDasharray="3 3" />
            <XAxis type="number" domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tickLine={false} axisLine={false} tick={AXIS} />
            <YAxis type="category" dataKey="label" width={120} tickLine={false} axisLine={false} tick={AXIS} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.6 }} />
            <Bar dataKey="score" fill="var(--chart-1)" radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <TableView rows={rows} head="Topic" />
    </div>
  );
}
