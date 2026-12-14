-- Apply once to the SAME Supabase project as the quiz app.
-- Requires the existing public.choice_student_identity(text, text) function.
-- Does not change student rosters or introduce Supabase Auth users.
begin;

do $$ begin
  if to_regprocedure('public.choice_student_identity(text,text)') is null then
    raise exception 'Install the existing choice_student_identity(text,text) function from the quiz app first.';
  end if;
end $$;

create table if not exists public.slide_studio_presentations (
  admission_key text not null,
  id uuid not null,
  title text not null,
  slide_count integer not null check (slide_count between 1 and 500),
  document jsonb not null,
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  primary key (admission_key, id)
);

alter table public.slide_studio_presentations enable row level security;
revoke all on public.slide_studio_presentations from public, anon, authenticated;

create or replace function public.slide_studio_student_action(
  p_action text,
  p_admission text,
  p_phone text,
  p_payload jsonb default '{}'::jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  -- Verify on EVERY operation. A browser-stored identity is never authorization.
  student jsonb := public.choice_student_identity(p_admission, p_phone);
  owner_key text := lower(btrim(student->>'admission_number'));
  destination uuid;
  expected_version integer;
  doc jsonb;
  doc_title text;
  slides integer;
  saved public.slide_studio_presentations;
begin
  if coalesce(owner_key, '') = '' then
    raise exception 'Student verification did not return an admission number.' using errcode = '42501';
  end if;

  if p_action = 'list' then
    return coalesce((select jsonb_agg(jsonb_build_object(
      'id', s.id, 'title', s.title, 'slide_count', s.slide_count,
      'version', s.version, 'updated_at', s.updated_at
    ) order by s.updated_at desc, s.id) from public.slide_studio_presentations s
      where s.admission_key = owner_key), '[]'::jsonb);
  end if;

  if p_action not in ('load', 'save') or p_action is null then
    raise exception 'Unknown cloud action.' using errcode = '22023';
  end if;
  destination := (p_payload->>'id')::uuid;
  if destination is null then raise exception 'A presentation ID is required.' using errcode = '22023'; end if;

  if p_action = 'load' then
    select * into saved from public.slide_studio_presentations s
      where s.admission_key = owner_key and s.id = destination;
    if not found then raise exception 'Cloud presentation not found.' using errcode = 'P0002'; end if;
    return jsonb_build_object('id', saved.id, 'document', saved.document,
      'version', saved.version, 'updated_at', saved.updated_at);
  end if;

  doc := p_payload->'document';
  if jsonb_typeof(doc) is distinct from 'object' or doc->'schemaVersion' is distinct from '1'::jsonb
      or jsonb_typeof(doc->'presentation') is distinct from 'object'
      or jsonb_typeof(doc->'assets') is distinct from 'array'
      or jsonb_typeof(doc->'presentation'->'slides') is distinct from 'array' then
    raise exception 'Invalid presentation document.' using errcode = '22023';
  end if;
  slides := jsonb_array_length(doc->'presentation'->'slides');
  if slides not between 1 and 500 then
    raise exception 'A presentation must contain between 1 and 500 slides.' using errcode = '22023';
  end if;
  if octet_length(doc::text) > 41943040 then
    raise exception 'This presentation is too large for cloud saving (40 MB maximum). Export a PPTX backup instead.' using errcode = '22023';
  end if;
  doc_title := left(coalesce(nullif(btrim(doc->'presentation'->>'title'), ''), 'My presentation'), 200);
  expected_version := (p_payload->>'expected_version')::integer;
  if expected_version is null then
    insert into public.slide_studio_presentations(admission_key,id,title,slide_count,document)
      values(owner_key,destination,doc_title,slides,doc)
      on conflict do nothing returning * into saved;
  else
    update public.slide_studio_presentations s set title=doc_title, slide_count=slides,
      document=doc, version=s.version+1, updated_at=clock_timestamp()
      where s.admission_key=owner_key and s.id=destination and s.version=expected_version
      returning s.* into saved;
  end if;
  if not found then
    raise exception 'cloud_conflict: A newer cloud copy is available. Open it or save a new copy.' using errcode = 'P0001';
  end if;
  return jsonb_build_object('id', saved.id, 'version', saved.version, 'updated_at', saved.updated_at);
end;
$$;

revoke all on function public.slide_studio_student_action(text,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.slide_studio_student_action(text,text,text,jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
commit;
