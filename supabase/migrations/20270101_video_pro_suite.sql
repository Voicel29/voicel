alter table public.video_consult_rooms
  add column if not exists call_notes text,
  add column if not exists transcript_text text,
  add column if not exists ai_summary text;
