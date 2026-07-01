-- =============================================================================
--  Multi-Organization Employee Management System
--  MySQL Schema (normalized, 3NF)
--
--  Relationships:
--    roles (1) ────< users (N)
--    organizations (1) ────< users (N)          -- an org has admins & employees
--    organizations (1) ────< departments (N)
--    organizations (1) ────< employees (N)
--    departments (1) ────< employees (N)
--    users (1) ──── (1) employees                -- an employee login maps to a record
--
--  Design notes:
--    * `users` holds every login (super_admin, org_admin, employee) with a
--      hashed password. This keeps authentication in one place.
--    * `employees` holds HR data and links back to a `users` row for employees
--      who can log in. Org admins live only in `users`.
--    * Super Admin has organization_id = NULL (belongs to no single org).
-- =============================================================================

DROP DATABASE IF EXISTS ems_db;
CREATE DATABASE ems_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ems_db;

-- -----------------------------------------------------------------------------
-- roles
-- -----------------------------------------------------------------------------
CREATE TABLE roles (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name        VARCHAR(50)  NOT NULL,
    description VARCHAR(255) DEFAULT NULL,
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- organizations
-- -----------------------------------------------------------------------------
CREATE TABLE organizations (
    id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name           VARCHAR(150) NOT NULL,
    email          VARCHAR(150) NOT NULL,
    contact_number VARCHAR(20)  DEFAULT NULL,
    address        VARCHAR(500) DEFAULT NULL,
    status         ENUM('active','inactive') NOT NULL DEFAULT 'active',
    created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_org_email (email),
    KEY idx_org_status (status)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- users  (every login lives here)
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    organization_id INT UNSIGNED DEFAULT NULL,   -- NULL for Super Admin
    role_id         INT UNSIGNED NOT NULL,
    name            VARCHAR(150) NOT NULL,
    email           VARCHAR(150) NOT NULL,
    password        VARCHAR(255) NOT NULL,       -- bcrypt hash
    status          ENUM('active','inactive') NOT NULL DEFAULT 'active',
    reset_token     VARCHAR(255) DEFAULT NULL,
    reset_expires   DATETIME     DEFAULT NULL,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email),
    KEY idx_users_org (organization_id),
    KEY idx_users_role (role_id),
    CONSTRAINT fk_users_org  FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE,
    CONSTRAINT fk_users_role FOREIGN KEY (role_id)         REFERENCES roles (id)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- departments  (scoped per organization)
-- -----------------------------------------------------------------------------
CREATE TABLE departments (
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    organization_id INT UNSIGNED NOT NULL,
    name            VARCHAR(100) NOT NULL,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_dept_org_name (organization_id, name),
    CONSTRAINT fk_dept_org FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- employees
-- -----------------------------------------------------------------------------
CREATE TABLE employees (
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    organization_id INT UNSIGNED NOT NULL,
    department_id   INT UNSIGNED DEFAULT NULL,
    user_id         INT UNSIGNED DEFAULT NULL,   -- login account (nullable)
    employee_code   VARCHAR(30)  NOT NULL,       -- human-friendly Employee ID e.g. EMP-0001
    full_name       VARCHAR(150) NOT NULL,
    email           VARCHAR(150) NOT NULL,
    mobile_number   VARCHAR(20)  DEFAULT NULL,
    designation     VARCHAR(100) DEFAULT NULL,
    salary          DECIMAL(12,2) DEFAULT NULL,
    joining_date    DATE         DEFAULT NULL,
    profile_picture VARCHAR(255) DEFAULT NULL,
    status          ENUM('active','inactive') NOT NULL DEFAULT 'active',
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_emp_org_email (organization_id, email),
    UNIQUE KEY uq_emp_code (organization_id, employee_code),
    KEY idx_emp_org (organization_id),
    KEY idx_emp_dept (department_id),
    KEY idx_emp_status (status),
    KEY idx_emp_name (full_name),
    CONSTRAINT fk_emp_org  FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE,
    CONSTRAINT fk_emp_dept FOREIGN KEY (department_id)   REFERENCES departments (id)   ON DELETE SET NULL,
    CONSTRAINT fk_emp_user FOREIGN KEY (user_id)         REFERENCES users (id)         ON DELETE SET NULL
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- activity_logs  (bonus: audit trail)
-- -----------------------------------------------------------------------------
CREATE TABLE activity_logs (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id         INT UNSIGNED DEFAULT NULL,
    organization_id INT UNSIGNED DEFAULT NULL,
    action          VARCHAR(100) NOT NULL,       -- e.g. LOGIN, CREATE_EMPLOYEE
    entity          VARCHAR(50)  DEFAULT NULL,   -- e.g. employee, organization
    entity_id       INT UNSIGNED DEFAULT NULL,
    detail          VARCHAR(500) DEFAULT NULL,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_log_user (user_id),
    KEY idx_log_org (organization_id),
    CONSTRAINT fk_log_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;
