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
  getDashboardRegions,
  getDashboardSummary,
} from "../services/dashboardServices.js";
import { formatCompact, formatNumber } from "../utils/covidFormatters.js";

const GlobalOverview = () => {
  const loadOverview = useCallback(async (signal) => {
    const [summary, regions, countriesPage] = await Promise.all([
      getDashboardSummary({ signal }),
      getDashboardRegions({ signal }),
      getDashboardCountries({ page: 0, size: 8, signal }),
    ]);
    return { summary, regions, countries: countriesPage.content };
  }, []);
  const { data, loading, error, retry } = useDashboardData(loadOverview);

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 pb-6">
      <PageHeading
        title="Global Overview"
        description="Worldwide totals, regional distribution, and the latest country-level records."
        date={data?.summary.latestDate}
      />
      <DataState loading={loading} error={error} onRetry={retry} />
      {data && !error && (
        <>
          <MetricGrid metrics={[
            { icon: "🦠", title: "Confirmed cases", value: formatNumber(data.summary.confirmedCases), change: "Global cumulative total" },
            { icon: "💚", title: "Recovered", value: formatNumber(data.summary.recoveredCases), change: "Global cumulative total" },
            { icon: "☠️", title: "Deaths", value: formatNumber(data.summary.deaths), change: `${Number(data.summary.deathRate ?? 0).toFixed(2)}% of confirmed` },
            { icon: "🌐", title: "WHO regions", value: formatNumber(data.regions.length), change: "Available in country records" },
          ]} />

          <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <ChartCard title="Confirmed cases by WHO region" description="Regional totals calculated from the country_wise_latest dataset.">
              <div className="h-80 w-full" role="img" aria-label="Confirmed cases by WHO region">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.regions} margin={{ top: 8, right: 8, bottom: 12, left: -12 }}>
                    <CartesianGrid vertical={false} stroke="#e5e7eb" strokeDasharray="4 4" />
                    <XAxis dataKey="whoRegion" axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={58} tick={{ fill: "#6b7280", fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tickFormatter={formatCompact} />
                    <Tooltip formatter={(value) => [formatNumber(value), "Confirmed"]} />
                    <Bar dataKey="confirmed" name="Confirmed" fill="#3c3c3c" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Largest country records" description="Latest country_wise_latest rows, sorted by confirmed cases.">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500">
                    <tr><th className="pb-3 pr-4 font-medium">Country / Region</th><th className="pb-3 pr-4 font-medium">WHO region</th><th className="pb-3 text-right font-medium">Confirmed</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.countries.map((country) => (
                      <tr key={country.countryRegion}>
                        <td className="py-3 pr-4 font-medium text-gray-800">{country.countryRegion}</td>
                        <td className="py-3 pr-4 text-gray-500">{country.whoRegion || "—"}</td>
                        <td className="py-3 text-right tabular-nums text-gray-700">{formatNumber(country.confirmed)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </ChartCard>
          </section>
        </>
      )}
    </div>
  );
};

export default GlobalOverview;
