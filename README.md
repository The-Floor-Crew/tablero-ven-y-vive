# Tablero Ven y vive

Página estática con acceso por usuario y contraseña. Las metas y los resultados están cifrados.

- `index.html`: pantalla de acceso y tablero cifrado.
- `datos.enc.json`: resultados cifrados.
- `actualiza.mjs`: trae los resultados de Meta (sin gasto ni costos) y los cifra con la llave pública.

La actualización automática necesita dos secretos en Settings → Secrets and variables → Actions:
`META_TOKEN` (permiso `ads_read`) y `META_ACCOUNT_ID` (solo números).

No suba aquí la contraseña, el token ni datos sin cifrar.
