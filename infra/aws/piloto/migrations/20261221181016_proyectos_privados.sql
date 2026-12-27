-- Solo se agregan versiones. El servidor asigna identidad, propietario y fecha.
create table public.proyectos (
  id bigint generated always as identity primary key,
  propietario text not null default auth.uid() references auth."user"(id) on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 120),
  plan jsonb not null check (jsonb_typeof(plan) = 'object'
    and plan ? 'ficha' and jsonb_typeof(plan->'ficha') = 'object'
    and plan ? 'escenas' and jsonb_typeof(plan->'escenas') = 'array'
    and octet_length(plan::text) <= 2000000),
  creado timestamptz not null default now()
);
create index proyectos_por_usuario on public.proyectos (propietario, creado desc);
alter table public.proyectos enable row level security;
revoke all on public.proyectos from public, anon, authenticated;
grant select, insert (titulo, plan) on public.proyectos to authenticated;
create policy leer_propios on public.proyectos for select to authenticated
  using (propietario = (select auth.uid()));
create policy crear_propios on public.proyectos for insert to authenticated
  with check (propietario = (select auth.uid()));
