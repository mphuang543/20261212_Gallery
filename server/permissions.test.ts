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
vi.mock("./db", () => ({
  listAdminArtworks: vi.fn(async () => []),
  createArtwork: vi.fn(async (v: object) => ({ id: "new", ...v })),
  ensureUniqueSlug: vi.fn(async (s: string) => s),
  getArtworkById: vi.fn(),
  updateArtwork: vi.fn(async (_id: string, v: object) => ({ id: "a", ...v })),
  deleteArtwork: vi.fn(async () => true),
}));
vi.mock("./buyers-db", () => ({ listBuyers: vi.fn(async () => []), deleteBuyer: vi.fn(async () => true) }));
vi.mock("./team-db", () => ({
  getAccount: vi.fn(),
  setRoleAndPermissions: vi.fn(),
  listAccounts: vi.fn(async () => []),
}));

const q = await import("./db");
const team = await import("./team-db");

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const admin = { id: id(1), email: "boss@x.tw", name: "Boss", role: "admin", permissions: [] };
const assistant = (permissions: string[]) => ({ id: id(2), email: "help@x.tw", name: "Help", role: "assistant", permissions });
const as = (user: object) => makeCaller({ user } as never);

describe("行政助理權限", () => {
  it("assistant with artworks.edit can save a draft but cannot publish", async () => {
    const caller = as(assistant(["artworks.edit"]));
    await expect(caller.admin.artworks.createDraft({ title: "草稿作品" })).resolves.toMatchObject({ title: "草稿作品" });
    await expect(
      caller.admin.artworks.createDraft({
        title: "想發布",
        publishStatus: "published",
        category: "woodcarving",
        medium: "樟木",
        dimensions: "10 cm",
        summary: "x",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("assistant cannot unpublish an artwork by saving it as a draft without publish permission", async () => {
    vi.mocked(q.getArtworkById).mockResolvedValue({ id: id(9), title: "已發布", publishStatus: "published", category: "woodcarving", medium: "樟木", dimensions: "10 cm", summary: "x" } as never);
    const caller = as(assistant(["artworks.edit"]));
    await expect(
      caller.admin.artworks.updateDraft({ id: id(9), patch: { publishStatus: "draft" } }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    // 不改上架狀態的編輯可以
    await expect(caller.admin.artworks.updateDraft({ id: id(9), patch: { subtitle: "新副標" } })).resolves.toBeTruthy();
  });

  it("assistant without a permission is refused; admin always passes", async () => {
    await expect(as(assistant(["artworks.edit"])).buyers.list({})).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(as(assistant(["buyers"])).buyers.remove({ id: id(5) })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(as(assistant(["artworks.edit"])).admin.artworks.remove({ id: id(5) })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(as(admin).buyers.list({})).resolves.toEqual([]);
  });

  it("only the admin manages the team, and the admin account itself can never be changed", async () => {
    const all = assistant(["artworks.edit", "artworks.publish", "artworks.delete", "inquiries", "buyers", "buyers.delete"]);
    await expect(as(all).team.list()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(as(all).team.update({ id: id(1), role: "user", permissions: [] })).rejects.toMatchObject({ code: "FORBIDDEN" });

    vi.mocked(team.getAccount).mockResolvedValueOnce({ ...admin, createdAt: new Date() } as never);
    await expect(as(admin).team.update({ id: id(1), role: "user", permissions: [] })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});
