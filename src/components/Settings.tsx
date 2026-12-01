import { database } from "@/lib/db";
import { settingLabels } from "@/lib/settings";
import { ActionForm } from "./ActionForm";
export default async function Settings() {
  const p = await (
    await database()
  ).db
    .collection("settings")
    .findOne({ key: "pilot" });
  if (!p)
    return <p className="panel">Pilot settings have not been initialized.</p>;
  return (
    <ActionForm className="panel" command="settings" button="Save settings">
      <h2>Pilot defaults</h2>
      <p>
        The commercial promotion is inactive. These values configure development
        policy.
      </p>
      <input type="hidden" name="version" value={p.version ?? 0} />
      {Object.entries(settingLabels).map(([k, label]) => (
        <label key={k}>
          {label}
          <input
            required
            name={k}
            type="number"
            step={k.endsWith("Paise") ? "0.01" : "1"}
            min="0"
            defaultValue={k.endsWith("Paise") ? p[k] / 100 : p[k]}
          />
        </label>
      ))}
    </ActionForm>
  );
}
