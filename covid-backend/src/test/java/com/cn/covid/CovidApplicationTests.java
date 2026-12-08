package com.cn.covid;

import com.cn.covid.dashboard.service.DashboardService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;

@SpringBootTest
class CovidApplicationTests {

	@Autowired
	private DashboardService dashboardService;

	@Test
	void contextLoads() {
	}

	@Test
	void dashboardQueriesReadTheConfiguredDatabase() {
		assertNotNull(dashboardService.getDashboardSummary().getLatestDate());
		assertFalse(dashboardService.getDashboardTrends().isEmpty());
		assertNotNull(dashboardService.getDashboardCountries(0, 10, "", null));
		assertNotNull(dashboardService.getDashboardCountries(
				0, 10, "", null, "confirmed", 0.0, 10_000_000_000.0, "deaths", "asc"));
		assertNotNull(dashboardService.getDashboardRegions());
	}
}
