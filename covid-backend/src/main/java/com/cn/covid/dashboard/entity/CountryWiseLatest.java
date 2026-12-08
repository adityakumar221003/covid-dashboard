package com.cn.covid.dashboard.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "country_wise_latest")
@Getter
@Setter
public class CountryWiseLatest {

    @Id
    private Long id;

    @Column(name = "country_region")
    private String countryRegion;

    private Long confirmed;

    private Long deaths;

    private Long recovered;

    private Long active;

    @Column(name = "new_cases")
    private Long newCases;

    @Column(name = "new_deaths")
    private Long newDeaths;

    @Column(name = "new_recovered")
    private Long newRecovered;

    @Column(name = "deaths_per_100_cases")
    private Double deathsPer100Cases;

    @Column(name = "recovered_per_100_cases")
    private Double recoveredPer100Cases;

    @Column(name = "deaths_per_100_recovered")
    private Double deathsPer100Recovered;

    @Column(name = "confirmed_last_week")
    private Long confirmedLastWeek;

    @Column(name = "one_week_change")
    private Long oneWeekChange;

    @Column(name = "one_week_percent_increase")
    private Double oneWeekPercentIncrease;

    @Column(name = "who_region")
    private String whoRegion;
    @Column(name = "isdeleted")
    private Boolean isDeleted;
}