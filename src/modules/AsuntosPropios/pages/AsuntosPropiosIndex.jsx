/**
 * AsuntosPropiosIndex.jsx
 *
 * ------------------------------------------------------------
 * Autor: Francisco Damian Mendez Palma
 * Email: adminies.franciscodeorellana@educarex.es
 * GitHub: https://github.com/Chisco77
 * Repositorio: https://github.com/Chisco77/gestionIES.git
 * IES Francisco de Orellana - Trujillo
 * ------------------------------------------------------------
 *
 * Componente principal para la gestión de asuntos propios de un usuario.
 *
 * Características:
 * - Visualiza un calendario mensual con días bloqueados, autorizaciones
 *   y asuntos propios del usuario.
 * - Permite insertar o editar asuntos propios directamente desde el calendario.
 * - Muestra un panel de reservas con estancias, periodos y actividades extraescolares.
 * - Gestiona concurrencia máxima y rangos bloqueados según reglas del sistema.
 * - Integración con múltiples hooks: reservas, permisos, extraescolares, estancias,
 *   periodos y restricciones.
 *
 * Flujo principal:
 * 1. Obtiene datos de usuario y fecha actual.
 * 2. Carga asuntos propios, reservas y autorizaciones.
 * 3. Calcula semanas y días del mes para renderizar el calendario.
 * 4. Permite abrir diálogos de inserción o edición según la selección del día.
 * 5. Refresca el panel y el calendario tras insertar o modificar un asunto propio.
 *
 */

import { useState, useEffect } from "react";

import { useAuth } from "@/context/AuthContext";
import { PanelReservas } from "@/modules/Comunes/PanelReservas";
import { DialogoInsertarAsunto } from "../components/DialogoInsertarAsunto";
import { DialogoEditarAsunto } from "../components/DialogoEditarAsunto";

import { usePeriodosHorarios } from "@/hooks/usePeriodosHorarios";

import { useReservasUid } from "@/hooks/Reservas/useReservasUid";
import { usePermisosUid } from "@/hooks/Permisos/usePermisosUid";
import { useExtraescolaresUid } from "@/hooks/Extraescolares/useExtraescolaresUid";
import { useEstancias } from "@/hooks/Estancias/useEstancias";
import { usePermisosMes } from "@/hooks/Permisos/usePermisosMes";
import { useRestriccionesAsuntos } from "@/hooks/useRestricciones";
import { useAsuntosPermitidosUid } from "@/hooks/useAsuntosPermitidosUid";

import { CalendarioAsuntos } from "../components/CalendarioAsuntos";

const formatDateKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export function AsuntosPropiosIndex() {
  const { user } = useAuth();
  const esDirectiva = user?.perfil === "directiva";
  const uid = user?.username;
  const todayStr = formatDateKey(new Date());

  const [fechaHora, setFechaHora] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(fechaHora.getMonth());
  const [currentYear, setCurrentYear] = useState(fechaHora.getFullYear());
  const [selectedDate, setSelectedDate] = useState(formatDateKey(new Date()));

  const [abrirDialogo, setAbrirDialogo] = useState(false);
  const [abrirDialogoEdicion, setAbrirDialogoEdicion] = useState(false);
  const [asuntoSeleccionado, setAsuntoSeleccionado] = useState(null);

  const [reloadPanel, setReloadPanel] = useState(0);

  // ===== Hooks de PanelReservas =====
  const { data: reservasEstancias } = useReservasUid(uid);
  const { data: asuntosPropios } = usePermisosUid(uid);
  const { data: extraescolares } = useExtraescolaresUid(uid);
  const { data: estancias } = useEstancias();
  const { data: periodos } = usePeriodosHorarios();
  const { data: permisosEspeciales = [] } = useAsuntosPermitidosUid(uid);

  // filtrar solo asuntos propios
  const asuntosPropiosFiltrados = (asuntosPropios || []).filter(
    (a) => Number(a.tipo) === 13
  );

  // ===================== Restricciones desde el hook =====================
  const { data: restricciones = [] } = useRestriccionesAsuntos();

  // Obtener máximo de peticiones diarias de las restricciones
  const maxPeticionesDia =
    restricciones.find((r) => r.descripcion === "max_solicitudes_dia")
      ?.valor_num ?? 2; // valor por defecto: 2

  // Obtener rangos bloqueados desde "rangos_bloqueados"
  let rangosBloqueados =
    restricciones.find((r) => r.descripcion === "rangos_bloqueados")
      ?.rangos_bloqueados_json?.rango_bloqueado ?? [];

  // Normalizamos a array
  if (!Array.isArray(rangosBloqueados)) {
    try {
      rangosBloqueados =
        JSON.parse(rangosBloqueados || "[]")?.rango_bloqueado ?? [];
    } catch {
      rangosBloqueados = [];
    }
  }

  // === Hook para asuntos del mes ===

  const { data: asuntosPropiosMes = [], refetch: refetchAsuntosMes } =
    usePermisosMes({
      //
      year: currentYear,
      month: currentMonth,
    });

  // --- Función para recargar PanelReservas ---
  const recargarPanel = () => setReloadPanel((r) => r + 1);

  // --- Cálculo calendario ---
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDay = new Date(currentYear, currentMonth, 1).getDay();
  const startDay = (firstDay + 6) % 7; // lunes=0
  const weeks = [];
  let day = 1 - startDay;
  while (day <= daysInMonth) {
    const week = [];
    for (let i = 0; i < 7; i++) {
      week.push(day > 0 && day <= daysInMonth ? day : null);
      day++;
    }
    weeks.push(week);
  }

  // cambio 9 diciembre --- Derivados (solo asuntos propios: tipo 13) ---
  /*const asuntosPorDia = {};

  const asuntosPropiosUsuario = {};
  console.log("AsuntosPropiosMes-AsuntosPropiosIndex: ", asuntosPropiosMes);

  (asuntosPropiosMes || [])
    .filter(
      (a) => Number(a.tipo) === 13 && Number(a.estado) !== 2 // EXCLUIR RECHAZADOS, no ocupan slot en maximo de peticiones por dia
    )
    .forEach((a) => {
      const fecha = formatDateKey(new Date(a.fecha));
      asuntosPorDia[fecha] = (asuntosPorDia[fecha] || 0) + 1;
      if (a.uid === uid) asuntosPropiosUsuario[fecha] = a;
    });
*/
  // Permisos especiales (autorizaciones)
  const autorizacionesUsuario = {};
  permisosEspeciales.forEach((p) => {
    // Convertimos la fecha a local sin desfase de zona horaria
    const fechaObj = new Date(p.fecha);
    const yyyy = fechaObj.getFullYear();
    const mm = String(fechaObj.getMonth() + 1).padStart(2, "0");
    const dd = String(fechaObj.getDate()).padStart(2, "0");
    const fecha = `${yyyy}-${mm}-${dd}`;

    // Guardamos la autorización en el objeto
    autorizacionesUsuario[fecha] = p;
  });

  const asuntosPorDia = {};
  const detalleAsuntosPorDia = {};
  const asuntosPropiosUsuario = {};

  (asuntosPropiosMes || [])
    .filter((a) => Number(a.tipo) === 13 && Number(a.estado) !== 2)
    .forEach((a) => {
      const fecha =
        typeof a.fecha === "string"
          ? a.fecha.slice(0, 10)
          : formatDateKey(new Date(a.fecha));

      if (!detalleAsuntosPorDia[fecha]) {
        detalleAsuntosPorDia[fecha] = [];
      }

      detalleAsuntosPorDia[fecha].push({
        id: a.id,
        uid: a.uid,
        nombreProfesor: a.nombreProfesor || a.uid,
        estado: Number(a.estado),
      });

      asuntosPorDia[fecha] = (asuntosPorDia[fecha] || 0) + 1;
      if (a.uid === uid) asuntosPropiosUsuario[fecha] = a;
    });

  // --- Handlers calendario ---
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else setCurrentMonth((m) => m - 1);
  };
  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else setCurrentMonth((m) => m + 1);
  };

  const handleDiaClick = (dateKey) => {
    const tieneAutorizacion = !!autorizacionesUsuario[dateKey]; // true si el usuario está autorizado
    const asuntoExistente = asuntosPropiosUsuario[dateKey]; // ya hay un asunto propio ese día

    // Bloqueado si no tiene autorización y se supera concurrencia
    const bloqueado =
      !tieneAutorizacion && (asuntosPorDia[dateKey] || 0) >= maxPeticionesDia;

    if (bloqueado) return;

    setSelectedDate(dateKey);

    if (asuntoExistente) {
      setAsuntoSeleccionado(asuntoExistente);
      setAbrirDialogoEdicion(true);
    } else {
      setAbrirDialogo(true); // abre diálogo para nueva petición
    }
  };

  // --- onSuccess para diálogos ---
  const onSuccess = () => {
    refetchAsuntosMes(); // actualizamos el mes usando el hook
    recargarPanel(); // recargamos el panel
  };
  return (
    <div className="p-4">
      {/* 1. Añadimos una altura definida (ej. h-[500px] o h-[calc(100vh-150px)]) */}
      {/* 2. Usamos 'items-start' para evitar que los elementos se estiren de forma extraña */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-[350px] items-start">
        {/* El Calendario mantendrá su altura interna */}
        <div className="h-full">
          <CalendarioAsuntos
            currentMonth={currentMonth}
            currentYear={currentYear}
            todayStr={todayStr}
            selectedDate={selectedDate}
            asuntosPorDia={asuntosPorDia}
            detalleAsuntosPorDia={detalleAsuntosPorDia}
            mostrarDetalleAsuntos={esDirectiva}
            asuntosPropiosUsuario={asuntosPropiosUsuario}
            autorizacionesUsuario={autorizacionesUsuario}
            rangosBloqueados={rangosBloqueados}
            maxPeticionesDia={maxPeticionesDia}
            onDiaClick={handleDiaClick}
            onMonthChange={({ newMonth, newYear }) => {
              setCurrentMonth(newMonth);
              setCurrentYear(newYear);
            }}
          />
        </div>

        {/* 3. Panel Reservas limitado al espacio del grid con overflow-hidden */}
        <div className="h-full overflow-hidden">
          <PanelReservas
            uid={uid}
            reservasEstancias={reservasEstancias || []}
            asuntosPropios={asuntosPropiosFiltrados || []}
            extraescolares={extraescolares || []}
            estancias={estancias || []}
            periodos={periodos || []}
          />
        </div>
      </div>

      {/* Diálogos */}
      {abrirDialogo && (
        <DialogoInsertarAsunto
          open={abrirDialogo}
          onClose={() => setAbrirDialogo(false)}
          fecha={selectedDate}
          onSuccess={onSuccess}
        />
      )}
      {abrirDialogoEdicion && asuntoSeleccionado && (
        <DialogoEditarAsunto
          open={abrirDialogoEdicion}
          onClose={() => setAbrirDialogoEdicion(false)}
          asunto={asuntoSeleccionado}
          onSuccess={onSuccess}
        />
      )}
    </div>
  );
}
