-- Initialize the database with proper permissions
-- This script runs when the container is first created

-- Create the database if it doesn't exist (already handled by POSTGRES_DB)
-- Grant permissions to the user
GRANT ALL PRIVILEGES ON DATABASE johio TO johio_user;

-- Connect to the johio database
\c johio;

-- Grant schema permissions
GRANT ALL ON SCHEMA public TO johio_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO johio_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO johio_user;