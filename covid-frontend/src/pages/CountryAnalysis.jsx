import { useCallback, useState } from "react";
import {
  DataState,
  PageHeading,
} from "../components/commons/AnalyticsPage.jsx";
import useDashboardData from "../hooks/useDashboardData.js";
import {
  deleteCountry,
  getDashboardCountries,
  getDashboardRegions,
  updateDashboardCountry,
} from "../services/dashboardServices.js";
import { formatNumber } from "../utils/covidFormatters.js";
import { getLoginResponse } from "../services/authStorage.js";

const PAGE_SIZE = 10;
const NUMERIC_FIELDS = [
  ["confirmed", "Confirmed cases"],
  ["deaths", "Deaths"],
  ["recovered", "Recovered"],
  ["active", "Active cases"],
  ["newCases", "New cases"],
  ["newDeaths", "New deaths"],
  ["newRecovered", "New recovered"],
  ["deathsPer100Cases", "Deaths per 100 cases"],
  ["recoveredPer100Cases", "Recovered per 100 cases"],
  ["deathsPer100Recovered", "Deaths per 100 recovered"],
  ["confirmedLastWeek", "Confirmed last week"],
  ["oneWeekChange", "One-week change"],
  ["oneWeekPercentIncrease", "One-week percent increase"],
];
const SORT_FIELDS = [
  ["countryRegion", "Country name"],
  ["whoRegion", "WHO region"],
  ...NUMERIC_FIELDS,
];
const getCountryPreview = (country) => {
  if (!country) {
    return null;
  }

  const confirmed = Number(country.confirmed ?? 0) + Number(country.newCases ?? 0);
  const deaths = Number(country.deaths ?? 0) + Number(country.newDeaths ?? 0);
  const recovered = Number(country.recovered ?? 0) + Number(country.newRecovered ?? 0);
  const confirmedLastWeek = Number(country.confirmedLastWeek ?? 0);

  return {
    confirmed,
    deaths,
    recovered,
    active: confirmed - deaths - recovered,
    deathsPer100Cases: confirmed === 0 ? 0 : (deaths * 100) / confirmed,
    recoveredPer100Cases: confirmed === 0 ? 0 : (recovered * 100) / confirmed,
    deathsPer100Recovered: recovered === 0 ? 0 : (deaths * 100) / recovered,
    oneWeekChange: confirmed - confirmedLastWeek,
    oneWeekPercentIncrease:
      confirmedLastWeek === 0
        ? 0
        : ((confirmed - confirmedLastWeek) * 100) / confirmedLastWeek,
  };
};

