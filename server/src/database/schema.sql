-- Quote Automation Tool Database Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Organizations table
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    logo_url TEXT,
    primary_color VARCHAR(7) DEFAULT '#3B82F6',
    secondary_color VARCHAR(7) DEFAULT '#1E40AF',
    address TEXT,
    phone VARCHAR(50),
    email VARCHAR(255),
    website VARCHAR(255),
    terms_and_conditions TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'sales_rep', -- admin, manager, sales_rep
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Clients table
CREATE TABLE clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    company VARCHAR(255),
    phone VARCHAR(50),
    address TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Organization-level quoting and pricing controls
CREATE TABLE organization_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL UNIQUE REFERENCES organizations(id) ON DELETE CASCADE,
    default_currency CHAR(3) NOT NULL DEFAULT 'USD',
    rounding_mode VARCHAR(20) NOT NULL DEFAULT 'half_up'
        CHECK (rounding_mode IN ('half_up', 'half_even', 'ceiling', 'floor')),
    rounding_precision INTEGER NOT NULL DEFAULT 2
        CHECK (rounding_precision BETWEEN 0 AND 6),
    quote_validity_days INTEGER NOT NULL DEFAULT 30
        CHECK (quote_validity_days BETWEEN 1 AND 365),
    default_terms TEXT,
    approval_margin_floor DECIMAL(8, 4) NOT NULL DEFAULT 0.0000
        CHECK (approval_margin_floor >= 0),
    approval_total_threshold DECIMAL(14, 2) NOT NULL DEFAULT 0.00
        CHECK (approval_total_threshold >= 0),
    require_cad_review_low_confidence BOOLEAN NOT NULL DEFAULT true,
    require_cad_review_medium_confidence BOOLEAN NOT NULL DEFAULT true,
    active_pricing_profile_id UUID,
    onboarding_completed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Versioned pricing profiles
CREATE TABLE pricing_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    version INTEGER NOT NULL CHECK (version > 0),
    status VARCHAR(20) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'archived')),
    currency CHAR(3) NOT NULL,
    rounding_mode VARCHAR(20) NOT NULL
        CHECK (rounding_mode IN ('half_up', 'half_even', 'ceiling', 'floor')),
    rounding_precision INTEGER NOT NULL DEFAULT 2
        CHECK (rounding_precision BETWEEN 0 AND 6),
    base_rate DECIMAL(14, 4) NOT NULL CHECK (base_rate >= 0),
    hourly_rate DECIMAL(14, 4) NOT NULL CHECK (hourly_rate >= 0),
    labor_rate DECIMAL(14, 4) NOT NULL CHECK (labor_rate >= 0),
    min_price DECIMAL(14, 4) NOT NULL CHECK (min_price >= 0),
    markup DECIMAL(8, 4) NOT NULL CHECK (markup >= 0),
    is_locked BOOLEAN NOT NULL DEFAULT false,
    published_at TIMESTAMP,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_pricing_profile_name_version UNIQUE (organization_id, name, version),
    CONSTRAINT ck_published_profile_timestamp
        CHECK ((status = 'published' AND published_at IS NOT NULL) OR (status <> 'published'))
);

ALTER TABLE organization_settings
    ADD CONSTRAINT fk_organization_settings_active_pricing_profile
        FOREIGN KEY (active_pricing_profile_id) REFERENCES pricing_profiles(id) ON DELETE SET NULL;

CREATE TABLE pricing_materials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pricing_profile_id UUID NOT NULL REFERENCES pricing_profiles(id) ON DELETE CASCADE,
    material_key VARCHAR(100) NOT NULL,
    display_name VARCHAR(255) NOT NULL,
    density DECIMAL(14, 6) NOT NULL CHECK (density >= 0),
    cost_per_cm3 DECIMAL(14, 6) NOT NULL CHECK (cost_per_cm3 >= 0),
    machinability DECIMAL(14, 6) NOT NULL CHECK (machinability > 0),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_pricing_material_key UNIQUE (pricing_profile_id, material_key)
);

CREATE TABLE pricing_finishes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pricing_profile_id UUID NOT NULL REFERENCES pricing_profiles(id) ON DELETE CASCADE,
    finish_key VARCHAR(100) NOT NULL,
    display_name VARCHAR(255) NOT NULL,
    base_cost DECIMAL(14, 6) NOT NULL CHECK (base_cost >= 0),
    per_cm2_cost DECIMAL(14, 6) NOT NULL CHECK (per_cm2_cost >= 0),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_pricing_finish_key UNIQUE (pricing_profile_id, finish_key)
);

