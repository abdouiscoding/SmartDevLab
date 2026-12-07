package com.smartdevlab.strategy;

import com.smartdevlab.common.BusinessException;
import com.smartdevlab.config.AppProperties;
import com.smartdevlab.domain.equipment.Equipment;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** VR headsets and IoT kits: borrowed from a smart locker, so there must be a locker and no software image. */
@Component
@RequiredArgsConstructor
public class EquipmentReservationStrategy extends AbstractReservationStrategy {

    private final AppProperties props;

    @Override
    public boolean supports(Equipment equipment) {
        return !equipment.isComputing();
    }

    @Override
    protected void validateSpecific(ReservationDraft draft) {
        if (draft.equipment().getLockerId() == null) {
            throw new BusinessException(draft.equipment().getName() + " is not assigned to a locker yet.");
        }
        if (draft.image() != null) {
            throw new BusinessException("Physical equipment does not use a system image.");
        }
        requireDuration(draft.hours(), 1, props.quota().maxLoanHours());
        requireWithinDays(draft.start(), Instant.now(), 14);
    }
}
