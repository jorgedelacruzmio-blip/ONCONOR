import { eq, desc, and, gte, lte } from "drizzle-orm";
import { db } from "./db";
import {
  usersTable,
  ingresosTable,
  egresosTable,
} from "@shared/schema";
import type {
  User,
  InsertUser,
  Ingreso,
  InsertIngreso,
  Egreso,
  InsertEgreso,
} from "@shared/schema";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<User>): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;

  // Ingresos
  getIngreso(id: string): Promise<Ingreso | undefined>;
  getIngresos(): Promise<Ingreso[]>;
  getIngresosByDate(fecha: string): Promise<Ingreso[]>;
  getIngresosByDateRange(from: string, to: string): Promise<Ingreso[]>;
  createIngreso(data: InsertIngreso, registradoPor: string): Promise<Ingreso>;
  updateIngreso(id: string, data: Partial<InsertIngreso>): Promise<Ingreso | undefined>;
  deleteIngreso(id: string): Promise<boolean>;

  // Egresos
  getEgreso(id: string): Promise<Egreso | undefined>;
  getEgresos(): Promise<Egreso[]>;
  getEgresosByDate(fecha: string): Promise<Egreso[]>;
  getEgresosByDateRange(from: string, to: string): Promise<Egreso[]>;
  createEgreso(data: InsertEgreso, registradoPor: string): Promise<Egreso>;
  updateEgreso(id: string, data: Partial<InsertEgreso>): Promise<Egreso | undefined>;
  deleteEgreso(id: string): Promise<boolean>;
}

// Helper: convert DB row → Ingreso interface
function toIngreso(row: any): Ingreso {
  return {
    id: row.id,
    fecha: row.fecha,
    servicio: row.servicio,
    especialidad: row.especialidad ?? null,
    subServicio: row.subServicio ?? null,
    nombres: row.nombres,
    apellidos: row.apellidos,
    dni: row.dni,
    monto: row.monto,
    observaciones: row.observaciones ?? "",
    registradoPor: row.registradoPor,
    createdAt: row.createdAt ? row.createdAt.toISOString() : new Date().toISOString(),
  };
}

// Helper: convert DB row → Egreso interface
function toEgreso(row: any): Egreso {
  return {
    id: row.id,
    fecha: row.fecha,
    categoria: row.categoria,
    descripcion: row.descripcion,
    monto: row.monto,
    responsable: row.responsable,
    observaciones: row.observaciones ?? "",
    registradoPor: row.registradoPor,
    createdAt: row.createdAt ? row.createdAt.toISOString() : new Date().toISOString(),
  };
}

// Helper: convert DB row → User interface
function toUser(row: any): User {
  return {
    id: row.id,
    username: row.username,
    password: row.password,
    fullName: row.fullName,
    role: row.role as User["role"],
    active: row.active,
  };
}

export class DatabaseStorage implements IStorage {
  // ---- Users ----
  async getUser(id: string): Promise<User | undefined> {
    const rows = await db.select().from(usersTable).where(eq(usersTable.id, id));
    return rows[0] ? toUser(rows[0]) : undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const rows = await db.select().from(usersTable).where(eq(usersTable.username, username));
    return rows[0] ? toUser(rows[0]) : undefined;
  }

  async createUser(data: InsertUser): Promise<User> {
    const rows = await db
      .insert(usersTable)
      .values({
        username: data.username,
        password: data.password,
        fullName: data.fullName,
        role: data.role,
        active: true,
      })
      .returning();
    return toUser(rows[0]);
  }

  async updateUser(id: string, data: Partial<User>): Promise<User | undefined> {
    const updateData: Record<string, any> = {};
    if (data.username !== undefined) updateData.username = data.username;
    if (data.password !== undefined) updateData.password = data.password;
    if (data.fullName !== undefined) updateData.fullName = data.fullName;
    if (data.role !== undefined) updateData.role = data.role;
    if (data.active !== undefined) updateData.active = data.active;

    if (Object.keys(updateData).length === 0) return this.getUser(id);

    const rows = await db
      .update(usersTable)
      .set(updateData)
      .where(eq(usersTable.id, id))
      .returning();
    return rows[0] ? toUser(rows[0]) : undefined;
  }

  async getAllUsers(): Promise<User[]> {
    const rows = await db.select().from(usersTable);
    return rows.map(toUser);
  }

  // ---- Ingresos ----
  async getIngreso(id: string): Promise<Ingreso | undefined> {
    const rows = await db.select().from(ingresosTable).where(eq(ingresosTable.id, id));
    return rows[0] ? toIngreso(rows[0]) : undefined;
  }

  async getIngresos(): Promise<Ingreso[]> {
    const rows = await db
      .select()
      .from(ingresosTable)
      .orderBy(desc(ingresosTable.createdAt));
    return rows.map(toIngreso);
  }

  async getIngresosByDate(fecha: string): Promise<Ingreso[]> {
    const rows = await db
      .select()
      .from(ingresosTable)
      .where(eq(ingresosTable.fecha, fecha))
      .orderBy(desc(ingresosTable.createdAt));
    return rows.map(toIngreso);
  }

