import { ListIcon } from "@solar-icons/react/linear/list";
import { ListOrderedIcon } from "@solar-icons/react/linear/list-ordered";
import { TextBoldIcon } from "@solar-icons/react/linear/text-bold";
import { TextCrossIcon } from "@solar-icons/react/linear/text-cross";
import { TextUnderlineIcon } from "@solar-icons/react/linear/text-underline";
import { UndoLeftIcon } from "@solar-icons/react/linear/undo-left";
import { UndoRightIcon } from "@solar-icons/react/linear/undo-right";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { SelectField } from "@/shared/components/SelectField";

type LetterEditorProps = {
  /** Plain text of the letter; the rich text markup stays inside the editor. */
  value: string;
  onChange: (value: string) => void;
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
export function LetterEditor({ value, onChange, isInvalid }: LetterEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    content: value,
    extensions: [StarterKit],
    editorProps: {
      attributes: {
        "aria-label": "متن نامه",
        class:
          "min-h-[320px] rounded-[14px] letter-editor-box p-4 text-xs leading-6 text-(--dash-ink) outline-none [&_ol]:list-decimal [&_ol]:pr-5 [&_ul]:list-disc [&_ul]:pr-5",
        dir: "rtl",
      },
    },
    onUpdate: ({ editor: instance }) => onChange(instance.getText()),
  });

  // Mirrors resets of the dialog (which clears the letter) back into the editor.
  useEffect(() => {
    if (!editor) return;
    if (value !== editor.getText()) editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);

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

  // The style select keeps the value the user picked; moving the cursor does not change it.
  const [blockStyle, setBlockStyle] = useState("p");

  const pickStyle = (next: string) => {
    if (!editor) return;
    setBlockStyle(next);

    if (next === "h2") editor.chain().focus().setHeading({ level: 2 }).run();
    else if (next === "blockquote") editor.chain().focus().toggleBlockquote().run();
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
          value={blockStyle}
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
          <span className="pointer-events-none absolute inset-x-4 top-4 text-xs text-(--dash-muted)">
            متن نامه را وارد کنید...
          </span>
        )}
      </div>
    </div>
  );
}
