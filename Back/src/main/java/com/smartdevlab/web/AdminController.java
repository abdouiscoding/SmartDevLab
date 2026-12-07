package com.smartdevlab.web;

import com.smartdevlab.domain.reservation.ReservationStatus;
import com.smartdevlab.service.AdminService;
import com.smartdevlab.service.CatalogService;
import com.smartdevlab.service.ReservationService;
import com.smartdevlab.web.dto.Dtos.*;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** Supervision interface. TECH_ADMIN only (see SecurityConfig). */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService admin;
    private final CatalogService catalog;
    private final ReservationService reservations;

    // ---- health and supervision
    @GetMapping("/overview")
    public OverviewDto overview() {
        return admin.overview();
    }

    @GetMapping("/health")
    public List<EquipmentHealthDto> health() {
        return admin.health();
    }

    @PostMapping("/equipment/{id}/isolate")
    public EquipmentDto isolate(@PathVariable Long id, @RequestBody(required = false) IsolateRequest req) {
        return admin.isolate(id, req == null ? null : req.reason());
    }

    @PostMapping("/equipment/{id}/restore")
    public EquipmentDto restore(@PathVariable Long id) {
        return admin.restore(id);
    }

    @GetMapping("/reservations")
    public List<ReservationDto> reservations(@RequestParam(required = false) ReservationStatus status) {
        return reservations.all(status);
    }

    // ---- people and quota
    @GetMapping("/students")
    public List<UserDto> students() {
        return admin.students();
    }

    @GetMapping("/staff")
    public List<UserDto> staff() {
        return admin.staff();
    }

    @PostMapping("/staff")
    public UserDto createStaff(@Valid @RequestBody StaffRequest req) {
        return admin.createStaff(req);
    }

    @PostMapping("/students/{id}/hours")
    public UserDto reallocate(@PathVariable Long id, @Valid @RequestBody HoursRequest req) {
        return admin.reallocateHours(id, req.hours(), req.reason());
    }

    @PostMapping("/students/{id}/unblock")
    public UserDto unblock(@PathVariable Long id) {
        return admin.unblock(id);
    }

    // ---- catalog
    @GetMapping("/images")
    public List<ImageDto> images() {
        return catalog.listImages(false, null);
    }

    @PostMapping("/images")
    public ImageDto createImage(@Valid @RequestBody ImageRequest req) {
        return catalog.createImage(req);
    }

    @PutMapping("/images/{id}")
    public ImageDto updateImage(@PathVariable Long id, @Valid @RequestBody ImageRequest req) {
        return catalog.updateImage(id, req);
    }

    @DeleteMapping("/images/{id}")
    public ResponseEntity<Void> deleteImage(@PathVariable Long id) {
        catalog.deleteImage(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/equipment")
    public EquipmentDto createEquipment(@Valid @RequestBody EquipmentRequest req) {
        return catalog.createEquipment(req);
    }

    @PutMapping("/equipment/{id}")
    public EquipmentDto updateEquipment(@PathVariable Long id, @Valid @RequestBody EquipmentRequest req) {
        return catalog.updateEquipment(id, req);
    }
}
