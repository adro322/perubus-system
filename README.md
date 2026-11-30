# PeruBus Cargo

Sistema web de gestión logística y trazabilidad de encomiendas para **PeruBus S.A.**
Proyecto del curso Herramientas de Desarrollo (Grupo 4).

El sistema permite registrar y cotizar encomiendas, emitir comprobantes y etiquetas QR, armar manifiestos de carga por bus y ruta, actualizar el estado logístico de cada envío y ofrecer a los clientes un portal de autogestión para seguir sus envíos.

## Funcionalidades por versión

| Versión | Release | Alcance |
|---|---|---|
| v1.0 | Remitente y Destinatario | Registro de encomiendas con remitente y destinatario (RF-01), cotizador de tarifas (RF-02) y login de empleados (RF-09). |
| v2.0 | Despacho e Integración | Autocompletado de DNI/RUC con API externa, pago simulado, rediseño de la interfaz, impresión en PDF y manifiesto de carga (RF-07). |
| v3.0 | Portal de Autogestión | Portal del cliente con tracking detallado (RF-05), actualización de estados (RF-06), control de acceso por roles, cuentas del portal generadas en ventanilla, comprobantes, incidencias y estadísticas. |
| v4.0 | Cierre Operativo | Etiquetas QR imprimibles (RF-03), validación estricta de DNI/RUC, celular y peso, y configuración de despliegue con Docker. |

### Roles del personal

| Rol | Acceso |
|---|---|
| Administrador y Supervisor | Acceso total: manifiestos, estados, clientes, personal y reportes. |
| Agente de carga (ventanilla) | Registro y cotización de encomiendas, cobro, registro de clientes y accesos al portal. |
| Operario de almacén | Historial, actualización de estados y asignación de encomiendas a manifiestos. |
| Cliente | Solo el Portal de Clientes (`/portal`). |

Los permisos se validan en el servidor: una petición sin sesión responde `401` y una petición con un rol no autorizado responde `403`.

## Tecnologías

- **Backend:** Java 21, Spring Boot 4.1, Spring Data JPA (Hibernate), Maven.
- **Frontend:** React 19, TypeScript, Vite, Axios, React Router.
- **Base de datos:** PostgreSQL (Supabase).
- **Despliegue:** Docker y Docker Compose (Nginx para el frontend).
- **API externa:** Decolecta, para consultar DNI (RENIEC) y RUC (SUNAT).

## Estructura del repositorio

```
perubus-system/
├── backend/            API REST con Spring Boot (puerto 8080)
│   ├── src/main/java/com/perubusSystem/perubus_system/
│   │   ├── controller/   Endpoints REST
│   │   ├── service/      Lógica de negocio
│   │   ├── model/        Entidades JPA
│   │   ├── repository/   Acceso a datos
│   │   ├── dto/          Objetos de entrada y salida
│   │   └── seguridad/    Roles, sesión y límite de intentos
│   ├── .env.example
│   └── Dockerfile
├── frontend/           Aplicación React + Vite (puerto 5173 en desarrollo)
│   ├── .env.example
│   ├── nginx.conf
│   └── Dockerfile
├── database/           Scripts y documentación de la base de datos
├── compose.yaml        Orquestación con Docker Compose
├── DEPLOYMENT.md       Guía de despliegue (Vercel y Railway)
└── Herramientas Desarrollo 2 - PROYECTO.docx   Documento final del proyecto
```

## Requisitos

Para ejecutar en local sin Docker:

- Java 21 (JDK)
- Node.js 20 o superior
- Una base de datos PostgreSQL (por ejemplo, un proyecto de Supabase)
- Git

Para ejecutar con Docker: solo Docker Desktop.

## Configuración

### 1. Clonar el repositorio

```bash
git clone https://github.com/adro322/perubus-system.git
cd perubus-system
```

### 2. Variables de entorno del backend

Copia el archivo de ejemplo y completa tus datos. El archivo `.env` está ignorado por git: **nunca subas tus claves al repositorio**.

```bash
cp backend/.env.example backend/.env
```

| Variable | Descripción |
|---|---|
| `DB_URL` | URL JDBC de PostgreSQL, por ejemplo `jdbc:postgresql://host:5432/postgres?sslmode=require` |
| `DB_USERNAME` / `DB_PASSWORD` | Credenciales de la base de datos |
| `DECOLECTA_TOKEN` | Token de Decolecta para autocompletar DNI/RUC (opcional: sin él, los datos se escriben a mano) |
| `FRONTEND_ORIGIN` | Origen del frontend permitido por CORS. `http://localhost:5173` en desarrollo local; `http://localhost:3000` con Docker |
| `JPA_DDL_AUTO` | `update` en desarrollo, para que Hibernate cree las tablas y columnas nuevas |
| `PORT` | Puerto del backend (por defecto `8080`) |
| `SESSION_COOKIE_SECURE` / `SESSION_COOKIE_SAME_SITE` | Configuración de la cookie de sesión (`false` / `strict` en local) |

