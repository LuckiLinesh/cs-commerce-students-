// Standard, honest one-line descriptions of each file type. They describe what
// kind of PDF the file is — never invented facts about a specific file.
export const FILE_TYPE_DESCRIPTIONS: Record<string, string> = {
  Notes: "Full chapter notes in one PDF.",
  "Quick Revision": "A short revision sheet for the chapter.",
  Definitions: "Key definitions for the chapter in one place.",
  "Formula Sheet": "The formulas for the chapter on one sheet.",
  MCQs: "Multiple-choice questions for practice.",
  "Short Answers": "Short-answer questions with answers.",
  "Long Answers": "Long-answer questions with answers.",
  "Practice Test": "A practice test for the chapter.",
  "Question Paper": "The question paper for this year.",
  "Worked Answers": "Worked answers for the question paper.",
  Index: "The index: what this library contains.",
};

export function fileTypeDescription(type: string): string {
  return FILE_TYPE_DESCRIPTIONS[type] || "PDF file.";
}
