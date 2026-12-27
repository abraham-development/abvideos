-- Piloto privado. Fijar una sola vez al único propietario existente y exigir además el correo verificado.
create table public.administradores (
 usuario text primary key references auth."user"(id) on delete cascade,
 unico boolean not null default true unique check (unico)
);
insert into public.administradores(usuario)
select min(propietario) from public.proyectos having count(distinct propietario)=1;
alter table public.administradores enable row level security;
revoke all on public.administradores from public, anon, authenticated;
grant select on public.administradores to authenticated;
create policy ver_administracion on public.administradores for select to authenticated using (
 usuario=(select auth.uid()) and (select auth.jwt()->>'email_verified')='true'
 and encode(sha256(convert_to(lower((select auth.email())), 'UTF8')), 'hex')='66047bdd36ecd5d1236d0489377fc2cf297b1ccefa1a68763c1338cff6782d04'
);
create function public.es_gestor() returns boolean language sql stable security invoker set search_path=''
as $$ select exists(select 1 from public.administradores where usuario=auth.uid()) $$;
revoke all on function public.es_gestor() from public, anon;
grant execute on function public.es_gestor() to authenticated;

create table public.invitados (
 correo text primary key check (correo=lower(trim(correo)) and length(correo)<=254 and correo ~ '^[a-z0-9._%+-]+@[a-z0-9.-]+[.][a-z]{2,}$'),
 pausado boolean not null default false,
 creado timestamptz not null default now()
);
alter table public.invitados enable row level security;
revoke all on public.invitados from public, anon, authenticated;
grant select, insert(correo), update(pausado) on public.invitados to authenticated;
create policy consultar_invitacion on public.invitados for select to authenticated using (
 (select public.es_gestor()) or (correo=lower((select auth.email())) and (select auth.jwt()->>'email_verified')='true')
);
create policy invitar on public.invitados for insert to authenticated with check (
 (select public.es_gestor()) and correo<>lower((select auth.email()))
);
create policy gestionar_invitacion on public.invitados for update to authenticated
 using ((select public.es_gestor())) with check ((select public.es_gestor()));

create table public.abonos (
 operacion uuid primary key,
 correo text not null references public.invitados(correo),
 cantidad integer not null check (cantidad between 1 and 1000000),
 creado timestamptz not null default now()
);
create index abonos_por_invitado on public.abonos(correo,creado desc);
alter table public.abonos enable row level security;
revoke all on public.abonos from public, anon, authenticated;
grant select, insert(operacion,correo,cantidad) on public.abonos to authenticated;
create policy ver_abonos on public.abonos for select to authenticated using (
 (select public.es_gestor()) or (correo=lower((select auth.email())) and (select auth.jwt()->>'email_verified')='true')
);
create policy asignar_creditos on public.abonos for insert to authenticated with check (
 (select public.es_gestor()) and exists(select 1 from public.invitados i where i.correo=abonos.correo and not i.pausado)
);
create function public.resumen_invitados()
returns table(correo text, pausado boolean, saldo bigint, ultimo timestamptz)
language sql stable security invoker set search_path=''
as $$
 select i.correo,i.pausado,coalesce(sum(a.cantidad),0),max(a.creado)
 from public.invitados i left join public.abonos a on a.correo=i.correo
 group by i.correo,i.pausado,i.creado order by i.creado desc
$$;
revoke all on function public.resumen_invitados() from public, anon;
grant execute on function public.resumen_invitados() to authenticated;

-- La política restrictiva conserva las comprobaciones de propietario de la primera migración.
create policy acceso_al_estudio on public.proyectos as restrictive for all to authenticated
 using ((select public.es_gestor()) or exists(
  select 1 from public.invitados i where i.correo=lower((select auth.email())) and not i.pausado
 )) with check ((select public.es_gestor()) or exists(
  select 1 from public.invitados i where i.correo=lower((select auth.email())) and not i.pausado
 ));
