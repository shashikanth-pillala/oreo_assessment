# Customer Support Ticket System

A full-stack web application designed for managing customer support tickets. It implements a strict state-machine workflow for tickets, complete with a responsive HTML/CSS/JS frontend and a robust Java Spring Boot backend backed by a PostgreSQL database.

---

## 🛠️ Technology Stack
* **Backend**: Java 17, Spring Boot 3.3.0, Spring Web, Spring Data JPA, Spring Validation
* **Database**: PostgreSQL (with HikariCP connection pooling)
* **Frontend**: HTML5, CSS3, Vanilla JavaScript (No frameworks)
* **Testing**: JUnit 5, Mockito

---

## 🔄 Ticket Workflow Rules
Tickets must follow a strict, one-way state machine. Invalid transitions are blocked by the backend API and return a `400 Bad Request`.
`OPEN` ➡️ `ASSIGNED` ➡️ `IN_PROGRESS` ➡️ `RESOLVED` ➡️ `CLOSED`

* **OPEN**: The ticket is created but no agent is assigned.
* **ASSIGNED**: An agent has been assigned to the ticket.
* **IN_PROGRESS**: The agent has begun working on the ticket.
* **RESOLVED**: The issue has been fixed.
* **CLOSED**: The ticket is permanently closed and cannot be reopened or edited.

---

## 🚀 Setup and Installation

1. **Database Setup**:
   Ensure PostgreSQL is running locally on port `5432` and create an empty database named `oreo_ticket`:
   ```sql
   CREATE DATABASE oreo_ticket;
   ```

2. **Environment Variables**:
   Configure your database credentials in the `.env` file at the root of the project:
   ```env
   DB_URL=jdbc:postgresql://localhost:5432/oreo_ticket
   DB_USERNAME=postgres
   DB_PASSWORD=your_password
   SERVER_PORT=8080
   ```

3. **Run the Application**:
   Use the provided `run.ps1` script (or standard Maven commands) to start the server. The application will automatically build the tables (`schema.sql`) and insert dummy customers/agents (`data.sql`).

4. **Access the UI**:
   Open a browser and navigate to: `http://localhost:8080/index.html`


