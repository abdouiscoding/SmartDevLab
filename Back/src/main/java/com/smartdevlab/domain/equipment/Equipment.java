package com.smartdevlab.domain.equipment;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** CLASS DIAGRAM: Equipment (name, type, status, lockerId, unlock(), lock()). */
@Entity
@Table(name = "equipment")
@Getter
@Setter
@NoArgsConstructor
public class Equipment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EquipmentType type;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EquipmentStatus status = EquipmentStatus.AVAILABLE;

    /** Smart locker that holds this item (physical equipment only). */
    private Integer lockerId;

    @Column(nullable = false)
    private boolean lockerLocked = true;

    /** 1 = Basic ... 4 = Ultra */
    private int tier = 1;

    private String location;
    private String cpu;
    private Integer cores;
    private Integer ramGb;
    private String gpu;
    private Integer gpuMemGb;
    private String storage;

    @Column(length = 500)
    private String description;

    /** Last values reported by the monitoring agent, cleared when the node is released. */
    private Integer currentLoad;
    private Integer temperatureC;

    public boolean isComputing() {
        return type.isComputing();
    }

    /** unlock(): opens the locker door. */
    public void unlock() {
        lockerLocked = false;
    }

    /** lock(): closes the locker door. */
    public void lock() {
        lockerLocked = true;
    }
}
