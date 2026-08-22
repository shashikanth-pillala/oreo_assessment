CREATE TABLE customer (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL
);

CREATE TABLE agent (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL
);

CREATE TABLE ticket (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    priority VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL,
    customer_id INTEGER NOT NULL REFERENCES customer(id),
    agent_id INTEGER REFERENCES agent(id),
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP
);
