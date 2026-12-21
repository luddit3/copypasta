-- copypasta.dev schema. Safe to run more than once.

create table if not exists users (
  id          bigserial primary key,
  github_id   bigint unique not null,
  login       text not null,
  name        text,
  avatar_url  text,
  is_admin    boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists sessions (
  token_hash  text primary key,
  user_id     bigint not null references users(id) on delete cascade,
  expires_at  timestamptz not null
);
create index if not exists sessions_user_idx on sessions(user_id);

-- status: pending (waiting for review), live, rejected, hidden (taken down after going live)
create table if not exists entries (
  id             bigserial primary key,
  slug           text unique not null,
  category       text not null check (category in ('agents','skills','harness')),
  title          text not null check (char_length(title) between 5 and 90),
  description    text not null default '' check (char_length(description) <= 280),
  body           text not null check (char_length(body) between 1 and 50000),
  file_path      text not null default '' check (char_length(file_path) <= 200),
  works_with     text[] not null default '{}',
  license        text not null default 'MIT',
  source_url     text,
  author_id      bigint not null references users(id),
  status         text not null default 'pending' check (status in ('pending','live','rejected','hidden')),
  staff_pick     boolean not null default false,
  reject_reason  text,
  points         int not null default 1,
  comment_count  int not null default 0,
  created_at     timestamptz not null default now(),
  published_at   timestamptz
);
create index if not exists entries_status_idx on entries(status, published_at desc);
create index if not exists entries_author_idx on entries(author_id);

create table if not exists votes (
  user_id     bigint not null references users(id) on delete cascade,
  entry_id    bigint not null references entries(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, entry_id)
);

create table if not exists comments (
  id          bigserial primary key,
  entry_id    bigint not null references entries(id) on delete cascade,
  author_id   bigint not null references users(id),
  body        text not null check (char_length(body) between 1 and 2000),
  created_at  timestamptz not null default now()
);
create index if not exists comments_entry_idx on comments(entry_id, created_at);

-- what admins did, so it can be reviewed and undone
create table if not exists admin_log (
  id          bigserial primary key,
  admin_id    bigint not null references users(id),
  entry_id    bigint not null references entries(id) on delete cascade,
  action      text not null check (action in ('approve','reject','pick','unpick','hide','unhide','undo')),
  detail      text,
  undone      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists admin_log_created_idx on admin_log(created_at desc);
