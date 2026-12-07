package com.smartdevlab.event;

import com.smartdevlab.domain.user.Student;

/** Published when an administrator adds or removes quota hours. */
public record QuotaEvent(Student student, double deltaHours, String reason) {}
