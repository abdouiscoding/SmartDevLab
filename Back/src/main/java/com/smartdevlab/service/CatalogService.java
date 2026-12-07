package com.smartdevlab.service;

import com.smartdevlab.common.NotFoundException;
import com.smartdevlab.domain.equipment.Equipment;
import com.smartdevlab.domain.equipment.EquipmentType;
import com.smartdevlab.domain.equipment.SoftwareImage;
import com.smartdevlab.domain.reservation.ReservationStatus;
import com.smartdevlab.repository.EquipmentRepository;
import com.smartdevlab.repository.ReservationRepository;
import com.smartdevlab.repository.SoftwareImageRepository;
import com.smartdevlab.web.dto.Dtos.*;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Equipment and software image catalog. The write methods are TechAdmin.manageCatalog() from the class diagram. */
@Service
@RequiredArgsConstructor
public class CatalogService {

    private final EquipmentRepository equipment;
    private final SoftwareImageRepository images;
    private final ReservationRepository reservations;

    @Transactional(readOnly = true)
    public List<EquipmentDto> listEquipment() {
        return equipment.findAllByOrderByNameAsc().stream().map(EquipmentDto::from).toList();
    }

    /** Time slots already taken, so the UI can show them before the student picks a time. */
    @Transactional(readOnly = true)
    public List<BookingDto> bookings(Long equipmentId) {
        return reservations.findByEquipmentIdAndStatusInAndEndTimeAfterOrderByStartTimeAsc(
                        equipmentId,
                        List.of(ReservationStatus.CONFIRMED, ReservationStatus.ACTIVE, ReservationStatus.OVERDUE),
                        Instant.now())
                .stream().map(r -> new BookingDto(r.getStartTime(), r.getEndTime())).toList();
    }

    @Transactional(readOnly = true)
    public List<ImageDto> listImages(boolean enabledOnly, EquipmentType type) {
        List<SoftwareImage> list = enabledOnly ? images.findByEnabledTrueOrderByNameAsc() : images.findAllByOrderByNameAsc();
        return list.stream()
                .filter(i -> type == null || i.getTargetType() == null || i.getTargetType() == type)
                .map(ImageDto::from).toList();
    }

    @Transactional
    public EquipmentDto createEquipment(EquipmentRequest req) {
        Equipment e = new Equipment();
        apply(e, req);
        return EquipmentDto.from(equipment.save(e));
    }

    @Transactional
    public EquipmentDto updateEquipment(Long id, EquipmentRequest req) {
        Equipment e = equipment.findById(id).orElseThrow(() -> new NotFoundException("Equipment not found"));
        apply(e, req);
        return EquipmentDto.from(e);
    }

    @Transactional
    public ImageDto createImage(ImageRequest req) {
        SoftwareImage i = new SoftwareImage();
        apply(i, req);
        return ImageDto.from(images.save(i));
    }

    @Transactional
    public ImageDto updateImage(Long id, ImageRequest req) {
        SoftwareImage i = images.findById(id).orElseThrow(() -> new NotFoundException("Image not found"));
        apply(i, req);
        return ImageDto.from(i);
    }

    /** Fails with a conflict when reservations still reference the image: disable it instead. */
    @Transactional
    public void deleteImage(Long id) {
        if (!images.existsById(id)) throw new NotFoundException("Image not found");
        images.deleteById(id);
        images.flush();
    }

    private void apply(Equipment e, EquipmentRequest r) {
        e.setName(r.name().trim());
        e.setType(r.type());
        e.setTier(r.tier());
        e.setLocation(r.location());
        e.setLockerId(r.type().isComputing() ? null : r.lockerId());
        e.setCpu(r.cpu());
        e.setCores(r.cores());
        e.setRamGb(r.ramGb());
        e.setGpu(r.gpu());
        e.setGpuMemGb(r.gpuMemGb());
        e.setStorage(r.storage());
        e.setDescription(r.description());
    }

    private void apply(SoftwareImage i, ImageRequest r) {
        i.setName(r.name().trim());
        i.setTag(r.tag().trim());
        i.setDescription(r.description());
        i.setTargetType(r.targetType());
        i.setEnabled(r.enabled());
    }
}
