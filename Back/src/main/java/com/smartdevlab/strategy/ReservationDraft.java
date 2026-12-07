package com.smartdevlab.strategy;

import com.smartdevlab.domain.equipment.Equipment;
import com.smartdevlab.domain.equipment.SoftwareImage;
import com.smartdevlab.domain.user.Student;
import java.time.Instant;

/** Everything a strategy needs to judge a reservation request. */
public record ReservationDraft(Student student, Equipment equipment, SoftwareImage image, Instant start, double hours) {}
