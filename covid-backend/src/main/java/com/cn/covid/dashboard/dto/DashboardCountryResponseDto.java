package com.cn.covid.dashboard.dto;

import com.cn.covid.dashboard.entity.CountryWiseLatest;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class DashboardCountryResponseDto {

    private String countryRegion;
    private Long confirmed;
    private Long recovered;
    private Long deaths;
    private Long active;
    private Long newCases;
    private Long newDeaths;
    private Long newRecovered;
    private Double deathsPer100Cases;
    private Double recoveredPer100Cases;
    private Double deathsPer100Recovered;
    private Long confirmedLastWeek;
    private Long oneWeekChange;
    private Double oneWeekPercentIncrease;
    private String whoRegion;
    private Boolean isDeleted;

    public static DashboardCountryResponseDto from(CountryWiseLatest country) {
        return new DashboardCountryResponseDto(
                country.getCountryRegion(),
                country.getConfirmed(),
                country.getRecovered(),
                country.getDeaths(),
                country.getActive(),
                country.getNewCases(),
                country.getNewDeaths(),
                country.getNewRecovered(),
                country.getDeathsPer100Cases(),
                country.getRecoveredPer100Cases(),
                country.getDeathsPer100Recovered(),
                country.getConfirmedLastWeek(),
                country.getOneWeekChange(),
                country.getOneWeekPercentIncrease(),
                country.getWhoRegion(),
                Boolean.TRUE.equals(country.getIsDeleted())
        );
    }
}
