import { z } from "zod";
import { pgTable, text, varchar, boolean, real, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ===== Drizzle table definitions (PostgreSQL) =====

export const usersTable = pgTable("users", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  role: text("role").notNull().default("administracion"),
  active: boolean("active").notNull().default(true),
});

export const ingresosTable = pgTable("ingresos", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  fecha: text("fecha").notNull(),
  servicio: text("servicio").notNull(),
  especialidad: text("especialidad"),
  subServicio: text("sub_servicio"),
  nombres: text("nombres").notNull(),
  apellidos: text("apellidos").notNull(),
  dni: text("dni").notNull(),
  monto: real("monto").notNull(),
  observaciones: text("observaciones").default(""),
  registradoPor: text("registrado_por").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const egresosTable = pgTable("egresos", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  fecha: text("fecha").notNull(),
  categoria: text("categoria").notNull(),
  descripcion: text("descripcion").notNull(),
  monto: real("monto").notNull(),
  responsable: text("responsable").notNull(),
  observaciones: text("observaciones").default(""),
  registradoPor: text("registrado_por").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// ===== TypeScript interfaces (unchanged for frontend compatibility) =====

export interface User {
  id: string;
  username: string;
  password: string;
  fullName: string;
  role: "gerente" | "administracion" | "solo_lectura";
  active: boolean;
}

export const insertUserSchema = z.object({
  username: z.string().min(3, "Mínimo 3 caracteres"),
  password: z.string().min(4, "Mínimo 4 caracteres"),
  fullName: z.string().min(1, "Nombre completo requerido"),
  role: z.enum(["gerente", "administracion", "solo_lectura"]),
});

export type InsertUser = z.infer<typeof insertUserSchema>;

// ---- Ingresos ----
export interface Ingreso {
  id: string;
  fecha: string; // YYYY-MM-DD
  servicio: string;
  especialidad: string | null;
  subServicio: string | null;
  nombres: string;
  apellidos: string;
  dni: string;
  monto: number;
  observaciones: string;
  registradoPor: string;
  createdAt: string;
}

export const insertIngresoSchema = z.object({
  fecha: z.string().min(1, "Fecha requerida"),
  servicio: z.string().min(1, "Servicio requerido"),
  especialidad: z.string().nullable().optional(),
  subServicio: z.string().nullable().optional(),
  nombres: z.string().min(1, "Nombres requeridos"),
  apellidos: z.string().min(1, "Apellidos requeridos"),
  dni: z.string().min(1, "DNI requerido"),
  monto: z.number().positive("Monto debe ser positivo"),
  observaciones: z.string().optional().default(""),
});

export type InsertIngreso = z.infer<typeof insertIngresoSchema>;

// ---- Egresos ----
export interface Egreso {
  id: string;
  fecha: string; // YYYY-MM-DD
  categoria: string;
  descripcion: string;
  monto: number;
  responsable: string;
  observaciones: string;
  registradoPor: string;
  createdAt: string;
}

export const insertEgresoSchema = z.object({
  fecha: z.string().min(1, "Fecha requerida"),
  categoria: z.string().min(1, "Categoría requerida"),
  descripcion: z.string().min(1, "Descripción requerida"),
  monto: z.number().positive("Monto debe ser positivo"),
  responsable: z.string().min(1, "Responsable requerido"),
  observaciones: z.string().optional().default(""),
});

export type InsertEgreso = z.infer<typeof insertEgresoSchema>;

// Constants
export const SERVICIOS = [
  "Consulta Médica Especializada",
  "Radiología e Intervencionismo",
  "Laboratorio",
  "Quimioterapia",
  "Hidrataciones",
  "Patología Oncológica",
  "Farmacia Oncológica",
  "Chequeos Preventivos",
] as const;

export const ESPECIALIDADES = [
  "Medicina Oncológica",
  "Cirugía Oncológica",
  "Radioterapia",
  "Medicina Interna",
  "Hematología",
  "Medicina Paliativa",
  "Nefrología",
  "Nutrición",
  "Psicología",
  "Gastroenterología",
  "Endocrinología",
  "Otras",
] as const;

export const SUB_SERVICIOS_RADIOLOGIA = [
  "Ecografía",
  "Tomografía",
  "Biopsia Core",
  "BAAF",
  "Informe de Tomografía",
  "RECIST",
  "Paracentesis",
  "Toracocentesis",
  "Drenaje Biliar Percutáneo",
  "Otro",
] as const;

export const SUB_SERVICIOS_CHEQUEOS = [
  "Niños",
  "Varones <40",
  "Varones >40",
  "Mujeres <40",
  "Mujeres >40",
] as const;

export const CATEGORIAS_EGRESO = [
  "Insumos Médicos",
  "Pasajes",
  "Viáticos",
  "Servicios Básicos",
  "Alquiler",
  "Sueldos",
  "Mantenimiento",
  "Materiales de Oficina",
  "Otros",
] as const;

export const ROLES: Record<string, string> = {
  gerente: "Gerente",
  administracion: "Administración",
  solo_lectura: "Solo Lectura",
};
