# Tablero Ven y vive

Página estática con acceso por usuario y contraseña. Las metas y los resultados están cifrados.

- `index.html`: pantalla de acceso y tablero cifrado.
- `datos.enc.json`: resultados cifrados que se cargan a mano. La actualización automática nunca lo toca.
- `actualiza.mjs`: trae los resultados de Meta (sin gasto ni costos) y los guarda cifrados en `meta.enc.json`.
- `tiktok.mjs`: trae los resultados de TikTok (sin gasto ni costos) y los guarda cifrados en `tiktok.enc.json`.
- `cifrar.mjs`: cifra con la llave pública.

Al abrir el tablero se juntan los tres archivos: de Meta se usa el corte más reciente entre el manual y el automático, los datos de otros canales cargados a mano se conservan, y lo automático de TikTok llega aparte, en `tiktok_auto`.

La actualización automática necesita estos secretos en Settings → Secrets and variables → Actions:

- `META_TOKEN` (permiso `ads_read`) y `META_ACCOUNT_ID` (solo números).
- `TIKTOK_TOKEN` (permiso de lectura de reportes) y `TIKTOK_ADVERTISER_ID` (solo números).

Si faltan los de una red, esa red no se actualiza y la otra sigue funcionando.

No suba aquí la contraseña, los tokens ni datos sin cifrar.
