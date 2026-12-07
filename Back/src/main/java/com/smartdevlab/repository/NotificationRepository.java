package com.smartdevlab.repository;

import com.smartdevlab.domain.notification.Notification;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findTop50ByRecipientIdOrderByCreatedAtDesc(Long recipientId);

    @Modifying
    @Query("update Notification n set n.seen = true where n.recipient.id = :id and n.seen = false")
    int markAllSeen(@Param("id") Long id);
}
