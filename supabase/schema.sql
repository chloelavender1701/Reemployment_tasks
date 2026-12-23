create table employees(emp_no int primary key, name text not null, factory text, emp_class text,
  birthday date not null, join_date date, shift_contract boolean default false);
create table task_state(task_id text primary key, done boolean not null default false, done_at date,
  entered_date date, choice text, updated_at timestamptz default now());
-- デモ専用: anon key を持つ人は誰でも編集できます。本番ではログインとユーザー別ポリシーを追加してください。
alter table employees enable row level security; alter table task_state enable row level security;
create policy "demo_all" on employees for all using(true) with check(true);
create policy "demo_all" on task_state for all using(true) with check(true);
