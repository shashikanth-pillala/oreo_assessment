package com.ticket.system.service;

import com.ticket.system.dto.TicketCreateRequest;
import com.ticket.system.exception.InvalidTicketTransitionException;
import com.ticket.system.model.Agent;
import com.ticket.system.model.Customer;
import com.ticket.system.model.Priority;
import com.ticket.system.model.Status;
import com.ticket.system.model.Ticket;
import com.ticket.system.repository.AgentRepository;
import com.ticket.system.repository.CustomerRepository;
import com.ticket.system.repository.TicketRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TicketServiceTest {

    @Mock
    private TicketRepository ticketRepository;

    @Mock
    private CustomerRepository customerRepository;

    @Mock
    private AgentRepository agentRepository;

    @InjectMocks
    private TicketService ticketService;

    private Customer customer;
    private Agent agent;
    private Ticket ticket;

    @BeforeEach
    void setUp() {
        customer = new Customer();
        customer.setId(1L);
        customer.setName("John Doe");

        agent = new Agent();
        agent.setId(1L);
        agent.setName("Jane Smith");

        ticket = new Ticket();
        ticket.setId(1L);
        ticket.setTitle("Test Ticket");
        ticket.setDescription("Test Description");
        ticket.setPriority(Priority.MEDIUM);
        ticket.setStatus(Status.OPEN);
        ticket.setCustomer(customer);
    }

    @Test
    void testCreateTicket() {
        TicketCreateRequest request = new TicketCreateRequest();
        request.setTitle("Test Ticket");
        request.setDescription("Test Description");
        request.setPriority(Priority.MEDIUM);
        request.setCustomerId(1L);

        when(customerRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(ticketRepository.save(any(Ticket.class))).thenAnswer(invocation -> {
            Ticket t = invocation.getArgument(0);
            t.setId(1L);
            return t;
        });

        Ticket created = ticketService.createTicket(request);

        assertNotNull(created);
        assertEquals("Test Ticket", created.getTitle());
        assertEquals(Status.OPEN, created.getStatus());
        assertEquals(customer, created.getCustomer());
        verify(ticketRepository).save(any(Ticket.class));
    }

    @Test
    void testAssignTicket_Valid() {
        when(ticketRepository.findById(1L)).thenReturn(Optional.of(ticket));
        when(agentRepository.findById(1L)).thenReturn(Optional.of(agent));
        when(ticketRepository.save(any(Ticket.class))).thenReturn(ticket);

        Ticket updated = ticketService.assignTicket(1L, 1L);

        assertEquals(Status.ASSIGNED, updated.getStatus());
        assertEquals(agent, updated.getAgent());
        verify(ticketRepository).save(ticket);
    }

    @Test
    void testAssignTicket_InvalidStatus_ThrowsException() {
        ticket.setStatus(Status.IN_PROGRESS);

        when(ticketRepository.findById(1L)).thenReturn(Optional.of(ticket));
        when(agentRepository.findById(1L)).thenReturn(Optional.of(agent));

        assertThrows(InvalidTicketTransitionException.class, () -> ticketService.assignTicket(1L, 1L));
        verify(ticketRepository, never()).save(any());
    }

    @Test
    void testMarkInProgress_Valid() {
        ticket.setStatus(Status.ASSIGNED);

        when(ticketRepository.findById(1L)).thenReturn(Optional.of(ticket));
        when(ticketRepository.save(any(Ticket.class))).thenReturn(ticket);

        Ticket updated = ticketService.markInProgress(1L);

        assertEquals(Status.IN_PROGRESS, updated.getStatus());
        verify(ticketRepository).save(ticket);
    }

    @Test
    void testCloseTicket_InvalidTransitionFromOpen_ThrowsException() {
        // Ticket is currently OPEN
        when(ticketRepository.findById(1L)).thenReturn(Optional.of(ticket));

        InvalidTicketTransitionException exception = assertThrows(InvalidTicketTransitionException.class, () -> {
            ticketService.closeTicket(1L);
        });

        assertTrue(exception.getMessage().contains("expected RESOLVED"));
        verify(ticketRepository, never()).save(any());
    }
}
