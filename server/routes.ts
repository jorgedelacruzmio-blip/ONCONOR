import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertIngresoSchema, insertEgresoSchema, insertUserSchema } from "@shared/schema";
import { randomUUID } from "crypto";

// In-memory token store: token -> userId
const sessions = new Map<string, string>();

function getToday(): string {
  const now = new Date();
  return now.toISOString().split("T")[0];
}

// Auth middleware
function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No autorizado" });
  }
  const token = authHeader.split(" ")[1];
  const userId = sessions.get(token);
  if (!userId) {
    return res.status(401).json({ message: "Sesión expirada" });
  }
  (req as any).userId = userId;
  (req as any).token = token;
  next();
}

function requireRole(...roles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const userId = (req as any).userId;
    const user = await storage.getUser(userId);
    if (!user || !roles.includes(user.role)) {
      return res.status(403).json({ message: "Sin permisos suficientes" });
    }
    next();
  };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // ---- AUTH ----
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: "Usuario y contraseña requeridos" });
    }
    const user = await storage.getUserByUsername(username);
    if (!user || user.password !== password) {
      return res.status(401).json({ message: "Credenciales incorrectas" });
    }
    if (!user.active) {
      return res.status(403).json({ message: "Usuario desactivado" });
    }
    const token = randomUUID();
    sessions.set(token, user.id);
    const { password: _, ...safeUser } = user;
    return res.json({ token, user: safeUser });
  });

  app.get("/api/auth/me", requireAuth, async (req: Request, res: Response) => {
    const user = await storage.getUser((req as any).userId);
    if (!user) return res.status(401).json({ message: "Usuario no encontrado" });
    const { password: _, ...safeUser } = user;
    return res.json(safeUser);
  });

  app.post("/api/auth/logout", requireAuth, async (req: Request, res: Response) => {
    sessions.delete((req as any).token);
    return res.json({ ok: true });
  });

  app.post("/api/auth/change-password", requireAuth, async (req: Request, res: Response) => {
    const { currentPassword, newPassword } = req.body;
    const user = await storage.getUser((req as any).userId);
    if (!user) return res.status(404).json({ message: "Usuario no encontrado" });
    if (user.password !== currentPassword) {
      return res.status(400).json({ message: "Contraseña actual incorrecta" });
    }
    if (!newPassword || newPassword.length < 4) {
      return res.status(400).json({ message: "La nueva contraseña debe tener al menos 4 caracteres" });
    }
    await storage.updateUser(user.id, { password: newPassword });
    return res.json({ ok: true });
  });

  // ---- DASHBOARD ----
  app.get("/api/dashboard", requireAuth, async (_req: Request, res: Response) => {
    const today = getToday();
    const ingresosHoy = await storage.getIngresosByDate(today);
    const egresosHoy = await storage.getEgresosByDate(today);
    const totalIngresos = ingresosHoy.reduce((sum, i) => sum + i.monto, 0);
    const totalEgresos = egresosHoy.reduce((sum, e) => sum + e.monto, 0);
    return res.json({
      totalIngresos,
      totalEgresos,
      saldo: totalIngresos - totalEgresos,
      pacientesAtendidos: ingresosHoy.length,
      ingresosHoy,
      egresosHoy,
    });
  });

  // ---- INGRESOS ----
  app.get("/api/ingresos", requireAuth, async (req: Request, res: Response) => {
    const { fecha, from, to } = req.query;
    if (from && to) {
      const data = await storage.getIngresosByDateRange(from as string, to as string);
      return res.json(data);
    }
    if (fecha) {
      const data = await storage.getIngresosByDate(fecha as string);
      return res.json(data);
    }
    const data = await storage.getIngresos();
    return res.json(data);
  });

  app.post("/api/ingresos", requireAuth, async (req: Request, res: Response) => {
    const parsed = insertIngresoSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0]?.message || "Datos inválidos" });
    }
    const user = await storage.getUser((req as any).userId);
    const ingreso = await storage.createIngreso(parsed.data, user?.fullName || "Sistema");
    return res.status(201).json(ingreso);
  });

  app.patch("/api/ingresos/:id", requireAuth, async (req: Request, res: Response) => {
    const updated = await storage.updateIngreso(req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: "Ingreso no encontrado" });
    return res.json(updated);
  });

  app.delete("/api/ingresos/:id", requireAuth, async (req: Request, res: Response) => {
    const deleted = await storage.deleteIngreso(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Ingreso no encontrado" });
    return res.json({ ok: true });
  });

  // ---- EGRESOS ----
  app.get("/api/egresos", requireAuth, async (req: Request, res: Response) => {
    const { fecha, from, to } = req.query;
    if (from && to) {
      const data = await storage.getEgresosByDateRange(from as string, to as string);
      return res.json(data);
    }
    if (fecha) {
      const data = await storage.getEgresosByDate(fecha as string);
      return res.json(data);
    }
    const data = await storage.getEgresos();
    return res.json(data);
  });

  app.post("/api/egresos", requireAuth, async (req: Request, res: Response) => {
    const parsed = insertEgresoSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0]?.message || "Datos inválidos" });
    }
    const user = await storage.getUser((req as any).userId);
    const egreso = await storage.createEgreso(parsed.data, user?.fullName || "Sistema");
    return res.status(201).json(egreso);
  });

  app.patch("/api/egresos/:id", requireAuth, async (req: Request, res: Response) => {
    const updated = await storage.updateEgreso(req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: "Egreso no encontrado" });
    return res.json(updated);
  });

  app.delete("/api/egresos/:id", requireAuth, async (req: Request, res: Response) => {
    const deleted = await storage.deleteEgreso(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Egreso no encontrado" });
    return res.json({ ok: true });
  });

  // ---- USERS (admin only) ----
  app.get("/api/users", requireAuth, requireRole("gerente"), async (_req: Request, res: Response) => {
    const users = await storage.getAllUsers();
    const safeUsers = users.map(({ password, ...u }) => u);
    return res.json(safeUsers);
  });

  app.post("/api/users", requireAuth, requireRole("gerente"), async (req: Request, res: Response) => {
    const parsed = insertUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0]?.message || "Datos inválidos" });
    }
    const existing = await storage.getUserByUsername(parsed.data.username);
    if (existing) {
      return res.status(409).json({ message: "El usuario ya existe" });
    }
    const user = await storage.createUser(parsed.data);
    const { password: _, ...safeUser } = user;
    return res.status(201).json(safeUser);
  });

  app.patch("/api/users/:id", requireAuth, requireRole("gerente"), async (req: Request, res: Response) => {
    const updated = await storage.updateUser(req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: "Usuario no encontrado" });
    const { password: _, ...safeUser } = updated;
    return res.json(safeUser);
  });

  return httpServer;
}
