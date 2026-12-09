/**
 * CalendarioAsuntos.jsx
 *
 * Componente de calendario para visualizar y gestionar asuntos propios de un usuario.
 *
 * Props:
 * - currentMonth: number → mes actual mostrado (0-11).
 * - currentYear: number → año actual mostrado.
 * - todayStr: string → fecha de hoy en formato YYYY-MM-DD.
 * - selectedDate: string → fecha actualmente seleccionada.
 * - asuntosPorDia: object → conteo de asuntos por día { "YYYY-MM-DD": numeroAsuntos }.
 * - asuntosPropiosUsuario: object → asuntos propios del usuario { "YYYY-MM-DD": asunto }.
 * - autorizacionesUsuario: object → días con autorización especial del usuario { "YYYY-MM-DD": autorizacion }.
 * - rangosBloqueados: array → rangos de fechas bloqueadas [{ inicio, fin, motivo }].
 * - maxPeticionesDia: number → máximo de asuntos permitidos por día sin autorización.
 * - onDiaClick: function → callback al hacer clic en un día habilitado, recibe dateKey.
 * - onMonthChange: function → callback al cambiar mes, recibe { newMonth, newYear }.
 *
 * Características:
 * - Muestra un calendario mensual con días de lunes a domingo.
 * - Indica días bloqueados, completos, parcialmente ocupados y asuntos propios.
 * - Considera fines de semana, rangos bloqueados y concurrencia máxima.
 * - Ignora restricciones si el usuario tiene autorización especial en un día.
 * - Navegación entre meses con botones prev/next, notificando al padre mediante callback.
 * - Tooltip opcional para mostrar motivo de bloqueo en días bloqueados.
 * - Visualización de badges indicando cantidad de asuntos en cada día.
 * - Leyenda explicativa de colores y estados al pie del calendario.
 *
 * Uso:
 * <CalendarioAsuntos
 *   currentMonth={mes}
 *   currentYear={año}
 *   todayStr={fechaHoy}
 *   selectedDate={fechaSeleccionada}
 *   asuntosPorDia={asuntosPorDia}
 *   asuntosPropiosUsuario={asuntosUsuario}
 *   autorizacionesUsuario={autorizaciones}
 *   rangosBloqueados={rangos}
 *   maxPeticionesDia={max}
 *   onDiaClick={handleClickDia}
 *   onMonthChange={handleCambioMes}
 * />
 */

