package com.smartdevlab.strategy;

import com.smartdevlab.common.BusinessException;
import com.smartdevlab.config.AppProperties;
import com.smartdevlab.domain.equipment.Equipment;
import com.smartdevlab.domain.equipment.SoftwareImage;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** GPU nodes and IoT clusters: a system image is mandatory and the booking is a time slot of up to a day. */
@Component
@RequiredArgsConstructor
public class ComputingReservationStrategy extends AbstractReservationStrategy {

    private final AppProperties props;

    @Override
    public boolean supports(Equipment equipment) {
        return equipment.isComputing();
    }

    @Override
    protected void validateSpecific(ReservationDraft draft) {
        SoftwareImage image = draft.image();
        if (image == null) {
            throw new BusinessException("Choose a system image for this environment.");
        }
        if (!image.isEnabled()) {
            throw new BusinessException("The image " + image.getName() + " is no longer available.");
        }
        if (image.getTargetType() != null && image.getTargetType() != draft.equipment().getType()) {
            throw new BusinessException("The image " + image.getName() + " does not run on " + draft.equipment().getName() + ".");
        }
        requireDuration(draft.hours(), 0.5, props.quota().maxComputingHours());
        requireWithinDays(draft.start(), Instant.now(), 30);
    }
}
