import { userContext } from "../context/userContext.js";

// IMPORTANTE: debe ejecutarse DESPUÉS del middleware que valida el JWT
// (el que llena req.user). Ej: router.put("/x", verifyToken, userContextMiddleware, ctrl)
export const userContextMiddleware = (req, res, next) => {
  const userId =
    req.user?.id || req.user?.usuario_id || req.usuario?.id || req.userId;

  const ip = String(
    (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
      req.ip ||
      req.socket?.remoteAddress ||
      ""
  ).replace("::ffff:", "");

  if (!userId) return next();

  userContext.run({ userId: String(userId), ip }, () => next());
};