import { Router } from "express";
import { getAuditoriaLogs } from "../controllers/auditoria.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";

const router = Router();

// Endpoint de Auditoría protegido por Token (solo accesible para administradores)
router.get("/auditoria", verifyToken, getAuditoriaLogs);

export default router;