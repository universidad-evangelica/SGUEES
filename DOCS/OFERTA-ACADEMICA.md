# Oferta académica y asignaturas compartidas

El mantenimiento está en **Académicos → Matrícula → Oferta académica**. Matrícula contiene solamente Ciclos académicos por área y Oferta académica; Infraestructura y aulas permanece en Opciones Generales.

## Una oferta por asignatura

Cada asignatura tiene una sola configuración por empresa, sede y período. Se guarda su asignatura de origen, fechas, aula principal, cupo, estado, horarios y asignaturas compartidas. No existe numeración de grupos ni se crean secciones de clase.

La misma asignatura no puede estar en otra oferta de la sede y período, incluyendo su participación como compartida. Si ya está ofertada, la pantalla permite consultar o editar la configuración existente. El control también se aplica en el procedimiento de guardado y ante solicitudes concurrentes.

## Selección

El orden es sede → año → período → facultad → carrera → asignatura, distribuido en tres pasos: Período, Carrera y Asignatura. La asignatura se elige desde un listado buscable. Cambiar una selección limpia las dependientes. Se puede volver a consultar toda la oferta de la carrera.

Solo se muestran contextos habilitados con sede, facultad y carrera participantes y activas. La carrera debe estar vigente al inicio del calendario. Las asignaturas deben estar activas, con periodicidad y modalidad configuradas para poder ofertarlas. El período muestra su área académica para distinguir calendarios con el mismo año y número.

## Asignaturas comunes y carreras

Se reutiliza la estructura existente:

- `ACA_ASIGNATURAS_COMUNES`: concepto común, código, periodicidad y estado.
- `ACA_ASIGNATURAS_COMUNES_DETALLES`: asignaturas concretas de las carreras vinculadas al concepto.
- `ACA_ASIGNATURAS_COMUNES_BITACORA`: historial de las asociaciones del catálogo.
- `V_ACA_ASIGNATURAS_COMUNES` y `PRAL_DATA_ACA_ASIGNATURAS_COMUNES_ASIGNATURAS`: consulta del catálogo y sus asignaturas.

El concepto común no cambia la carrera de origen de las materias. La oferta toma sus opciones de esas asociaciones existentes y permite seleccionar explícitamente cuáles participarán. No se comparte automáticamente por coincidencia del nombre ni se agregan carreras arbitrarias.

Las participantes deben tener modalidad y periodicidad compatibles y su carrera debe participar en el período y sede seleccionados. Cada participante conserva su identidad curricular y comparte las fechas, cupo y horarios de la oferta.

La pantalla muestra el nombre de la asignatura común. Si no existe relación, indica que debe configurarse en Asignaturas comunes. Si existe pero no hay candidatas elegibles en el contexto seleccionado, muestra ese diagnóstico. Las vinculaciones que dejan de estar disponibles se conservan para consulta y deben corregirse antes de guardar.

## Fechas, aula y horarios

Las fechas deben estar dentro del calendario del período. Se permite una duración menor a la periodicidad; el máximo es la fecha inicial más los meses de la asignatura, menos un día, utilizando meses calendario. El formulario propone el fin máximo limitado por el cierre del período y permite acortarlo.

El cupo inicial se toma de la capacidad del aula principal al guardar. Después queda almacenado en la oferta y puede ajustarse. Cambiar la capacidad del aula no modifica automáticamente las ofertas existentes.

Cada oferta tiene entre uno y cien horarios, con día y horas inicial y final. El día debe ocurrir dentro de sus fechas. Los horarios heredan el aula principal mientras no se indique otra. Se permiten aulas alternativas de menor capacidad. Se validan superposiciones dentro de la oferta y cruces de aulas con otras ofertas activas, considerando días, fechas y horas. Los intervalos consecutivos son válidos.

## Estructura y arquitectura

- `ACA_OFERTA_ACADEMICA`: configuración única de la oferta, auditoría y versión de concurrencia.
- `ACA_OFERTA_ACADEMICA_HORARIOS`: días, horas y aula alternativa opcional.
- `ACA_OFERTA_ACADEMICA_ASIGNATURAS`: asignaturas adicionales seleccionadas para la oferta.
- `ACA_OFERTA_ACADEMICA_BITACORA`: operaciones con usuario, estación, fecha y detalle anterior y posterior.

Las lecturas utilizan `V_ACA_OFERTA_ACADEMICA_CONTEXTO`, `V_ACA_OFERTA_ACADEMICA_AULAS`, `V_ACA_OFERTA_ACADEMICA`, `V_ACA_OFERTA_ACADEMICA_HORARIOS`, `V_ACA_OFERTA_ACADEMICA_ASIGNATURAS`, `PRAL_DATA_ACA_OFERTA_ACADEMICA_CATALOGOS` y `PRAL_DATA_ACA_OFERTA_ACADEMICA`. El guardado completo se realiza en `PRAL_MTTO_ACA_OFERTA_ACADEMICA`, con transacción, validaciones y auditoría.

API: Controller → Service → Repository → framework. SPA: Component → Service → Repository → CData. Las consultas de detalle son secuenciales sobre la conexión mutable del framework y verifican la versión de la cabecera antes y después de leer los hijos. Un guardado desactualizado se rechaza y conserva la edición local.

La opción de permisos es `/aca-oferta-academica`. GET `ACA_OFERTA_ACADEMICA/Catalogos`, `/Ofertas` y `/Detalle` requieren R. POST `/Ofertas` requiere C y PUT `/Ofertas`, U. La empresa y el usuario provienen de la sesión. Las acciones se alinean a la izquierda y la pantalla utiliza el ancho disponible.

## Profesor por horario

Cada horario permite seleccionar un empleado de la empresa como profesor. Por ahora el catálogo incluye todos los empleados, sin filtrar por puesto ni exigir contrato vigente. Se consulta únicamente código y nombre; los datos de General y Contratación se mantienen en lectura.

«Profesor para todos los horarios» y «Aplicar a todos» permiten completar las filas de una vez. Se puede cambiar o retirar la selección individualmente. Las ofertas existentes conservan sus horarios y quedan sin profesor hasta que se configure.

La referencia se guarda en `ACA_OFERTA_ACADEMICA_HORARIOS.CORR_EMPLEADO`, vinculada a la empresa del horario. La asignación es opcional en esta fase. El guardado rechaza empleados de otra empresa y cruces con otras ofertas activas, considerando día, horas y fechas, incluso entre sedes. Los cambios quedan en la bitácora y usan la versión de la oferta. Las asignaturas compartidas utilizan el mismo profesor de cada horario.

`V_ACA_OFERTA_ACADEMICA_PROFESORES` obtiene el catálogo desde `GEN_EMPLEADO` y `GEN_PERSONA_NATURAL`. Se expone mediante el tipo `PROFESORES` del catálogo académico existente. La validación de puesto queda pendiente.
