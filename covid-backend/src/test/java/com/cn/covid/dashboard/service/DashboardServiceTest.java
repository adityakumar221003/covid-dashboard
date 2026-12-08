package com.cn.covid.dashboard.service;

import com.cn.covid.dashboard.dto.UpdateCountryreqDto;
import com.cn.covid.dashboard.entity.CountryWiseLatest;
import com.cn.covid.dashboard.repository.DashboardRepository;
import com.cn.covid.dashboard.repository.DayWiseRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock
    private DashboardRepository dashboardRepository;

    @Mock
    private DayWiseRepository dayWiseRepository;

    @InjectMocks
    private DashboardService dashboardService;

    @Test
    void updateCountryAddsDailyValuesAndRecalculatesDerivedTotals() {
        CountryWiseLatest existing = existingCountry();
        when(dashboardRepository.findActiveByCountryRegionIgnoreCase("Example"))
                .thenReturn(Optional.of(existing));
        when(dashboardRepository.save(existing)).thenReturn(existing);
        when(dashboardRepository.existsByCountryRegionIgnoreCaseAndIdNot("Example", 1L))
                .thenReturn(false);

        dashboardService.updateCountry("Example", updateRequest(5, 2, 3));

        assertEquals(105L, existing.getConfirmed());
        assertEquals(12L, existing.getDeaths());
        assertEquals(33L, existing.getRecovered());
        assertEquals(60L, existing.getActive());
        assertEquals(5L, existing.getNewCases());
        assertEquals(2L, existing.getNewDeaths());
        assertEquals(3L, existing.getNewRecovered());
        assertEquals(12 * 100.0 / 105, existing.getDeathsPer100Cases());
        assertEquals(33 * 100.0 / 105, existing.getRecoveredPer100Cases());
        assertEquals(12 * 100.0 / 33, existing.getDeathsPer100Recovered());
        assertEquals(25L, existing.getOneWeekChange());
        assertEquals(31.25, existing.getOneWeekPercentIncrease());
    }

    @Test
    void addingDeathsDoesNotIncreaseConfirmedAndReducesActive() {
        CountryWiseLatest existing = existingCountry();
        when(dashboardRepository.findActiveByCountryRegionIgnoreCase("Example"))
                .thenReturn(Optional.of(existing));
        when(dashboardRepository.save(existing)).thenReturn(existing);
        when(dashboardRepository.existsByCountryRegionIgnoreCaseAndIdNot("Example", 1L))
                .thenReturn(false);

        dashboardService.updateCountry("Example", updateRequest(0, 2, 0));

        assertEquals(100L, existing.getConfirmed());
        assertEquals(12L, existing.getDeaths());
        assertEquals(58L, existing.getActive());
    }

    @Test
    void addingCasesIncreasesConfirmedAndActive() {
        CountryWiseLatest existing = existingCountry();
        when(dashboardRepository.findActiveByCountryRegionIgnoreCase("Example"))
                .thenReturn(Optional.of(existing));
        when(dashboardRepository.save(existing)).thenReturn(existing);
        when(dashboardRepository.existsByCountryRegionIgnoreCaseAndIdNot("Example", 1L))
                .thenReturn(false);

        dashboardService.updateCountry("Example", updateRequest(5, 0, 0));

        assertEquals(105L, existing.getConfirmed());
        assertEquals(10L, existing.getDeaths());
        assertEquals(65L, existing.getActive());
    }

    @Test
    void updateRejectsRecoveriesThatWouldExceedConfirmedCases() {
        CountryWiseLatest existing = existingCountry();
        when(dashboardRepository.findActiveByCountryRegionIgnoreCase("Example"))
                .thenReturn(Optional.of(existing));
        when(dashboardRepository.existsByCountryRegionIgnoreCaseAndIdNot("Example", 1L))
                .thenReturn(false);

        assertThrows(ResponseStatusException.class,
                () -> dashboardService.updateCountry("Example", updateRequest(0, 0, 61)));
        verify(dashboardRepository, never()).save(any());
    }

    private CountryWiseLatest existingCountry() {
        CountryWiseLatest country = new CountryWiseLatest();
        country.setId(1L);
        country.setCountryRegion("Example");
        country.setConfirmed(100L);
        country.setDeaths(10L);
        country.setRecovered(30L);
        country.setConfirmedLastWeek(80L);
        return country;
    }

    private UpdateCountryreqDto updateRequest(long newCases, long newDeaths, long newRecovered) {
        UpdateCountryreqDto request = new UpdateCountryreqDto();
        request.setCountryRegion("Example");
        request.setNewCases(newCases);
        request.setNewDeaths(newDeaths);
        request.setNewRecovered(newRecovered);
        return request;
    }
}
