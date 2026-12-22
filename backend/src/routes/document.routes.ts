import express, { Router } from "express";
import { documentController } from "../controllers/document.controller.js";
import { authenticateToken } from "../middlewares/auth.middleware.js";
import { MAX_FILE_BYTES } from "../utils/fileValidation.js";

const router = Router();
router.use(authenticateToken);

// File gửi nguyên dạng nhị phân (application/octet-stream), metadata nằm trên query
const fileBody = express.raw({ type: "application/octet-stream", limit: MAX_FILE_BYTES });

router.get("/", documentController.list);
router.post("/", fileBody, documentController.create);
// Liên kết gửi JSON, khai báo trước "/:matl"
router.post("/links", documentController.createLink);
// Khai báo trước "/:matl" để "folders" không bị hiểu là mã tài liệu
router.get("/folders", documentController.listFolders);
router.post("/folders", documentController.createFolder);
router.patch("/folders/:matm", documentController.renameFolder);
router.delete("/folders/:matm", documentController.removeFolder);

router.get("/:matl", documentController.get);
router.patch("/:matl", documentController.update);
router.delete("/:matl", documentController.remove);
router.post("/:matl/versions", fileBody, documentController.addVersion);
router.get("/:matl/download", documentController.download);

export default router;
