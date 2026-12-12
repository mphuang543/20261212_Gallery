import { Link } from "wouter";
import { SiteLayout } from "@/components/site/Layout";
import { CATEGORIES } from "@shared/gallery";

export default function About() {
  return (
    <SiteLayout>
      <section className="mx-auto max-w-[1400px] px-5 pt-16 sm:px-8 sm:pt-20">
        <p className="eyebrow">關於畫廊</p>
        <h1 className="mt-5 max-w-3xl font-serif text-[2.2rem] leading-[1.3] text-ink sm:text-[3rem]">
          我們只代理一位藝術家，
          <br />
          所以每一件都說得清楚。
        </h1>
        <div className="mt-12 grid gap-12 border-t border-hairline pt-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <div>
            <p className="eyebrow">我們在做什麼</p>
          </div>
          <div className="space-y-6 text-[15px] leading-[2.05] text-ink/75">
            <p>
              礫石畫廊代理一位藝術家的全部創作。不簽很多人、不追展覽數量，
              而是把同一個人的四條作品線——公共藝術、水彩與油畫、藝術收藏品、木雕——
              各自送到它該去的地方。
            </p>
            <p>
              公共藝術是政府標案與大樓建案，從石材、耐候鋼到整片地景配置，
              依基地條件重新丈量，含結構技師簽證、吊裝與後續維護計畫。
              水彩與油畫分兩個尺度：小尺寸給個人收藏，大尺寸給大樓空間展示廳。
              藝術收藏品是為收藏家而作的小尺寸原件，高單價、藝術性最高，附藝術家親簽典藏保證書。
            </p>
            <p>
              木雕是畫廊的現金流支柱。以工作室的餘料與量產工序製成，單價平實、可批量供應，
              讓上面三條線不必妥協——不必為了周轉而把一件該慢慢做的作品趕出來。
            </p>
            <blockquote className="border-l-2 border-ochre pl-6 font-serif text-lg leading-[1.9] text-ink/80">
              一件作品賣給誰，和它做得多大，是同一件事的兩面。
            </blockquote>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-[1400px] px-5 sm:px-8">
        <div className="border-t border-hairline pt-12">
          <p className="eyebrow">四條作品線</p>
          <div className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((c) => (
              <div key={c.key}>
                <p className="font-serif text-3xl text-ochre/40">{c.no}</p>
                <h2 className="mt-3 font-serif text-lg text-ink">{c.name}</h2>
                <p className="mt-3 text-sm leading-[1.9] text-ink/65">{c.blurb}</p>
                <dl className="mt-5 space-y-2 text-xs text-muted-foreground">
                  <div>
                    <dt className="inline tracking-[0.1em]">尺度　</dt>
                    <dd className="inline">{c.scale}</dd>
                  </div>
                  <div>
                    <dt className="inline tracking-[0.1em]">對象　</dt>
                    <dd className="inline">{c.audience}</dd>
                  </div>
                </dl>
                <Link
                  to={`/works?category=${c.key}`}
                  className="mt-5 inline-block text-xs tracking-[0.14em] text-ochre hover:underline"
                >
                  看這個分區 →
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-[1400px] px-5 sm:px-8">
        <div className="grid gap-12 border-t border-hairline pt-12 md:grid-cols-3">
          {[
            {
              t: "看作品",
              b: "每件作品都有完整解說、尺寸、媒材、適合的展示空間與價格區間。部分作品附配樂，建議開聲音。",
            },
            {
              t: "談需求",
              b: "告訴我們牆面尺寸、光線、動線與預算區間。我們會回覆尺寸建議與可預約看作品的時間。",
            },
            {
              t: "談合作",
              b: "公共藝術標案、建案公設、企業典藏與禮品通路，都可以從一筆洽詢開始。",
            },
          ].map((item) => (
            <div key={item.t}>
              <h3 className="font-serif text-lg text-ink">{item.t}</h3>
              <p className="mt-3 text-sm leading-[1.95] text-ink/65">{item.b}</p>
            </div>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
