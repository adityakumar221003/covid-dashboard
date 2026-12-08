package com.cn.covid.dashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDate;

@Getter
@AllArgsConstructor
public class DashboardSummaryResponseDto {

    private LocalDate latestDate;
    private Long confirmedCases;
    private Long deaths;
    private Long recoveredCases;
    private Long activeCases;
    private Long affectedCountries;
    private Double deathRate;
}
