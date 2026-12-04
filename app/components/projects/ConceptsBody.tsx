import CommentPopout from '../CommentPopout';
import ConceptSheetFrame from '../ConceptSheetFrame';
import ProjectSectionNav from '../ProjectSectionNav';
import { CONCEPT_SHEETS } from '../../lib/concepts/sheets';
import { FORUM_ANCHORS } from '../../lib/forum/anchors';

/**
 * The concept archive's body, drawn by the desktop page (`app/concepts/page.tsx`) and by the phone's screen
 * (`app/m/concepts/page.tsx`, R1130-71 step 10a).
 */
export default function ConceptsBody() {
  return (
    <>
    <ProjectSectionNav current="concepts" />

    {/* Sheets: each window carries its own comment pop-out underneath the artwork */}
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {CONCEPT_SHEETS.map((sheet, index) => (
        <ConceptSheetFrame key={sheet.id} sheet={sheet} index={index} />
      ))}
    </div>

    {/* Sheet Index */}
    <div className="mt-6">
      <p className="text-key font-bold mb-2">SHEET INDEX:</p>
      <ul className="space-y-1">
        {CONCEPT_SHEETS.map((sheet, index) => (
          <li key={sheet.id} className="text-label font-bold">
            <a href={`#${sheet.id}`} className="underline hover:bg-pointed max-sm:inline-flex max-sm:min-h-tap max-sm:items-center">
              {index + 1}. {sheet.title}
            </a>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ink pt-2">
        <span className="text-label font-bold">REQUESTS:</span>
        <CommentPopout anchor={FORUM_ANCHORS.conceptsSheetIndex} compact />
      </div>
    </div>
    </>
  );
}
