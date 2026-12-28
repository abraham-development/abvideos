-- Configuración simulada de IA. Una sola fila y acceso exclusivo del titular.
create table public.panel_ia (
 unico boolean primary key default true check (unico),
 version integer not null default 1 check (version>0),
 datos jsonb not null check (jsonb_typeof(datos)='object' and length(datos::text)<=200000)
);
alter table public.panel_ia enable row level security;
revoke all on public.panel_ia from public, anon, authenticated;
grant select, insert(datos), update(version,datos) on public.panel_ia to authenticated;
create policy ver_panel on public.panel_ia for select to authenticated using ((select public.es_gestor()));
create policy crear_panel on public.panel_ia for insert to authenticated with check ((select public.es_gestor()));
create policy cambiar_panel on public.panel_ia for update to authenticated
 using ((select public.es_gestor())) with check ((select public.es_gestor()));

-- Pruebas de costo. No descuentan créditos de invitados ni llaman a proveedores.
create table public.pruebas_panel (
 operacion uuid primary key,
 cuenta jsonb not null check (jsonb_typeof(cuenta)='object' and length(cuenta::text)<=2000),
 creado timestamptz not null default now()
);
create index pruebas_por_fecha on public.pruebas_panel(creado desc);
alter table public.pruebas_panel enable row level security;
revoke all on public.pruebas_panel from public, anon, authenticated;
grant select, insert(operacion,cuenta) on public.pruebas_panel to authenticated;
create policy ver_pruebas on public.pruebas_panel for select to authenticated using ((select public.es_gestor()));
create policy registrar_prueba on public.pruebas_panel for insert to authenticated with check ((select public.es_gestor()));
