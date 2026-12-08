package com.cn.covid.dashboard.repository;

import com.cn.covid.dashboard.entity.DayWise;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface DayWiseRepository extends JpaRepository<DayWise, LocalDate> {
    Optional<DayWise> findTopByOrderByDateDesc();

    List<DayWise> findAllByOrderByDateAsc();
}
