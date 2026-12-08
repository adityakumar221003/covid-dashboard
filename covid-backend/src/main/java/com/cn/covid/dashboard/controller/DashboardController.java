package com.cn.covid.dashboard.controller;

import com.cn.covid.dashboard.dto.*;
import com.cn.covid.dashboard.entity.CountryWiseLatest;
import com.cn.covid.dashboard.service.DashboardService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
@Validated
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public DashboardSummaryResponseDto getDashboardSummary() {
        return dashboardService.getDashboardSummary();
    }

    @GetMapping("/trends")
    public List<DashboardTrendResponseDto> getDashboardTrends() {
        return dashboardService.getDashboardTrends();
    }

    @GetMapping("/regions")
    public List<DashboardRegionResponseDto> getDashboardRegions() {
        return dashboardService.getDashboardRegions();
    }

    @GetMapping("/admin/regions")
    public List<DashboardRegionResponseDto> getAllDashboardRegions() {
        return dashboardService.getAllDashboardRegions();
    }

    @GetMapping("/countries")
    public Page<DashboardCountryResponseDto> getDashboardCountries(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "10") @Min(1) @Max(100) int size,
            @RequestParam(defaultValue = "") String search,
            @RequestParam(required = false) String region,
            @RequestParam(required = false) String metric,
            @RequestParam(required = false) Double minValue,
            @RequestParam(required = false) Double maxValue,
            @RequestParam(defaultValue = "confirmed") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDirection) {
        return dashboardService.getDashboardCountries(
                page, size, search, region, metric, minValue, maxValue, sortBy, sortDirection);
    }

    @GetMapping("/admin/countries")
    public Page<DashboardCountryResponseDto> getAllDashboardCountries(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "10") @Min(1) @Max(100) int size,
            @RequestParam(defaultValue = "") String search,
            @RequestParam(required = false) String region,
            @RequestParam(required = false) String metric,
            @RequestParam(required = false) Double minValue,
            @RequestParam(required = false) Double maxValue,
            @RequestParam(defaultValue = "confirmed") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDirection) {
        return dashboardService.getDashboardCountries(
                page, size, search, region, metric, minValue, maxValue, sortBy, sortDirection, true);
    }

    @PutMapping("/country")
    public CountryWiseLatest updateCountryData(
            @RequestParam String originalCountryRegion,
            @Valid @RequestBody UpdateCountryreqDto countryreqDto) {
        return dashboardService.updateCountry(originalCountryRegion, countryreqDto);
    }
    @DeleteMapping("/country")
    public void softDelete(@RequestParam String countryRegion) {
        dashboardService.softDeleteCountry(countryRegion);
    }
}
