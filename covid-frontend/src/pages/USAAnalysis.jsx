import { useCallback } from "react";
import {
  Bar,
  BarChart,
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
} from "../services/dashboardServices.js";
import { formatCompact, formatNumber } from "../utils/covidFormatters.js";

const isUnitedStates = (country) =>
  ["us", "usa", "united states", "united states of america"]
    .includes(country.countryRegion?.trim().toLowerCase());

const USAAnalysis = () => {
  const loadUsaData = useCallback(async (signal) => {
    const [summary, topCountriesPage, usPage] = await Promise.all([
      getDashboardSummary({ signal }),
      getDashboardCountries({ page: 0, size: 6, signal }),
      getDashboardCountries({ page: 0, size: 10, search: "US", signal }),
    ]);
    const unitedStatesPage = usPage.content.some(isUnitedStates)
      ? usPage
      : await getDashboardCountries({ page: 0, size: 10, search: "United States", signal });
    const countryRecords = [...usPage.content, ...unitedStatesPage.content];
    return {
      summary,
      topCountries: topCountriesPage.content,
      unitedStates: countryRecords.find(isUnitedStates),
    };
  }, []);
  const { data, loading, error, retry } = useDashboardData(loadUsaData);
  const country = data?.unitedStates;
  const globalCaseShare = country && data.summary.confirmedCases
    ? (country.confirmed / data.summary.confirmedCases) * 100
    : 0;
  const comparison = data?.topCountries.map((record) => ({
    country: isUnitedStates(record) ? "United States" : record.countryRegion,
    confirmed: record.confirmed,
  })) ?? [];
  const outcomes = country
    ? [
        { outcome: "Recovered", total: country.recovered },
        { outcome: "Active", total: country.active },
        { outcome: "Deaths", total: country.deaths },
      ]
    : [];

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 pb-6">
      <PageHeading
        title="USA Analysis"
        description="A country-level snapshot from the US row in country_wise_latest."
        date={data?.summary.latestDate}
      />
      <DataState loading={loading} error={error} onRetry={retry} />
      {data && !error && !country && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
          No United States country record was found in the database.
        </p>
      )}
      {data && country && !error && (
        <>
          <MetricGrid metrics={[
            { icon: "🦠", title: "Confirmed cases", value: formatNumber(country.confirmed), change: "Country-wise cumulative total" },
            { icon: "📈", title: "Active cases", value: formatNumber(country.active), change: "Latest country record" },
            { icon: "💚", title: "Recovered", value: formatNumber(country.recovered), change: `${Number(country.recoveredPer100Cases ?? 0).toFixed(2)}% of confirmed cases` },
            { icon: "☠️", title: "Deaths", value: formatNumber(country.deaths), change: `${Number(country.deathsPer100Cases ?? 0).toFixed(2)}% of confirmed cases` },
          ]} />

          <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <ChartCard title="Country case comparison" description="The United States alongside the next-largest country records.">
              <div className="h-80 w-full" role="img" aria-label="Confirmed COVID-19 cases in the United States and other countries">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparison} margin={{ top: 8, right: 8, bottom: 10, left: -12 }}>
                    <CartesianGrid vertical={false} stroke="#e5e7eb" strokeDasharray="4 4" />
                    <XAxis dataKey="country" axisLine={false} tickLine={false} angle={-15} textAnchor="end" height={55} tick={{ fill: "#6b7280", fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tickFormatter={formatCompact} />
                    <Tooltip formatter={(value) => [formatNumber(value), "Confirmed"]} />
                    <Bar dataKey="confirmed" name="Confirmed" fill="#3b3b3b" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="US case status" description="Confirmed cases separated into outcomes from the same country record.">
              <div className="h-80 w-full" role="img" aria-label="United States recovered, active, and death totals">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={outcomes} layout="vertical" margin={{ top: 8, right: 24, bottom: 0, left: 12 }}>
                    <CartesianGrid horizontal={false} stroke="#e5e7eb" strokeDasharray="4 4" />
                    <XAxis type="number" axisLine={false} tickLine={false} tickFormatter={formatCompact} />
                    <YAxis type="category" dataKey="outcome" axisLine={false} tickLine={false} width={72} />
                    <Tooltip formatter={(value) => [formatNumber(value), "Cases"]} />
                    <Bar dataKey="total" name="Cases" fill="#0f766e" radius={[0, 6, 6, 0]} barSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold text-gray-900">Weekly change and global context</h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-gray-50 p-4"><dt className="text-sm text-gray-500">Confirmed last week</dt><dd className="mt-1 text-xl font-bold text-gray-900">{formatNumber(country.confirmedLastWeek)}</dd></div>
              <div className="rounded-xl bg-gray-50 p-4"><dt className="text-sm text-gray-500">One-week increase</dt><dd className="mt-1 text-xl font-bold text-gray-900">{Number(country.oneWeekPercentIncrease ?? 0) >= 0 ? "+" : ""}{Number(country.oneWeekPercentIncrease ?? 0).toFixed(2)}%</dd></div>
              <div className="rounded-xl bg-gray-50 p-4"><dt className="text-sm text-gray-500">Share of global confirmed</dt><dd className="mt-1 text-xl font-bold text-gray-900">{globalCaseShare.toFixed(2)}%</dd></div>
            </dl>
            <p className="mt-4 text-xs text-gray-500">
              The day_wise dataset contains global history only, so this page does not infer a US historical series.
            </p>
          </section>
        </>
      )}
    </div>
  );
};

export default USAAnalysis;
