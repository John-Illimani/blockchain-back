import jwt from "jsonwebtoken";
import { userStorage } from "../database/database.js";

export const verifyToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; 

  if (!token) {
    return res.status(403).json({ message: "Acceso denegado. No se proporcionó un token." });
  }

  try {
    const secretKey = process.env.JWT_SECRET || "mi_secreto_super_seguro";
    const decoded = jwt.verify(token, secretKey);
    req.user = decoded; // Asigna los datos del usuario a la request

    // Guarda los datos en el contexto asíncrono de Node.js para que database.js los lea
    userStorage.run(decoded, () => {
      next();
    });
  } catch (error) {
    return res.status(401).json({ message: "Token inválido o expirado." });
  }
};