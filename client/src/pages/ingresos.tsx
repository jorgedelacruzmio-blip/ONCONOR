import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Pencil, Trash2, Loader2 } from "lucide-react";
import type { Ingreso } from "@shared/schema";
import { SERVICIOS, ESPECIALIDADES, SUB_SERVICIOS_RADIOLOGIA, SUB_SERVICIOS_CHEQUEOS } from "@shared/schema";

function formatMoney(n: number) {
  return `S/. ${n.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function getToday() {
  return new Date().toISOString().split("T")[0];
}

export default function IngresosPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isReadOnly = user?.role === "solo_lectura";

  const [showAll, setShowAll] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [editItem, setEditItem] = useState<Ingreso | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  // Form state
  const [fecha, setFecha] = useState(getToday());
  const [servicio, setServicio] = useState("");
  const [especialidad, setEspecialidad] = useState("");
  const [subServicio, setSubServicio] = useState("");
  const [nombres, setNombres] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [dni, setDni] = useState("");
  const [monto, setMonto] = useState("");
  const [observaciones, setObservaciones] = useState("");

  const today = getToday();

  const queryParams = showAll
    ? dateFrom && dateTo ? `/api/ingresos?from=${dateFrom}&to=${dateTo}` : "/api/ingresos"
    : `/api/ingresos?fecha=${today}`;

  const { data: ingresos = [], isLoading } = useQuery<Ingreso[]>({
    queryKey: [queryParams],
    queryFn: async () => {
      const res = await apiRequest("GET", queryParams);
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/ingresos", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryParams] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Ingreso registrado exitosamente" });
      resetForm();
    },
    onError: (err: any) => {
      toast({ variant: "destructive", title: "Error", description: err.message });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/ingresos/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryParams] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Ingreso actualizado" });
      setEditOpen(false);
    },
    onError: (err: any) => {
      toast({ variant: "destructive", title: "Error", description: err.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/ingresos/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryParams] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Ingreso eliminado" });
    },
    onError: (err: any) => {
      toast({ variant: "destructive", title: "Error", description: err.message });
    },
  });

  function resetForm() {
    setFecha(getToday());
    setServicio("");
    setEspecialidad("");
    setSubServicio("");
    setNombres("");
    setApellidos("");
    setDni("");
    setMonto("");
    setObservaciones("");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    createMutation.mutate({
      fecha,
      servicio,
      especialidad: servicio === "Consulta Médica Especializada" ? especialidad || null : null,
      subServicio: servicio === "Radiología e Intervencionismo" || servicio === "Chequeos Preventivos" ? subServicio || null : null,
      nombres,
      apellidos,
      dni,
      monto: parseFloat(monto),
      observaciones,
    });
  }

  function openEdit(item: Ingreso) {
    setEditItem({ ...item });
    setEditOpen(true);
  }

  function handleEditSave() {
    if (!editItem) return;
    updateMutation.mutate({
      id: editItem.id,
      data: {
        fecha: editItem.fecha,
        servicio: editItem.servicio,
        especialidad: editItem.servicio === "Consulta Médica Especializada" ? editItem.especialidad : null,
        subServicio: editItem.servicio === "Radiología e Intervencionismo" || editItem.servicio === "Chequeos Preventivos" ? editItem.subServicio : null,
        nombres: editItem.nombres,
        apellidos: editItem.apellidos,
        dni: editItem.dni,
        monto: editItem.monto,
        observaciones: editItem.observaciones,
      },
    });
  }

  const showEspecialidad = servicio === "Consulta Médica Especializada";
  const showSubServicio = servicio === "Radiología e Intervencionismo" || servicio === "Chequeos Preventivos";
  const subServicios = servicio === "Radiología e Intervencionismo" ? SUB_SERVICIOS_RADIOLOGIA : SUB_SERVICIOS_CHEQUEOS;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Registro de Ingresos</h1>

      {/* Registration Form */}
      {!isReadOnly && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Nuevo Ingreso</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>Fecha</Label>
                <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required data-testid="input-ingreso-fecha" />
              </div>
              <div className="space-y-1.5">
                <Label>Servicio</Label>
                <Select value={servicio} onValueChange={(v) => { setServicio(v); setEspecialidad(""); setSubServicio(""); }}>
                  <SelectTrigger data-testid="select-servicio">
                    <SelectValue placeholder="Seleccionar servicio" />
                  </SelectTrigger>
                  <SelectContent>
                    {SERVICIOS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {showEspecialidad && (
                <div className="space-y-1.5">
                  <Label>Especialidad</Label>
                  <Select value={especialidad} onValueChange={setEspecialidad}>
                    <SelectTrigger data-testid="select-especialidad">
                      <SelectValue placeholder="Seleccionar especialidad" />
                    </SelectTrigger>
                    <SelectContent>
                      {ESPECIALIDADES.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {showSubServicio && (
                <div className="space-y-1.5">
                  <Label>Sub-servicio</Label>
                  <Select value={subServicio} onValueChange={setSubServicio}>
                    <SelectTrigger data-testid="select-subservicio">
                      <SelectValue placeholder="Seleccionar sub-servicio" />
                    </SelectTrigger>
                    <SelectContent>
                      {subServicios.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-1.5">
                <Label>Nombres</Label>
                <Input value={nombres} onChange={(e) => setNombres(e.target.value)} required placeholder="Nombres del paciente" data-testid="input-ingreso-nombres" />
              </div>
              <div className="space-y-1.5">
                <Label>Apellidos</Label>
                <Input value={apellidos} onChange={(e) => setApellidos(e.target.value)} required placeholder="Apellidos del paciente" data-testid="input-ingreso-apellidos" />
              </div>
              <div className="space-y-1.5">
                <Label>DNI</Label>
                <Input value={dni} onChange={(e) => setDni(e.target.value)} required placeholder="DNI" data-testid="input-ingreso-dni" />
              </div>
              <div className="space-y-1.5">
                <Label>Monto (S/.)</Label>
                <Input type="number" step="0.01" min="0.01" value={monto} onChange={(e) => setMonto(e.target.value)} required placeholder="0.00" data-testid="input-ingreso-monto" />
              </div>
              <div className="space-y-1.5 md:col-span-2 lg:col-span-1">
                <Label>Observaciones</Label>
                <Textarea value={observaciones} onChange={(e) => setObservaciones(e.target.value)} placeholder="Opcional" rows={1} data-testid="input-ingreso-observaciones" />
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={createMutation.isPending} className="w-full" data-testid="button-registrar-ingreso">
                  {createMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Registrar Ingreso
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Toggle + filters */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-sm font-semibold">
              {showAll ? "Todos los Ingresos" : "Ingresos de Hoy"}
            </CardTitle>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Hoy</span>
                <Switch checked={showAll} onCheckedChange={(v) => { setShowAll(v); if (!v) { setDateFrom(""); setDateTo(""); } }} data-testid="switch-all-ingresos" />
                <span className="text-xs text-muted-foreground">Todos</span>
              </div>
              {showAll && (
                <div className="flex items-center gap-2">
                  <Input type="date" className="h-8 text-xs w-36" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} data-testid="input-date-from" />
                  <span className="text-xs text-muted-foreground">a</span>
                  <Input type="date" className="h-8 text-xs w-36" value={dateTo} onChange={(e) => setDateTo(e.target.value)} data-testid="input-date-to" />
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : ingresos.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No hay registros</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Paciente</TableHead>
                    <TableHead>DNI</TableHead>
                    <TableHead>Servicio</TableHead>
                    <TableHead className="text-right">Monto</TableHead>
                    <TableHead>Registrado por</TableHead>
                    {!isReadOnly && <TableHead className="w-20">Acciones</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ingresos.map((i) => (
                    <TableRow key={i.id} data-testid={`row-ingreso-${i.id}`}>
                      <TableCell className="tabular-nums text-xs">{i.fecha}</TableCell>
                      <TableCell className="font-medium">{i.apellidos}, {i.nombres}</TableCell>
                      <TableCell className="tabular-nums">{i.dni}</TableCell>
                      <TableCell>
                        {i.servicio}
                        {i.especialidad && <span className="text-xs text-muted-foreground ml-1">({i.especialidad})</span>}
                        {i.subServicio && <span className="text-xs text-muted-foreground ml-1">({i.subServicio})</span>}
                      </TableCell>
                      <TableCell className="text-right tabular-nums font-medium">{formatMoney(i.monto)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{i.registradoPor}</TableCell>
                      {!isReadOnly && (
                        <TableCell>
                          <div className="flex gap-1">
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(i)} data-testid={`button-edit-ingreso-${i.id}`}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => deleteMutation.mutate(i.id)} data-testid={`button-delete-ingreso-${i.id}`}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar Ingreso</DialogTitle>
          </DialogHeader>
          {editItem && (
            <div className="grid gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Fecha</Label>
                  <Input type="date" value={editItem.fecha} onChange={(e) => setEditItem({ ...editItem, fecha: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Servicio</Label>
                  <Select value={editItem.servicio} onValueChange={(v) => setEditItem({ ...editItem, servicio: v, especialidad: null, subServicio: null })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {SERVICIOS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {editItem.servicio === "Consulta Médica Especializada" && (
                <div className="space-y-1.5">
                  <Label>Especialidad</Label>
                  <Select value={editItem.especialidad || ""} onValueChange={(v) => setEditItem({ ...editItem, especialidad: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ESPECIALIDADES.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {(editItem.servicio === "Radiología e Intervencionismo" || editItem.servicio === "Chequeos Preventivos") && (
                <div className="space-y-1.5">
                  <Label>Sub-servicio</Label>
                  <Select value={editItem.subServicio || ""} onValueChange={(v) => setEditItem({ ...editItem, subServicio: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(editItem.servicio === "Radiología e Intervencionismo" ? SUB_SERVICIOS_RADIOLOGIA : SUB_SERVICIOS_CHEQUEOS).map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Nombres</Label>
                  <Input value={editItem.nombres} onChange={(e) => setEditItem({ ...editItem, nombres: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Apellidos</Label>
                  <Input value={editItem.apellidos} onChange={(e) => setEditItem({ ...editItem, apellidos: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>DNI</Label>
                  <Input value={editItem.dni} onChange={(e) => setEditItem({ ...editItem, dni: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Monto (S/.)</Label>
                  <Input type="number" step="0.01" value={editItem.monto} onChange={(e) => setEditItem({ ...editItem, monto: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Observaciones</Label>
                <Textarea value={editItem.observaciones} onChange={(e) => setEditItem({ ...editItem, observaciones: e.target.value })} rows={2} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancelar</Button>
            <Button onClick={handleEditSave} disabled={updateMutation.isPending}>
              {updateMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
