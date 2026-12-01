import { publicRoles, roleNames, descriptions } from "@/lib/domain";
import { Entry } from "@/components/Market";
import { dictionary } from "@/lib/locale";
export default async function Signup() {
  const t = await dictionary();
  return (
    <div className="wrap section">
      <h1>{t.account}</h1>
      <p className="lead">{t.select}</p>
      <div className="grid2">
        {publicRoles.map((role) => (
          <Entry
            key={role}
            role={role}
            href={"/signup/" + role}
            title={roleNames[role]}
            description={descriptions[role]}
          />
        ))}
      </div>
    </div>
  );
}
