'use client';

import { TaskItem, TaskList } from '@tiptap/extension-list';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { yXmlFragmentToProsemirrorJSON } from '@tiptap/y-tiptap';
import { useEffect, useMemo, useState } from 'react';
import * as Y from 'yjs';
import { docPictureNode } from '../lib/docs/picture-node';
import { DOCS_PICTURE_BASE, getDocsRepository } from '../lib/docs/repository';
import { snippetOf } from '../lib/docs/rules';
import { base64ToBytes, bytesToBase64 } from '../lib/docs/session';
import { DOC_FIELD, type DocVersion, type DocViewer } from '../lib/docs/types';
import { dateWords, DOC_FAULT, DOC_KEY, DOC_KEY_MAIN } from '../lib/docs/ui';
import { FIELD, TITLE_BAR } from '../lib/ui/controls';
import ConfirmKey from './ConfirmKey';
import DocsScale from './DocsScale';
import PopoutWindow from './PopoutWindow';
import { explain, NOTE } from '../lib/ui/explain';

type DocHistoryWindowProps = {
  docId: string;
  /** The live document, so KEEP copies what is there now. */
  doc: Y.Doc;
  /** The live editor, which a restore writes into. Null for a reader. */
  editor: Editor | null;
  viewer: DocViewer | null;
  editing: boolean;
  /** The owner may remove versions. */
  owner: boolean;
  onKept: (at: string) => void;
  onClose: () => void;
};

/** A saved copy's writing, as the editor's own JSON. */
function versionContent(state: string): Record<string, unknown> {
  const copy = new Y.Doc();
  Y.applyUpdate(copy, base64ToBytes(state));
  const json = yXmlFragmentToProsemirrorJSON(copy.getXmlFragment(DOC_FIELD));
  copy.destroy();
  return json;
}

function VersionView({ content }: { content: Record<string, unknown> }) {
  const viewer = useEditor(
    {
      extensions: [StarterKit, TaskList, TaskItem.configure({ nested: true }), docPictureNode(DOCS_PICTURE_BASE)],
      content,
      editable: false,
      immediatelyRender: false,
      editorProps: { attributes: { class: 'lore-document doc-document', 'aria-label': 'An earlier version' } },
    },
    [content],
  );

  return <EditorContent editor={viewer} />;
}

/**
 * HISTORY: the document's earlier versions (one an hour while edited, plus every named one, 40 unnamed
 * at most), each viewable, and restorable by an editor.
 *
 * A restore writes the old version into the live document as one ordinary edit, so everybody in it sees
 * it at once, and it can itself be undone or restored over.
 */
export default function DocHistoryWindow({ docId, doc, editor, viewer, editing, owner, onKept, onClose }: DocHistoryWindowProps) {
  const repository = useMemo(() => getDocsRepository(viewer?.id ?? null), [viewer?.id]);
  const [versions, setVersions] = useState<DocVersion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<{ version: DocVersion; content: Record<string, unknown> } | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    repository
      .listVersions(docId)
      .then((rows) => {
        if (!cancelled) setVersions(rows);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : 'HISTORY DID NOT LOAD.');
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, docId, repository]);

  async function view(version: DocVersion): Promise<void> {
    setError(null);
    try {
      const state = await repository.versionState(version.id);
      if (state === null) throw new Error('THAT VERSION IS GONE.');
      setOpen({ version, content: versionContent(state) });
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : 'THAT VERSION DID NOT LOAD.');
    }
  }

  async function remove(version: DocVersion): Promise<void> {
    setError(null);
    try {
      await repository.deleteVersion(version.id);
      setAttempt((value) => value + 1);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : 'NOT REMOVED.');
    }
  }

  function restore(): void {
    if (open === null || editor === null || !editing) return;
    editor.chain().focus().setContent(open.content).run();
    onClose();
  }

  async function keep(): Promise<void> {
    if (viewer === null || name.trim().length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const text = editor?.getText() ?? '';
      const kept = await repository.keepVersion({
        docId,
        state: bytesToBase64(Y.encodeStateAsUpdate(doc)),
        snippet: snippetOf(text, 200),
        name: name.trim(),
        viewer,
      });
      if (kept !== null) onKept(kept.createdAt);
      setName('');
      setAttempt((value) => value + 1);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : 'THAT VERSION WAS NOT KEPT.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PopoutWindow title="HISTORY" onClose={onClose} maxWidth="max-w-4xl">
      <DocsScale>
        {error === null ? null : <p className={`${DOC_FAULT} mb-2`}>{error}</p>}

        {open === null ? (
          <>
            {editing ? (
              <div className="mb-3 flex flex-wrap items-end gap-2">
                <label className="docs-meta min-w-0 flex-1 text-ink">
                  KEEP A COPY OF IT AS IT IS NOW, UNDER A NAME
                  <input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} className={`${FIELD} docs-meta`} />
                </label>
                <button type="button" {...explain('Keeps a copy of the document as it is now, under the name typed.', 'Type a name first. Use it before a big change you may want to undo.')} className={DOC_KEY_MAIN} disabled={busy || name.trim().length === 0} onClick={() => void keep()}>
                  [ KEEP ]
                </button>
              </div>
            ) : null}

            <div className={TITLE_BAR}>
              <span>EARLIER VERSIONS</span>
            </div>

            {versions === null ? (
              <p className="docs-key py-2 text-ink">READING...</p>
            ) : versions.length === 0 ? (
              <p className="docs-key py-2 text-ink">NONE YET.</p>
            ) : (
              <ol>
                {versions.map((version) => (
                  <li key={version.id} className="rule-pixel flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-ink">
                    <span className="min-w-0 flex-1">
                      <span className="docs-key block">
                        {dateWords(version.createdAt)}
                        {version.name === null ? null : <span className="text-accent-ink"> · {version.name}</span>}
                      </span>
                      <span className="docs-meta block break-words">
                        BY {version.createdByLabel}
                        {version.snippet.length === 0 ? '' : ` · ${version.snippet}`}
                      </span>
                    </span>
                    <button type="button" {...explain('Shows what the document said in this version.', 'Only a look: the document is not changed.')} className={DOC_KEY} onClick={() => void view(version)}>
                      [ VIEW ]
                    </button>
                    {owner ? (
                      <ConfirmKey
                        label="[ REMOVE ]"
                        question="[ REMOVE IT? ]"
                        onConfirm={() => void remove(version)}
                        what="Asks first, then removes this saved version from the history."
                        askingWhat="Press again to remove this saved version."
                        why="The document itself is not changed. Only its owner sees this key. Leaving the key keeps the version."
                        note={NOTE.undo}
                        className={DOC_KEY}
                      />
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </>
        ) : (
          <>
            <div className={TITLE_BAR}>
              <span>
                {open.version.name ?? 'VERSION'} · {dateWords(open.version.createdAt)}
              </span>
            </div>
            <div className="frame my-2 max-h-96 overflow-y-auto bg-paper p-3">
              <VersionView content={open.content} />
            </div>
            <div className="flex flex-wrap gap-3">
              {editing && editor !== null ? (
                <button type="button" {...explain('Puts this old writing back into the live document.', 'Everyone in it sees it at once. UNDO in the editor takes it back.', NOTE.others)} className={DOC_KEY_MAIN} onClick={restore}>
                  [ RESTORE ]
                </button>
              ) : null}
              <button type="button" {...explain('Goes back to the list of earlier versions.', 'Nothing is changed.')} className={DOC_KEY} onClick={() => setOpen(null)}>
                [ &lt; ALL VERSIONS ]
              </button>
            </div>
          </>
        )}
      </DocsScale>
    </PopoutWindow>
  );
}
