-- Tickets grouped by priority
SELECT priority, COUNT(*) as ticket_count
FROM ticket
GROUP BY priority;

-- Tickets grouped by agent
SELECT a.name as agent_name, COUNT(t.id) as ticket_count
FROM agent a
LEFT JOIN ticket t ON a.id = t.agent_id
GROUP BY a.id, a.name;

-- Count of open tickets
SELECT COUNT(*) as open_tickets
FROM ticket
WHERE status = 'OPEN';

-- Average tickets per agent
WITH agent_ticket_counts AS (
    SELECT agent_id, COUNT(*) as cnt
    FROM ticket
    WHERE agent_id IS NOT NULL
    GROUP BY agent_id
)
SELECT AVG(cnt) as average_tickets
FROM agent_ticket_counts;

-- Highest-priority unresolved tickets (Assuming HIGH priority means it needs immediate attention, Status not in RESOLVED or CLOSED)
SELECT *
FROM ticket
WHERE status NOT IN ('RESOLVED', 'CLOSED')
ORDER BY 
    CASE priority
        WHEN 'HIGH' THEN 1
        WHEN 'MEDIUM' THEN 2
        WHEN 'LOW' THEN 3
        ELSE 4
    END ASC;
