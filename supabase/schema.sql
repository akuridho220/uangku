-- =====================================================================
-- UangKu — skema database (Supabase / PostgreSQL)
--
-- Cara pakai: buka Supabase → SQL Editor → tempel seluruh file ini → Run.
-- Dirancang untuk proyek BARU. Aman dijalankan ulang (idempoten).
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. TABEL
-- ---------------------------------------------------------------------

-- Lima tipe cashflow (label, deskripsi, dan warna bisa diubah di aplikasi)
create table if not exists cashflows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  code text not null check (code in ('income', 'spending', 'bills', 'saving_invest', 'financial_goals')),
  label text not null,
  description text,
  color text,
  unique (user_id, code)
);

-- Tempat uang berada: rekening bank, e-wallet, tunai, dll.
create table if not exists accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  opening_balance bigint not null default 0,
  sort_order int not null default 0,
  is_archived boolean not null default false,
  unique (user_id, name)
);

-- Kategori per cashflow. Untuk Saving/Invest dan Financial Goals,
-- satu kategori = satu "tabungan" yang punya tanggal mulai dan nilai awal.
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  cashflow_id uuid not null references cashflows on delete restrict,
  name text not null,
  target_amount bigint check (target_amount >= 0),
  sort_order int not null default 0,
  is_archived boolean not null default false,
  start_date date,
  opening_value bigint not null default 0 check (opening_value >= 0),
  unique (user_id, cashflow_id, name)
);

-- Log transaksi.
--   Income                       : hanya account_in_id
--   Spending / Bills             : hanya account_out_id
--   Saving/Invest dan Goals      : setoran = account_out_id, pencairan = account_in_id
--   Transfer antar account       : category_id kosong, account_in_id dan account_out_id terisi
create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  tx_date date not null,
  category_id uuid references categories on delete restrict,
  description text not null default '',
  amount bigint not null check (amount > 0),
  account_in_id uuid references accounts on delete restrict,
  account_out_id uuid references accounts on delete restrict,
  created_at timestamptz not null default now(),
  check (
    (category_id is not null and ((account_in_id is not null) <> (account_out_id is not null)))
    or
    (category_id is null and account_in_id is not null and account_out_id is not null
      and account_in_id <> account_out_id)
  )
);
create index if not exists transactions_user_date_idx on transactions (user_id, tx_date desc);

-- Budget per kategori per bulan
create table if not exists budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  category_id uuid not null references categories on delete cascade,
  year int not null,
  month int not null check (month between 1 and 12),
  amount bigint not null default 0 check (amount >= 0),
  unique (category_id, year, month)
);

-- Update nilai berkala untuk tabungan (mis. nilai reksa dana saat ini)
create table if not exists valuations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  category_id uuid not null references categories on delete cascade,
  val_date date not null,
  value bigint not null check (value >= 0),
  created_at timestamptz not null default now()
);
create index if not exists valuations_category_date_idx on valuations (category_id, val_date);

-- Jurnal saham: pengaturan (satu baris per pengguna)
create table if not exists stock_settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  rdn_account_id uuid references accounts on delete set null,
  opening_capital bigint not null default 0 check (opening_capital >= 0)
);

create table if not exists stocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ticker text not null,
  price bigint check (price >= 0),
  price_date date,
  price_updated_at timestamptz,
  unique (user_id, ticker)
);

create table if not exists stock_trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  stock_id uuid not null references stocks on delete cascade,
  side text not null check (side in ('buy', 'sell')),
  trade_date date not null,
  lots int not null check (lots > 0),
  price bigint not null check (price > 0),
  fee bigint not null default 0 check (fee >= 0),
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists stock_trades_user_date_idx on stock_trades (user_id, trade_date);

create table if not exists stock_dividends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  stock_id uuid not null references stocks on delete cascade,
  pay_date date not null,
  lots int not null check (lots > 0),
  per_share numeric(14, 4) not null check (per_share > 0),
  created_at timestamptz not null default now()
);
create index if not exists stock_dividends_user_date_idx on stock_dividends (user_id, pay_date);


-- ---------------------------------------------------------------------
-- 2. VIEW: saldo account (dihitung otomatis, mengikuti RLS pengguna)
-- ---------------------------------------------------------------------

create or replace view account_balances with (security_invoker = true) as
select
  a.id,
  a.name,
  a.sort_order,
  a.is_archived,
  a.opening_balance
    + coalesce((select sum(t.amount) from transactions t where t.account_in_id = a.id), 0)
    - coalesce((select sum(t.amount) from transactions t where t.account_out_id = a.id), 0)
    as balance,
  a.opening_balance
