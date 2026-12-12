import { describe, expect, it, vi } from "vitest";
import { makeCaller } from "./_core/test-caller";

vi.mock("./_core/auth", () => {
  class AuthError extends Error {}
  return {
    authProvider: () => ({ login: vi.fn(), logout: vi.fn(), getSession: vi.fn() }),
    registerLocalUser: vi.fn(),
    AuthError,
    EmailTakenError: class EmailTakenError extends AuthError {},
  };
});
vi.mock("./_core/storage", () => ({
  storageCommit: vi.fn(),
  storageDeleteOwned: vi.fn(),
  storageListByOwner: vi.fn(),
  storagePutUrl: vi.fn(),
  StorageError: class StorageError extends Error {},
}));
vi.mock("./db", () => ({ getArtworkById: vi.fn() }));
vi.mock("./team-db", () => ({}));
vi.mock("./buyers-db", () => ({
  listBuyers: vi.fn(),
  buyerCounts: vi.fn(),
  getBuyer: vi.fn(),
  createBuyer: vi.fn(),
  updateBuyer: vi.fn(),
  deleteBuyer: vi.fn(),
  getInquiry: vi.fn(),
  buyerFromInquiry: vi.fn(),
}));

const bq = await import("./buyers-db");
const q = await import("./db");

const admin = { id: "00000000-0000-4000-8000-000000000001", email: "a@x.tw", name: "A", role: "admin", permissions: [] };
const member = { ...admin, role: "user" };
const inquiryId = "00000000-0000-4000-8000-0000000000aa";
const artworkId = "00000000-0000-4000-8000-0000000000bb";

describe("buyers router", () => {
  it("is admin-only: a regular member cannot read the buyer list", async () => {
    const caller = makeCaller({ user: member } as never);
    await expect(caller.buyers.list({})).rejects.toMatchObject({ code: "FORBIDDEN" });
    const anon = makeCaller();
    await expect(anon.buyers.list({})).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("trims empty optional fields to null and rejects a malformed follow-up date", async () => {
    vi.mocked(bq.createBuyer).mockImplementation(async (v) => ({ id: "x", ...v }) as never);
    const caller = makeCaller({ user: admin } as never);
    const row = await caller.buyers.create({ name: " 台中市政府文化局 ", email: "  ", buyerType: "government", nextFollowUp: "" });
    expect(row).toMatchObject({ name: "台中市政府文化局", email: null, nextFollowUp: null, status: "prospect" });
    await expect(caller.buyers.create({ name: "X", nextFollowUp: "12/01/2026" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("turns an inquiry into a buyer once, carrying over the artwork's category", async () => {
    vi.mocked(bq.buyerFromInquiry).mockResolvedValueOnce(null as never);
    vi.mocked(bq.getInquiry).mockResolvedValueOnce({
      id: inquiryId,
      artworkId,
      name: "林先生",
      email: "lin@example.com",
      phone: null,
      intent: "collect",
      message: "想放在建案大廳",
      status: "new",
      createdAt: new Date("2026-12-10T00:00:00Z"),
    });
    vi.mocked(q.getArtworkById).mockResolvedValueOnce({ id: artworkId, title: "潮間帶 III", category: "public_art" } as never);
    vi.mocked(bq.createBuyer).mockImplementation(async (v) => ({ id: "new", ...v }) as never);

    const caller = makeCaller({ user: admin } as never);
    const first = await caller.buyers.fromInquiry({ inquiryId });
    expect(first.created).toBe(true);
    expect(first.buyer).toMatchObject({ name: "林先生", interestedCategories: ["public_art"], sourceInquiryId: inquiryId });

    vi.mocked(bq.buyerFromInquiry).mockResolvedValueOnce(first.buyer as never);
    const again = await caller.buyers.fromInquiry({ inquiryId });
    expect(again.created).toBe(false);
  });
});
