# Box Turnos

Sistema de reservas para un box de crossfit. Los alumnos ven la grilla de la semana, cuántos lugares quedan en cada clase y reservan o cancelan su lugar. Los coaches arman la grilla y ven quién viene a cada clase.

- **Backend:** Java 25, Spring Boot 4, Spring Security con JWT, Spring Data JPA, Flyway, PostgreSQL
- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS 4
- **Calidad:** tests de integración con JUnit y MockMvc, CI con GitHub Actions

## Qué se puede hacer

| Alumno | Coach |
| --- | --- |
| Ver las clases de los próximos 7 días, con cupo y lugares libres | Crear clases con día, hora, duración y cupo |
| Reservar un lugar y cancelarlo hasta 2 horas antes | Ver la lista de anotados de cada clase |
| Ver sus próximos turnos | Borrar clases |

Para probarlo sin registrarse hay dos cuentas de demo (contraseña `demo1234`): `alumno@box.demo` y `coach@box.demo`. La pantalla de ingreso tiene un botón para cada una.

## Arquitectura

```
Next.js (Vercel)  --HTTP + JWT-->  API Spring Boot  --JPA-->  PostgreSQL
   páginas de cliente                 /api/auth                  users
   sesión en localStorage             /api/classes               gym_classes
                                      /api/me                    bookings
                                      /api/admin  (solo coach)
```

- **Login sin sesiones en el servidor.** Al ingresar, la API firma un JWT (HS256) con el id del usuario y su rol. El front lo manda en cada pedido y Spring Security lo valida. `/api/admin/**` exige el rol `ADMIN`.
- **Reglas de reserva en el servicio** (`BookingService`): no se puede reservar una clase que ya empezó, reservar dos veces la misma ni pasarse del cupo; solo se cancela hasta 2 horas antes.
- **Sin sobreventa.** Al reservar, la fila de la clase se bloquea (`PESSIMISTIC_WRITE`) mientras se cuentan los lugares, así dos personas no pueden quedarse con el último lugar al mismo tiempo. Además, una restricción `unique (user_id, class_id)` en la base impide reservas duplicadas.
- **Esquema versionado con Flyway** (`backend/src/main/resources/db/migration`). Hibernate solo valida que las entidades coincidan con las tablas.
- **Errores legibles.** Las respuestas de error siguen RFC 9457 (`ProblemDetail`) con un `detail` en castellano que el front muestra tal cual.
- **Horario del box.** Las fechas se guardan en UTC y se muestran en hora de Buenos Aires.
- **Datos de demo.** Al arrancar se crean las cuentas de demo y dos semanas de clases. Todas las noches se suman los días que faltan, así la demo nunca queda vacía.

### API

| Método | Ruta | Acceso |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login` | Público |
| GET | `/api/classes?from=YYYY-MM-DD&days=7` | Público (con sesión indica tus reservas) |
| POST / DELETE | `/api/classes/{id}/booking` | Con sesión |
| GET | `/api/me`, `/api/me/bookings` | Con sesión |
| POST / PUT / DELETE | `/api/admin/classes[/{id}]` | Coach |
| GET | `/api/admin/classes/{id}/attendees` | Coach |

## Correrlo en local

Necesitás Java 25 y Node.js 24. No hace falta instalar una base de datos: en local la API usa H2 en memoria en modo PostgreSQL, con las mismas migraciones.

```bash
# Terminal 1: API en http://localhost:8080
cd backend
./mvnw spring-boot:run

# Terminal 2: web en http://localhost:3000
cd frontend
npm install
npm run dev
```

Tests del backend:

```bash
cd backend
./mvnw test
```

## Publicarlo

**Base de datos:** una base PostgreSQL (por ejemplo, el plan gratis de Neon).

**API:** el `backend/Dockerfile` sirve para Render, Railway o Fly.io. Variables de entorno:

| Variable | Ejemplo |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | `prod` |
| `DATABASE_URL` | `jdbc:postgresql://host/db?sslmode=require` |
| `DATABASE_USERNAME` / `DATABASE_PASSWORD` | los de la base |
| `JWT_SECRET` | una cadena aleatoria de al menos 32 caracteres |
| `CORS_ORIGINS` | la URL del front, por ejemplo `https://box-turnos.vercel.app` |
| `SEED_DEMO_DATA` | `true` para la demo pública, `false` para uso real |

Con el perfil `prod` la API no arranca sin `JWT_SECRET`.

**Web:** importar la carpeta `frontend` en Vercel con la variable `NEXT_PUBLIC_API_URL` apuntando a la API.

---

Hecho por Sofía Ibarra.