/*import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Mapa de estados visibles (sin rechazados)
const ESTADO_META = {
  0: {
    label: "Pendiente",
    className: "bg-amber-500/20 text-amber-200 border-amber-400/30",
  },
  1: {
    label: "Aceptada",
    className: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
  },
};

export function CalendarioAsuntos({
  currentMonth,
  currentYear,
  todayStr,
  selectedDate,
  asuntosPorDia,
  asuntosPropiosUsuario,
  autorizacionesUsuario = {},
  rangosBloqueados,
  maxPeticionesDia,
  onDiaClick,
  onMonthChange,
}) {
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDay = new Date(currentYear, currentMonth, 1).getDay();
  const startDay = (firstDay + 6) % 7; // lunes=0

  console.log("AsuntosPorDia: ", asuntosPorDia);
  console.log("AsuntosPorpiosUsuario: ", asuntosPropiosUsuario);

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

  const handlePrevMonth = () => {
    onMonthChange({
      newMonth: currentMonth === 0 ? 11 : currentMonth - 1,
      newYear: currentMonth === 0 ? currentYear - 1 : currentYear,
    });
  };

  const handleNextMonth = () => {
    onMonthChange({
      newMonth: currentMonth === 11 ? 0 : currentMonth + 1,
      newYear: currentMonth === 11 ? currentYear + 1 : currentYear,
    });
  };

  const formatDateKey = (d) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  return (
    <Card className="shadow-md rounded-xl flex flex-col h-[350px] relative bg-white border border-slate-200">
      <CardHeader className="relative flex flex-row items-center justify-center py-3 px-6 bg-slate-50/80 border-b border-slate-200/60 flex-shrink-0">
        <div className="absolute left-6 flex items-center gap-1.5 text-[10px] font-semibold text-slate-500 z-10">
          <div className="w-3 h-3 bg-green-50 border border-green-200 rounded-sm"></div>
          <span>Mis Asuntos Propios</span>
          <div className="w-3 h-3 bg-red-50 border border-red-200 rounded-sm"></div>
          <span>Bloqueados</span>
        </div>

        <div className="flex items-center gap-2 z-10 bg-white border border-slate-200 rounded-lg p-0.5 shadow-xs">
          <button
            onClick={handlePrevMonth}
            className="p-1 hover:bg-slate-100 rounded-md transition-colors text-slate-500"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <CardTitle className="capitalize text-xs font-bold text-slate-700 min-w-[120px] text-center tracking-tight">
            {new Date(currentYear, currentMonth).toLocaleDateString("es-ES", {
              month: "long",
              year: "numeric",
            })}
          </CardTitle>
          <button
            onClick={handleNextMonth}
            className="p-1 hover:bg-slate-100 rounded-md transition-colors text-slate-500"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </CardHeader>

      <CardContent className="p-3 flex-grow flex items-start justify-center overflow-auto bg-white rounded-b-xl">
        <table className="w-full border-collapse text-center align-top table-fixed h-full">
          <tbody>
            {weeks.map((week, i) => (
              <tr key={i}>
                {week.map((d, j) => {
                  if (!d) return <td key={j} className="p-0.5"></td>;

                  const dateObj = new Date(currentYear, currentMonth, d);
                  const dateKey = formatDateKey(dateObj);
                  const isToday = dateKey === todayStr;
                  const numAsuntos = asuntosPorDia[dateKey] || 0;
                  const isWeekend =
                    dateObj.getDay() === 0 || dateObj.getDay() === 6;
                  const rangoDelDia = rangosBloqueados.find(
                    (r) => dateKey >= r.inicio && dateKey <= r.fin
                  );
                  const rangoBloqueado = !!rangoDelDia;
                  const isMine = !!asuntosPropiosUsuario[dateKey];
                  const isAutorizado = !!autorizacionesUsuario[dateKey];

                  const bloqueado =
                    !isAutorizado &&
                    (numAsuntos >= maxPeticionesDia ||
                      rangoBloqueado ||
                      isWeekend);

                  return (
                    <TooltipProvider key={j}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <td className="p-0.5">
                            <div
                              onClick={() => !bloqueado && onDiaClick(dateKey)}
                              className={`
                                w-full aspect-square max-h-[36px] flex items-center justify-center rounded-lg cursor-pointer text-xs transition-all relative mx-auto
                                ${bloqueado ? "bg-red-50 text-slate-400 cursor-not-allowed" : "hover:bg-slate-50"}
                                ${isMine ? "bg-green-100 font-bold text-green-900 border border-green-200" : ""}
                                ${isToday ? "ring-2 ring-slate-800 ring-offset-1 z-10" : ""}
                              `}
                            >
                              <span className="relative z-10">{d}</span>
                              {numAsuntos > 0 && !isMine && (
                                <span
                                  className={`absolute -top-1 -right-1 flex items-center justify-center w-4 h-4 text-[8px] text-white font-bold rounded-full ${bloqueado ? "bg-red-500" : "bg-green-500"}`}
                                >
                                  {numAsuntos}
                                </span>
                              )}
                            </div>
                          </td>
                        </TooltipTrigger>

                        {(() => {
                          const listaDia = (
                            detalleAsuntosPorDia[dateKey] || []
                          ).filter((item) => Number(item.estado) !== 2);
                          const motivoBloqueo =
                            bloqueado && rangoDelDia?.motivo
                              ? rangoDelDia.motivo
                              : null;

                          if (!motivoBloqueo && listaDia.length === 0)
                            return null;

                          return (
                            <TooltipContent className="bg-slate-800 text-white text-xs p-2.5 max-w-xs space-y-1.5 border border-slate-700">
                              {motivoBloqueo && (
                                <p className="font-medium text-rose-200">
                                  {motivoBloqueo}
                                </p>
                              )}
                              {listaDia.length > 0 && (
                                <ul className="space-y-1 text-left">
                                  {listaDia.map((item) => {
                                    const meta = ESTADO_META[item.estado] || {
                                      label: `Estado ${item.estado}`,
                                      className:
                                        "bg-slate-600/40 text-slate-200 border-slate-500/30",
                                    };
                                    return (
                                      <li
                                        key={
                                          item.id ??
                                          `${item.uid}-${item.estado}`
                                        }
                                        className="flex items-center justify-between gap-2"
                                      >
                                        <span className="truncate">
                                          {item.nombreProfesor}
                                        </span>
                                        <span
                                          className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border shrink-0 ${meta.className}`}
                                        >
                                          {meta.label}
                                        </span>
                                      </li>
                                    );
                                  })}
                                </ul>
                              )}
                            </TooltipContent>
                          );
                        })()}
                      </Tooltip>
                    </TooltipProvider>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
*/

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Mapa de estados visibles (sin rechazados)
const ESTADO_META = {
  0: {
    label: "Pendiente",
    dotClass: "bg-amber-500",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  1: {
    label: "Aceptada",
    dotClass: "bg-emerald-500",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

export function CalendarioAsuntos({
  currentMonth,
  currentYear,
  todayStr,
  selectedDate,
  asuntosPorDia,
  detalleAsuntosPorDia = {},
  mostrarDetalleAsuntos = false,
  asuntosPropiosUsuario,
  autorizacionesUsuario = {},
  rangosBloqueados,
  maxPeticionesDia,
  onDiaClick,
  onMonthChange,
}) {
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

  const handlePrevMonth = () => {
    onMonthChange({
      newMonth: currentMonth === 0 ? 11 : currentMonth - 1,
      newYear: currentMonth === 0 ? currentYear - 1 : currentYear,
    });
  };

  const handleNextMonth = () => {
    onMonthChange({
      newMonth: currentMonth === 11 ? 0 : currentMonth + 1,
      newYear: currentMonth === 11 ? currentYear + 1 : currentYear,
    });
  };

  const formatDateKey = (d) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  return (
    <Card className="shadow-md rounded-xl flex flex-col h-[350px] relative bg-white border border-slate-200">
      {/* Cabecera uniforme con leyenda */}
      <CardHeader className="relative flex flex-row items-center justify-center py-3 px-6 bg-slate-50/80 border-b border-slate-200/60 flex-shrink-0">
        <div className="absolute left-6 flex items-center gap-1.5 text-[10px] font-semibold text-slate-500 z-10">
          <div className="w-3 h-3 bg-green-50 border border-green-200 rounded-sm"></div>
          <span>Mis Asuntos Propios</span>
          <div className="w-3 h-3 bg-red-50 border border-red-200 rounded-sm"></div>
          <span>Bloqueados</span>
        </div>

        <div className="flex items-center gap-2 z-10 bg-white border border-slate-200 rounded-lg p-0.5 shadow-xs">
          <button
            onClick={handlePrevMonth}
            className="p-1 hover:bg-slate-100 rounded-md transition-colors text-slate-500"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <CardTitle className="capitalize text-xs font-bold text-slate-700 min-w-[120px] text-center tracking-tight">
            {new Date(currentYear, currentMonth).toLocaleDateString("es-ES", {
              month: "long",
              year: "numeric",
            })}
          </CardTitle>
          <button
            onClick={handleNextMonth}
            className="p-1 hover:bg-slate-100 rounded-md transition-colors text-slate-500"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </CardHeader>

      <CardContent className="p-3 flex-grow flex items-start justify-center overflow-auto bg-white rounded-b-xl">
        <table className="w-full border-collapse text-center align-top table-fixed h-full">
          <thead>
            <tr>
              {["L", "M", "X", "J", "V", "S", "D"].map((d) => (
                <th
                  key={d}
                  className="pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                >
                  {d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, i) => (
              <tr key={i}>
                {week.map((d, j) => {
                  if (!d) return <td key={j} className="p-0.5"></td>;

                  const dateObj = new Date(currentYear, currentMonth, d);
                  const dateKey = formatDateKey(dateObj);
                  const isToday = dateKey === todayStr;
                  const numAsuntos = asuntosPorDia[dateKey] || 0;
                  const isWeekend =
                    dateObj.getDay() === 0 || dateObj.getDay() === 6;
                  const rangoDelDia = rangosBloqueados.find(
                    (r) => dateKey >= r.inicio && dateKey <= r.fin
                  );
                  const rangoBloqueado = !!rangoDelDia;
                  const isMine = !!asuntosPropiosUsuario[dateKey];
                  const isAutorizado = !!autorizacionesUsuario[dateKey];

                  const bloqueado =
                    !isAutorizado &&
                    (numAsuntos >= maxPeticionesDia ||
                      rangoBloqueado ||
                      isWeekend);

                  return (
                    <TooltipProvider key={j}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <td className="p-0.5">
                            <div
                              onClick={() => !bloqueado && onDiaClick(dateKey)}
                              className={`
                                w-full aspect-square max-h-[36px] flex items-center justify-center rounded-lg cursor-pointer text-xs transition-all relative mx-auto
                                ${bloqueado ? "bg-red-50 text-slate-400 cursor-not-allowed" : "hover:bg-slate-50"}
                                ${isMine ? "bg-green-100 font-bold text-green-900 border border-green-200" : ""}
                                ${isToday ? "ring-2 ring-slate-800 ring-offset-1 z-10" : ""}
                              `}
                            >
                              <span className="relative z-10">{d}</span>
                              {numAsuntos > 0 && !isMine && (
                                <span
                                  className={`absolute -top-1 -right-1 flex items-center justify-center w-4 h-4 text-[8px] text-white font-bold rounded-full ${bloqueado ? "bg-red-500" : "bg-green-500"}`}
                                >
                                  {numAsuntos}
                                </span>
                              )}
                            </div>
                          </td>
                        </TooltipTrigger>

                        {(() => {
                          const listaDia = mostrarDetalleAsuntos
                            ? (detalleAsuntosPorDia?.[dateKey] || []).filter(
                                (item) => Number(item.estado) !== 2
                              )
                            : [];
                          const motivoBloqueo =
                            bloqueado && rangoDelDia?.motivo
                              ? rangoDelDia.motivo
                              : null;

                          if (!motivoBloqueo && listaDia.length === 0)
                            return null;

                          const fechaFormateada = new Date(
                            `${dateKey}T00:00:00`
                          ).toLocaleDateString("es-ES", {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                          });

                          return (
                            <TooltipContent
                              side="top"
                              sideOffset={6}
                              className="z-50 w-72 max-w-xs rounded-xl bg-white text-slate-700 border border-slate-200 shadow-lg p-0 overflow-hidden"
                            >
                              <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border-b border-slate-200/80 text-[11px]">
                                <span className="font-semibold capitalize text-slate-700">
                                  {fechaFormateada}
                                </span>
                                {listaDia.length > 0 && (
                                  <span className="text-[10px] font-medium text-slate-500">
                                    {listaDia.length}{" "}
                                    {listaDia.length === 1
                                      ? "petición"
                                      : "peticiones"}
                                  </span>
                                )}
                              </div>

                              <div className="p-2.5 space-y-2">
                                {motivoBloqueo && (
                                  <div className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-[11px] font-medium text-rose-700 text-left">
                                    {motivoBloqueo}
                                  </div>
                                )}

                                {listaDia.length > 0 && (
                                  <ul className="divide-y divide-slate-100 text-left">
                                    {listaDia.map((item) => {
                                      const meta = ESTADO_META[item.estado] || {
                                        label: `Estado ${item.estado}`,
                                        dotClass: "bg-slate-400",
                                        badgeClass:
                                          "bg-slate-100 text-slate-600 border-slate-200",
                                      };

                                      return (
                                        <li
                                          key={
                                            item.id ??
                                            `${item.uid}-${item.estado}`
                                          }
                                          className="py-1.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5"
                                        >
                                          <div className="flex items-center gap-2 min-w-0">
                                            <span
                                              className={`w-2 h-2 rounded-full shrink-0 ${meta.dotClass}`}
                                            />
                                            <span className="text-xs font-medium text-slate-700 truncate">
                                              {item.nombreProfesor}
                                            </span>
                                          </div>
                                          <span
                                            className={`px-2 py-0.5 text-[10px] font-semibold rounded-md border shrink-0 ${meta.badgeClass}`}
                                          >
                                            {meta.label}
                                          </span>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                )}
                              </div>
                            </TooltipContent>
                          );
                        })()}
                      </Tooltip>
                    </TooltipProvider>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
