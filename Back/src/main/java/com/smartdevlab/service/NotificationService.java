package com.smartdevlab.service;

import com.smartdevlab.common.NotFoundException;
import com.smartdevlab.domain.notification.Notification;
import com.smartdevlab.domain.notification.NotificationLevel;
import com.smartdevlab.domain.user.User;
import com.smartdevlab.repository.NotificationRepository;
import com.smartdevlab.web.dto.Dtos.NotificationDto;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notifications;

    /** Stores a notification. Called by the event listeners and the observers. */
    @Transactional
    public void send(User recipient, NotificationLevel level, String title, String message) {
        Notification n = new Notification();
        n.setRecipient(recipient);
        n.setLevel(level);
        n.setTitle(title);
        n.setMessage(message.length() > 2000 ? message.substring(0, 2000) : message);
        notifications.save(n);
    }

    @Transactional(readOnly = true)
    public List<NotificationDto> mine(Long userId) {
        return notifications.findTop50ByRecipientIdOrderByCreatedAtDesc(userId).stream().map(NotificationDto::from).toList();
    }

    @Transactional
    public void markSeen(Long userId, Long notificationId) {
        Notification n = notifications.findById(notificationId).orElseThrow(() -> new NotFoundException("Notification not found"));
        if (!n.getRecipient().getId().equals(userId)) throw new AccessDeniedException("Not your notification");
        n.setSeen(true);
    }

    @Transactional
    public void markAllSeen(Long userId) {
        notifications.markAllSeen(userId);
    }
}
