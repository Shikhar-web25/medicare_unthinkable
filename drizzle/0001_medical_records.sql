-- Non-destructive migration for Patient Medical Records & AI Report Analyzer
-- Safe to run multiple times (idempotent CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS)

CREATE TABLE IF NOT EXISTS patient_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id),
  full_name TEXT,
  date_of_birth VARCHAR(20),
  blood_group VARCHAR(10),
  emergency_contact TEXT,
  previous_surgeries TEXT,
  current_medications TEXT,
  family_medical_history TEXT,
  medical_history TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS medical_records (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES users(id),
  uploaded_by INTEGER NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  category VARCHAR(60) NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  original_file_name TEXT NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size INTEGER NOT NULL,
  document_date VARCHAR(20),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_medical_records_patient_id ON medical_records(patient_id);

CREATE TABLE IF NOT EXISTS medical_report_analyses (
  id SERIAL PRIMARY KEY,
  medical_record_id INTEGER NOT NULL UNIQUE REFERENCES medical_records(id) ON DELETE CASCADE,
  patient_id INTEGER NOT NULL REFERENCES users(id),
  status VARCHAR(20) NOT NULL DEFAULT 'PROCESSING',
  extracted_text TEXT,
  structured_results TEXT,
  summary TEXT,
  simple_explanation TEXT,
  doctor_questions TEXT,
  limitations TEXT,
  critical_alert BOOLEAN NOT NULL DEFAULT FALSE,
  ai_provider VARCHAR(50) DEFAULT 'openrouter',
  model VARCHAR(120),
  error_message TEXT,
  doctor_notes TEXT,
  reviewed_by INTEGER REFERENCES users(id),
  reviewed_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_medical_report_analyses_patient_id ON medical_report_analyses(patient_id);

CREATE TABLE IF NOT EXISTS patient_conditions (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES users(id),
  condition_name TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  diagnosed_date VARCHAR(20),
  notes TEXT,
  source VARCHAR(20) NOT NULL DEFAULT 'patient',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_patient_conditions_patient_id ON patient_conditions(patient_id);

CREATE TABLE IF NOT EXISTS patient_allergies (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES users(id),
  allergen TEXT NOT NULL,
  reaction TEXT,
  severity VARCHAR(20) NOT NULL DEFAULT 'moderate',
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_patient_allergies_patient_id ON patient_allergies(patient_id);

CREATE TABLE IF NOT EXISTS patient_consents (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES users(id),
  consent_type VARCHAR(60) NOT NULL,
  granted BOOLEAN NOT NULL DEFAULT FALSE,
  granted_at TIMESTAMP,
  revoked_at TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS unique_patient_consent_type ON patient_consents(patient_id, consent_type);

CREATE TABLE IF NOT EXISTS medical_record_shares (
  id SERIAL PRIMARY KEY,
  medical_record_id INTEGER NOT NULL REFERENCES medical_records(id) ON DELETE CASCADE,
  patient_id INTEGER NOT NULL REFERENCES users(id),
  doctor_id INTEGER NOT NULL REFERENCES doctor_profiles(id),
  shared_at TIMESTAMP NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS unique_record_doctor_share ON medical_record_shares(medical_record_id, doctor_id);

CREATE TABLE IF NOT EXISTS medical_audit_logs (
  id SERIAL PRIMARY KEY,
  actor_user_id INTEGER NOT NULL REFERENCES users(id),
  patient_id INTEGER NOT NULL REFERENCES users(id),
  medical_record_id INTEGER,
  action VARCHAR(30) NOT NULL,
  details TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_medical_audit_logs_patient_id ON medical_audit_logs(patient_id);