CREATE TABLE pricing_tolerances (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pricing_profile_id UUID NOT NULL REFERENCES pricing_profiles(id) ON DELETE CASCADE,
    tolerance_key VARCHAR(100) NOT NULL,
    display_name VARCHAR(255) NOT NULL,
    multiplier DECIMAL(14, 6) NOT NULL CHECK (multiplier >= 0),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_pricing_tolerance_key UNIQUE (pricing_profile_id, tolerance_key)
);

CREATE TABLE pricing_methods (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pricing_profile_id UUID NOT NULL REFERENCES pricing_profiles(id) ON DELETE CASCADE,
    method_key VARCHAR(100) NOT NULL,
    display_name VARCHAR(255) NOT NULL,
    multiplier DECIMAL(14, 6) NOT NULL CHECK (multiplier >= 0),
    setup_multiplier DECIMAL(14, 6) NOT NULL CHECK (setup_multiplier >= 0),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_pricing_method_key UNIQUE (pricing_profile_id, method_key)
);

CREATE TABLE pricing_discount_tiers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pricing_profile_id UUID NOT NULL REFERENCES pricing_profiles(id) ON DELETE CASCADE,
    min_quantity INTEGER NOT NULL CHECK (min_quantity > 0),
    discount_rate DECIMAL(8, 6) NOT NULL CHECK (discount_rate >= 0 AND discount_rate <= 1),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_pricing_discount_tier UNIQUE (pricing_profile_id, min_quantity)
);

CREATE TABLE tax_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pricing_profile_id UUID NOT NULL REFERENCES pricing_profiles(id) ON DELETE CASCADE,
    rule_name VARCHAR(255) NOT NULL,
    jurisdiction_code VARCHAR(100),
    rate DECIMAL(8, 6) NOT NULL CHECK (rate >= 0),
    priority INTEGER NOT NULL DEFAULT 100 CHECK (priority >= 0),
    is_default BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_tax_rule_name UNIQUE (pricing_profile_id, rule_name)
);

CREATE TABLE shipping_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pricing_profile_id UUID NOT NULL REFERENCES pricing_profiles(id) ON DELETE CASCADE,
    rule_name VARCHAR(255) NOT NULL,
    base_cost DECIMAL(14, 4) NOT NULL CHECK (base_cost >= 0),
    per_unit_cost DECIMAL(14, 4) NOT NULL DEFAULT 0 CHECK (per_unit_cost >= 0),
    free_shipping_threshold DECIMAL(14, 4) CHECK (free_shipping_threshold IS NULL OR free_shipping_threshold >= 0),
    priority INTEGER NOT NULL DEFAULT 100 CHECK (priority >= 0),
    is_default BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_shipping_rule_name UNIQUE (pricing_profile_id, rule_name)
);

-- Quotes table
CREATE TABLE quotes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    quote_number VARCHAR(50) UNIQUE NOT NULL,
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    client_name VARCHAR(255) NOT NULL,
    client_email VARCHAR(255) NOT NULL,
    client_company VARCHAR(255),
    client_phone VARCHAR(50),
    subtotal DECIMAL(12, 2) NOT NULL DEFAULT 0,
    tax_rate DECIMAL(5, 2) NOT NULL DEFAULT 0,
    tax_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
    shipping_cost DECIMAL(12, 2) NOT NULL DEFAULT 0,
    total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
    valid_until DATE,
    status VARCHAR(50) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'pending_review', 'approved', 'sent', 'accepted', 'rejected', 'expired', 'void')),
    notes TEXT,
    pdf_url TEXT,
    pricing_profile_id UUID,
    pricing_profile_version INTEGER CHECK (pricing_profile_version IS NULL OR pricing_profile_version > 0),
    calculation_snapshot_id UUID,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    sent_at TIMESTAMP,
    accepted_at TIMESTAMP,
    rejected_at TIMESTAMP
);

