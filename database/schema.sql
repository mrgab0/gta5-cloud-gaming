-- =============================================================================
-- CLOUD GAMING PLATFORM DATABASE SCHEMA (PostgreSQL / Supabase)
-- Enforces ACID atomic balance transactions, warm pool states, and session logs.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. ENUMS
DO $$ BEGIN
    CREATE TYPE server_status AS ENUM ('IDLE', 'IN_USE', 'PROVISIONING', 'STOPPED', 'MAINTENANCE', 'ERROR');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE session_status AS ENUM ('STARTING', 'ACTIVE', 'ENDED', 'FORCE_STOPPED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE transaction_type AS ENUM ('DEPOSIT', 'REFUND', 'GAME_USAGE', 'AFFILIATE_REWARD');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. TABLES

-- Users & Wallets
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    balance_usd NUMERIC(12, 4) NOT NULL DEFAULT 0.0000,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT balance_non_negative CHECK (balance_usd >= 0.0000)
);

-- Game Catalog
CREATE TABLE IF NOT EXISTS games (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    steam_app_id TEXT,
    imagekit_banner_url TEXT,
    min_gpu TEXT NOT NULL DEFAULT 'rtx3060',
    hourly_rate_usd NUMERIC(10, 4) NOT NULL DEFAULT 0.5000,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- GPU Server Nodes (TensorDock Inventory)
CREATE TABLE IF NOT EXISTS servers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tensordock_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    ip_address INET,
    region TEXT NOT NULL,
    gpu_model TEXT NOT NULL,
    status server_status NOT NULL DEFAULT 'IDLE',
    cost_per_hour NUMERIC(10, 4) NOT NULL DEFAULT 0.3000,
    last_ping_ms INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Active & Past Streaming Sessions
CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    server_id UUID NOT NULL REFERENCES servers(id) ON DELETE RESTRICT,
    game_id UUID NOT NULL REFERENCES games(id) ON DELETE RESTRICT,
    status session_status NOT NULL DEFAULT 'STARTING',
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ,
    total_minutes INTEGER NOT NULL DEFAULT 0,
    total_cost_usd NUMERIC(12, 4) NOT NULL DEFAULT 0.0000
);

-- Balance Ledger / Transactions Audit Log
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    amount_usd NUMERIC(12, 4) NOT NULL,
    type transaction_type NOT NULL,
    session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,
    reference_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for high-frequency queries
CREATE INDEX IF NOT EXISTS idx_servers_status_region ON servers(status, region);
CREATE INDEX IF NOT EXISTS idx_sessions_user_status ON sessions(user_id, status);
CREATE INDEX IF NOT EXISTS idx_transactions_user_created ON transactions(user_id, created_at DESC);

-- =============================================================================
-- ATOMIC STORED PROCEDURES (Zero Double-Spending & Race Conditions)
-- =============================================================================

-- Start Game Session (Locks user balance & reserves idle server)
CREATE OR REPLACE FUNCTION start_game_session(
    p_user_id UUID,
    p_server_id UUID,
    p_game_id UUID,
    p_min_balance_required NUMERIC DEFAULT 0.5000
)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
    v_user_balance NUMERIC;
    v_server_status server_status;
    v_session_id UUID;
BEGIN
    -- 1. Lock user row for update to prevent concurrent race conditions
    SELECT balance_usd INTO v_user_balance
    FROM users
    WHERE id = p_user_id AND is_active = TRUE
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'User % not found or inactive', p_user_id;
    END IF;

    IF v_user_balance < p_min_balance_required THEN
        RAISE EXCEPTION 'Insufficient balance: $%, required: $%', v_user_balance, p_min_balance_required;
    END IF;

    -- 2. Lock server row to ensure it is still IDLE
    SELECT status INTO v_server_status
    FROM servers
    WHERE id = p_server_id
    FOR UPDATE;

    IF NOT FOUND OR v_server_status != 'IDLE' THEN
        RAISE EXCEPTION 'Server % is not available (Current status: %)', p_server_id, v_server_status;
    END IF;

    -- 3. Transition server to IN_USE
    UPDATE servers
    SET status = 'IN_USE', updated_at = NOW()
    WHERE id = p_server_id;

    -- 4. Create session record
    INSERT INTO sessions (user_id, server_id, game_id, status, started_at)
    VALUES (p_user_id, p_server_id, p_game_id, 'ACTIVE', NOW())
    RETURNING id INTO v_session_id;

    RETURN v_session_id;
END;
$$;

-- Atomic Minute Billing (Called periodically by orchestrator worker)
CREATE OR REPLACE FUNCTION charge_session_minute(
    p_session_id UUID,
    p_rate_per_minute NUMERIC
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
    v_user_id UUID;
    v_session_status session_status;
    v_current_balance NUMERIC;
BEGIN
    -- Get session details
    SELECT user_id, status INTO v_user_id, v_session_status
    FROM sessions
    WHERE id = p_session_id;

    IF NOT FOUND OR v_session_status != 'ACTIVE' THEN
        RETURN FALSE;
    END IF;

    -- Lock and check user balance
    SELECT balance_usd INTO v_current_balance
    FROM users
    WHERE id = v_user_id
    FOR UPDATE;

    -- If balance cannot cover the minute, force-stop session
    IF v_current_balance < p_rate_per_minute THEN
        UPDATE sessions
        SET status = 'FORCE_STOPPED', ended_at = NOW()
        WHERE id = p_session_id;
        RETURN FALSE;
    END IF;

    -- Deduct balance
    UPDATE users
    SET balance_usd = balance_usd - p_rate_per_minute,
        updated_at = NOW()
    WHERE id = v_user_id;

    -- Record transaction
    INSERT INTO transactions (user_id, amount_usd, type, session_id)
    VALUES (v_user_id, -p_rate_per_minute, 'GAME_USAGE', p_session_id);

    -- Update session stats
    UPDATE sessions
    SET total_minutes = total_minutes + 1,
        total_cost_usd = total_cost_usd + p_rate_per_minute
    WHERE id = p_session_id;

    RETURN TRUE;
END;
$$;

-- Stop Game Session (Releases GPU back to Warm Pool)
CREATE OR REPLACE FUNCTION stop_game_session(p_session_id UUID)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
    v_server_id UUID;
BEGIN
    UPDATE sessions
    SET status = 'ENDED', ended_at = NOW()
    WHERE id = p_session_id AND status IN ('ACTIVE', 'STARTING')
    RETURNING server_id INTO v_server_id;

    IF v_server_id IS NOT NULL THEN
        UPDATE servers
        SET status = 'IDLE', updated_at = NOW()
        WHERE id = v_server_id;
    END IF;
END;
$$;
