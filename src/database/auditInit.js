import { pool } from "./database.js";
import { userContext } from "../context/userContext.js";

const originalQuery = pool.query.bind(pool);
const originalConnect = pool.connect.bind(pool);

const getSql = (text) => (typeof text === "string" ? text : text?.text || "");
const isMutation = (sql) =>
  /^\s*(WITH\b[\s\S]*?)?(INSERT\s+INTO|UPDATE|DELETE\s+FROM)\b/i.test(sql);

const SET_CTX = `SELECT set_config('app.usuario_id', $1, true),
                        set_config('app.ip_origen',  $2, true)`;

// ---- pool.query: INSERT/UPDATE/DELETE se ejecutan en UNA conexión y UNA
// transacción, con el usuario inyectado (set_config local) justo antes. ----
pool.query = async function (text, params) {
  const store = userContext.getStore();
  if (!store?.userId || !isMutation(getSql(text))) {
    return originalQuery(text, params);
  }

  const client = await originalConnect();
  try {
    await client.query("BEGIN");
    await client.query(SET_CTX, [store.userId, store.ip || ""]);
    const result = await client.query(text, params);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
};

// ---- pool.connect: para controladores que manejan sus propias transacciones
// (client.query("BEGIN") ... COMMIT). Inyecta el usuario antes de cada mutación. ----
pool.connect = async function (...args) {
  const client = await originalConnect(...args);
  if (args.length && typeof args[0] === "function") return client;

  const clientQuery = client.query.bind(client);
  client.query = async function (text, params, cb) {
    const store = userContext.getStore();
    if (store?.userId && isMutation(getSql(text))) {
      // is_local = true: solo vale dentro de la transacción abierta por el controlador
      await clientQuery(SET_CTX, [store.userId, store.ip || ""]);
    }
    return clientQuery(text, params, cb);
  };
  return client;
};

console.log("Módulo de auditoría configurado.");