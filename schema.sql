create table questions(id bigint generated always as identity primary key, q jsonb not null, category text not null,
 norm text not null unique, source text, status text not null default 'pending', created_at timestamptz default now());
create table gen_log(id bigint generated always as identity primary key, n int not null, created_at timestamptz default now());
alter table questions enable row level security;
alter table gen_log enable row level security;
create policy read_approved on questions for select to anon using (status='approved');
grant select on questions to anon;
grant all on questions, gen_log to service_role;
