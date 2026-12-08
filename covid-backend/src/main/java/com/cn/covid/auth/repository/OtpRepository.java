package com.cn.covid.auth.repository;


import com.cn.covid.auth.entity.Otp;
import org.springframework.data.jpa.repository.JpaRepository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface OtpRepository extends JpaRepository<Otp, Long> {

    @Query("select o from Otp o where o.userId = :userId and o.used = false "
            + "and ((:purpose = 'LOGIN' and (o.purpose = 'LOGIN' or o.purpose is null)) "
            + "or o.purpose = :purpose) order by o.createdAt desc")
    List<Otp> findUnusedByUserAndPurpose(
            @Param("userId") Long userId,
            @Param("purpose") String purpose);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Otp o where o.email = :email and o.used = false "
            + "and ((:purpose = 'LOGIN' and (o.purpose = 'LOGIN' or o.purpose is null)) "
            + "or o.purpose = :purpose) order by o.createdAt desc")
    java.util.List<Otp> findUnusedByEmailAndPurposeForUpdate(
            @Param("email") String email,
            @Param("purpose") String purpose);
}
