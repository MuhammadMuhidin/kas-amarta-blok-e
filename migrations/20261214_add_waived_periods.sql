-- Development
ALTER TABLE personal_dev ADD COLUMN IF NOT EXISTS waived_periods JSONB DEFAULT '[]'::jsonb;
COMMENT ON COLUMN personal_dev.waived_periods IS 'Array of period strings (YYYY-MM) where kas payment is waived by RW decision';

-- Production (run after merge to main)
-- ALTER TABLE personal ADD COLUMN IF NOT EXISTS waived_periods JSONB DEFAULT '[]'::jsonb;
-- COMMENT ON COLUMN personal.waived_periods IS 'Array of period strings (YYYY-MM) where kas payment is waived by RW decision';