const CountryAnalysis = () => {
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("");
  const [metric, setMetric] = useState("");
  const [minValue, setMinValue] = useState("");
  const [maxValue, setMaxValue] = useState("");
  const [sortBy, setSortBy] = useState("confirmed");
  const [sortDirection, setSortDirection] = useState("desc");
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [page, setPage] = useState(0);
  const [editingCountry, setEditingCountry] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const loginResponse = getLoginResponse();
  const isAdmin = loginResponse?.userResponseDto?.role === "ADMIN";

  const loadCountries = useCallback(
    async (signal) => {
      const [regions, countriesPage] = await Promise.all([
        getDashboardRegions({ signal }, isAdmin && includeDeleted),
        getDashboardCountries({
          page,
          size: PAGE_SIZE,
          search,
          region,
          metric,
          minValue,
          maxValue,
          sortBy,
          sortDirection,
          includeDeleted: isAdmin && includeDeleted,
          signal,
        }),
      ]);
      return { regions, countriesPage };
    },
    [includeDeleted, isAdmin, maxValue, metric, minValue, page, region, search, sortBy, sortDirection],
  );
  const { data, loading, error, retry } = useDashboardData(loadCountries);
  const countriesPage = data?.countriesPage;
  const countries = countriesPage?.content ?? [];
  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    setPage(0);
  };

  const handleRegionChange = (event) => {
    setRegion(event.target.value);
    setPage(0);
  };

  const editCountryDetails = (country) => {
    setSaveError("");
    setEditingCountry({
      ...country,
      originalCountryRegion: country.countryRegion,
      newCases: 0,
      newDeaths: 0,
      newRecovered: 0,
    });
  };
  const handleCancel = () => {
    if (!isSaving && !isDeleting) {
      setEditingCountry(null);
      setSaveError("");
    }
  };

  const deleteRecord = async (country) => {
    if (!window.confirm(`Delete ${country.countryRegion} from the dashboard?`)) {
      return;
    }

    setIsDeleting(true);
    setSaveError("");
    try {
      await deleteCountry(country.countryRegion);
      setEditingCountry(null);
      setPage(0);
      retry();
    } catch (error) {
      setSaveError(
        error.response?.data?.message ||
          error.response?.data?.detail ||
          error.message ||
          "Unable to delete this country. Please try again.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (isSaving || isDeleting) {
      return;
    }

    const newCases = Number(editingCountry.newCases);
    const newDeaths = Number(editingCountry.newDeaths);
    const newRecovered = Number(editingCountry.newRecovered);
    const preview = getCountryPreview(editingCountry);
    if (
      !editingCountry.countryRegion.trim() ||
      [newCases, newDeaths, newRecovered].some(
        (value) => !Number.isSafeInteger(value) || value < 0,
      ) ||
      preview.deaths + preview.recovered > preview.confirmed
    ) {
      setSaveError(
        "Enter a country name and valid counts. Deaths and recoveries cannot exceed confirmed cases.",
      );
      return;
    }

    setIsSaving(true);
    setSaveError("");
    try {
      await updateDashboardCountry(editingCountry.originalCountryRegion, {
        countryRegion: editingCountry.countryRegion.trim(),
        whoRegion: editingCountry.whoRegion?.trim() || null,
        newCases,
        newDeaths,
        newRecovered,
      });
      setEditingCountry(null);
      setSearch("");
      setRegion("");
      setMetric("");
      setMinValue("");
      setMaxValue("");
      setPage(0);
      retry();
    } catch (error) {
      setSaveError(
        error.response?.data?.message ||
          error.response?.data?.detail ||
          error.message ||
          "Unable to save country changes. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setEditingCountry((prev) => ({
      ...prev,
      [name]: value,
    }));
  };
  const countryPreview = getCountryPreview(editingCountry);
  return (
    <div className="mx-auto max-w-[1440px] space-y-6 pb-6">
      <PageHeading
        title="Country Analysis"
        description="Search and compare the latest country_wise_latest dataset records."
      />

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex-1">
            <span className="mb-1 block text-xs font-medium text-gray-600">
              Search country or WHO region
            </span>
            <input
              type="search"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search country or WHO region"
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">
              WHO region
            </span>
            <select
              value={region}
              onChange={handleRegionChange}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-64"
            >
              <option value="">All regions</option>
              {data?.regions.map(({ whoRegion }) => (
                <option key={whoRegion} value={whoRegion}>
                  {whoRegion}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">
              Filter metric
            </span>
            <select
              value={metric}
              onChange={(event) => {
                setMetric(event.target.value);
                setMinValue("");
                setMaxValue("");
                setPage(0);
              }}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">No metric filter</option>
              {NUMERIC_FIELDS.map(([field, label]) => (
                <option key={field} value={field}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <div>
            <span className="mb-1 block text-xs font-medium text-gray-600">
              Metric range
            </span>
            <div className="flex gap-2">
              <input
                type="number"
                aria-label="Minimum metric value"
                placeholder="Min"
                min={1}
                max={187}
                value={minValue}
                onChange={(event) => {
                  setMinValue(event.target.value);
                  setPage(0);
                }}
                disabled={!metric}
                className="min-w-0 w-1/2 rounded-lg border border-gray-300 px-3 py-2.5 text-sm disabled:bg-gray-100"
              />
              <input
                type="number"
                aria-label="Maximum metric value"
                placeholder="Max"
                  min={1}
                max={187}
                value={maxValue}
                onChange={(event) => {
                  setMaxValue(event.target.value);
                  setPage(0);
                }}
                disabled={!metric}
                className="min-w-0 w-1/2 rounded-lg border border-gray-300 px-3 py-2.5 text-sm disabled:bg-gray-100"
              />
            </div>
          </div>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">
              Sort by
            </span>
            <select
              value={sortBy}
              onChange={(event) => {
                setSortBy(event.target.value);
                setPage(0);
              }}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              {SORT_FIELDS.map(([field, label]) => (
                <option key={field} value={field}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-gray-600">
              Sort direction
            </span>
            <select
              value={sortDirection}
              onChange={(event) => {
                setSortDirection(event.target.value);
                setPage(0);
              }}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="desc">Highest first</option>
              <option value="asc">Lowest first</option>
            </select>
          </label>
        </div>
        {isAdmin && (
          <label className="mb-5 flex w-fit items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={includeDeleted}
              onChange={(event) => {
                setIncludeDeleted(event.target.checked);
                setPage(0);
              }}
              className="h-4 w-4 rounded border-gray-300 text-blue-600"
            />
            Include soft-deleted country records
          </label>
        )}

        <DataState loading={loading} error={error} onRetry={retry} />
        {!loading && !error && countriesPage && (
          <>
            <p className="mb-3 text-sm text-gray-500" aria-live="polite">
              Showing {countries.length} of {countriesPage.totalElements}{" "}
              country records
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="pb-3 pr-4 font-medium">Country / Region</th>
                    <th className="pb-3 pr-4 font-medium">WHO region</th>
                    <th className="pb-3 pr-4 text-right font-medium">
                      Confirmed total (calculated)
                    </th>
                    <th className="pb-3 pr-4 text-right font-medium">Active</th>
                    <th className="pb-3 pr-4 text-right font-medium">
                      Recovered
                    </th>
                    <th className="pb-3 pr-4 text-right font-medium">Deaths</th>
                    <th className="pb-3 text-right font-medium">
                      1-week change
                    </th>
                    {isAdmin && (
                      <th className="pb-3 text-right font-medium">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {countries.map((country) => (
                    <tr
                      key={country.countryRegion}
                      className="hover:bg-gray-50"
                    >
                      <td className="py-3 pr-4 font-semibold text-gray-800">
                        <span>{country.countryRegion}</span>
                        {isAdmin && country.isDeleted && (
                          <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                            Deleted
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-gray-500">
                        {country.whoRegion || "—"}
                      </td>
                      <td className="py-3 pr-4 text-right tabular-nums">
                        {formatNumber(country.confirmed)}
                      </td>
                      <td className="py-3 pr-4 text-right tabular-nums">
                        {formatNumber(country.active)}
                      </td>
                      <td className="py-3 pr-4 text-right tabular-nums">
                        {formatNumber(country.recovered)}
                      </td>
                      <td className="py-3 pr-4 text-right tabular-nums">
                        {formatNumber(country.deaths)}
                      </td>
                      <td className="py-3 text-right tabular-nums">
                        <span className="font-medium text-amber-700">
                          {Number(country.oneWeekPercentIncrease ?? 0) >= 0
                            ? "+"
                            : ""}
                          {Number(country.oneWeekPercentIncrease ?? 0).toFixed(
                            2,
                          )}
                          %
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="py-3 text-right tabular-nums">
                          {!country.isDeleted && (
                            <button
                              type="button"
                              onClick={() => editCountryDetails(country)}
                              aria-label={`Edit ${country.countryRegion}`}
                              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
                            >
                              ✍🏻
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                  {countries.length === 0 && (
                    <tr>
                      <td
                        colSpan={
                          isAdmin ? 8 : 7
                        }
                        className="py-10 text-center text-gray-500"
                      >
                        No country records match these filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="mt-5 flex items-center justify-between gap-3">
              <p className="text-xs text-gray-500">
                Page{" "}
                {countriesPage.totalPages === 0 ? 0 : countriesPage.number + 1}{" "}
                of {countriesPage.totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={countriesPage.first}
                  onClick={() => setPage((current) => Math.max(0, current - 1))}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={countriesPage.last}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Edit Dialog */}








      
      {/* Edit Dialog */}

      {editingCountry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSave}
            className="flex w-full max-w-2xl max-h-[90vh] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b px-6 py-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  Edit Country Data
                </h2>

                <p className="text-sm text-gray-500">
                  Update COVID-19 statistics
                </p>
              </div>

              <button
                type="button"
                onClick={handleCancel}
                disabled={isSaving || isDeleting}
                className="text-2xl text-gray-400 hover:text-gray-700"
              >
                &times;
              </button>
            </div>

            {/* Scrollable Form */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              <div className="space-y-5">
                {saveError && (
                  <p
                    role="alert"
                    className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {saveError}
                  </p>
                )}

                {/* Country */}
                <div className="flex items-center">
                  <img
                    className="mr-2 h-7 w-7"
                    src="https://cdn-icons-png.flaticon.com/128/318/318476.png"
                    alt=""
                  />

                  <h2 className="text-xl font-semibold">
                    {editingCountry.countryRegion}
                  </h2>
                </div>

                {/* Country Region */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Country Region
                  </label>

                  <input
                    type="text"
                    name="countryRegion"
                    required
                    value={editingCountry.countryRegion ?? ""}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* WHO Region */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    WHO Region
                  </label>

                  <input
                    type="text"
                    name="whoRegion"
                    value={editingCountry.whoRegion ?? ""}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Confirmed */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Confirmed
                  </label>

                  <input
                    type="number"
                    readOnly
                    value={countryPreview.confirmed}
                    className="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-gray-600"
                  />
                </div>

                {/* Deaths */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Deaths
                  </label>

                  <input
                    type="number"
                    readOnly
                    value={countryPreview.deaths}
                    className="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-gray-600"
                  />
                </div>

                {/* Recovered */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Recovered
                  </label>

                  <input
                    type="number"
                    readOnly
                    value={countryPreview.recovered}
                    className="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-gray-600"
                  />
                </div>

                {/* Active */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-500">
                    Active
                  </label>

                  <input
                    type="number"
                    value={countryPreview.active}
                    readOnly
                    className="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-gray-500 outline-none"
                  />
                </div>

                {/* New Cases */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Additional new cases
                  </label>

                  <input
                    type="number"
                    name="newCases"
                    min="0"
                    step="1"
                    required
                    value={editingCountry.newCases ?? ""}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* New Deaths */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Additional deaths
                  </label>

                  <input
                    type="number"
                    name="newDeaths"
                    min="0"
                    step="1"
                    required
                    value={editingCountry.newDeaths ?? ""}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* New Recovered */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Additional recoveries
                  </label>

                  <input
                    type="number"
                    name="newRecovered"
                    min="0"
                    step="1"
                    required
                    value={editingCountry.newRecovered ?? ""}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Deaths Per 100 Cases */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-500">
                    Deaths Per 100 Cases
                  </label>

                  <input
                    type="number"
                    value={countryPreview.deathsPer100Cases.toFixed(2)}
                    readOnly
                    className="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-gray-500 outline-none"
                  />
                </div>

                {/* Recovered Per 100 Cases */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-500">
                    Recovered Per 100 Cases
                  </label>

                  <input
                    type="number"
                    value={countryPreview.recoveredPer100Cases.toFixed(2)}
                    readOnly
                    className="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-gray-500 outline-none"
                  />
                </div>

                {/* Deaths Per 100 Recovered */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-500">
                    Deaths Per 100 Recovered
                  </label>

                  <input
                    type="number"
                    value={countryPreview.deathsPer100Recovered.toFixed(2)}
                    readOnly
                    className="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-gray-500 outline-none"
                  />
                </div>

                {/* Confirmed Last Week */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-500">
                    Confirmed Last Week
                  </label>

                  <input
                    type="number"
                    value={editingCountry.confirmedLastWeek ?? ""}
                    readOnly
                    className="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-gray-500 outline-none"
                  />
                </div>

                {/* One Week Change */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-500">
                    One Week Change
                  </label>

                  <input
                    type="number"
                    value={countryPreview.oneWeekChange}
                    readOnly
                    className="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-gray-500 outline-none"
                  />
                </div>

                {/* One Week Percent Increase */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-500">
                    One Week Percent Increase
                  </label>

                  <input
                    type="number"
                    value={countryPreview.oneWeekPercentIncrease.toFixed(2)}
                    readOnly
                    className="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-gray-500 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex shrink-0 justify-between gap-3 border-t bg-gray-50 px-6 py-4">
              <div className="">
                <button
                  type="button"
                  onClick={() => deleteRecord(editingCountry)}
                  disabled={isDeleting || isSaving}
                  className="rounded-lg bg-red-500 px-5 py-2 font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isDeleting ? "Deleting..." : "Delete Record"}
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={isSaving || isDeleting}
                  className="rounded-lg border border-gray-300 px-5 py-2 font-medium text-gray-700 hover:bg-gray-100"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSaving || isDeleting}
                  className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default CountryAnalysis;
