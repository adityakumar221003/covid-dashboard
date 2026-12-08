package com.cn.covid.dashboard.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateCountryreqDto {
    @NotBlank
    private String countryRegion;

    @NotNull
    @PositiveOrZero
    private Long newCases;

    @NotNull
    @PositiveOrZero
    private Long newDeaths;

    @NotNull
    @PositiveOrZero
    private Long newRecovered;

    private String whoRegion;
}
