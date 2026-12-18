import { notFound } from "next/navigation";
import { subjectBySlug } from "@/lib/subjects";
import type { ClassLevel } from "@/lib/types";
import ChapterView from "./ChapterView";

export default async function ChapterPage({ params }: { params: Promise<{ cls: string; slug: string; chapter: string }> }) {
  const { cls, slug, chapter } = await params;
  if (cls !== "11" && cls !== "12") notFound();
  const subject = subjectBySlug(slug);
  if (!subject || !subject.classes.includes(cls as ClassLevel)) notFound();
  return <ChapterView cls={cls as ClassLevel} slug={slug} chapter={chapter} />;
}
