"use client";
import { useRouter } from "next/navigation";
export default function Language({ value }: { value: string }) {
  const r = useRouter();
  return (
    <select
      className="language"
      aria-label="Language"
      value={value}
      onChange={(e) => {
        document.cookie =
          "gaam_lang=" +
          e.target.value +
          ";path=/;SameSite=Lax;max-age=31536000";
        r.refresh();
      }}
    >
      <option value="en">English</option>
      <option value="gu">ગુજરાતી</option>
      <option value="hi">हिन्दी</option>
    </select>
  );
}
