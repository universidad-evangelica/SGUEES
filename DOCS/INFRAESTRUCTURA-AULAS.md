# Infraestructura y aulas

El mantenimiento está en **Académicos → Opciones generales → Infraestructura y aulas**. Organiza las instalaciones físicas de cada sede, sus niveles y las aulas que utilizan las facultades.

## Pantalla

- **Aulas y espacios:** filtrar por sede e instalación; consultar código, nombre, nivel, capacidad, disponibilidad y estado.
- **Instalaciones y niveles:** registrar edificios, canchas y chalets; abrir «Niveles» para crear o editar las plantas de una instalación. El número de nivel es manual: cero puede representar planta baja y los negativos, sótanos.
- **Categorías:** mantener los tipos de instalación e indicar si sus aulas requieren nivel. Las categorías iniciales son Edificio, Cancha y Chalet.

Los listados tienen búsqueda, filtros, paginación y desplazamiento. «Mostrar inactivos» permite consultar registros retirados de uso. Los botones de acción se alinean a la izquierda y se distribuyen en varias líneas en pantallas pequeñas.

La edición se abre separada del listado. «Guardar» registra los cambios y actualiza la información; «Cancelar» conserva el registro anterior y confirma el descarte cuando hay modificaciones pendientes. La navegación protege la edición sin guardar.

## Flujo de registro

1. Revisar o crear la categoría.
2. Registrar la instalación con sede, categoría, nombre, ubicación, observaciones y estado. Indicar la cantidad de niveles: al guardar se crean automáticamente «Nivel 1», «Nivel 2» y así sucesivamente, en la misma transacción.
3. Abrir «Niveles» para consultar o renombrar las plantas. Aumentar la cantidad crea o reactiva niveles; reducirla retira primero los niveles superiores sin aulas asociadas. Se conservan los nombres y el historial. Si faltan niveles vacíos, se rechaza el cambio completo.
4. Crear el aula: elegir sede, instalación, nivel si es requerido; registrar código, nombre, capacidad, ubicación, observaciones, disponibilidad y estado.

El nivel siempre debe pertenecer a la instalación.

## Códigos automáticos de instalación

El procedimiento genera las iniciales del nombre, omite conectores como «de», «del», «la», «las», «el», «los», «y» y «en», normaliza acentos y agrega un consecutivo por empresa y sede.

Ejemplos: Edificio Administrativo Food Court → `EAFC01`; Edificio de Medicina → `EM01`; Cancha principal → `CP01`. Si las iniciales ya están utilizadas, se asigna el siguiente consecutivo libre. La generación se protege mediante un bloqueo transaccional para evitar colisiones entre usuarios.

El código se confirma al guardar y no cambia al renombrar la instalación. Los códigos de categoría y aula se ingresan manualmente, con letras, números, guion o guion bajo, hasta 30 caracteres.

## Estado y disponibilidad

«Activo» controla la utilización del registro en el catálogo. «Disponibilidad» admite Disponible, Mantenimiento y Fuera de servicio. Una instalación o aula puede seguir activa y estar temporalmente en mantenimiento.

Este mantenimiento describe infraestructura; no determina ocupación por horario ni crea reservas.

## Estructura de datos

| Tabla | Contenido |
|---|---|
| `ACA_INFRAESTRUCTURA_CATEGORIAS` | Empresa, identificador, código, nombre, requisito de nivel, estado y auditoría. |
| `ACA_INFRAESTRUCTURA` | Empresa, identificador, sede, categoría, código automático, nombre, ubicación, observación, disponibilidad y estado. |
| `ACA_INFRAESTRUCTURA_NIVELES` | Empresa, identificador, instalación, número, nombre y estado. |
| `ACA_AULAS` | Empresa, identificador del aula, instalación, nivel opcional, código, nombre, capacidad, ubicación, observación, disponibilidad y estado. |
| `ACA_AULAS_FACULTADES` | Facultades asociadas al aula. |
| `ACA_INFRAESTRUCTURA_BITACORA` | Entidad, identificador, operación, valores anteriores y posteriores, usuario, estación y fecha. |

Las cuatro tablas principales tienen llave primaria compuesta por `CORR_EMPRESA` y el identificador del registro. En `ACA_AULAS` es `(CORR_EMPRESA, CORR_AULA)`. Las asociaciones usan empresa, aula y facultad. Los registros principales tienen versión de concurrencia y usuario, estación y fechas de creación y modificación.

Las lecturas utilizan `V_ACA_INFRA_SEDES`, `V_ACA_INFRA_FACULTADES`, `V_ACA_INFRA_CATEGORIAS`, `V_ACA_INFRA_INSTALACIONES`, `V_ACA_INFRA_NIVELES` y `V_ACA_AULAS`.

Las escrituras se realizan mediante `PRAL_MTTO_ACA_INFRA_CATEGORIA`, `PRAL_MTTO_ACA_INFRA_INSTALACION`, `PRAL_MTTO_ACA_INFRA_NIVEL` y `PRAL_MTTO_ACA_AULAS`. La función `ACA_FN_INFRA_CODIGO_BASE` obtiene las iniciales utilizadas para el código de instalación.

## Validaciones

- Empresa y usuario de la sesión; no se acepta una empresa arbitraria enviada en el formulario.
- Nombre obligatorio de hasta 200 caracteres, ubicación de hasta 250 y observación de hasta 1000.
- Capacidad entera entre 1 y 100000, únicamente en aulas.
- Cantidad de niveles entre 0 y 200; al menos uno en instalaciones activas cuya categoría requiere nivel. El listado muestra la cantidad de niveles activos, calculada desde sus registros.
- Los cambios individuales de niveles actualizan también la versión de la instalación para detectar ediciones simultáneas.
- Sede y categoría válidas; instalaciones y niveles activos para habilitar un aula.
- El alta y modificación de aulas no requieren facultad. Las asociaciones históricas se conservan y no se usan como filtro ni se muestran en el formulario.
- Nivel de la misma instalación; obligatorio cuando lo exige la categoría.
- Código de instalación único por empresa y sede; código de aula único dentro de la instalación; número de nivel único dentro de su instalación.
- Una instalación con niveles o aulas conserva su sede. Un nivel conserva su instalación.
- No se desactiva una categoría con instalaciones activas, una instalación con niveles o aulas activos, ni un nivel con aulas activas.
- Las actualizaciones requieren la versión leída. Un conflicto conserva la edición local y exige actualizar antes de reintentar.

## API y permisos

`ACA_INFRAESTRUCTURA/Catalogos`, `/Instalaciones`, `/Niveles` y `/Aulas` permiten consulta con permiso R. Las rutas `/Categorias`, `/Instalaciones`, `/Niveles` y `/Aulas` reciben POST con permiso C y PUT con permiso U, bajo la opción `/aca-infraestructura-aulas`.

Se conserva la separación Controller → Service → Repository → framework. La SPA utiliza Component → Service → Repository → CData. Las consultas que comparten una conexión del framework se ejecutan secuencialmente.

La retirada de uso se realiza mediante el estado activo; la pantalla no ofrece eliminación física. Los permisos de usuario se administran desde el mantenimiento de seguridad. Después de una asignación nueva se debe renovar la sesión para recibir la opción.

La barra de acciones sigue el formato de Opciones Generales, con botones a la izquierda y adaptación a pantallas pequeñas.
