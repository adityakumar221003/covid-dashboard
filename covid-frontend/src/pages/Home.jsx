import { useCallback } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard, DataState, MetricGrid, PageHeading } from "../components/commons/AnalyticsPage.jsx";
import useDashboardData from "../hooks/useDashboardData.js";
import {
  getDashboardCountries,
  getDashboardSummary,
  getDashboardTrends,
} from "../services/dashboardServices.js";
import { formatCompact, formatDate, formatNumber } from "../utils/covidFormatters.js";

const Home = () => {
  const loadDashboard = useCallback(async (signal) => {
    const [summary, trends, countriesPage] = await Promise.all([
      getDashboardSummary({ signal }),
      getDashboardTrends({ signal }),
      getDashboardCountries({ page: 0, size: 6, signal }),
    ]);
    return { summary, trends, countries: countriesPage.content };
  }, []);
  const { data, loading, error, retry } = useDashboardData(loadDashboard);

  const metrics = data
    ? [
        { icon: "🦠", title: "Confirmed cases", value: formatNumber(data.summary.confirmedCases), change: "Cumulative reported total" },
        { icon: "📈", title: "Active cases", value: formatNumber(data.summary.activeCases), change: "At latest reported date" },
        { icon: "💚", title: "Recovered cases", value: formatNumber(data.summary.recoveredCases), change: "Cumulative reported total" },
        { icon: "☠️", title: "Deaths", value: formatNumber(data.summary.deaths), change: `${Number(data.summary.deathRate ?? 0).toFixed(2)}% of confirmed cases` },
        { icon: "🌎", title: "Affected countries", value: formatNumber(data.summary.affectedCountries), change: "Reported in the daily dataset" },
      ]
    : [];
  const maxCases = data?.countries[0]?.confirmed || 1;

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 pb-6">
      <PageHeading
        title="Dashboard"
        description="A snapshot of global COVID-19 totals, outcomes, and country records."
        date={data?.summary.latestDate}
      />
      <DataState loading={loading} error={error} onRetry={retry} />
      {data && !error && (
        <>
          <MetricGrid metrics={metrics} columns={5} />
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <ChartCard
              title="Global cases over time"
              description="Cumulative confirmed and recovered cases from day_wise."
              className="xl:col-span-2"
            >
              <div className="h-72 w-full" role="img" aria-label="Cumulative confirmed and recovered COVID-19 cases over time">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.trends} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                    <defs>
                      <linearGradient id="dashboardConfirmedFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#313131" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#303131" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="dashboardRecoveredFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.16} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="#e5e7eb" strokeDasharray="4 4" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} minTickGap={28} tickFormatter={(date) => formatDate(date).slice(0, 6)} />
                    <YAxis axisLine={false} tickLine={false} tickFormatter={formatCompact} />
                    <Tooltip labelFormatter={formatDate} formatter={(value, name) => [formatNumber(value), name]} />
                    <Area type="monotone" dataKey="confirmed" name="Confirmed" stroke="#2f2f30" strokeWidth={2.5} fill="url(#dashboardConfirmedFill)" />
                    <Area type="monotone" dataKey="recovered" name="Recovered" stroke="#10b981" strokeWidth={2.5} fill="url(#dashboardRecoveredFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Highest country totals" description="Largest confirmed counts in country_wise_latest.">
              <div className="space-y-5">
                {data.countries.map((country, index) => (
                  <div key={country.countryRegion}>
                    <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                      <span className="flex min-w-0 items-center gap-3 font-medium text-gray-700">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-[10px] font-bold text-gray-600">{index + 1}</span>
                        <span className="truncate">{country.countryRegion}</span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-gray-900">{formatCompact(country.confirmed)}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
                      <div className="h-full rounded-full bg-gray-600" style={{ width: `${(country.confirmed / maxCases) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </ChartCard>
          </section>
        </>
      )}
    </div>
  );
};

export default Home;
