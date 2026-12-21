-- CRM (CSilan-CRM ajsakaddylbpppxlidfe) — chạy 1 lần.
-- product_variants: sale đọc được (màu, ảnh, TRẠNG THÁI). product_variant_qty: SỐ LƯỢNG, chỉ manager/leader đọc.
-- Không có policy ghi cho user: chỉ edge function (service role) từ Maison ghi.
create table if not exists public.product_variants(
  sku text not null,
  color text not null,
  status text not null default 'in_stock' check (status in ('in_stock','low','out')),
  image_url text,
  note text,
  sort_order integer not null default 0,
  stock_date date,
  updated_at timestamptz not null default now(),
  primary key (sku, color)
);
create table if not exists public.product_variant_qty(
  sku text not null,
  color text not null,
  qty integer check (qty is null or qty >= 0),
  updated_at timestamptz not null default now(),
  primary key (sku, color),
  foreign key (sku, color) references public.product_variants(sku, color) on delete cascade on update cascade
);
alter table public.product_variants enable row level security;
alter table public.product_variant_qty enable row level security;
drop policy if exists pv_read on public.product_variants;
drop policy if exists pvq_read on public.product_variant_qty;
create policy pv_read on public.product_variants for select to authenticated using (true);
create policy pvq_read on public.product_variant_qty for select to authenticated
  using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('manager','admin','leader')));
