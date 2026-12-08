import { useCallback } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard, DataState, PageHeading } from "../components/commons/AnalyticsPage.jsx";
import useDashboardData from "../hooks/useDashboardData.js";
import { getDashboardTrends } from "../services/dashboardServices.js";
import { formatCompact, formatDate, formatNumber } from "../utils/covidFormatters.js";

const HistoricalTrends = () => {
  const loadTrends = useCallback((signal) => getDashboardTrends({ signal }), []);
  const { data: trends, loading, error, retry } = useDashboardData(loadTrends);
  const latestDate = trends?.at(-1)?.date;

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 pb-6">
      <PageHeading
        title="Historical Trends"
        description="Explore reported cumulative totals and daily changes from the day_wise dataset."
        date={latestDate}
      />
      <DataState loading={loading} error={error} onRetry={retry} />
      {trends && !error && (
        <>
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <ChartCard title="Cumulative cases and outcomes" description="Confirmed, recovered, and deaths as recorded on each date.">
              <div className="h-80 w-full" role="img" aria-label="Historical cumulative COVID-19 case outcomes">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trends} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                    <CartesianGrid vertical={false} stroke="#e5e7eb" strokeDasharray="4 4" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} minTickGap={28} tickFormatter={(date) => formatDate(date).slice(0, 6)} />
                    <YAxis axisLine={false} tickLine={false} tickFormatter={formatCompact} />
                    <Tooltip labelFormatter={formatDate} formatter={(value, name) => [formatNumber(value), name]} />
                    <Area type="monotone" dataKey="confirmed" name="Confirmed" stroke="#333334" strokeWidth={2.5} fill="#323232" fillOpacity={0.12} />
                    <Area type="monotone" dataKey="recovered" name="Recovered" stroke="#10b981" strokeWidth={2} fill="#10b981" fillOpacity={0.1} />
                    <Area type="monotone" dataKey="deaths" name="Deaths" stroke="#ef4444" strokeWidth={2} fill="#ef4444" fillOpacity={0.08} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="New cases and deaths" description="Daily new_cases and new_deaths values from day_wise.">
              <div className="h-80 w-full" role="img" aria-label="Reported new COVID-19 cases and deaths by date">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trends} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                    <CartesianGrid vertical={false} stroke="#e5e7eb" strokeDasharray="4 4" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} minTickGap={28} tickFormatter={(date) => formatDate(date).slice(0, 6)} />
                    <YAxis axisLine={false} tickLine={false} tickFormatter={formatCompact} />
                    <Tooltip labelFormatter={formatDate} formatter={(value, name) => [formatNumber(value), name]} />
                    <Bar dataKey="newCases" name="New cases" fill="#323232" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="newDeaths" name="New deaths" fill="#f87171" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <h2 className="text-base font-semibold text-gray-900">Daily dataset records</h2>
              <p className="mt-1 text-sm text-gray-500">Most recent dates first; field names map to day_wise.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left text-sm">
                <thead className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500">
                  <tr><th className="pb-3 pr-4 font-medium">Date</th><th className="pb-3 pr-4 text-right font-medium">Confirmed</th><th className="pb-3 pr-4 text-right font-medium">New cases</th><th className="pb-3 pr-4 text-right font-medium">Recovered</th><th className="pb-3 pr-4 text-right font-medium">Deaths</th><th className="pb-3 text-right font-medium">Countries</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {[...trends].reverse().slice(0, 8).map((row) => (
                    <tr key={row.date}>
                      <td className="py-3 pr-4 font-medium text-gray-800">{formatDate(row.date)}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{formatNumber(row.confirmed)}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{formatNumber(row.newCases)}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{formatNumber(row.recovered)}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{formatNumber(row.deaths)}</td>
                      <td className="py-3 text-right tabular-nums">{formatNumber(row.numberOfCountries)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default HistoricalTrends;
