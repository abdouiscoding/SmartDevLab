package com.smartdevlab.common;

/** A rule of the platform was broken (quota too low, slot taken, wrong state...). Mapped to HTTP 400. */
public class BusinessException extends RuntimeException {
    public BusinessException(String message) {
        super(message);
    }
}
