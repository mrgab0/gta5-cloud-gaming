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

DO $$ BEGIN
    CREATE TYPE execution_mode AS ENUM ('BROWSER_WASM', 'CPU_ONLY', 'GPU_MID', 'GPU_HIGH');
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

-- Game Catalog with Execution Modes
CREATE TABLE IF NOT EXISTS games (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    execution_mode execution_mode NOT NULL DEFAULT 'GPU_HIGH',
    process_name TEXT, -- Process name to monitor (e.g. 'GTA5.exe')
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
    hardware_tier execution_mode NOT NULL DEFAULT 'GPU_HIGH',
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
    server_id UUID REFERENCES servers(id) ON DELETE RESTRICT, -- Nullable if BROWSER_WASM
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
CREATE INDEX IF NOT EXISTS idx_servers_tier_status ON servers(hardware_tier, status, region);
CREATE INDEX IF NOT EXISTS idx_games_mode ON games(execution_mode, is_active);
CREATE INDEX IF NOT EXISTS idx_sessions_user_status ON sessions(user_id, status);
CREATE INDEX IF NOT EXISTS idx_transactions_user_created ON transactions(user_id, created_at DESC);

-- =============================================================================
-- ATOMIC STORED PROCEDURES (Zero Double-Spending & Race Conditions)
-- =============================================================================

-- Start Game Session (Supports BROWSER_WASM with 0 server allocation or Cloud Server Reservation)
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
    v_game_mode execution_mode;
    v_session_id UUID;
BEGIN
    -- 1. Check game execution mode
    SELECT execution_mode INTO v_game_mode
    FROM games
    WHERE id = p_game_id AND is_active = TRUE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Game % not found or inactive', p_game_id;
    END IF;

    -- 2. Lock user row for update
    SELECT balance_usd INTO v_user_balance
    FROM users
    WHERE id = p_user_id AND is_active = TRUE
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'User % not found or inactive', p_user_id;
    END IF;

    -- If BROWSER_WASM, no cloud server is required
    IF v_game_mode = 'BROWSER_WASM' THEN
        INSERT INTO sessions (user_id, server_id, game_id, status, started_at)
        VALUES (p_user_id, NULL, p_game_id, 'ACTIVE', NOW())
        RETURNING id INTO v_session_id;

        RETURN v_session_id;
    END IF;

    -- Cloud VM requires minimum balance check
    IF v_user_balance < p_min_balance_required THEN
        RAISE EXCEPTION 'Insufficient balance: $%, required: $%', v_user_balance, p_min_balance_required;
    END IF;

    -- 3. Lock server row to ensure it is still IDLE
    SELECT status INTO v_server_status
    FROM servers
    WHERE id = p_server_id
    FOR UPDATE;

    IF NOT FOUND OR v_server_status != 'IDLE' THEN
        RAISE EXCEPTION 'Server % is not available (Current status: %)', p_server_id, v_server_status;
    END IF;

    -- 4. Transition server to IN_USE
    UPDATE servers
    SET status = 'IN_USE', updated_at = NOW()
    WHERE id = p_server_id;

    -- 5. Create session record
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
    SELECT user_id, status INTO v_user_id, v_session_status
    FROM sessions
    WHERE id = p_session_id;

    IF NOT FOUND OR v_session_status != 'ACTIVE' THEN
        RETURN FALSE;
    END IF;

    SELECT balance_usd INTO v_current_balance
    FROM users
    WHERE id = v_user_id
    FOR UPDATE;

    IF v_current_balance < p_rate_per_minute THEN
        UPDATE sessions
        SET status = 'FORCE_STOPPED', ended_at = NOW()
        WHERE id = p_session_id;
        RETURN FALSE;
    END IF;

    UPDATE users
    SET balance_usd = balance_usd - p_rate_per_minute,
        updated_at = NOW()
    WHERE id = v_user_id;

    INSERT INTO transactions (user_id, amount_usd, type, session_id)
    VALUES (v_user_id, -p_rate_per_minute, 'GAME_USAGE', p_session_id);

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
