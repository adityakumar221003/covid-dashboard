package com.cn.covid.dashboard.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;

import java.time.LocalDate;

@Entity
@Table(name = "day_wise")
@Getter
public class DayWise {

    @Id
    private LocalDate date;

    private Long confirmed;

    private Long deaths;

    private Long recovered;

    private Long active;

    private Long newCases;

    private Long newDeaths;

    private Long newRecovered;

    private Integer numberOfCountries;
}
