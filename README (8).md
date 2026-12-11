# Mis sistemas

Un solo repositorio con dos aplicaciones web **independientes**. Al abrir el sitio aparece una pantalla para elegir a cuál entrar.

| Carpeta | Aplicación | Datos |
|---|---|---|
| `prestamos/` | Control de préstamos (UnidadP) | Supabase, proyecto `UnidadP` |
| `tienda/` | Mi tienda (inventario, ventas, clientes) | Supabase, proyecto de la tienda |

No comparten código, usuarios ni bases de datos. Cada una tiene su propio `config`, su propia documentación y se puede actualizar sin tocar la otra.

## Estructura

```
index.html      pantalla para elegir la aplicación (sin Supabase)
prestamos/      aplicación de préstamos completa (ver prestamos/README.md)
tienda/         aplicación de tienda completa
tienda/docs/    documentación de la tienda
```

## Direcciones (GitHub Pages)

- Selector: `https://mgarzacuna90.github.io/UnidadP/`
- Préstamos: `https://mgarzacuna90.github.io/UnidadP/prestamos/`
- Tienda: `https://mgarzacuna90.github.io/UnidadP/tienda/`
- Catálogo público de la tienda: `https://mgarzacuna90.github.io/UnidadP/tienda/catalogo.html`

> `prestamos/README.md` y `prestamos/CLAUDE.md` conservan el texto original y siguen mencionando la dirección anterior (`.../UnidadP`); ahora esa dirección muestra el selector.

## Cómo actualizar una aplicación

1. Entra a la carpeta de esa aplicación en GitHub (`prestamos/` o `tienda/`).
2. Add file → Upload files, sube solo los archivos cambiados (respeta las subcarpetas).
3. Préstamos: cambia `VERSION_APP` en `prestamos/index.html`. Tienda: sube el número `?v=` del archivo cambiado en `tienda/index.html`.
4. Recarga con Ctrl+F5 y comprueba.

Cada aplicación se actualiza sola: subir archivos a una carpeta no afecta a la otra.

## Respaldos

Los datos **no** están en este repositorio, están en Supabase (un proyecto por aplicación). Respáldalos desde cada app (Configuración → respaldo) y guarda esos archivos fuera de GitHub. Nunca subas respaldos, contraseñas ni claves `service_role` aquí.

## Si algo sale mal

Cada aplicación se puede restaurar subiendo de nuevo la versión anterior de sus archivos (GitHub guarda el historial: pestaña *History* de cada archivo → Revert). Los datos no se ven afectados por cambios al código.
