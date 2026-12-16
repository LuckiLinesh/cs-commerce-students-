-- Prune the catalogue to exactly nine subjects, in official order.
-- Deleting a subject cascades to student_subjects, subject_sections, chapters,
-- topics, content_items and bookmarks.subject_id (all ON DELETE CASCADE).
-- This is the approved "delete the picks too" behaviour.

-- Normalise the official name.
update public.subjects set name = 'Informatics Practices' where slug = 'informatics-practices';

-- 1. Delete every subject outside the nine.
delete from public.subjects
where slug not in (
  'english-core',
  'accountancy',
  'business-studies',
  'economics',
  'information-technology',
  'informatics-practices',
  'entrepreneurship',
  'mathematics',
  'applied-mathematics'
);

-- 2. Enforce the requested display order.
update public.subjects s
set sort_order = v.ord
from (values
  ('english-core', 1),
  ('accountancy', 2),
  ('business-studies', 3),
  ('economics', 4),
  ('information-technology', 5),
  ('informatics-practices', 6),
  ('entrepreneurship', 7),
  ('mathematics', 8),
  ('applied-mathematics', 9)
) as v(slug, ord)
where s.slug = v.slug;

-- 3. Remove stale slugs from the profile mirror array so no UI shows a
--    subject that no longer exists.
update public.profiles p
set subject_slugs = coalesce(
  (
    select array_agg(distinct kept.slug order by kept.slug)
    from unnest(p.subject_slugs) as kept(slug)
    where kept.slug in (
      'english-core',
      'accountancy',
      'business-studies',
      'economics',
      'information-technology',
      'informatics-practices',
      'entrepreneurship',
      'mathematics',
      'applied-mathematics'
    )
  ),
  '{}'
)
where p.subject_slugs && array[
  'english-elective',
  'marketing',
  'legal-studies',
  'computer-science',
  'physical-education',
  'psychology',
  'artificial-intelligence',
  'data-science'
];

-- 4. Delete bookmarks that point at routes for removed subjects.
--    href shape: /classes/{11|12}/subjects/{slug}
delete from public.bookmarks b
where b.href ~ '^/classes/(11|12)/subjects/'
  and split_part(b.href, '/', 5) not in (
    'english-core',
    'accountancy',
    'business-studies',
    'economics',
    'information-technology',
    'informatics-practices',
    'entrepreneurship',
    'mathematics',
    'applied-mathematics'
  );
