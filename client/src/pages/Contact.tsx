import { SiteLayout } from "@/components/site/Layout";
import { InquiryForm } from "@/components/site/InquiryForm";

export default function Contact() {
  return (
    <SiteLayout>
      <section className="mx-auto max-w-[1400px] px-5 pt-16 sm:px-8 sm:pt-20">
        <p className="eyebrow">聯絡我們</p>
        <h1 className="mt-5 max-w-3xl font-serif text-[2.2rem] leading-[1.3] text-ink sm:text-[3rem]">
          告訴我們你的空間，
          <br />
          我們回覆適合的尺寸。
        </h1>
        <p className="mt-6 max-w-2xl text-[15px] leading-[2] text-ink/70">
          收藏洽詢、問價、訂製討論、預約看作品，或公共藝術與建案合作，都從這張表單開始。
          若你已經看中某件作品，請在作品頁直接送出洽詢，我們會一併看到作品資訊。
        </p>

        <div className="mt-14 grid gap-14 border-t border-hairline pt-12 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
          <div className="space-y-10">
            <div>
              <p className="eyebrow">適合誰來談</p>
              <ul className="mt-4 space-y-3 text-sm leading-[1.9] text-ink/70">
                <li>個人收藏：想為家裡找一件小尺寸原作</li>
                <li>企業與建案：大廳、公設、總部空間的作品配置</li>
                <li>政府與建設公司：公共藝術標案、基地現勘</li>
                <li>收藏家：高單價原件、工作室參訪、典藏保證書</li>
                <li>通路與禮品：木雕批量供應與客製</li>
              </ul>
            </div>
            <div>
              <p className="eyebrow">回覆方式</p>
              <p className="mt-4 text-sm leading-[1.95] text-ink/70">
                洽詢會進入畫廊後台，由專人依你留下的 email 或電話聯繫。
                我們不會自動寄送確認信，也不會把資料用於其他用途。
              </p>
            </div>
            <div>
              <p className="eyebrow">預約看作品</p>
              <p className="mt-4 text-sm leading-[1.95] text-ink/70">
                想看實體作品或工作室，請在洽詢類型選擇「預約看作品」，
                並寫下你方便的時間區間，我們會回覆可安排的時段。
              </p>
            </div>
          </div>

          <div>
            <InquiryForm defaultIntent="collect" />
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
