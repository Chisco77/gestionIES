
const db = require("../../db");
const { buscarPorUid } = require("../ldap/usuariosController");

/**
 * Registra una nueva impresión. Enviada desde el script cliente y programado en el cron (o similar, Jenkins en mi caso)
 */
async function insertRegistroImpresion(req, res) {
  const client = await db.connect();

  try {
    const {
      uid,
      impresora,
      job_id,
      equipo,
      titulo,
      paginas,
      copias,
      formato,
      es_color,
    } = req.body;

    if (!uid || !impresora || !paginas) {
      return res.status(400).json({
        error: "Faltan parámetros obligatorios (uid, impresora, paginas)",
      });
    }

    const numPaginasCopia = parseInt(paginas, 10) || 1;
    const numCopias = parseInt(copias, 10) || 1;
    const totalPaginasCalculado = numPaginasCopia * numCopias;
    const jobIdInt = job_id ? parseInt(job_id, 10) : null;
    const esColorBool = Boolean(es_color);

    const query = `
      INSERT INTO registro_impresiones (
        uid,
        impresora,
        job_id,
        equipo,
        titulo_documento,
        paginas_copia,
        copias,
        total_paginas,
        formato,
        color
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id, fecha;
    `;

    const values = [
      uid,
      impresora,
      jobIdInt,
      equipo || null,
      titulo || "Sin título",
      numPaginasCopia,
      numCopias,
      totalPaginasCalculado,
      formato || "A4",
      esColorBool,
    ];

    const { rows } = await client.query(query, values);

    return res.status(201).json({
      status: "ok",
      message: "Impresión registrada correctamente",
      id: rows[0].id,
      fecha: rows[0].fecha,
    });
  } catch (error) {
    console.error("❌ Error insertando registro de impresión:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  } finally {
    client.release();
  }
}

/**
 * Obtiene el listado de impresiones registradas enriquecido con datos de LDAP
 */
/*async function getRegistrosImpresiones(req, res) {
  const client = await db.connect();

  try {
    const ldapSession = req.session?.ldap;
    if (!ldapSession) return res.status(401).json({ error: "No autenticado" });

    const query = `
      SELECT 
        id,
        uid,
        impresora,
        job_id,
        equipo,
        titulo_documento,
        paginas_copia,
        copias,
        total_paginas,
        formato,
        color,
        (fecha + INTERVAL '2 hours') AS fecha
      FROM registro_impresiones
      ORDER BY fecha DESC
      LIMIT 5000;
    `;

    const { rows } = await client.query(query);

    // Caché temporal para evitar consultas repetidas a LDAP para el mismo UID en la misma petición
    const ldapCache = new Map();

    const registrosEnriquecidos = await Promise.all(
      rows.map(async (row) => {
        let nombre = "";
        let apellidos = "";

        if (row.uid) {
          if (ldapCache.has(row.uid)) {
            const cached = ldapCache.get(row.uid);
            nombre = cached.nombre;
            apellidos = cached.apellidos;
          } else {
            const datosLdap = await new Promise((resolve) => {
              buscarPorUid(ldapSession, row.uid, (err, datos) => {
                if (!err && datos) resolve(datos);
                else resolve(null);
              });
            });

            nombre = datosLdap?.givenName || "";
            apellidos = datosLdap?.sn || "";

            ldapCache.set(row.uid, { nombre, apellidos });
          }
        }

        return {
          ...row,
          nombre,
          apellidos,
        };
      })
    );

    return res.json(registrosEnriquecidos);
  } catch (error) {
    console.error("❌ Error consultando impresiones:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  } finally {
    client.release();
  }
}*/

async function getRegistrosImpresiones(req, res) {
  const client = await db.connect();

  try {
    const ldapSession = req.session?.ldap;
    if (!ldapSession) return res.status(401).json({ error: "No autenticado" });

    const { desde, hasta } = req.query;

    // Si no llegan 'desde' y 'hasta', calculamos el primer y último día del mes en curso
    const ahora = new Date();
    const primerDiaMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
    const ultimoDiaMes = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0);

    const formatYMD = (d) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    };

    const fechaDesdeStr = desde || formatYMD(primerDiaMes);
    const fechaHastaStr = hasta || formatYMD(ultimoDiaMes);

    // Filtramos usando el mismo criterio de fecha ajustada que devuelves
    const conditions = [];
    const params = [];

    if (fechaDesdeStr) {
      params.push(`${fechaDesdeStr} 00:00:00`);
      conditions.push(`(fecha + INTERVAL '2 hours') >= $${params.length}::timestamp`);
    }

    if (fechaHastaStr) {
      params.push(`${fechaHastaStr} 23:59:59.999`);
      conditions.push(`(fecha + INTERVAL '2 hours') <= $${params.length}::timestamp`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const query = `
      SELECT 
        id,
        uid,
        impresora,
        job_id,
        equipo,
        titulo_documento,
        paginas_copia,
        copias,
        total_paginas,
        formato,
        color,
        (fecha + INTERVAL '2 hours') AS fecha
      FROM registro_impresiones
      ${whereClause}
      ORDER BY fecha DESC;
    `;

    const { rows } = await client.query(query, params);

    // Caché temporal para evitar consultas repetidas a LDAP para el mismo UID en la misma petición
    const ldapCache = new Map();

    const registrosEnriquecidos = await Promise.all(
      rows.map(async (row) => {
        let nombre = "";
        let apellidos = "";

        if (row.uid) {
          if (ldapCache.has(row.uid)) {
            const cached = ldapCache.get(row.uid);
            nombre = cached.nombre;
            apellidos = cached.apellidos;
          } else {
            const datosLdap = await new Promise((resolve) => {
              buscarPorUid(ldapSession, row.uid, (err, datos) => {
                if (!err && datos) resolve(datos);
                else resolve(null);
              });
            });

            nombre = datosLdap?.givenName || "";
            apellidos = datosLdap?.sn || "";

            ldapCache.set(row.uid, { nombre, apellidos });
          }
        }

        return {
          ...row,
          nombre,
          apellidos,
        };
      })
    );

    return res.json(registrosEnriquecidos);
  } catch (error) {
    console.error("❌ Error consultando impresiones:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  } finally {
    client.release();
  }
}

/**
 * Obtiene el informe acumulado de impresiones por profesor durante el curso actual
 * (inyectado por el middleware setCursoContext en req.curso).
 */
async function getInformeImpresionesDocentes(req, res) {
  const client = await db.connect();

  try {
    const ldapSession = req.session?.ldap;
    if (!ldapSession) return res.status(401).json({ error: "No autenticado" });

    const inicioCurso = req.curso?.inicioCurso;
    const finCurso = req.curso?.finCurso;

    const conditions = ["uid IS NOT NULL", "uid <> ''"];
    const params = [];

    if (inicioCurso) {
      params.push(`${inicioCurso} 00:00:00`);
      conditions.push(
        `(fecha + INTERVAL '2 hours') >= $${params.length}::timestamp`
      );
    }

    if (finCurso) {
      params.push(`${finCurso} 23:59:59.999`);
      conditions.push(
        `(fecha + INTERVAL '2 hours') <= $${params.length}::timestamp`
      );
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    const query = `
      SELECT
        uid,
        COALESCE(SUM(CASE WHEN color IS NOT TRUE THEN total_paginas ELSE 0 END), 0)::bigint AS paginas_bn,
        COALESCE(SUM(CASE WHEN color IS TRUE THEN total_paginas ELSE 0 END), 0)::bigint AS paginas_color,
        COALESCE(SUM(total_paginas), 0)::bigint AS total_paginas,
        COUNT(*)::int AS total_trabajos
      FROM registro_impresiones
      ${whereClause}
      GROUP BY uid
      ORDER BY total_paginas DESC;
    `;

    const { rows } = await client.query(query, params);

    const ldapCache = new Map();

    const informeDocentes = await Promise.all(
      rows.map(async (row) => {
        let nombre = "";
        let apellidos = "";

        if (ldapCache.has(row.uid)) {
          const cached = ldapCache.get(row.uid);
          nombre = cached.nombre;
          apellidos = cached.apellidos;
        } else {
          const datosLdap = await new Promise((resolve) => {
            buscarPorUid(ldapSession, row.uid, (err, datos) => {
              if (!err && datos) resolve(datos);
              else resolve(null);
            });
          });

          nombre = datosLdap?.givenName || "";
          apellidos = datosLdap?.sn || "";

          ldapCache.set(row.uid, { nombre, apellidos });
        }

        return {
          uid: row.uid,
          nombre,
          apellidos,
          paginas_bn: Number(row.paginas_bn) || 0,
          paginas_color: Number(row.paginas_color) || 0,
          total_paginas: Number(row.total_paginas) || 0,
          total_trabajos: Number(row.total_trabajos) || 0,
        };
      })
    );

    return res.json({
      curso: req.curso || null,
      docentes: informeDocentes,
    });
  } catch (error) {
    console.error("❌ Error generando informe de impresiones por docente:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  } finally {
    client.release();
  }
}

module.exports = {
  insertRegistroImpresion,
  getRegistrosImpresiones,
  getInformeImpresionesDocentes,
};