> **Importante para desarrollo local sin Docker:** el ejemplo trae `FRONTEND_ORIGIN=http://localhost:3000`, que es el puerto de Docker. Si levantas el frontend con `npm run dev` (puerto 5173), cámbialo a `http://localhost:5173` o elimina esa línea. De lo contrario, el navegador bloqueará las peticiones por CORS.

### 3. Variables de entorno del frontend (opcional)

El frontend apunta por defecto a `http://localhost:8080`. Solo necesitas este archivo si el backend está en otra dirección:

```bash
cp frontend/.env.example frontend/.env
```

| Variable | Descripción |
|---|---|
| `VITE_API_URL` | Dirección del backend, sin `/api` al final |

No pongas claves ni contraseñas en variables `VITE_`: se incluyen en el código que descarga el navegador.

## Ejecución en local (sin Docker)

Abre dos terminales.

**Terminal 1: backend**

```bash
cd backend
./mvnw spring-boot:run
```

En Windows PowerShell, si `./mvnw` no funciona, usa `.\mvnw spring-boot:run`. Espera el mensaje `Started PerubusSystemApplication`. La API queda en `http://localhost:8080`.

**Terminal 2: frontend**

```bash
cd frontend
npm install
npm run dev
```

Abre `http://localhost:5173`.

| Ruta | Pantalla |
|---|---|
| `/` | Login del personal |
| `/dashboard` | Panel del personal (según el rol) |
| `/portal` | Portal de Clientes |

## Ejecución con Docker

Desde la raíz del repositorio, con Docker Desktop abierto y el archivo `backend/.env` creado:

```bash
docker compose up --build
```

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8080`

Comandos útiles:

```bash
docker compose ps        # ver el estado de los contenedores
docker compose logs -f   # ver los registros en vivo
docker compose down      # detener y eliminar los contenedores
```

Docker Compose ya configura `FRONTEND_ORIGIN=http://localhost:3000` y `JPA_DDL_AUTO=update` para el backend.

> **Windows:** si la construcción falla con `exit code 135`, ejecuta antes, en la misma ventana de PowerShell:
>
> ```powershell
> $env:COMPOSE_BAKE='false'
> $env:DOCKER_BUILDKIT='0'
> docker compose up --build
> ```

## Primer uso

- **Primer administrador:** si la base de datos no tiene ningún usuario, el primer registro en `/register` se crea siempre como administrador. A partir de ahí, solo un administrador o supervisor puede registrar personal (pantalla **Personal**).
- **Cuentas de clientes:** se generan desde ventanilla (**Nuevo Cliente** o **Accesos al portal**). El sistema muestra una clave temporal una sola vez y el cliente debe cambiarla en su primer ingreso al portal.

## Pruebas

```bash
cd backend
./mvnw clean test
```

Se recomienda `clean` para que Maven recompile todo y no use clases antiguas. La prueba `PerubusSystemApplicationTests` arranca la aplicación completa, así que necesita el archivo `backend/.env` con una base de datos accesible.

Para revisar el frontend:

```bash
cd frontend
npm run lint
npm run build
```

## Despliegue

La guía para producción (frontend en Vercel y backend en Railway) está en [DEPLOYMENT.md](DEPLOYMENT.md).

## Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| `Schema validation: wrong column type ... found [numeric] ... expecting [decimal(10,2) (Types#FLOAT)]` al arrancar | `JPA_DDL_AUTO` no está definido y el backend usa `validate` por defecto | Agrega `JPA_DDL_AUTO=update` a `backend/.env` (desarrollo) |
| El navegador muestra `blocked by CORS policy` | `FRONTEND_ORIGIN` no coincide con el puerto del frontend, o el backend en ejecución es una versión antigua sin esa ruta (un 404 sin cabeceras CORS se ve como error de CORS) | Revisa `FRONTEND_ORIGIN` y reinicia el backend |
| `Port 8080 was already in use` | Ya hay otro backend en ejecución | Detén el proceso anterior (`Ctrl + C` en su terminal) |
| El panel vuelve al login | La sesión del personal expiró (30 minutos) | Inicia sesión otra vez |

## Equipo (Grupo 4)

- Quispe Orihuela, Fernando Gabriel
- Quispe Hueyta, Andre Edgardo
- Llacctahuaman Curo, Felix David
- Valentín Garay, José Alberto
- Zuloaga Aybar, Adriano Alonso

### Flujo de trabajo con Git

Cada versión tiene su rama de integración (`v1.0`, `v2.0`, `v3.0`, `v4.0`) y `main` contiene la versión estable entregada. Cada funcionalidad se desarrolla en una rama propia (`feature/...` para funcionalidades nuevas, `fix/...` para correcciones) y se integra mediante Pull Requests revisados por el equipo.
