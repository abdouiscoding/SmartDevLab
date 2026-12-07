package com.smartdevlab.web;

import com.smartdevlab.domain.equipment.EquipmentType;
import com.smartdevlab.service.CatalogService;
import com.smartdevlab.web.dto.Dtos.BookingDto;
import com.smartdevlab.web.dto.Dtos.EquipmentDto;
import com.smartdevlab.web.dto.Dtos.ImageDto;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

/** Read-only catalog for every signed-in user. Changes are made through AdminController. */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class EquipmentController {

    private final CatalogService catalog;

    @GetMapping("/equipment")
    public List<EquipmentDto> equipment() {
        return catalog.listEquipment();
    }

    @GetMapping("/equipment/{id}/bookings")
    public List<BookingDto> bookings(@PathVariable Long id) {
        return catalog.bookings(id);
    }

    @GetMapping("/images")
    public List<ImageDto> images(@RequestParam(required = false) EquipmentType type) {
        return catalog.listImages(true, type);
    }
}
