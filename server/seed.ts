import { storage } from "./storage";

/**
 * Seeds the admin user if it doesn't exist yet.
 * Called once at server startup.
 */
export async function seedAdminUser() {
  const existing = await storage.getUserByUsername("admin");
  if (!existing) {
    await storage.createUser({
      username: "admin",
      password: "ONCONOR285",
      fullName: "Administrador General",
      role: "gerente",
    });
    console.log("[seed] Usuario admin creado exitosamente");
  } else {
    console.log("[seed] Usuario admin ya existe");
  }
}
