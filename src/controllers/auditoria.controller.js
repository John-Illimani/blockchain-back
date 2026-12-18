import { pool } from "../database/database.js";

export const getAuditoriaLogs = async (req, res) => {
  try {
    const { tabla, operacion, search, usuario_id, desde, hasta } = req.query;

    const values = [];
    const add = (v) => {
      values.push(v);
      return `$${values.length}`;
    };

    let query = `
      SELECT
        log_id,
        fecha_hora,
        fecha,
        hora,
        nombre_tabla,
        operacion,
        usuario_id,
        usuario_nombre,
        usuario_apellido,
        usuario_completo,
        descripcion,
        datos_anteriores,
        datos_nuevos,
        ip_origen
      FROM vw_reporte_auditoria
      WHERE 1=1
    `;

    if (tabla?.trim()) query += ` AND nombre_tabla = ${add(tabla.trim())}`;
    if (operacion?.trim()) query += ` AND operacion = ${add(operacion.trim())}`;
    if (usuario_id?.trim()) query += ` AND usuario_id = ${add(usuario_id.trim())}`;
    if (desde?.trim()) query += ` AND fecha_hora >= ${add(desde.trim())}::date`;
    if (hasta?.trim()) query += ` AND fecha_hora < (${add(hasta.trim())}::date + 1)`;

    if (search?.trim()) {
      const p = add(`%${search.trim()}%`);
      query += ` AND (
        nombre_tabla ILIKE ${p} OR
        ip_origen ILIKE ${p} OR
        usuario_completo ILIKE ${p}
      )`;
    }

    query += ` ORDER BY fecha_hora DESC LIMIT 500;`;

    const result = await pool.query(query, values);
    return res.status(200).json(result.rows);
  } catch (error) {
    console.error("Error al consultar auditoría:", error);
    return res.status(500).json({
      message: "Error al obtener logs de auditoría.",
      error: error.message,
    });
  }
};