CREATE PUBLICATION dockerode_outbox
FOR TABLE public.outbox_message
WITH (publish = 'insert');