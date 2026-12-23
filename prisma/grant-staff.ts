/**
 * Asigna un rol de personal a una cuenta existente (la persona primero crea su cuenta en /registro
 * o con Google). Uso:
 *   npm run staff:grant -- correo@dominio.pe ADMINISTRADORA
 *   npm run staff:grant -- correo@dominio.pe OPERADOR
 *   npm run staff:grant -- correo@dominio.pe REPARTIDOR
 *   npm run staff:grant -- correo@dominio.pe CLIENTE   (retira el acceso al panel)
 * La primera administradora se crea así; las siguientes se gestionan desde Panel → Usuarios.
 */
import "dotenv/config"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../src/generated/prisma/client"

const [email, role] = process.argv.slice(2)
const ROLES = ["CLIENTE", "REPARTIDOR", "OPERADOR", "ADMINISTRADORA"] as const

async function main() {
  if (!email || !ROLES.includes(role as (typeof ROLES)[number])) {
    console.error("Uso: npm run staff:grant -- correo@dominio.pe ADMINISTRADORA|OPERADOR|REPARTIDOR|CLIENTE")
    process.exit(1)
  }
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL! }) })
  const profile = await db.profile.findUnique({ where: { email: email.toLowerCase() } })
  if (!profile) {
    console.error(`No existe una cuenta con ${email}. La persona debe registrarse e iniciar sesión una vez.`)
    process.exit(1)
  }
  await db.$transaction([
    db.profile.update({ where: { id: profile.id }, data: { role: role as (typeof ROLES)[number], isActive: true } }),
    db.auditLog.create({
      data: { action: "personal.rol", entity: "perfil", entityId: profile.id, before: { rol: profile.role }, after: { rol: role, via: "cli" } },
    }),
  ])
  console.log(`${email} ahora tiene el rol ${role}.`)
  await db.$disconnect()
}

main()
