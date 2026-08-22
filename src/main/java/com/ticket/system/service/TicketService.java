package com.ticket.system.service;

import com.ticket.system.dto.TicketCreateRequest;
import com.ticket.system.exception.InvalidTicketTransitionException;
import com.ticket.system.exception.ResourceNotFoundException;
import com.ticket.system.model.Agent;
import com.ticket.system.model.Customer;
import com.ticket.system.model.Priority;
import com.ticket.system.model.Status;
import com.ticket.system.model.Ticket;
import com.ticket.system.repository.AgentRepository;
import com.ticket.system.repository.CustomerRepository;
import com.ticket.system.repository.TicketRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;
    private final CustomerRepository customerRepository;
    private final AgentRepository agentRepository;

    public TicketService(TicketRepository ticketRepository, CustomerRepository customerRepository, AgentRepository agentRepository) {
        this.ticketRepository = ticketRepository;
        this.customerRepository = customerRepository;
        this.agentRepository = agentRepository;
    }

    public List<Ticket> getAllTickets() {
        return ticketRepository.findAll();
    }

    public Ticket getTicket(Long id) {
        return ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found with id " + id));
    }

    public List<Ticket> searchTickets(String title, Status status, Priority priority, Long agentId) {
        String searchTitle = (title != null && !title.trim().isEmpty()) ? "%" + title.toLowerCase() + "%" : null;
        return ticketRepository.searchTickets(searchTitle, status, priority, agentId);
    }

    @Transactional
    public Ticket createTicket(TicketCreateRequest request) {
        Customer customer = customerRepository.findById(request.getCustomerId())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with id " + request.getCustomerId()));

        Ticket ticket = new Ticket();
        ticket.setTitle(request.getTitle());
        ticket.setDescription(request.getDescription());
        ticket.setPriority(request.getPriority());
        ticket.setCustomer(customer);
        ticket.setStatus(Status.OPEN);

        return ticketRepository.save(ticket);
    }

    @Transactional
    public Ticket assignTicket(Long id, Long agentId) {
        Ticket ticket = getTicket(id);
        Agent agent = agentRepository.findById(agentId)
                .orElseThrow(() -> new ResourceNotFoundException("Agent not found with id " + agentId));

        // State machine rule: Only OPEN can be ASSIGNED
        if (ticket.getStatus() != Status.OPEN) {
            throw new InvalidTicketTransitionException("Cannot assign ticket. Current status is " + ticket.getStatus() + ", expected OPEN.");
        }

        ticket.setAgent(agent);
        ticket.setStatus(Status.ASSIGNED);
        return ticketRepository.save(ticket);
    }

    @Transactional
    public Ticket markInProgress(Long id) {
        Ticket ticket = getTicket(id);

        // State machine rule: Only ASSIGNED can become IN_PROGRESS
        if (ticket.getStatus() != Status.ASSIGNED) {
            throw new InvalidTicketTransitionException("Cannot move to IN_PROGRESS. Current status is " + ticket.getStatus() + ", expected ASSIGNED.");
        }

        ticket.setStatus(Status.IN_PROGRESS);
        return ticketRepository.save(ticket);
    }

    @Transactional
    public Ticket resolveTicket(Long id) {
        Ticket ticket = getTicket(id);

        // State machine rule: Only IN_PROGRESS can be RESOLVED
        if (ticket.getStatus() != Status.IN_PROGRESS) {
            throw new InvalidTicketTransitionException("Cannot move to RESOLVED. Current status is " + ticket.getStatus() + ", expected IN_PROGRESS.");
        }

        ticket.setStatus(Status.RESOLVED);
        return ticketRepository.save(ticket);
    }

    @Transactional
    public Ticket closeTicket(Long id) {
        Ticket ticket = getTicket(id);

        // State machine rule: Only RESOLVED can be CLOSED
        if (ticket.getStatus() != Status.RESOLVED) {
            throw new InvalidTicketTransitionException("Cannot move to CLOSED. Current status is " + ticket.getStatus() + ", expected RESOLVED.");
        }

        ticket.setStatus(Status.CLOSED);
        return ticketRepository.save(ticket);
    }
}
