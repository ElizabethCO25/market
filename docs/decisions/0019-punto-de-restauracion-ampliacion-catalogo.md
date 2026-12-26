# 0012 · Punto de restauración antes de ampliar el catálogo a abarrotes y limpieza

- **Fecha:** 26/12/2026
- **Contexto:** Market vendía solo frutas y verduras. Se inicia la ampliación a abarrotes y productos de limpieza, con carga de catálogo y precios desde la web del proveedor. Elizabeth pidió dejar marcado un punto para poder volver al estado "solo frutas y verduras" si lo necesita.
- **Punto de restauración:** commit `9e5776eef6128d5e6fb7379cb2ad867dd7bf1923` en `main` (PR #35, "Producción: convertir pedido en pedido fijo y docs de lanzamiento"). Es el último commit de `main` antes de esta ampliación, y corresponde a la versión en producción en ese momento.
- **Cómo volver:** `git checkout 9e5776eef6128d5e6fb7379cb2ad867dd7bf1923` para inspeccionar ese estado, o `git revert <rango>` / un nuevo PR que restaure `main` a ese commit si ya se fusionó la ampliación y se decide deshacerla.
- **Nota técnica:** esta sesión no pudo crear un tag de git (`git push` de un tag y la API de refs de GitHub están bloqueados para esta sesión, que solo puede empujar a la rama de trabajo del hilo). Si se quiere un tag real (`v1-frutas-y-verduras`) en el repositorio, alguien con acceso completo puede crearlo apuntando al commit de arriba: `git tag v1-frutas-y-verduras 9e5776eef6128d5e6fb7379cb2ad867dd7bf1923 && git push origin v1-frutas-y-verduras`.
