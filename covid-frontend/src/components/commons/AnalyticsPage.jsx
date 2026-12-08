import Tile from "./Tile.jsx";
import { formatDate } from "../../utils/covidFormatters.js";

const PageHeading = ({ eyebrow = "COVID-19 Analytics", title, description, date }) => (
  <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
    <div>
      <p className="text-sm font-medium text-gray-500">{eyebrow}</p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
        {title}
      </h1>
      <p className="mt-1 max-w-2xl text-sm text-gray-500">{description}</p>
    </div>
    {date && (
      <span className="inline-flex w-fit items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800">
        <span className="h-2 w-2 rounded-full bg-blue-600" aria-hidden="true" />
        Data through {formatDate(date)}
      </span>
    )}
  </section>
);

const DataState = ({ loading, error, onRetry }) => {
  if (loading) {
    return (
      <p className="rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-600" role="status">
        Loading data from the database…
      </p>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center">
        <p role="alert">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="w-fit rounded-lg border border-red-300 px-3 py-1.5 font-semibold hover:bg-red-100"
        >
          Retry
        </button>
      </div>
    );
  }

  return null;
};

const MetricGrid = ({ metrics, columns = 4 }) => (
  <section
    aria-label="Summary statistics"
    className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
      columns === 5 ? "xl:grid-cols-5" : columns === 3 ? "xl:grid-cols-3" : "xl:grid-cols-4"
    }`}
  >
    {metrics.map((metric) => (
      <Tile
        key={metric.title}
        icon={metric.icon}
        title={metric.title}
        value={metric.value}
        change={metric.change}
      />
    ))}
  </section>
);

const ChartCard = ({ title, description, children, className = "" }) => (
  <article className={`rounded-2xl border border-gray-200 bg-white p-5 shadow-sm  sm:p-6 ${className}`}>
    <div className="mb-5">
      <h2 className="text-base font-semibold text-gray-900">{title}</h2>
      {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
    </div>
    {children}
  </article>
);

export {
  ChartCard,
  DataState,
  MetricGrid,
  PageHeading,
};
