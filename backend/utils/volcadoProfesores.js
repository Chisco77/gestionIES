/**
 * ================================================================
 *  Utils: volcadoProfesores.js
 *  Proyecto: gestionIES
 * ================================================================
 *
 *  Descripción:
 *    Volcado completo de empleados (teachers + staff)
 *    desde LDAP a la tabla empleados.
 *    Solo se ejecuta una vez desde login admin.
 *
 *  Autor: Francisco Damian Mendez Palma
 * ================================================================
 */

/*const ldap = require("ldapjs");
const empleadosController = require("../controllers/db/empleadosController");

const LDAP_URL = process.env.LDAP_URL;
const BASE_DN = "dc=instituto,dc=extremadura,dc=es";

async function volcarProfesoresALaBD(adminPassword) {
  return new Promise((resolve, reject) => {
    console.log(
      "🔄 Iniciando volcado completo de empleados (teachers + staff) desde LDAP..."
    );

    const client = ldap.createClient({ url: LDAP_URL });

    // 1️⃣ Bind como admin
    client.bind(`cn=admin,ou=People,${BASE_DN}`, adminPassword, (err) => {
      if (err) {
        console.error("❌ Error bind admin:", err);
        return reject(err);
      }

      console.log(
        "🔐 Bind admin correcto. Obteniendo grupos teachers y staff..."
      );

      // 2️⃣ Buscar ambos grupos en una sola consulta
      const groupOptions = {
        scope: "sub",
        filter: "(|(cn=teachers)(cn=staff))",
        attributes: ["cn", "memberUid"],
      };

      client.search(`ou=Group,${BASE_DN}`, groupOptions, (err, searchRes) => {
        if (err) return reject(err);

        let listaUsuarios = [];

        searchRes.on("searchEntry", (entry) => {
          const cn =
            entry.attributes.find((a) => a.type === "cn")?.values[0] || "";

          const members =
            entry.attributes.find((a) => a.type === "memberUid")?.values || [];

          // Filtrar UIDs inválidos
          members
            .filter((uid) => typeof uid === "string" && uid.trim() !== "")
            .forEach((uid) => {
              listaUsuarios.push({
                uid,
                personal: cn, // "teachers" o "staff"
              });
            });
        });

        searchRes.on("end", async () => {
          // Eliminar posibles duplicados por seguridad
          const mapaUnicos = new Map();
          listaUsuarios.forEach((u) => mapaUnicos.set(u.uid, u));
          listaUsuarios = Array.from(mapaUnicos.values());

          console.log(
            `📌 Encontrados ${listaUsuarios.length} empleados en LDAP`
          );

          for (const usuario of listaUsuarios) {
            await procesarProfesor(client, usuario.uid, usuario.personal);
          }

          client.unbind();
          console.log("✅ Volcado completo finalizado.");
          resolve();
        });
      });
    });
  });
}

// Procesar un solo empleado y volcar a la BD
/*async function procesarProfesor(client, uid, tipoPersonal) {
  return new Promise((resolve) => {
    if (!uid || uid.trim() === "") {
      console.warn("⚠️ UID inválido, se omite:", uid);
      return resolve();
    }

    console.log(`→ Procesando ${uid} (${tipoPersonal})`);

    const options = {
      scope: "sub",
      filter: `(uid=${uid})`,
      attributes: ["employeeNumber"],
    };

    client.search(`ou=People,${BASE_DN}`, options, async (err, res) => {
      if (err) {
        console.error(`❌ Error buscando usuario ${uid}:`, err);
        return resolve();
      }

      res.on("searchEntry", async (entry) => {
        const employeeNumber =
          entry.attributes.find((a) => a.type === "employeeNumber")
            ?.values[0] || "";

        try {
          await empleadosController.insertEmpleado({
            uid,
            tipo_usuario: 0,
            dni: employeeNumber,
            asuntos_propios: 4,
            tipo_empleado: "funcionario de carrera",
            jornada: 0,
            email: "",
            telefono: "",
            grupo: "",
            cuerpo: "",
            personal: tipoPersonal, // "teachers" o "staff"
          });
        } catch (err) {
          console.error(`❌ Error insertando ${uid}:`, err);
        }
      });

      res.on("end", () => resolve());
    });
  });
}

// Procesar un solo empleado y volcar a la BD
async function procesarProfesor(client, uid, tipoPersonal) {
  return new Promise((resolve) => {
    const cleanUid = uid ? uid.trim() : "";
    if (!cleanUid) {
      console.warn("⚠️ UID inválido, se omite:", uid);
      return resolve();
    }

    const esObjetivo = cleanUid === "jkortegaq01";
    if (esObjetivo) {
      console.log(
        `🔍 [DEBUG ${cleanUid}] Iniciando búsqueda en ou=People,${BASE_DN}...`
      );
    }

    const options = {
      scope: "sub",
      filter: `(uid=${cleanUid})`,
      attributes: ["employeeNumber", "uid", "cn"], // Pedimos alguno más para verificar que encuentra la ficha
    };

    client.search(`ou=People,${BASE_DN}`, options, (err, res) => {
      if (err) {
        console.error(`❌ Error buscando usuario ${cleanUid}:`, err);
        return resolve();
      }

      let entradasEncontradas = 0;
      const promesasDB = [];

      res.on("searchEntry", (entry) => {
        entradasEncontradas++;

        // 1. Log completo de atributos si es el usuario problemático
        if (esObjetivo) {
          console.log(
            `🔍 [DEBUG ${cleanUid}] Entry DN: ${entry.objectName} | Atributos crudos:`,
            JSON.stringify(entry.attributes, null, 2)
          );
        }

        // 2. Búsqueda case-insensitive del atributo employeeNumber
        const empAttr = entry.attributes.find(
          (a) => a.type.toLowerCase() === "employeenumber"
        );
        const employeeNumber = empAttr?.values?.[0]?.trim() || "";

        if (esObjetivo || !employeeNumber) {
          console.log(
            `ℹ️ [LOG ${cleanUid}] Tipo de atributo encontrado: "${empAttr?.type || "NO EXISTE"}" | Valor extraído para DNI: "${employeeNumber}"`
          );
        }

        const payload = {
          uid: cleanUid,
          tipo_usuario: 0,
          dni: employeeNumber,
          asuntos_propios: 4,
          tipo_empleado: "funcionario de carrera",
          jornada: 0,
          email: "",
          telefono: "",
          grupo: "",
          cuerpo: "",
          personal: tipoPersonal,
        };

        // Guardamos la promesa para esperar a que termine antes de resolver procesarProfesor
        const tareaDB = (async () => {
          try {
            if (esObjetivo) {
              console.log(
                `📤 [DEBUG ${cleanUid}] Enviando a insertEmpleado:`,
                payload
              );
            }
            const resultadoDB =
              await empleadosController.insertEmpleado(payload);
            if (esObjetivo) {
              console.log(
                `📥 [DEBUG ${cleanUid}] Respuesta de insertEmpleado:`,
                resultadoDB
              );
            }
          } catch (dbErr) {
            console.error(`❌ Error en BD para ${cleanUid}:`, dbErr);
          }
        })();

        promesasDB.push(tareaDB);
      });

      res.on("error", (searchErr) => {
        console.error(`❌ Error en stream LDAP para ${cleanUid}:`, searchErr);
        resolve();
      });

      res.on("end", async (result) => {
        if (entradasEncontradas === 0) {
          console.warn(
            `⚠️ [AVISO] El usuario ${cleanUid} está en el grupo (${tipoPersonal}), pero NO se encontró en ou=People.`
          );
        }
        // Esperamos a que la inserción/actualización en Postgres termine de verdad
        await Promise.all(promesasDB);
        resolve();
      });
    });
  });
}

module.exports = volcarProfesoresALaBD;
*/