  async getIngresosByDateRange(from: string, to: string): Promise<Ingreso[]> {
    const rows = await db
      .select()
      .from(ingresosTable)
      .where(and(gte(ingresosTable.fecha, from), lte(ingresosTable.fecha, to)))
      .orderBy(desc(ingresosTable.createdAt));
    return rows.map(toIngreso);
  }

  async createIngreso(data: InsertIngreso, registradoPor: string): Promise<Ingreso> {
    const rows = await db
      .insert(ingresosTable)
      .values({
        fecha: data.fecha,
        servicio: data.servicio,
        especialidad: data.especialidad ?? null,
        subServicio: data.subServicio ?? null,
        nombres: data.nombres,
        apellidos: data.apellidos,
        dni: data.dni,
        monto: data.monto,
        observaciones: data.observaciones ?? "",
        registradoPor,
      })
      .returning();
    return toIngreso(rows[0]);
  }

  async updateIngreso(id: string, data: Partial<InsertIngreso>): Promise<Ingreso | undefined> {
    const updateData: Record<string, any> = {};
    if (data.fecha !== undefined) updateData.fecha = data.fecha;
    if (data.servicio !== undefined) updateData.servicio = data.servicio;
    if (data.especialidad !== undefined) updateData.especialidad = data.especialidad ?? null;
    if (data.subServicio !== undefined) updateData.subServicio = data.subServicio ?? null;
    if (data.nombres !== undefined) updateData.nombres = data.nombres;
    if (data.apellidos !== undefined) updateData.apellidos = data.apellidos;
    if (data.dni !== undefined) updateData.dni = data.dni;
    if (data.monto !== undefined) updateData.monto = data.monto;
    if (data.observaciones !== undefined) updateData.observaciones = data.observaciones;

    if (Object.keys(updateData).length === 0) return this.getIngreso(id);

    const rows = await db
      .update(ingresosTable)
      .set(updateData)
      .where(eq(ingresosTable.id, id))
      .returning();
    return rows[0] ? toIngreso(rows[0]) : undefined;
  }

  async deleteIngreso(id: string): Promise<boolean> {
    const rows = await db.delete(ingresosTable).where(eq(ingresosTable.id, id)).returning();
    return rows.length > 0;
  }

  // ---- Egresos ----
  async getEgreso(id: string): Promise<Egreso | undefined> {
    const rows = await db.select().from(egresosTable).where(eq(egresosTable.id, id));
    return rows[0] ? toEgreso(rows[0]) : undefined;
  }

  async getEgresos(): Promise<Egreso[]> {
    const rows = await db
      .select()
      .from(egresosTable)
      .orderBy(desc(egresosTable.createdAt));
    return rows.map(toEgreso);
  }

  async getEgresosByDate(fecha: string): Promise<Egreso[]> {
    const rows = await db
      .select()
      .from(egresosTable)
      .where(eq(egresosTable.fecha, fecha))
      .orderBy(desc(egresosTable.createdAt));
    return rows.map(toEgreso);
  }

  async getEgresosByDateRange(from: string, to: string): Promise<Egreso[]> {
    const rows = await db
      .select()
      .from(egresosTable)
      .where(and(gte(egresosTable.fecha, from), lte(egresosTable.fecha, to)))
      .orderBy(desc(egresosTable.createdAt));
    return rows.map(toEgreso);
  }

  async createEgreso(data: InsertEgreso, registradoPor: string): Promise<Egreso> {
    const rows = await db
      .insert(egresosTable)
      .values({
        fecha: data.fecha,
        categoria: data.categoria,
        descripcion: data.descripcion,
        monto: data.monto,
        responsable: data.responsable,
        observaciones: data.observaciones ?? "",
        registradoPor,
      })
      .returning();
    return toEgreso(rows[0]);
  }

  async updateEgreso(id: string, data: Partial<InsertEgreso>): Promise<Egreso | undefined> {
    const updateData: Record<string, any> = {};
    if (data.fecha !== undefined) updateData.fecha = data.fecha;
    if (data.categoria !== undefined) updateData.categoria = data.categoria;
    if (data.descripcion !== undefined) updateData.descripcion = data.descripcion;
    if (data.monto !== undefined) updateData.monto = data.monto;
    if (data.responsable !== undefined) updateData.responsable = data.responsable;
    if (data.observaciones !== undefined) updateData.observaciones = data.observaciones;

    if (Object.keys(updateData).length === 0) return this.getEgreso(id);

    const rows = await db
      .update(egresosTable)
      .set(updateData)
      .where(eq(egresosTable.id, id))
      .returning();
    return rows[0] ? toEgreso(rows[0]) : undefined;
  }

  async deleteEgreso(id: string): Promise<boolean> {
    const rows = await db.delete(egresosTable).where(eq(egresosTable.id, id)).returning();
    return rows.length > 0;
  }
}

export const storage = new DatabaseStorage();
