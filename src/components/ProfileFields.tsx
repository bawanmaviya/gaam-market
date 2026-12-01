import { database, type User } from "@/lib/db";
import { fields, type PublicRole } from "@/lib/domain";
import { dictionary } from "@/lib/locale";
export function Field({
  name,
  label,
  value = "",
  type = "text",
  required = true,
}: {
  name: string;
  label: string;
  value?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        defaultValue={value}
        required={required}
        maxLength={type === "password" ? 128 : 180}
      />
    </label>
  );
}
export default async function ProfileFields({
  role,
  user,
}: {
  role: PublicRole;
  user?: User;
}) {
  const places = await (
    await database()
  ).locations
    .find({ active: true })
    .sort({ name: 1 })
    .toArray();
  const t = await dictionary();
  return (
    <>
      <Field name="name" label={t.name} value={user?.name} />
      <label>
        {t.location}
        <select name="location" required defaultValue={user?.location ?? ""}>
          <option value="">Select location</option>
          {places.map((p) => (
            <option key={p._id.toString()} value={p._id.toString()}>
              {p.name}
              {p.demo ? " · demo" : ""}
            </option>
          ))}
        </select>
      </label>
      {!places.length && (
        <p role="status">
          No active locations. Ask the operator to add a location.
        </p>
      )}
      {Object.entries(fields[role]).map(([key, label]) => (
        <Field key={key} name={key} label={label} value={user?.details[key]} />
      ))}
    </>
  );
}
