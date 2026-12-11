CREATE TABLE IF NOT EXISTS user_sessions (
    sid varchar PRIMARY KEY,
    sess json NOT NULL,
    expire timestamp(6) NOT NULL
);

CREATE INDEX IF NOT EXISTS user_sessions_expire_idx
    ON user_sessions (expire);

CREATE INDEX IF NOT EXISTS user_sessions_user_id_idx
    ON user_sessions ((sess ->> 'userId'));