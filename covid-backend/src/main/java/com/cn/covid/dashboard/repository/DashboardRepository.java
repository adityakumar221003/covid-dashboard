package com.cn.covid.dashboard.repository;


import com.cn.covid.dashboard.entity.CountryWiseLatest;
import com.cn.covid.dashboard.dto.DashboardRegionResponseDto;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DashboardRepository extends JpaRepository<CountryWiseLatest, Long>,
        JpaSpecificationExecutor<CountryWiseLatest> {
    @Query("""
            select c from CountryWiseLatest c
            where (:search = '' or lower(c.countryRegion) like lower(concat('%', :search, '%')))
              and (:whoRegion is null or c.whoRegion = :whoRegion)
            """)
    Page<CountryWiseLatest> searchCountries(
            @Param("search") String search,
            @Param("whoRegion") String whoRegion,
            Pageable pageable);

    @Query("""
            select new com.cn.covid.dashboard.dto.DashboardRegionResponseDto(
                c.whoRegion, sum(c.confirmed), count(c)
            )
            from CountryWiseLatest c
            where c.whoRegion is not null
              and (c.isDeleted = false or c.isDeleted is null)
            group by c.whoRegion
            order by sum(c.confirmed) desc
            """)
    List<DashboardRegionResponseDto> findRegionSummaries();

    @Query("""
            select new com.cn.covid.dashboard.dto.DashboardRegionResponseDto(
                c.whoRegion, sum(c.confirmed), count(c)
            )
            from CountryWiseLatest c
            where c.whoRegion is not null
            group by c.whoRegion
            order by sum(c.confirmed) desc
            """)
    List<DashboardRegionResponseDto> findAllRegionSummaries();

    @Query("""
            select c from CountryWiseLatest c
            where lower(c.countryRegion) = lower(:countryRegion)
              and (c.isDeleted = false or c.isDeleted is null)
            """)
    Optional<CountryWiseLatest> findActiveByCountryRegionIgnoreCase(
            @Param("countryRegion") String countryRegion);

    boolean existsByCountryRegionIgnoreCaseAndIdNot(String countryRegion, Long id);
}
