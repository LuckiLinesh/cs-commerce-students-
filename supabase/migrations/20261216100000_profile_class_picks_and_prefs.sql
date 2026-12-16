-- Preserve subject picks per class and persist UI preferences on the profile.
alter table public.profiles
  add column if not exists subject_slugs_11 text[] not null default '{}',
  add column if not exists subject_slugs_12 text[] not null default '{}',
  add column if not exists compact_cards boolean not null default false,
  add column if not exists theme text not null default 'Midnight navy';

-- Backfill the existing per-class selections.
update public.profiles
set subject_slugs_11 = case when class_level = 11 and cardinality(subject_slugs_11) = 0 then subject_slugs else subject_slugs_11 end,
    subject_slugs_12 = case when class_level = 12 and cardinality(subject_slugs_12) = 0 then subject_slugs else subject_slugs_12 end;
