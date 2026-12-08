package com.cn.covid.dashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class DashboardRegionResponseDto {

    private String whoRegion;
    private Long confirmed;
    private Long countryCount;
}
