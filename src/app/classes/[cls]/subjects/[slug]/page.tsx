import { notFound } from "next/navigation";
import { SUBJECTS, subjectBySlug } from "@/lib/subjects";
import type { ClassLevel } from "@/lib/types";
import SubjectView from "./SubjectView";

export function generateStaticParams() {
  return SUBJECTS.flatMap((s) => s.classes.map((cls) => ({ cls, slug: s.slug })));
}

export default async function SubjectPage({ params }: { params: Promise<{ cls: string; slug: string }> }) {
  const { cls, slug } = await params;
  if (cls !== "11" && cls !== "12") notFound();
  const subject = subjectBySlug(slug);
  if (!subject || !subject.classes.includes(cls as ClassLevel)) notFound();
  return <SubjectView cls={cls as ClassLevel} slug={slug} />;
}