/**
 * ================================================================
 *  Utils: volcadoProfesores.js
 *  Proyecto: gestionIES
 * ================================================================
 *
 *  Descripción:
 *    Volcado completo de empleados (teachers + staff)
 *    desde LDAP a la tabla empleados mediante upsert.
 *    Solo se ejecuta una vez desde login admin.
 *
 *  Autor: Francisco Damian Mendez Palma
 * ================================================================
 */

const ldap = require("ldapjs");
const empleadosController = require("../controllers/db/empleadosController");

const LDAP_URL = process.env.LDAP_URL;
const BASE_DN = "dc=instituto,dc=extremadura,dc=es";

async function volcarProfesoresALaBD(adminPassword) {
  return new Promise((resolve, reject) => {
    console.log(
      "🔄 Iniciando volcado completo de empleados (teachers + staff) desde LDAP..."
    );

    const client = ldap.createClient({ url: LDAP_URL });

    // 1️⃣ Bind como admin
    client.bind(`cn=admin,ou=People,${BASE_DN}`, adminPassword, (err) => {
      if (err) {
        console.error("❌ Error bind admin:", err);
        return reject(err);
      }

      console.log(
        "🔐 Bind admin correcto. Obteniendo grupos teachers y staff..."
      );

      // 2️⃣ Buscar ambos grupos en una sola consulta
      const groupOptions = {
        scope: "sub",
        filter: "(|(cn=teachers)(cn=staff))",
        attributes: ["cn", "memberUid"],
      };

      client.search(`ou=Group,${BASE_DN}`, groupOptions, (err, searchRes) => {
        if (err) {
          client.unbind();
          return reject(err);
        }

        let listaUsuarios = [];

        searchRes.on("searchEntry", (entry) => {
          const cn =
            entry.attributes.find((a) => a.type === "cn")?.values[0] || "";

          const members =
            entry.attributes.find((a) => a.type === "memberUid")?.values || [];

          // Filtrar y limpiar UIDs
          members
            .filter((uid) => typeof uid === "string" && uid.trim() !== "")
            .forEach((uid) => {
              listaUsuarios.push({
                uid: uid.trim(),
                personal: cn, // "teachers" o "staff"
              });
            });
        });

        searchRes.on("error", (searchErr) => {
          console.error("❌ Error obteniendo grupos LDAP:", searchErr);
          client.unbind();
          reject(searchErr);
        });

        searchRes.on("end", async () => {
          // Eliminar posibles duplicados por seguridad
          const mapaUnicos = new Map();
          listaUsuarios.forEach((u) => mapaUnicos.set(u.uid, u));
          listaUsuarios = Array.from(mapaUnicos.values());

          console.log(
            `📌 Encontrados ${listaUsuarios.length} empleados en LDAP`
          );

          for (const usuario of listaUsuarios) {
            await procesarProfesor(client, usuario.uid, usuario.personal);
          }

          client.unbind();
          console.log("✅ Volcado completo finalizado.");
          resolve();
        });
      });
    });
  });
}

