-- 1) Extend quiz_kind enum with the three product-scoped objection kinds
ALTER TYPE quiz_kind ADD VALUE IF NOT EXISTS 'objection_sip';
ALTER TYPE quiz_kind ADD VALUE IF NOT EXISTS 'objection_lgs';
ALTER TYPE quiz_kind ADD VALUE IF NOT EXISTS 'objection_ppm';