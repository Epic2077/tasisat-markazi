import Link from "next/link";
import { saveAttributeAction } from "@/app/(admin)/admin/actions";
import { btnPrimary, btnSecondary, cardClass, inputClass, selectClass, textareaClass } from "./ui";

export default function AttributeForm({
  attribute,
}: {
  attribute: {
    id: string;
    code: string;
    name: string;
    type: string;
    unit: string | null;
    options: { id: string; value: string }[];
  } | null;
}) {
  return (
    <form action={saveAttributeAction} className={`${cardClass} max-w-3xl space-y-4`}>
      {attribute && <input type="hidden" name="id" value={attribute.id} />}
      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">نام ویژگی *</span>
          <input name="name" required defaultValue={attribute?.name ?? ""} className={inputClass} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">کد یکتا *</span>
          <input
            name="code"
            required
            defaultValue={attribute?.code ?? ""}
            dir="ltr"
            placeholder="energy_class"
            className={inputClass}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">نوع</span>
          <select name="type" defaultValue={attribute?.type ?? "select"} className={selectClass}>
            <option value="select">انتخابی</option>
            <option value="text">متنی</option>
            <option value="number">عددی</option>
            <option value="boolean">بله / خیر</option>
          </select>
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">واحد (اختیاری)</span>
          <input name="unit" defaultValue={attribute?.unit ?? ""} placeholder="وات، لیتر، …" className={inputClass} />
        </label>
        <label className="space-y-1.5 md:col-span-2">
          <span className="text-sm font-semibold">گزینه‌ها (برای نوع انتخابی)</span>
          <textarea
            name="options"
            rows={5}
            defaultValue={(attribute?.options ?? []).map((option) => option.value).join("\n")}
            placeholder={"هر گزینه در یک خط\nA++\nA+\nA"}
            className={textareaClass}
          />
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" className={btnPrimary}>
          ذخیره ویژگی
        </button>
        <Link href="/admin/attributes" className={btnSecondary}>
          بازگشت
        </Link>
      </div>
    </form>
  );
}
