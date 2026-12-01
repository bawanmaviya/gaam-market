import { database, type Place } from "@/lib/db";
import { roleNames, statuses } from "@/lib/domain";
import { ActionForm } from "./ActionForm";
import { Field } from "./ProfileFields";
import type { WithId } from "mongodb";
export async function Verification() {
  const records = await (
    await database()
  ).users
    .find(
      { role: { $in: ["shop", "rider", "provider"] } },
      { projection: { passwordHash: 0, totpSecret: 0 } },
    )
    .sort({ updatedAt: -1 })
    .toArray();
  return (
    <div className="stack">
      {!records.length && (
        <p className="panel">No commercial profiles to review.</p>
      )}
      {records.map((p) => (
        <article className="panel" data-email={p.email} key={p._id.toString()}>
          <span className="pill">{p.status}</span>
          <h2>{p.name}</h2>
          <p>
            {roleNames[p.role]} · {p.email}
          </p>
          <dl>
            {Object.entries(p.details).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <ActionForm command="verification" button="Save decision">
            <input type="hidden" name="id" value={p._id.toString()} />
            <input type="hidden" name="version" value={p.version} />
            <label>
              Decision
              <select name="status" defaultValue={p.status}>
                {statuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <Field name="reason" label="Reason for decision" />
          </ActionForm>
          {p.reviews.length > 0 && (
            <details>
              <summary>Review history</summary>
              <ul>
                {p.reviews.map((r, i) => (
                  <li key={i}>
                    {r.at.toISOString()} · {r.from} → {r.to} · {r.reason}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </article>
      ))}
    </div>
  );
}
function LocationForm({ p }: { p?: WithId<Place> }) {
  return (
    <ActionForm
      command="location"
      button={p ? "Save location" : "Add location"}
    >
      {p && (
        <>
          <input type="hidden" name="id" value={p._id.toString()} />
          <input
            type="hidden"
            name="updatedAt"
            value={p.updatedAt.toISOString()}
          />
        </>
      )}
      {(["state", "district", "taluka", "name", "pin"] as const).map((k) => (
        <Field
          key={k}
          name={k}
          label={k === "pin" ? "PIN code" : k[0].toUpperCase() + k.slice(1)}
          value={p?.[k]}
        />
      ))}
      <label>
        Location type
        <select name="kind" defaultValue={p?.kind}>
          <option>Village</option>
          <option>City</option>
        </select>
      </label>
      <label>
        Availability
        <select name="active" defaultValue={String(p?.active ?? true)}>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </label>
    </ActionForm>
  );
}
export async function Locations() {
  const places = await (
    await database()
  ).locations
    .find()
    .sort({ name: 1 })
    .toArray();
  return (
    <div className="stack">
      <article className="panel">
        <h2>Add a location</h2>
        <LocationForm />
      </article>
      {places.map((p) => (
        <details className="panel" key={p._id.toString()}>
          <summary>
            {p.name} · {p.active ? "Active" : "Inactive"}
            {p.demo ? " · Demonstration data" : ""}
          </summary>
          <LocationForm p={p} />
        </details>
      ))}
    </div>
  );
}
