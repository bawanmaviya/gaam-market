import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/Market";
import Language from "@/components/Language";
import { messages, locale } from "@/lib/locale";
import { currentUser } from "@/lib/session";
import "./styles.css";
export const metadata: Metadata = {
  title: {
    default: "Gaam Market · Village marketplace",
    template: "%s · Gaam Market",
  },
  description:
    "Scheduled village deliveries and local services for the Gadha–Himatnagar corridor.",
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const lang = await locale(),
    t = messages[lang],
    user = await currentUser();
  return (
    <html lang={lang}>
      <body>
        <a href="#content" className="skip">
          Skip to content
        </a>
        <header>
          <div className="bar">
            <Brand />
            <nav aria-label="Main navigation">
              <Link href="/shops">{t.shops}</Link>
              <Link href="/services">{t.services}</Link>
              <Link href="/how-it-works">{t.how}</Link>
            </nav>
            <div className="tools">
              <Language value={lang} />
              {user ? (
                <Link
                  className="smallbtn"
                  href={"/" + user.role + "/dashboard"}
                >
                  Dashboard
                </Link>
              ) : (
                <Link className="smallbtn" href="/login">
                  {t.login}
                </Link>
              )}
            </div>
          </div>
        </header>
        <main id="content">{children}</main>
        <footer>
          <Brand />
          <span>Gadha &amp; Himatnagar · Gujarat</span>
          <Link href="/how-it-works">{t.how}</Link>
        </footer>
      </body>
    </html>
  );
}
