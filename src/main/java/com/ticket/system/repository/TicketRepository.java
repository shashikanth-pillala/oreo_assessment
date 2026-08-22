package com.ticket.system.repository;

import com.ticket.system.model.Priority;
import com.ticket.system.model.Status;
import com.ticket.system.model.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TicketRepository extends JpaRepository<Ticket, Long> {

    @Query("SELECT t FROM Ticket t WHERE " +
           "(:title IS NULL OR LOWER(t.title) LIKE :title) AND " +
           "(:status IS NULL OR t.status = :status) AND " +
           "(:priority IS NULL OR t.priority = :priority) AND " +
           "(:agentId IS NULL OR t.agent.id = :agentId)")
    List<Ticket> searchTickets(
            @Param("title") String title,
            @Param("status") Status status,
            @Param("priority") Priority priority,
            @Param("agentId") Long agentId
    );
}
