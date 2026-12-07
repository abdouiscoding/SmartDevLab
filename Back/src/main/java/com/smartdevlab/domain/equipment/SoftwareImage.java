package com.smartdevlab.domain.equipment;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A pre-configured system image the student picks for a computing reservation (PyTorch, ROS, embedded Linux...). */
@Entity
@Table(name = "software_images")
@Getter
@Setter
@NoArgsConstructor
public class SoftwareImage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    /** Container image reference, e.g. pytorch:2.4-cuda12. */
    @Column(nullable = false)
    private String tag;

    @Column(length = 500)
    private String description;

    /** GPU_NODE or IOT_CLUSTER; null means the image runs on any computing resource. */
    @Enumerated(EnumType.STRING)
    private EquipmentType targetType;

    @Column(nullable = false)
    private boolean enabled = true;
}
