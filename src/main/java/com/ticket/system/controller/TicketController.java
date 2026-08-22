package com.ticket.system.controller;

import com.ticket.system.dto.TicketCreateRequest;
import com.ticket.system.model.Priority;
import com.ticket.system.model.Status;
import com.ticket.system.model.Ticket;
import com.ticket.system.service.TicketService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tickets")
public class TicketController {

    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Ticket createTicket(@Valid @RequestBody TicketCreateRequest request) {
        return ticketService.createTicket(request);
    }

    @GetMapping
    public List<Ticket> getAllTickets() {
        return ticketService.getAllTickets();
    }

    @GetMapping("/{id}")
    public Ticket getTicket(@PathVariable Long id) {
        return ticketService.getTicket(id);
    }

    @GetMapping("/search")
    public List<Ticket> searchTickets(
            @RequestParam(required = false) String title,
            @RequestParam(required = false) Status status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) Long agentId) {
        return ticketService.searchTickets(title, status, priority, agentId);
    }

    @PutMapping("/{id}/assign")
    public Ticket assignTicket(@PathVariable Long id, @RequestBody Map<String, Long> payload) {
        Long agentId = payload.get("agentId");
        if (agentId == null) {
            throw new IllegalArgumentException("agentId is required in the body");
        }
        return ticketService.assignTicket(id, agentId);
    }

    @PutMapping("/{id}/status")
    public Ticket markInProgress(@PathVariable Long id) {
        return ticketService.markInProgress(id);
    }

    @PutMapping("/{id}/resolve")
    public Ticket resolveTicket(@PathVariable Long id) {
        return ticketService.resolveTicket(id);
    }

    @PutMapping("/{id}/close")
    public Ticket closeTicket(@PathVariable Long id) {
        return ticketService.closeTicket(id);
    }
}
