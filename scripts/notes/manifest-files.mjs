// Flatten the notes manifest into the exact set of objects the site publishes:
// every notes chapter PDF and every previous year paper PDF. Index PDFs are
// read for validation only and are never uploaded or served (round 2).
// storagePath is unique, so chapters that appear inside sections for Class 11
// Economics are only counted once.

export function collectManifestFiles(manifest) {
  const byPath = new Map();
  const add = (file, group, extra = {}) => {
    if (!file || !file.storagePath) return;
    if (byPath.has(file.storagePath)) return;
    byPath.set(file.storagePath, { ...file, group, ...extra });
  };

  for (const cls of Object.keys(manifest.classes)) {
    for (const subject of manifest.classes[cls].subjects) {
      for (const chapter of subject.chapters) {
        for (const file of chapter.files) {
          add(file, "library", {
            cls,
            subject: subject.slug,
            chapter: chapter.slug,
            chapterName: chapter.name,
            type: file.type,
            kind: "note",
          });
        }
      }
    }
  }

  if (manifest.papers) {
    for (const subject of manifest.papers.subjects) {
      for (const year of subject.years) {
        for (const file of year.files) {
          add(file, "library", {
            cls: "12",
            subject: subject.slug,
            year: year.year,
            type: file.type,
            variant: file.variant || null,
            kind: "paper",
          });
        }
      }
    }
  }

  return [...byPath.values()];
}

export function summariseManifestFiles(files) {
  const summary = {};
  for (const f of files) {
    if (!summary[f.group]) summary[f.group] = { files: 0, bytes: 0 };
    summary[f.group].files += 1;
    summary[f.group].bytes += f.bytes;
  }
  return summary;
}
