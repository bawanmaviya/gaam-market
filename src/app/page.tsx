import Link from "next/link";
import Image from "next/image";
import { MapPin, ShoppingBasket, Wrench } from "lucide-react";
import { Entry, RouteStrip } from "@/components/Market";
import { dictionary } from "@/lib/locale";
export default async function Home() {
  const t = await dictionary();
  return (
    <div className="wrap">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <MapPin size={15} />
            {t.tag}
          </span>
          <h1>{t.headline}</h1>
          <p>{t.intro}</p>
          <div className="buttons">
            <Link className="button" href="/shops">
              <ShoppingBasket size={18} />
              {t.shopAction}
            </Link>
            <Link className="button light" href="/services">
              <Wrench size={18} />
              {t.serviceAction}
            </Link>
          </div>
        </div>
        <figure>
          <Image
            src="/art/market-evening.svg"
            width={800}
            height={460}
            alt="Illustration of a commuter cycling past village shops at sunset"
            priority
          />
          <figcaption>
            <RouteStrip />
          </figcaption>
        </figure>
      </section>
      <section className="market-section">
        <h2>{t.entry}</h2>
        <div className="grid2">
          <Entry
            href="/shops"
            role="shop"
            title={t.shopTitle}
            description={t.shopCopy}
          />
          <Entry
            href="/services"
            role="provider"
            title={t.serviceTitle}
            description={t.serviceCopy}
          />
        </div>
      </section>
      <section className="join">
        <div>
          <h2>{t.join}</h2>
          <p>Open a shop, deliver along your route or offer a local service.</p>
        </div>
        <Link className="button light" href="/signup">
          {t.account}
        </Link>
      </section>
    </div>
  );
}
