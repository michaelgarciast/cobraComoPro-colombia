# CobraComoPro

Herramienta de inteligencia salarial para freelancers colombianos. Calcula cuánto cobrar por hora o por proyecto, estima aportes a seguridad social como independiente, genera cotizaciones profesionales y consulta rangos salariales del mercado con datos de la GEIH del DANE.

Demo: [cobracomopro.vercel.app](https://cobracomopro.vercel.app)

## Características

- **Calculadora freelance** — convierte una aspiración salarial mensual en tarifa por hora y valor total de proyecto, incluyendo prestaciones, vacaciones, imprevistos, retención en la fuente e ICA.
- **Cotizador de aportes (PILA)** — calcula salud, pensión, ARL y caja de compensación para independientes y contratistas, con validación de IBC mínimo y tope de pensión.
- **Generador de cotizaciones** — produce documentos listos para imprimir o exportar a PDF desde el navegador, con plantillas comerciales según la especialidad.
- **Consulta de tarifas del mercado** — explora percentiles por hora, día y mes según ocupación, grupo ocupacional y sector económico.
- **Datos actualizables por pipeline** — las tarifas se regeneran desde microdatos públicos del DANE mediante GitHub Actions.
- **Validación estricta** — schemas con Zod en formularios, API y carga del dataset.

## Cómo funciona

La aplicación es una app SvelteKit desplegada en Vercel. Las páginas interactivas corren en el cliente; el servidor carga los filtros iniciales, expone el endpoint de consulta de tarifas y aplica rate limiting con Upstash Redis.

- El dataset `tarifas-2026.json` se valida con Zod la primera vez que se carga y queda cacheado en memoria para consultas rápidas.
- El endpoint de consulta aplica rate limiting por IP: **120 requests/minuto**.
- Las cotizaciones se imprimen con `window.print()` y estilos optimizados para A4; no hay servicio externo de PDF.
- El pipeline Python en `pipeline/` descarga microdatos GEIH, recalcula percentiles ponderados y abre un PR automático cuando cambia el JSON.

## Estructura del repositorio

```
cobraComoPro-colombia/
├── app/          Aplicación SvelteKit + TypeScript + Tailwind CSS
├── pipeline/     Descarga y generación del dataset GEIH/DANE
├── .github/      Workflows de CI, creación de ramas y actualización de tarifas
├── dev.sh        Servidor de desarrollo en Docker
├── build.sh      Build de producción en Docker
└── create.sh     Scaffold inicial del proyecto en Docker
```

## Puesta en marcha

### Opción recomendada: Docker

**Requisito:** Docker Desktop. No hace falta instalar Bun ni Node en el host.

```bash
./dev.sh
```

Abrir `http://localhost:5173`.

El script monta `./app` dentro del contenedor, instala dependencias si hace falta y levanta Vite con HMR. Carga variables desde `app/.env` si existe; si no, usa `.env.local` en la raíz.

### Opción local: Bun

```bash
cd app
bun install
bun run dev
```

### Variables de entorno

Crear `app/.env` o `.env.local` con:

```env
UPSTASH_REDIS_REST_URL=""
UPSTASH_REDIS_REST_TOKEN=""
```

Se usan para rate limiting del endpoint de consulta. En CI se reemplazan por valores placeholder.

## Comandos

Los comandos de la aplicación se ejecutan desde `app/`. Los scripts de la raíz usan Docker.

| Ubicación | Comando | Qué hace |
| --- | --- | --- |
| Raíz | `./dev.sh` | Dev server en Docker con HMR en `:5173` |
| Raíz | `./build.sh` | Build de producción en Docker |
| `app/` | `bun run dev` | Servidor de desarrollo local |
| `app/` | `bun run check` | `svelte-check` + sincronización de tipos |
| `app/` | `bun run lint` | Prettier + ESLint |
| `app/` | `bun run build` | Build de producción |
| `app/` | `bun run preview` | Preview del build local |
| `app/` | `bun run format` | Formatear el código |

## Stack

| Pieza | Elección |
| --- | --- |
| Framework | SvelteKit 2 + Svelte 5 runes |
| Lenguaje | TypeScript strict |
| Estilos | Tailwind CSS 4 |
| Validación | Zod 4 |
| Runtime/tooling | Bun + Vite |
| Datos | JSON estático generado desde GEIH/DANE |
| Rate limiting | Upstash Redis |
| Deploy | Vercel |
| CI/CD | GitHub Actions |
| Pipeline de datos | Python 3.12 + pandas/numpy |

## Reglas de negocio

### Calculadora freelance

La tarifa por hora parte del sueldo mensual deseado y lo ajusta por costos reales de trabajar como independiente:

```text
tarifa/hora = (sueldo_mensual / 192) × 1.7 × multiplicador_experiencia × 1.2
```

- `192`: horas mensuales asumidas (8 horas × 24 días).
- `1.7`: factor freelance por prestaciones, vacaciones, incapacidades e imprevistos.
- `multiplicador_experiencia`: `1.2`, `1.5`, `1.8` o `2.2` según junior, semi-senior, senior o experto.
- `1.2`: overhead por riesgo y gastos operativos.

Retenciones aplicadas para persona natural que presta servicios independientes:

| Concepto | Tasa | Base |
| --- | ---: | --- |
| Retención en la fuente | 11% | Art. 392 ET |
| ICA Bogotá | 0.966% | Servicios generales |

La calculadora muestra cuánto facturar para recibir el neto deseado después de esas retenciones.

### Aportes a seguridad social

| Concepto | Tasa | Observación |
| --- | ---: | --- |
| Salud (EPS) | 12.5% | Independiente |
| Pensión | 16% | Independiente |
| ARL | 0.522%–6.96% | Según clase de riesgo I–V |
| Caja de compensación | 2% | Voluntaria para independientes; obligatoria para contratistas |

El cotizador valida IBC mínimo de `$1.750.905` y tope de pensión de `$43.772.625`.

## Datos GEIH/DANE

Las tarifas publicadas salen de `app/src/lib/server/data/tarifas-2026.json`, un dataset relacional con sectores económicos, actividades CIIU Rev. 4, grupos ocupacionales, ocupaciones CIUO-08 A.C. y percentiles `p25/p50/p75` por hora, día y mes.

- **Disponible:** combinaciones ocupación × actividad con al menos 30 observaciones.
- **Referencia:** filas agregadas por ocupación para “Todos los sectores”, ponderadas por número de observaciones. Son una aproximación, no percentiles reales.
- **Muestra insuficiente:** combinaciones que no se publican.
- **Etiquetas:** `p25` = baja, `p50` = referencia/mediana, `p75` = alta. No equivalen a junior, medio o senior.
- **Supuestos:** día = 8 horas; mes = 20 días facturables.

### Actualización automática

El workflow `.github/workflows/actualizar-tarifas.yml` corre los días 15 y 20 de cada mes y también manualmente desde **Actions → Actualizar tarifas GEIH → Run workflow**.

1. `pipeline/descargar_mes.py` descarga ZIPs mensuales de la GEIH desde el catálogo de microdatos del DANE.
2. `pipeline/generar_tarifas.py` recalcula percentiles ponderados y reescribe `tarifas-2026.json`.
3. Si el archivo cambia, se abre un PR automático desde `chore/PROJ-104-actualizar-tarifas`.
4. CI valida el schema vía `bun run check`; si el JSON no cumple, el build falla antes de llegar a producción.

Para ejecutarlo manualmente:

```bash
pip install -r pipeline/requirements.txt
python pipeline/descargar_mes.py --carpeta /tmp/datos_2026 --anio 2026
python pipeline/generar_tarifas.py --carpeta /tmp/datos_2026 --anio 2026 \
  --smmlv 1750905 --referencias pipeline/referencias_geih.json \
  --salida app/src/lib/server/data/tarifas-2026.json
cd app && bun run check
```

## Decisiones técnicas

- **Dataset estático validado en servidor:** evita costos y latencia de una base de datos para un catálogo que cambia mensualmente; Zod actúa como contrato del pipeline.
- **Features autocontenidas:** cada módulo (`calculator-freelance`, `calculator-aportes`, `consultation`, `home`) agrupa UI, stores, tipos y utilidades para reducir acoplamiento.
- **Sin IA en el cálculo salarial:** los resultados son determinísticos y auditables; la actualización depende del pipeline de datos, no de un modelo generativo.
- **Plantillas locales de cotización:** los términos comerciales y notas legales viven en el código para que el documento funcione sin backend adicional.
- **Docker como entorno reproducible:** `./dev.sh` y `./build.sh` evitan depender de versiones de Node/Bun instaladas en el host.
- **CI como puerta de calidad:** ramas, títulos de PR y commits se validan junto con tipos, lint y build.

## Git y CI

- `main` se mantiene estable; todo cambio entra por Pull Request.
- Crear ramas desde **Actions → Create branch** con el formato `tipo/PROJ-<id>-descripcion-corta`.
- Commits y títulos de PR con Conventional Commits en minúsculas.
- Antes de abrir PR, ejecutar desde `app/`:

```bash
bun run check
bun run lint
bun run build
```

- CI valida convenciones de rama/commits, instala dependencias con lockfile y corre `check`, `lint` y `build`.
