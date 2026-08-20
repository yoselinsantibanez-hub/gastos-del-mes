# Mi Balance

App web móvil para registrar ingresos, gastos y traspasos entre cuentas. Funciona sin conexión y guarda los datos únicamente en el dispositivo mediante `localStorage`.

## Abrir

Para probarla rápidamente, abre `index.html` en Chrome, Edge o Firefox.

Para instalarla como app y habilitar el funcionamiento sin conexión, sírvela desde esta carpeta con un servidor local. Por ejemplo, si tienes Python:

```powershell
python -m http.server 8080
```

Luego abre `http://localhost:8080` y usa la opción **Instalar aplicación** del navegador.

## Datos

- Los movimientos se guardan solo en el navegador actual.
- Usa **Configuración → Guardar copia de seguridad** para respaldarlos en JSON.
- La exportación CSV incluye todos los movimientos del mes seleccionado y es compatible con Excel en configuración regional chilena.
