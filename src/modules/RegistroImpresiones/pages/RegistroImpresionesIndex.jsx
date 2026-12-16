import { useState, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { columnsImpresiones } from "../components/columnsImpresiones";
import { TablaImpresiones } from "../components/TablaImpresiones";
import { Loader, Printer, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { useConfiguracionCentro } from "@/hooks/useConfiguracionCentro";
import { resolverRutaLogo } from "@/Informes/utils";
import { generarPdfAcumuladoImpresionesDocentes } from "@/Informes/impresiones";

const API_URL = import.meta.env.VITE_API_URL || "/api";

function getRangoMesActual() {
  const ahora = new Date();
  const inicio = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  const fin = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0);

  const fmt = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  return { desde: fmt(inicio), hasta: fmt(fin) };
}

async function fetchRegistroImpresiones({ queryKey }) {
  const [, desde, hasta] = queryKey;
  const params = new URLSearchParams();
  if (desde) params.set("desde", desde);
  if (hasta) params.set("hasta", hasta);

  const queryString = params.toString();
  const url = `${API_URL}/db/impresiones${queryString ? `?${queryString}` : ""}`;

  const res = await fetch(url, {
    credentials: "include",
  });
  if (!res.ok) throw new Error("Error al cargar el registro de impresiones");
  return res.json();
}

export function RegistroImpresionesIndex() {
  const rangoInicial = useMemo(() => getRangoMesActual(), []);
  const [rangoFechas, setRangoFechas] = useState(rangoInicial);
  const [impresionesFiltradas, setImpresionesFiltradas] = useState([]);
  const [generandoInforme, setGenerandoInforme] = useState(false);

  const { data: centro } = useConfiguracionCentro();
  const urlLogoParaInformes = resolverRutaLogo(centro?.logoCentroUrl);

  const {
    data: impresiones = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["registro-impresiones", rangoFechas.desde, rangoFechas.hasta],
    queryFn: fetchRegistroImpresiones,
  });

  const handleFilteredChange = useCallback((rows) => {
    setImpresionesFiltradas(rows);
  }, []);

  const handleDateRangeChange = useCallback(({ desde, hasta }) => {
    setRangoFechas((prev) =>
      prev.desde === desde && prev.hasta === hasta ? prev : { desde, hasta }
    );
  }, []);

  const handleGenerarInformeDocentes = async () => {
    try {
      setGenerandoInforme(true);
      const res = await fetch(`${API_URL}/db/impresiones/informe-docentes`, {
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error(
          "Error al obtener el acumulado de impresiones por docente"
        );
      }

      const data = await res.json();
      const docentes = Array.isArray(data?.docentes) ? data.docentes : [];
      const etiquetaCurso = data?.curso?.label || "Curso actual";
      const nombreArchivo = `acumulado_impresiones_docentes_${etiquetaCurso.replace(
        /\s+/g,
        "_"
      )}`;

      generarPdfAcumuladoImpresionesDocentes(
        docentes,
        nombreArchivo,
        urlLogoParaInformes,
        etiquetaCurso
      );
    } catch (err) {
      console.error("❌ Error generando informe de impresiones:", err);
      alert("No se pudo generar el informe de impresiones por profesor.");
    } finally {
      setGenerandoInforme(false);
    }
  };

  const menuInformes = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          title="Informes"
          disabled={generandoInforme}
        >
          {generandoInforme ? (
            <Loader className="w-4 h-4 animate-spin" />
          ) : (
            <Printer className="w-5 h-5" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={handleGenerarInformeDocentes}
          disabled={generandoInforme}
        >
          <BarChart3 className="mr-2 h-4 w-4" />
          Acumulado por profesor (curso)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="container mx-auto py-10 p-12 space-y-6">
      <div className="flex items-center gap-3">
        <Printer className="w-8 h-8 text-primary" />
        <h1 className="text-2xl font-bold tracking-tight">
          Registro de Impresiones
        </h1>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-24">
          <Loader className="h-10 w-10 animate-spin text-primary" />
        </div>
      ) : error ? (
        <div className="text-red-500 text-center">
          ❌ Error al cargar impresiones: {error.message}
        </div>
      ) : (
        <TablaImpresiones
          columns={columnsImpresiones}
          data={impresiones}
          initialFechaInicio={rangoFechas.desde}
          initialFechaFin={rangoFechas.hasta}
          onDateRangeChange={handleDateRangeChange}
          onFilteredChange={handleFilteredChange}
          informes={menuInformes}
        />
      )}
    </div>
  );
}
