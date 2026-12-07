package com.smartdevlab.repository;

import com.smartdevlab.domain.equipment.SoftwareImage;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SoftwareImageRepository extends JpaRepository<SoftwareImage, Long> {
    List<SoftwareImage> findAllByOrderByNameAsc();

    List<SoftwareImage> findByEnabledTrueOrderByNameAsc();
}
