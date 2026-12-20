import {
  BookA,
  CheckCheck,
  ClipboardCheck,
  FileText,
  ListChecks,
  MessageSquareText,
  PenLine,
  Sigma,
  Zap,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Notes: FileText,
  "Quick Revision": Zap,
  Definitions: BookA,
  "Formula Sheet": Sigma,
  MCQs: ListChecks,
  "Short Answers": MessageSquareText,
  "Long Answers": PenLine,
  "Practice Test": ClipboardCheck,
  "Question Paper": FileText,
  "Worked Answers": CheckCheck,
  Index: FileText,
};

export function fileTypeIcon(type: string): LucideIcon {
  return ICONS[type] || FileText;
}

export default function FileTypeIcon({ type, size = 16, className }: { type: string; size?: number; className?: string }) {
  const Icon = fileTypeIcon(type);
  return <Icon size={size} aria-hidden className={className} />;
}
