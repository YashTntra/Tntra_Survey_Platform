BEGIN;


CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
    email text NOT NULL,
    password_hash text NOT NULL,
    role text NOT NULL CHECK (role IN ('ADMIN', 'HR', 'EMPLOYEE')),
    is_active boolean NOT NULL DEFAULT true,
    must_change_password boolean NOT NULL DEFAULT true,
    temporary_password_expires_at timestamptz,
    invitation_status text NOT NULL DEFAULT 'PENDING'
        CHECK (invitation_status IN ('PENDING', 'SENT', 'FAILED', 'ACCEPTED')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),


    CONSTRAINT users_email_normalized
        CHECK (email = lower(btrim(email)) AND length(email) BETWEEN 3 AND 254),


    CONSTRAINT users_email_domain
        CHECK (email ~ '^[a-z0-9._%+-]+@tntra[.]io$'),


    CONSTRAINT users_email_unique UNIQUE (email)
);


COMMIT;