-- Parts table
CREATE TABLE parts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    quote_id UUID REFERENCES quotes(id) ON DELETE CASCADE,
    part_name VARCHAR(255) NOT NULL,
    material VARCHAR(100) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    length DECIMAL(10, 2),
    width DECIMAL(10, 2),
    height DECIMAL(10, 2),
    dimension_unit VARCHAR(10) DEFAULT 'mm',
    finish VARCHAR(100),
    tolerance VARCHAR(100),
    notes TEXT,
    unit_price DECIMAL(12, 2) NOT NULL,
    total_price DECIMAL(12, 2) NOT NULL,
    cad_file_url TEXT,
    cad_metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Immutable pricing calculation snapshots
CREATE TABLE calculation_snapshots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    pricing_profile_id UUID NOT NULL REFERENCES pricing_profiles(id) ON DELETE RESTRICT,
    pricing_profile_version INTEGER NOT NULL CHECK (pricing_profile_version > 0),
    snapshot_hash VARCHAR(128) NOT NULL,
    currency CHAR(3) NOT NULL,
    input_payload JSONB NOT NULL,
    normalized_payload JSONB NOT NULL,
    output_payload JSONB NOT NULL,
    warning_payload JSONB NOT NULL DEFAULT '[]'::JSONB,
    rules_payload JSONB NOT NULL DEFAULT '[]'::JSONB,
    rounding_payload JSONB NOT NULL DEFAULT '[]'::JSONB,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_calculation_snapshot_hash UNIQUE (organization_id, snapshot_hash)
);

ALTER TABLE quotes
    ADD CONSTRAINT fk_quotes_pricing_profile
        FOREIGN KEY (pricing_profile_id) REFERENCES pricing_profiles(id) ON DELETE RESTRICT;

ALTER TABLE quotes
    ADD CONSTRAINT fk_quotes_calculation_snapshot
        FOREIGN KEY (calculation_snapshot_id) REFERENCES calculation_snapshots(id) ON DELETE RESTRICT;

ALTER TABLE quotes
    ADD CONSTRAINT ck_quotes_pricing_reference
        CHECK (
            (pricing_profile_id IS NULL AND pricing_profile_version IS NULL AND calculation_snapshot_id IS NULL)
            OR
            (pricing_profile_id IS NOT NULL AND pricing_profile_version IS NOT NULL AND calculation_snapshot_id IS NOT NULL)
        );

-- Quote revision history
CREATE TABLE quote_revisions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    quote_id UUID NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
    quote_number VARCHAR(50) NOT NULL,
    revision_number INTEGER NOT NULL CHECK (revision_number > 0),
    status VARCHAR(50) NOT NULL
        CHECK (status IN ('draft', 'pending_review', 'approved', 'sent', 'accepted', 'rejected', 'expired', 'void')),
    pricing_profile_id UUID REFERENCES pricing_profiles(id) ON DELETE RESTRICT,
    pricing_profile_version INTEGER CHECK (pricing_profile_version IS NULL OR pricing_profile_version > 0),
    calculation_snapshot_id UUID REFERENCES calculation_snapshots(id) ON DELETE RESTRICT,
    change_reason TEXT,
    revision_payload JSONB NOT NULL,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_quote_revision_number UNIQUE (quote_id, revision_number)
);

CREATE TABLE part_revisions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    quote_revision_id UUID NOT NULL REFERENCES quote_revisions(id) ON DELETE CASCADE,
    part_id UUID,
    line_number INTEGER NOT NULL CHECK (line_number > 0),
    revision_payload JSONB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_part_revision_line UNIQUE (quote_revision_id, line_number)
);

-- Approval events and decisions
CREATE TABLE quote_approvals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    quote_id UUID NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
    quote_revision_id UUID REFERENCES quote_revisions(id) ON DELETE CASCADE,
    requested_by UUID REFERENCES users(id) ON DELETE SET NULL,
    assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    approval_type VARCHAR(50) NOT NULL
        CHECK (approval_type IN ('pricing', 'override', 'cad_medium_confidence', 'cad_low_confidence', 'margin_floor', 'amount_threshold')),
    status VARCHAR(50) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
    approval_reason TEXT,
    decision_reason TEXT,
    requested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    decided_at TIMESTAMP,
    CONSTRAINT ck_quote_approvals_decision
        CHECK (
            (status = 'pending' AND decided_at IS NULL)
            OR (status <> 'pending' AND decided_at IS NOT NULL)
        )
);

