import { ListIcon } from "@solar-icons/react/linear/list";
import { ListOrderedIcon } from "@solar-icons/react/linear/list-ordered";
import { TextBoldIcon } from "@solar-icons/react/linear/text-bold";
import { TextCrossIcon } from "@solar-icons/react/linear/text-cross";
import { TextUnderlineIcon } from "@solar-icons/react/linear/text-underline";
import { UndoLeftIcon } from "@solar-icons/react/linear/undo-left";
import { UndoRightIcon } from "@solar-icons/react/linear/undo-right";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef } from "react";
import type { Editor } from "@tiptap/react";
import { cn } from "@/lib/cn";
import { SelectField } from "@/shared/components/SelectField";
import { decodeHtmlEntities, looksLikeHtml } from "../utils/letterHtml";

type LetterEditorProps = {
  /** Plain text of the letter. */
  value: string;
  /** Rich text markup of the letter (HTML), kept by the parent so the formatting survives a remount. */
  html?: string;
  /** Called on every change with the plain text and the HTML of the letter. */
  onChange: (value: string, html?: string) => void;
  /** Cursor position to restore when the editor mounts again. */
  initialSelection?: number;
  /** Reports the cursor position, so the parent can restore it. */
  onSelectionChange?: (position: number) => void;
  isInvalid?: boolean;
};

const styleOptions = [
  { value: "p", label: "متن معمولی" },
  { value: "h2", label: "سرتیتر" },
  { value: "blockquote", label: "نقل قول" },
];

/**
 * «متن نامه»: the letter body, edited with TipTap (the only place the project uses a rich text
 * package) and wrapped in the design's own formatting bar.
 */
