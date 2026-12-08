package com.cn.covid.dashboard.dto;

import com.cn.covid.dashboard.entity.DayWise;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDate;

@Getter
@AllArgsConstructor
public class DashboardTrendResponseDto {

    private LocalDate date;
    private Long confirmed;
    private Long recovered;
    private Long deaths;
    private Long active;
    private Long newCases;
    private Long newDeaths;
    private Long newRecovered;
    private Integer numberOfCountries;

    public static DashboardTrendResponseDto from(DayWise dayWise) {
        return new DashboardTrendResponseDto(
                dayWise.getDate(),
                dayWise.getConfirmed(),
                dayWise.getRecovered(),
                dayWise.getDeaths(),
                dayWise.getActive(),
                dayWise.getNewCases(),
                dayWise.getNewDeaths(),
                dayWise.getNewRecovered(),
                dayWise.getNumberOfCountries()
        );
    }
}