-- Audit logs table
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    action VARCHAR(100) NOT NULL, -- login, create_quote, update_quote, delete_quote, etc.
    resource_type VARCHAR(50), -- quote, user, client, etc.
    resource_id UUID,
    ip_address INET,
    user_agent TEXT,
    details JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Email tracking table
CREATE TABLE email_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    quote_id UUID REFERENCES quotes(id) ON DELETE CASCADE,
    recipient_email VARCHAR(255) NOT NULL,
    subject VARCHAR(500),
    status VARCHAR(50) NOT NULL, -- sent, delivered, opened, clicked, bounced, failed
    sendgrid_message_id VARCHAR(255),
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    delivered_at TIMESTAMP,
    opened_at TIMESTAMP,
    clicked_at TIMESTAMP,
    error_message TEXT
);

-- Indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_organization ON users(organization_id);
CREATE INDEX idx_org_settings_active_pricing_profile ON organization_settings(active_pricing_profile_id);
CREATE INDEX idx_pricing_profiles_organization ON pricing_profiles(organization_id);
CREATE INDEX idx_pricing_profiles_status ON pricing_profiles(organization_id, status);
CREATE UNIQUE INDEX uq_pricing_profiles_single_published
    ON pricing_profiles(organization_id)
    WHERE status = 'published';
CREATE INDEX idx_pricing_materials_profile ON pricing_materials(pricing_profile_id);
CREATE INDEX idx_pricing_finishes_profile ON pricing_finishes(pricing_profile_id);
CREATE INDEX idx_pricing_tolerances_profile ON pricing_tolerances(pricing_profile_id);
CREATE INDEX idx_pricing_methods_profile ON pricing_methods(pricing_profile_id);
CREATE INDEX idx_pricing_discount_tiers_profile ON pricing_discount_tiers(pricing_profile_id, min_quantity);
CREATE INDEX idx_tax_rules_profile_priority ON tax_rules(pricing_profile_id, priority);
CREATE INDEX idx_shipping_rules_profile_priority ON shipping_rules(pricing_profile_id, priority);
CREATE INDEX idx_quotes_organization ON quotes(organization_id);
CREATE INDEX idx_quotes_client ON quotes(client_id);
CREATE INDEX idx_quotes_created_by ON quotes(created_by);
CREATE INDEX idx_quotes_status ON quotes(status);
CREATE INDEX idx_quotes_quote_number ON quotes(quote_number);
CREATE INDEX idx_quotes_pricing_profile ON quotes(pricing_profile_id, pricing_profile_version);
CREATE INDEX idx_quotes_calculation_snapshot ON quotes(calculation_snapshot_id);
CREATE INDEX idx_parts_quote ON parts(quote_id);
CREATE INDEX idx_clients_organization ON clients(organization_id);
CREATE INDEX idx_calculation_snapshots_org_profile ON calculation_snapshots(organization_id, pricing_profile_id, pricing_profile_version);
CREATE INDEX idx_quote_revisions_quote ON quote_revisions(quote_id, revision_number DESC);
CREATE INDEX idx_quote_revisions_snapshot ON quote_revisions(calculation_snapshot_id);
CREATE INDEX idx_part_revisions_quote_revision ON part_revisions(quote_revision_id);
CREATE INDEX idx_quote_approvals_quote ON quote_approvals(quote_id, status);
CREATE INDEX idx_quote_approvals_assigned_to ON quote_approvals(assigned_to, status);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_organization ON audit_logs(organization_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX idx_email_logs_quote ON email_logs(quote_id);

-- Triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_organization_settings_updated_at BEFORE UPDATE ON organization_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pricing_profiles_updated_at BEFORE UPDATE ON pricing_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pricing_materials_updated_at BEFORE UPDATE ON pricing_materials
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pricing_finishes_updated_at BEFORE UPDATE ON pricing_finishes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pricing_tolerances_updated_at BEFORE UPDATE ON pricing_tolerances
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pricing_methods_updated_at BEFORE UPDATE ON pricing_methods
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pricing_discount_tiers_updated_at BEFORE UPDATE ON pricing_discount_tiers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tax_rules_updated_at BEFORE UPDATE ON tax_rules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_shipping_rules_updated_at BEFORE UPDATE ON shipping_rules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_quotes_updated_at BEFORE UPDATE ON quotes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_parts_updated_at BEFORE UPDATE ON parts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
