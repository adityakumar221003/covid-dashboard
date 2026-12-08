import api from "./api.js";

export const getDashboardSummary = async (config) => {
  const response = await api.get("/api/dashboard/summary", config);
  return response.data;
};

export const getDashboardTrends = async (config) => {
  const response = await api.get("/api/dashboard/trends", config);
  return response.data;
};

export const getDashboardRegions = async (config, includeDeleted = false) => {
  const response = await api.get(
    includeDeleted ? "/api/dashboard/admin/regions" : "/api/dashboard/regions",
    config,
  );
  return response.data;
};

export const getDashboardCountries = async ({
  page = 0,
  size = 10,
  search = "",
  region = "",
  metric = "",
  minValue = "",
  maxValue = "",
  sortBy = "confirmed",
  sortDirection = "desc",
  includeDeleted = false,
  signal,
} = {}) => {
  const response = await api.get(
    includeDeleted ? "/api/dashboard/admin/countries" : "/api/dashboard/countries",
    {
      params: {
        page,
        size,
        search,
        region: region || undefined,
        metric: metric || undefined,
        minValue: minValue === "" ? undefined : minValue,
        maxValue: maxValue === "" ? undefined : maxValue,
        sortBy,
        sortDirection,
      },
      signal,
    },
  );
  return response.data;
};

export const updateDashboardCountry = async (originalCountryRegion, country) => {
  const response = await api.put("/api/dashboard/country", country, {
    params: { originalCountryRegion },
  });
  return response.data;
};
export const deleteCountry = async (countryRegion) => {
  const response = await api.delete("/api/dashboard/country", {
    params: { countryRegion },
  });
  return response.data;
};