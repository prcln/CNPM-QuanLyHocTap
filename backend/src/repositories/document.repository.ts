import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db, isDbConnected } from "../db/index.js";
import { taiLieu, taiLieuPhienBan, thuMuc } from "../db/schema.js";
import { AppError } from "../utils/response.utils.js";

export interface DocumentMeta {
  ten: string;
  moTa: string;
  malh: number | null;
  matm: number | null;
  /** URL khi tài liệu là liên kết; null khi là tệp tải lên. */
  lienKet: string | null;
}

export interface Folder {
  matm: number;
  ten: string;
}

export interface DocumentVersion {
  soPhienBan: number;
  tenFile: string;
  mime: string;
  kichThuoc: number;
  storageKey: string;
  createdAt: Date;
}

export interface DocumentRecord extends DocumentMeta {
  matl: number;
  matk: number;
  createdAt: Date;
  updatedAt: Date;
  /** Mới nhất đứng đầu */
  versions: DocumentVersion[];
}

export type NewVersion = Omit<DocumentVersion, "soPhienBan" | "createdAt">;

interface DocumentStore {
  /** Chỉ trả tài liệu chưa xóa của đúng chủ sở hữu */
  list(matk: number, matl?: number): Promise<DocumentRecord[]>;
  create(matk: number, meta: DocumentMeta, file: NewVersion): Promise<number>;
  createLink(matk: number, meta: DocumentMeta): Promise<number>;
  addVersion(matl: number, soPhienBan: number, file: NewVersion): Promise<void>;
  update(matl: number, meta: Partial<DocumentMeta>): Promise<void>;
  softDelete(matl: number): Promise<void>;
  listFolders(matk: number): Promise<Folder[]>;
  createFolder(matk: number, ten: string): Promise<Folder>;
  renameFolder(matm: number, ten: string): Promise<void>;
  /** Tài liệu trong thư mục được đưa ra ngoài, không bị xóa */
  deleteFolder(matm: number): Promise<void>;
}

const dbStore: DocumentStore = {
  async list(matk, matl) {
    const rows = await db
      .select({ doc: taiLieu, version: taiLieuPhienBan })
      .from(taiLieu)
      .leftJoin(taiLieuPhienBan, eq(taiLieu.matl, taiLieuPhienBan.matl))
      .where(and(eq(taiLieu.matk, matk), isNull(taiLieu.deletedAt), matl ? eq(taiLieu.matl, matl) : undefined))
      .orderBy(desc(taiLieu.updatedAt), desc(taiLieuPhienBan.soPhienBan));

    const docs = new Map<number, DocumentRecord>();
    for (const { doc, version } of rows) {
      const record = docs.get(doc.matl) ?? { ...doc, versions: [] };
      if (version) record.versions.push(version);
      docs.set(doc.matl, record);
    }
    return [...docs.values()];
  },

  async create(matk, meta, file) {
    return db.transaction(async (tx) => {
      const [doc] = await tx.insert(taiLieu).values({ matk, ...meta }).returning();
      await tx.insert(taiLieuPhienBan).values({ matl: doc.matl, soPhienBan: 1, ...file });
      return doc.matl;
    });
  },

  async createLink(matk, meta) {
    const [doc] = await db.insert(taiLieu).values({ matk, ...meta }).returning();
    return doc.matl;
  },

  async addVersion(matl, soPhienBan, file) {
    await db.transaction(async (tx) => {
      // UNIQUE (matl, so_phien_ban) chặn hai lần tải lên cùng lúc ghi đè nhau
      await tx.insert(taiLieuPhienBan).values({ matl, soPhienBan, ...file });
      await tx.update(taiLieu).set({ updatedAt: new Date() }).where(eq(taiLieu.matl, matl));
    });
  },

  async update(matl, meta) {
    await db.update(taiLieu).set({ ...meta, updatedAt: new Date() }).where(eq(taiLieu.matl, matl));
  },

  async softDelete(matl) {
    await db.update(taiLieu).set({ deletedAt: new Date() }).where(eq(taiLieu.matl, matl));
  },

  async listFolders(matk) {
    return db
      .select({ matm: thuMuc.matm, ten: thuMuc.ten })
      .from(thuMuc)
      .where(eq(thuMuc.matk, matk))
      .orderBy(asc(thuMuc.ten));
  },

  async createFolder(matk, ten) {
    const [folder] = await db.insert(thuMuc).values({ matk, ten }).returning({ matm: thuMuc.matm, ten: thuMuc.ten });
    return folder;
  },

  async renameFolder(matm, ten) {
    await db.update(thuMuc).set({ ten }).where(eq(thuMuc.matm, matm));
  },

  async deleteFolder(matm) {
    await db.delete(thuMuc).where(eq(thuMuc.matm, matm));
  },
};

// Chỉ dùng cho test
const memory: (DocumentRecord & { deletedAt?: Date })[] = [];
const find = (matl: number) => memory.find((d) => d.matl === matl)!;
const memoryFolders: (Folder & { matk: number })[] = [];
let lastFolderId = 0;

const memoryStore: DocumentStore = {
  async list(matk, matl) {
    return memory
      .filter((d) => d.matk === matk && !d.deletedAt && (!matl || d.matl === matl))
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .map((d) => ({ ...d, versions: [...d.versions] }));
  },
  async create(matk, meta, file) {
    const now = new Date();
    const matl = memory.length + 1;
    memory.push({ matl, matk, ...meta, lienKet: null, createdAt: now, updatedAt: now, versions: [{ ...file, soPhienBan: 1, createdAt: now }] });
    return matl;
  },
  async createLink(matk, meta) {
    const now = new Date();
    const matl = memory.length + 1;
    memory.push({ matl, matk, ...meta, createdAt: now, updatedAt: now, versions: [] });
    return matl;
  },
  async addVersion(matl, soPhienBan, file) {
    const doc = find(matl);
    doc.versions.unshift({ ...file, soPhienBan, createdAt: new Date() });
    doc.updatedAt = new Date();
  },
  async update(matl, meta) {
    Object.assign(find(matl), meta, { updatedAt: new Date() });
  },
  async softDelete(matl) {
    find(matl).deletedAt = new Date();
  },
  async listFolders(matk) {
    return memoryFolders
      .filter((f) => f.matk === matk)
      .map(({ matm, ten }) => ({ matm, ten }))
      .sort((a, b) => a.ten.localeCompare(b.ten));
  },
  async createFolder(matk, ten) {
    const folder = { matm: ++lastFolderId, ten };
    memoryFolders.push({ ...folder, matk });
    return folder;
  },
  async renameFolder(matm, ten) {
    memoryFolders.find((f) => f.matm === matm)!.ten = ten;
  },
  async deleteFolder(matm) {
    memoryFolders.splice(memoryFolders.findIndex((f) => f.matm === matm), 1);
    for (const doc of memory) if (doc.matm === matm) doc.matm = null;
  },
};

/** Không âm thầm lưu vào RAM khi mất CSDL: người dùng sẽ tưởng đã lưu được tài liệu. */
export async function getDocumentStore(): Promise<DocumentStore> {
  if (process.env.NODE_ENV === "test") return memoryStore;
  if (await isDbConnected()) return dbStore;
  throw new AppError("Cơ sở dữ liệu chưa sẵn sàng, chưa thể làm việc với tài liệu", 503);
}
