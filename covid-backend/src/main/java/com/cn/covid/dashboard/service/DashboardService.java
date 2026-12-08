package com.cn.covid.dashboard.service;

import com.cn.covid.dashboard.dto.*;
import com.cn.covid.dashboard.entity.CountryWiseLatest;
import com.cn.covid.dashboard.entity.DayWise;
import com.cn.covid.dashboard.repository.DayWiseRepository;
import com.cn.covid.dashboard.repository.DashboardRepository;
import com.cn.covid.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private static final Set<String> NUMERIC_COUNTRY_FIELDS = Set.of(
            "confirmed", "deaths", "recovered", "active", "newCases", "newDeaths",
            "newRecovered", "deathsPer100Cases", "recoveredPer100Cases",
            "deathsPer100Recovered", "confirmedLastWeek", "oneWeekChange",
            "oneWeekPercentIncrease");

    private final DashboardRepository dashboardRepository;
    private final DayWiseRepository dayWiseRepository;

    public DashboardSummaryResponseDto getDashboardSummary() {
        DayWise latest = dayWiseRepository.findTopByOrderByDateDesc()
                .orElseThrow(() -> new IllegalStateException("No global daily summary records are available."));
        Long confirmedCases = valueOrZero(latest.getConfirmed());
        Long deaths = valueOrZero(latest.getDeaths());
        Long recoveredCases = valueOrZero(latest.getRecovered());
        Long activeCases = valueOrZero(latest.getActive());
        Long affectedCountries = latest.getNumberOfCountries() == null
                ? 0L
                : latest.getNumberOfCountries().longValue();

        Double deathRate = confirmedCases == 0
                ? 0.0
                : (deaths.doubleValue() / confirmedCases) * 100;

        return new DashboardSummaryResponseDto(
                latest.getDate(),
                confirmedCases,
                deaths,
                recoveredCases,
                activeCases,
                affectedCountries,
                deathRate
        );
    }

    public List<DashboardTrendResponseDto> getDashboardTrends() {
        return dayWiseRepository.findAllByOrderByDateAsc().stream()
                .map(DashboardTrendResponseDto::from)
                .toList();
    }

    public Page<DashboardCountryResponseDto> getDashboardCountries(
            int page, int size, String search, String whoRegion) {
        return getDashboardCountries(
                page, size, search, whoRegion, null, null, null, "confirmed", "desc");
    }

    public Page<DashboardCountryResponseDto> getDashboardCountries(
            int page,
            int size,
            String search,
            String whoRegion,
            String metric,
            Double minValue,
            Double maxValue,
            String sortBy,
            String sortDirection) {
        return getDashboardCountries(
                page, size, search, whoRegion, metric, minValue, maxValue, sortBy, sortDirection, false);
    }

    public Page<DashboardCountryResponseDto> getDashboardCountries(
            int page,
            int size,
            String search,
            String whoRegion,
            String metric,
            Double minValue,
            Double maxValue,
            String sortBy,
            String sortDirection,
            boolean includeDeleted) {
        if (page < 0) {
            throw new IllegalArgumentException("Page must be zero or greater.");
        }
        if (size < 1 || size > 100) {
            throw new IllegalArgumentException("Page size must be between 1 and 100.");
        }
        if ((minValue != null || maxValue != null)
                && (metric == null || !NUMERIC_COUNTRY_FIELDS.contains(metric))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a valid numeric field to filter.");
        }
        if (minValue != null && maxValue != null && minValue > maxValue) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Minimum value cannot exceed maximum value.");
        }
        if (metric != null && !NUMERIC_COUNTRY_FIELDS.contains(metric)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a valid numeric field to filter.");
        }

        Set<String> sortableFields = Set.of("countryRegion", "whoRegion");
        if (!NUMERIC_COUNTRY_FIELDS.contains(sortBy) && !sortableFields.contains(sortBy)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a valid country field to sort by.");
        }
        Sort.Direction direction = switch (sortDirection.toLowerCase()) {
            case "asc" -> Sort.Direction.ASC;
            case "desc" -> Sort.Direction.DESC;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sort direction must be asc or desc.");
        };

        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));
        Specification<CountryWiseLatest> specification = (root, query, criteriaBuilder) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            String normalizedSearch = search == null ? "" : search.trim().toLowerCase();
            if (!normalizedSearch.isEmpty()) {
                String searchPattern = "%" + normalizedSearch + "%";
                predicates.add(criteriaBuilder.or(
                        criteriaBuilder.like(criteriaBuilder.lower(root.get("countryRegion")), searchPattern),
                        criteriaBuilder.like(criteriaBuilder.lower(root.get("whoRegion")), searchPattern)));
            }
            if (whoRegion != null && !whoRegion.isBlank()) {
                predicates.add(criteriaBuilder.equal(root.get("whoRegion"), whoRegion.trim()));
            }
            if (!includeDeleted) {
                predicates.add(criteriaBuilder.or(
                        criteriaBuilder.isFalse(root.get("isDeleted")),
                        criteriaBuilder.isNull(root.get("isDeleted"))));
            }
            if (metric != null && (minValue != null || maxValue != null)) {
                var numericField = root.get(metric).as(Double.class);
                if (minValue != null) {
                    predicates.add(criteriaBuilder.ge(numericField, minValue));
                }
                if (maxValue != null) {
                    predicates.add(criteriaBuilder.le(numericField, maxValue));
                }
            }
            return criteriaBuilder.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };

        return dashboardRepository.findAll(specification, pageable)
                .map(DashboardCountryResponseDto::from);
    }

    public List<DashboardRegionResponseDto> getDashboardRegions() {
        return dashboardRepository.findRegionSummaries();
    }

    public List<DashboardRegionResponseDto> getAllDashboardRegions() {
        return dashboardRepository.findAllRegionSummaries();
    }

    private Long valueOrZero(Long value) {
        return value == null ? 0L : value;
    }
    public CountryWiseLatest updateCountry(
            String originalCountryRegion,
            UpdateCountryreqDto countryreqDto) {

        CountryWiseLatest existingCountryData = dashboardRepository
                .findActiveByCountryRegionIgnoreCase(originalCountryRegion)
                .orElse(null);

        if (existingCountryData == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No country record found."
            );
        }

        // Basic validation
        if (countryreqDto.getCountryRegion() == null
                || countryreqDto.getCountryRegion().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Country region cannot be empty."
            );
        }

        // Country name must be unique
        if (dashboardRepository.existsByCountryRegionIgnoreCaseAndIdNot(
                countryreqDto.getCountryRegion().trim(),
                existingCountryData.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A country with that name already exists."
            );
        }

        if (countryreqDto.getNewCases() < 0
                || countryreqDto.getNewDeaths() < 0
                || countryreqDto.getNewRecovered() < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Daily COVID statistics cannot be negative."
            );
        }

        long confirmed;
        long deaths;
        long recovered;
        try {
            confirmed = Math.addExact(valueOrZero(existingCountryData.getConfirmed()), countryreqDto.getNewCases());
            deaths = Math.addExact(valueOrZero(existingCountryData.getDeaths()), countryreqDto.getNewDeaths());
            recovered = Math.addExact(valueOrZero(existingCountryData.getRecovered()), countryreqDto.getNewRecovered());
        } catch (ArithmeticException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "COVID statistics exceed the supported range."
            );
        }

        if (recovered > confirmed || deaths > confirmed - recovered) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Deaths and recovered cases cannot exceed confirmed cases.");
        }

        /*
         * Update raw values
         */
        existingCountryData.setCountryRegion(
                countryreqDto.getCountryRegion().trim()
        );

        existingCountryData.setWhoRegion(
                countryreqDto.getWhoRegion() == null
                        || countryreqDto.getWhoRegion().isBlank()
                        ? null
                        : countryreqDto.getWhoRegion().trim()
        );

        existingCountryData.setConfirmed(confirmed);
        existingCountryData.setDeaths(deaths);
        existingCountryData.setRecovered(recovered);

        long active = confirmed - deaths - recovered;

        existingCountryData.setActive(active);

        existingCountryData.setNewCases(
                countryreqDto.getNewCases()
        );

        existingCountryData.setNewDeaths(
                countryreqDto.getNewDeaths()
        );

        existingCountryData.setNewRecovered(
                countryreqDto.getNewRecovered()
        );

        existingCountryData.setDeathsPer100Cases(
                confirmed == 0
                        ? 0
                        : deaths * 100.0 / confirmed
        );

        existingCountryData.setRecoveredPer100Cases(
                confirmed == 0
                        ? 0
                        : recovered * 100.0 / confirmed
        );

        existingCountryData.setDeathsPer100Recovered(
                recovered == 0
                        ? 0
                        : deaths * 100.0 / recovered
        );

        Long confirmedLastWeek =
                existingCountryData.getConfirmedLastWeek();

        if (confirmedLastWeek != null && confirmedLastWeek >= 0) {

            long oneWeekChange =
                    confirmed - confirmedLastWeek;

            existingCountryData.setOneWeekChange(
                    oneWeekChange
            );

            double oneWeekPercentIncrease =
                    confirmedLastWeek == 0
                            ? 0
                            : oneWeekChange * 100.0 / confirmedLastWeek;

            existingCountryData.setOneWeekPercentIncrease(
                    oneWeekPercentIncrease
            );

        } else {

            existingCountryData.setOneWeekChange(0L);
            existingCountryData.setOneWeekPercentIncrease(0.0);
        }

        return dashboardRepository.save(existingCountryData);
    }
    public void softDeleteCountry(String countryRegion) {
        CountryWiseLatest existingRecord = dashboardRepository
                .findActiveByCountryRegionIgnoreCase(countryRegion)
                .orElseThrow(() -> new ResourceNotFoundException("No record found"));
        existingRecord.setIsDeleted(true);
        dashboardRepository.save(existingRecord);
    }


}
