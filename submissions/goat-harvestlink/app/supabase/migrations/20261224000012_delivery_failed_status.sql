-- A sale of which nothing arrived is neither completed nor cancelled.
-- Alone in its file: PostgreSQL cannot use a new enum value in the transaction that adds it.
alter type public.match_status add value 'delivery_failed';