from accounts a;


-- ---------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY: setiap pengguna hanya bisa mengakses datanya sendiri
-- ---------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'cashflows', 'accounts', 'categories', 'transactions', 'budgets', 'valuations',
    'stock_settings', 'stocks', 'stock_trades', 'stock_dividends'
  ]
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "own rows" on %I', t);
    execute format(
      'create policy "own rows" on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid())',
      t
    );
  end loop;
end $$;


-- ---------------------------------------------------------------------
-- 4. DATA AWAL UMUM, otomatis untuk setiap akun baru
--    (ubah daftar di bawah ini bila ingin kategori awal yang berbeda)
-- ---------------------------------------------------------------------

create or replace function public.seed_user_defaults(uid uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- idempoten: tidak mengisi ulang bila sudah ada
  if exists (select 1 from cashflows where user_id = uid) then
    return;
  end if;

  insert into cashflows (user_id, code, label, description, color) values
    (uid, 'income', 'Income',
     'Sumber pemasukan yang diterima dalam periode tertentu, seperti gaji, bonus, hasil usaha, atau pendapatan lainnya.',
     '#16a34a'),
    (uid, 'spending', 'Spending',
     'Pengeluaran untuk kebutuhan sehari-hari maupun gaya hidup, baik yang rutin maupun tidak rutin.',
     '#dc2626'),
    (uid, 'bills', 'Bills',
     'Tagihan wajib yang dibayar secara berkala dan biasanya memiliki jadwal tetap.',
     '#ea580c'),
    (uid, 'saving_invest', 'Saving/Invest',
     'Dana yang disisihkan untuk tabungan atau investasi, baik jangka pendek maupun panjang.',
     '#2563eb'),
    (uid, 'financial_goals', 'Financial Goals',
     'Target keuangan yang ingin dicapai, seperti liburan, membeli aset, atau tujuan finansial lainnya.',
     '#7c3aed');

  insert into categories (user_id, cashflow_id, name, sort_order)
  select uid, c.id, v.name, v.ord
  from (values
    ('income', 'Gaji', 1),
    ('income', 'Bonus', 2),
    ('income', 'Pendapatan Sampingan', 3),
    ('income', 'Hadiah', 4),
    ('income', 'Lain-lain', 5),

    ('bills', 'Sewa / Cicilan Hunian', 1),
    ('bills', 'Listrik', 2),
    ('bills', 'Air', 3),
    ('bills', 'Internet', 4),
    ('bills', 'Pulsa & Paket Data', 5),
    ('bills', 'Asuransi', 6),
    ('bills', 'Cicilan', 7),
    ('bills', 'Biaya Admin', 8),

    ('spending', 'Makanan & Minuman', 1),
    ('spending', 'Transportasi', 2),
    ('spending', 'Belanja Harian', 3),
    ('spending', 'Kebutuhan Rumah', 4),
    ('spending', 'Kesehatan', 5),
    ('spending', 'Hiburan', 6),
    ('spending', 'Pendidikan', 7),
    ('spending', 'Keluarga', 8),
    ('spending', 'Olahraga', 9),
    ('spending', 'Donasi', 10),
    ('spending', 'Lain-lain', 11),

    ('saving_invest', 'Dana Darurat', 1),
    ('saving_invest', 'Tabungan', 2),
    ('saving_invest', 'Reksa Dana', 3),
    ('saving_invest', 'Emas', 4),

    ('financial_goals', 'Liburan', 1),
    ('financial_goals', 'Gadget', 2)
  ) as v(code, name, ord)
  join cashflows c on c.user_id = uid and c.code = v.code;

  insert into accounts (user_id, name, opening_balance, sort_order) values
    (uid, 'Tunai', 0, 1),
    (uid, 'Rekening Bank', 0, 2),
    (uid, 'E-Wallet', 0, 3);
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.seed_user_defaults(new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Kunci kedua fungsi agar tidak bisa dipanggil dari aplikasi/browser
revoke execute on function public.seed_user_defaults(uuid) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- 5. AKUN YANG SUDAH TERLANJUR DIBUAT SEBELUM FILE INI DIJALANKAN
--    Trigger hanya berlaku untuk akun baru. Bila sudah ada akun, jalankan
--    perintah di bawah ini sekali saja (hapus tanda komentar):
-- ---------------------------------------------------------------------

-- select public.seed_user_defaults(id) from auth.users;