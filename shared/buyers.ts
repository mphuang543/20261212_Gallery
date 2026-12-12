// 潛力買家名單：買家類型、開發進度、與作品類別的對應。
import type { CategoryKey } from "./gallery";

export const BUYER_TYPE_KEYS = [
  "government",
  "developer",
  "corporate",
  "designer",
  "collector",
  "individual",
  "retail",
  "other",
] as const;
export type BuyerTypeKey = (typeof BUYER_TYPE_KEYS)[number];

export const BUYER_TYPES: Record<BuyerTypeKey, { label: string; categories: CategoryKey[] }> = {
  government: { label: "政府／公家機關", categories: ["public_art"] },
  developer: { label: "建設公司／開發商", categories: ["public_art", "watercolor_oil"] },
  corporate: { label: "企業收藏／企業總部", categories: ["public_art", "watercolor_oil", "collectible"] },
  designer: { label: "室內設計／建築師", categories: ["watercolor_oil", "woodcarving"] },
  collector: { label: "藝術收藏家", categories: ["collectible", "watercolor_oil"] },
  individual: { label: "個人買家", categories: ["watercolor_oil", "woodcarving"] },
  retail: { label: "禮品／零售通路", categories: ["woodcarving"] },
  other: { label: "其他", categories: [] },
};

export const BUYER_STATUS_KEYS = ["prospect", "contacted", "negotiating", "won", "lost"] as const;
export type BuyerStatusKey = (typeof BUYER_STATUS_KEYS)[number];

export const BUYER_STATUS: Record<BuyerStatusKey, string> = {
  prospect: "待開發",
  contacted: "已接觸",
  negotiating: "洽談中",
  won: "已成交",
  lost: "暫無機會",
};

export function isBuyerType(v: string): v is BuyerTypeKey {
  return (BUYER_TYPE_KEYS as readonly string[]).includes(v);
}
export function isBuyerStatus(v: string): v is BuyerStatusKey {
  return (BUYER_STATUS_KEYS as readonly string[]).includes(v);
}

/** 依作品類別，建議去哪裡找潛力買家（後台「買家名單」頁的開發指引）。 */
export const PROSPECTING_GUIDE: { category: CategoryKey; who: string; where: string[] }[] = [
  {
    category: "public_art",
    who: "政府文化局、公共工程主辦機關、建設公司、科技園區與企業總部",
    where: [
      "政府電子採購網：搜尋「公共藝術」標案（徵選公告、評選結果）",
      "文化部公共藝術網：各縣市公共藝術設置計畫與審議會議紀錄",
      "公有建築與政府重大公共工程依法須設置公共藝術（不少於造價 1%），從工程發包或啟用前的規劃期開始接觸",
      "大型私人建案常因都市設計審議或容積獎勵設置公共藝術：留意各縣市建照與都審公告",
      "建設公司新推案：預售屋接待中心開幕時就是接觸時機",
    ],
  },
  {
    category: "watercolor_oil",
    who: "建案公設展示廳、飯店與商辦大廳、室內設計公司、個人收藏者",
    where: [
      "室內設計公司與建築師事務所：提供作品型錄與租賃／寄售方案",
      "飯店、醫美診所、企業接待區：大尺寸作品的空間提案",
      "社區與建案交屋前的公設佈置",
    ],
  },
  {
    category: "collectible",
    who: "藝術收藏家、企業主、藝術基金會",
    where: [
      "藝術博覽會（台北國際藝術博覽會、ART TAIPEI、台南藝博等）的參觀者與 VIP 名單",
      "收藏家推薦與私人看展會（小型品鑑會）",
      "扶輪社、獅子會、企業家社團等高資產族群聚會",
    ],
  },
  {
    category: "woodcarving",
    who: "禮品通路、企業採購（年節禮品）、觀光商店、網路商店",
    where: [
      "企業年節禮品採購窗口（中秋、春節前 2–3 個月接洽）",
      "觀光景點與文創商店寄賣",
      "網路平台開店（蝦皮、Pinkoi 等）",
    ],
  },
];
