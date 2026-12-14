-- Apply AFTER 20261214_student_cloud.sql in the same school Supabase project.
-- Sharing is opt-in per presentation. The school PIN only chooses a project;
-- an unguessable, revocable token grants read-only access to one saved document.
begin;
alter table public.slide_studio_presentations add column if not exists share_token uuid;
create unique index if not exists slide_studio_share_token_unique
  on public.slide_studio_presentations(share_token) where share_token is not null;

create or replace function public.slide_studio_share_action(
  p_action text,p_admission text,p_phone text,p_id uuid
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
  student jsonb := public.choice_student_identity(p_admission,p_phone);
  owner_key text := lower(btrim(student->>'admission_number'));
  saved public.slide_studio_presentations;
begin
  if coalesce(owner_key,'')='' then raise exception 'Student verification failed.' using errcode='42501'; end if;
  if p_action='share' then
    update public.slide_studio_presentations s set share_token=coalesce(s.share_token,gen_random_uuid())
      where s.admission_key=owner_key and s.id=p_id returning s.* into saved;
  elsif p_action='unshare' then
    update public.slide_studio_presentations s set share_token=null
      where s.admission_key=owner_key and s.id=p_id returning s.* into saved;
  else
    raise exception 'Unknown sharing action.' using errcode='22023';
  end if;
  if not found then raise exception 'Presentation not found.' using errcode='P0002'; end if;
  return jsonb_build_object('id',saved.id,'share_token',saved.share_token,'version',saved.version);
end;
$$;

create or replace function public.slide_studio_read_shared(p_id uuid,p_share_token uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  saved public.slide_studio_presentations;
  shared_document jsonb;
begin
  if p_share_token is null then raise exception 'This shared presentation is unavailable.' using errcode='P0002'; end if;
  select * into saved from public.slide_studio_presentations s
    where s.id=p_id and s.share_token=p_share_token;
  if not found then raise exception 'This shared presentation is unavailable.' using errcode='P0002'; end if;
  -- Speaking notes are private to the editor and are excluded from shared data.
  shared_document := jsonb_set(saved.document,'{presentation,slides}',
    (select coalesce(jsonb_agg(item.value - 'notes' order by item.ordinality),'[]'::jsonb)
      from jsonb_array_elements(saved.document->'presentation'->'slides') with ordinality as item(value,ordinality)));
  return jsonb_build_object('id',saved.id,'document',shared_document,'version',saved.version,'updated_at',saved.updated_at);
end;
$$;

revoke all on function public.slide_studio_share_action(text,text,text,uuid),
  public.slide_studio_read_shared(uuid,uuid) from public,anon,authenticated;
grant execute on function public.slide_studio_share_action(text,text,text,uuid),
  public.slide_studio_read_shared(uuid,uuid) to anon,authenticated;
notify pgrst,'reload schema';
commit;