// Procesar un solo empleado y hacer upsert en la BD
async function procesarProfesor(client, uid, tipoPersonal) {
  return new Promise((resolve) => {
    const cleanUid = uid ? uid.trim() : "";
    if (!cleanUid) {
      console.warn("⚠️ UID inválido, se omite:", uid);
      return resolve();
    }

    const options = {
      scope: "sub",
      filter: `(uid=${cleanUid})`,
      attributes: ["employeeNumber"],
    };

    client.search(`ou=People,${BASE_DN}`, options, (err, res) => {
      if (err) {
        console.error(`❌ Error buscando usuario ${cleanUid}:`, err);
        return resolve();
      }

      const promesasDB = [];

      res.on("searchEntry", (entry) => {
        const empAttr = entry.attributes.find(
          (a) => a.type.toLowerCase() === "employeenumber"
        );
        const employeeNumber = empAttr?.values?.[0]?.trim() || "";

        const tareaDB = empleadosController
          .upsertEmpleadoLDAP({
            uid: cleanUid,
            tipo_usuario: 0,
            dni: employeeNumber,
            asuntos_propios: 4,
            tipo_empleado: "funcionario de carrera",
            jornada: 0,
            email: "",
            telefono: "",
            grupo: "",
            cuerpo: "",
            personal: tipoPersonal, // "teachers" o "staff"
          })
          .catch((dbErr) => {
            console.error(`❌ Error haciendo upsert de ${cleanUid}:`, dbErr);
          });

        promesasDB.push(tareaDB);
      });

      res.on("error", (searchErr) => {
        console.error(`❌ Error en stream LDAP para ${cleanUid}:`, searchErr);
        resolve();
      });

      res.on("end", async () => {
        await Promise.all(promesasDB);
        resolve();
      });
    });
  });
}

module.exports = volcarProfesoresALaBD;