export function LetterEditor({ value, html, onChange, initialSelection, onSelectionChange, isInvalid }: LetterEditorProps) {
  // The live editor, for the paste handler that runs outside the editor's own chain.
  const editorRef = useRef<Editor | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    // Restore the saved markup when the editor mounts again (e.g. after the send dialog closes).
    // A body that arrives as markup (HTML or escaped HTML) is loaded as markup, not as text.
    content: html || (looksLikeHtml(value) ? decodeHtmlEntities(value) : value),
    extensions: [StarterKit],
    editorProps: {
      attributes: {
        "aria-label": "متن نامه",
        class:
          "min-h-[320px] rounded-[14px] letter-editor-box p-4 text-base leading-6 text-(--dash-ink) outline-none [&_ol]:list-decimal [&_ol]:pr-5 [&_ul]:list-disc [&_ul]:pr-5 [&_p]:my-1 [&_p]:text-base [&_h2]:my-2 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:leading-7 [&_blockquote]:my-2 [&_blockquote]:border-r-4 [&_blockquote]:border-[#D0D5DD] [&_blockquote]:pr-3 [&_blockquote]:text-[#52525B]",
        dir: "rtl",
      },
      // A paste of plain text that contains markup (e.g. copied HTML source) is inserted as
      // formatted content; otherwise the tags would show in the letter as literal text.
      handlePaste: (_view, event) => {
        const data = event.clipboardData;
        if (!data) return false;
        const text = data.getData("text/plain");
        if (!text || data.getData("text/html") || !looksLikeHtml(text)) return false;

        event.preventDefault();
        editorRef.current?.commands.insertContent(decodeHtmlEntities(text));
        return true;
      },
    },
    onUpdate: ({ editor: instance }) => onChange(instance.getText(), instance.getHTML()),
    onSelectionUpdate: ({ editor: instance }) => onSelectionChange?.(instance.state.selection.from),
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  // Puts the cursor back where it was before the editor was unmounted (e.g. by the send dialog).
  useEffect(() => {
    if (!editor || initialSelection === undefined) return;
    const position = Math.min(initialSelection, editor.state.doc.content.size);
    editor.commands.setTextSelection(position);
    // Only on mount: the saved position is applied once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  // Mirrors resets and loads of the dialog back into the editor, keeping the formatting.
  useEffect(() => {
    if (!editor) return;
    const target = html || (looksLikeHtml(value) ? decodeHtmlEntities(value) : value);
    if (target !== editor.getHTML()) editor.commands.setContent(target, { emitUpdate: false });
  }, [editor, html, value]);

  const state = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      if (!instance) return null;

      return {
        bold: instance.isActive("bold"),
        underline: instance.isActive("underline"),
        strike: instance.isActive("strike"),
        ordered: instance.isActive("orderedList"),
        bullets: instance.isActive("bulletList"),
        // The block style at the cursor, so the select always shows what the editor is really using.
        style: instance.isActive("heading", { level: 2 })
          ? "h2"
          : instance.isActive("blockquote")
            ? "blockquote"
            : "p",
      };
    },
  });

  const tools = editor
    ? [
        {
          id: "bold",
          label: "درشت",
          Icon: TextBoldIcon,
          isPressed: state?.bold ?? false,
          run: () => editor.chain().focus().toggleBold().run(),
        },
        {
          id: "underline",
          label: "زیرخط",
          Icon: TextUnderlineIcon,
          isPressed: state?.underline ?? false,
          run: () => editor.chain().focus().toggleUnderline().run(),
        },
        {
          id: "strike",
          label: "خط‌خورده",
          Icon: TextCrossIcon,
          isPressed: state?.strike ?? false,
          run: () => editor.chain().focus().toggleStrike().run(),
        },
        {
          id: "bullets",
          label: "فهرست نقطه‌ای",
          Icon: ListIcon,
          isPressed: state?.bullets ?? false,
          run: () => editor.chain().focus().toggleBulletList().run(),
        },
        {
          id: "ordered",
          label: "فهرست شماره‌دار",
          Icon: ListOrderedIcon,
          isPressed: state?.ordered ?? false,
          run: () => editor.chain().focus().toggleOrderedList().run(),
        },
        {
          id: "redo",
          label: "انجام دوباره",
          Icon: UndoRightIcon,
          isPressed: false,
          run: () => editor.chain().focus().redo().run(),
        },
        {
          id: "undo",
          label: "بازگشت",
          Icon: UndoLeftIcon,
          isPressed: false,
          run: () => editor.chain().focus().undo().run(),
        },
      ]
    : [];

  // Applies the chosen block style to the current line. A quote is unwrapped first, then the
  // paragraph or heading is set, so switching between the three styles works in any order.
  const pickStyle = (next: string) => {
    if (!editor) return;
    const inQuote = editor.isActive("blockquote");

    if (next === "blockquote") {
      if (inQuote) return;
      editor.chain().focus().setParagraph().toggleBlockquote().run();
      return;
    }

    if (inQuote) editor.chain().focus().toggleBlockquote().run();
    if (next === "h2") editor.chain().focus().setHeading({ level: 2 }).run();
    else editor.chain().focus().setParagraph().run();
  };

  return (
    <div className="flex flex-col gap-2 pt-2">
      <div className="flex flex-wrap items-center gap-3">
        {/* The block style of the current line: paragraph, heading or quote. */}
        <SelectField
          className="h-8 !w-[200px] max-w-full rounded-full !bg-[#fff] text-xs"
          label="استایل"
          options={styleOptions}
          triggerClassName="!h-8 rounded-full !bg-[#F8F8F8] px-4"
          popoverClassName="!bg-[#F8F8F8]"
          value={state?.style ?? "p"}
          onChange={pickStyle}
        />

        <div className="flex flex-wrap items-center gap-1 text-[#1C274C]">
          {tools.map(({ id, label, Icon, isPressed, run }) => (
            <button
              key={id}
              aria-label={label}
              aria-pressed={isPressed}
              className={cn(
                "flex size-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-(--dash-track)",
                isPressed && "bg-(--dash-track) text-[#1C274C]",
              )}
              type="button"
              onClick={run}
            >
              <Icon className="size-5" />
            </button>
          ))}
        </div>
      </div>

      <div className={cn("relative rounded-[14px]", isInvalid && "outline outline-1 outline-(--dash-danger)")}>
        <EditorContent editor={editor} />
        {editor?.isEmpty && (
          <span className="pointer-events-none absolute inset-x-4 top-4 text-base text-(--dash-muted)">
            متن نامه را وارد کنید...
          </span>
        )}
      </div>
    </div>
  );
}
