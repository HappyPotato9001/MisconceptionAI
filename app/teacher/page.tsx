"use client";
import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { Export, Warmup } from "./Tools";
import { useApi } from "../shared";
import type { analytics } from "../../lib/db";
export default function Teacher() {
  const { code, run, busy, notice } = useApi(),
    [data, set] = useState<Awaited<ReturnType<typeof analytics>>>(),
    [items, show] = useState<{ latex: string; question: string }[]>([]);
  useEffect(() => {
    run("teacher/analytics", {}, set);
  }, [code]);
  return (
    <>
      <div className="row">
        <h1>Class insights</h1>
        {data && <Export data={data} code={code} />}
      </div>
      {data?.temporary && (
        <small>Temporary demo data · resets when the server restarts</small>
      )}
      <p>{code} · Anonymous submissions · Last 7 days</p>
      {notice}
      {data && (
        <>
          <div className="grid md:grid-cols-3 gap-4 my-6">
            {[
              "Weekly diagnoses",
              "Top misconception",
              "Self-resolution rate",
            ].map((k, i) => (
              <section key={k} className="card">
                <p>{k}</p>
                <h2>
                  {[data.total, data.rank[0]?.name || "—", data.rate + "%"][i]}
                </h2>
              </section>
            ))}
          </div>
          <div className="split">
            <section className="card">
              <h2>Top class misconceptions</h2>
              <p>Count and share of weekly submissions</p>
              <ResponsiveContainer width="100%" height={290}>
                <BarChart
                  data={data.rank.slice(0, 5)}
                  layout="vertical"
                  margin={{ right: 75 }}
                >
                  <XAxis type="number" hide domain={[0, 100]} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={125}
                    tick={{ fontSize: 12 }}
                  />
                  <Bar
                    dataKey="pct"
                    fill="#4775f6"
                    radius={5}
                    barSize={21}
                    label={{
                      position: "right",
                      fontSize: 12,
                      formatter: (_: unknown, i?: number) => String(_) + "%",
                    }}
                  />
                  <Tooltip />
                </BarChart>
              </ResponsiveContainer>
              {data.rank.slice(0, 5).map((r) => (
                <small key={r.skill}>
                  {r.name} · {r.n} ({r.pct}%)
                </small>
              ))}
            </section>
            <section className="card">
              <h2>Misconception trends</h2>
              <p>Daily share of submissions · 14 days</p>
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={data.trend}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="day" fontSize={11} />
                  <YAxis unit="%" width={42} fontSize={11} />
                  <Tooltip />
                  <Legend />
                  {data.rank.slice(0, 3).map((r, i) => (
                    <Line
                      key={r.skill}
                      dataKey={r.name}
                      stroke={["#3864ef", "#0a9983", "#ef9041"][i]}
                      strokeWidth={3}
                      dot={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </section>
          </div>
          <section className="card mt-5">
            <Warmup key={JSON.stringify(items)} items={items} />
            <button
              disabled={!data.rank.length || busy}
              className="primary mt-4"
              onClick={() => run("teacher/warmup", {}, (r) => show(r.items))}
            >
              Generate warm-up
            </button>
          </section>
        </>
      )}
    </>
  );
}
