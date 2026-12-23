-- Rol del personal que reparte: solo ve y actualiza los repartos del día (decisión 0014).
-- Aditiva: no cambia el rol de ninguna cuenta existente.
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'REPARTIDOR' BEFORE 'OPERADOR';
