# Ranking de becas internas 2027

## Alcance y activación

La adaptación toma como referencia «Parametrosranking becas UEES 2027», identificado como propuesta técnica. Se preparan cinco formularios independientes en borrador: Escasos Recursos, Alto Rendimiento, Deportiva, Discapacidad y Proyecto Moisés. No se publican ni se cambian las asignaciones vigentes durante esta preparación.

Las solicitudes existentes conservan su versión, respuestas, documentos, puntajes y estados. Los cuatro estados del trámite no cambian. Los resultados del ranking no otorgan ni rechazan una beca automáticamente.

## Distribución de los puntos

| Beca | Distribución máxima |
| --- | --- |
| Escasos Recursos y Discapacidad | Ingreso 40; dependientes 20; integrantes 5; generadores de ingreso 5; vivienda 10; promedio de bachillerato 10; prueba 10. |
| Alto Rendimiento | Primer año 35; segundo año 35; PAES o AVANZO 30. |
| Deportiva | Tiempo federado 20; nivel competitivo 30; mayor logro 30; bachillerato o CUM verificado 20. |
| Proyecto Moisés | Bachillerato 60; PAES 40, o AVANZO numérico 30 más conceptual 10. |

Movilidad, alojamiento, responsable de gastos, documentos, cargos e información institucional no suman puntos. Los rangos y las condiciones se conservan en la configuración del perfil de cada versión. Los valores se administran desde «Puntajes», sin valores de evaluación incrustados en C# o TypeScript.

## Respuestas, requisitos y revisión

El cálculo distingue entre puntaje parcial, puntaje final y cumplimiento de requisitos. Una respuesta faltante o un resultado no presentado queda pendiente; no se interpreta como una respuesta valorada en cero. Un valor contestado que corresponde a cero sí se registra como cero.

Los requisitos documentales y reglamentarios siguen requiriendo revisión del analista. El convenio de Moisés no se acredita por escribir el nombre de una iglesia. El CUM declarado necesita su verificación. Los casos de vivienda «Otra situación» y de campeón UEES no federado conservan su puntuación pendiente; no se les asignan puntos por suposición.

Para Moisés con tres años de bachillerato se promedian los puntajes anuales y se multiplican por dos, con máximo de 60. PAES y AVANZO son alternativas; no se suman ambas pruebas. En Alto Rendimiento, AVANZO numérico solo puntúa con nivel conceptual Superior. La propuesta utiliza PAES mínimo de 9 en esta beca; no se cambia el requisito del catálogo histórico.

## Compatibilidad e impacto previsto

- Se reutiliza `ACA_SP_BECA_EVALUACION_RECALCULAR` como punto de entrada. Solo las versiones que tienen perfil nuevo utilizan el motor nuevo; las otras siguen la evaluación anterior.
- Se conservan las rutas, contratos y permisos de API, los servicios y repositorios del framework, y los tipos de respuesta que ya interpretan SGUEES y SIS-Admisión.
- Se agregan configuración y resultados de evaluación por versión. No se alteran las tablas de estudiantes ni las conexiones.
- Las vistas y el JSON de resultados conservan sus campos. Para las versiones nuevas, su clasificación refleja respuestas o verificaciones pendientes en vez de declarar automáticamente baja viabilidad.
- Las preguntas nuevas utilizan opciones, números y documentos ya soportados por los formularios: tipo de discapacidad, nivel competitivo, mayor logro, CUM y vía de ingreso/deportiva.

## Validación requerida antes de publicar

Verificar límites de cada rango; puntajes máximos de 100; falta de respuestas; elección PAES/AVANZO; AVANZO no Superior; tercero de bachillerato; CUM sin verificar; campeón UEES sin federación; dependencias y documentos. Comprobar que solicitudes y asignaciones anteriores no cambien y que API/SPA sigan compilando.

La publicación y asignación se realizan con los mantenimientos existentes cuando se revisen los borradores. Los scripts ejecutados y las evidencias técnicas se conservan fuera del repositorio conforme a las reglas del proyecto.

## Uso de los nuevos borradores

En Cuestionarios de becas, abrir el formulario «Ranking 2027» de la beca correspondiente y su versión `2027-RANK-1`. Las pestañas de secciones, preguntas, opciones y condiciones permiten consultar su estructura; la vista previa permite recorrer el formulario sin guardar datos. En «Puntajes» se muestran los rangos reales del perfil y las condiciones de aplicación, incluidos PAES/AVANZO y las vías deportivas.

El editor porcentual convencional permanece en consulta para estas versiones: modificar una pregunta o sus porcentajes aisladamente podría dejar incoherentes las bandas y condiciones. Los formularios anteriores conservan su edición habitual. En «Puntajes», «Editar reglas» permite cambiar máximos de sección y criterio, límites de rangos, inclusión de sus extremos, puntos y tratamiento de las respuestas. Se pueden agregar y quitar rangos. Las preguntas de origen, condiciones, tipos de cálculo y requisitos vinculados se conservan; esta pantalla no crea ni elimina criterios.

La edición requiere permiso de modificación de Becas y una versión en borrador sin solicitudes. Los máximos de sección deben sumar 100; los puntos respetan sus límites y los rangos no pueden superponerse. En una evaluación anual, el límite también considera el multiplicador. Se guarda toda la configuración conjuntamente. Si otro usuario cambió el perfil, debe cancelar y actualizar antes de continuar.

En «Solicitudes de beca», la revisión se integra en «Solicitud → Cuestionario», junto a las preguntas y respuestas existentes. El encabezado muestra puntos parciales, puntos finales pendientes y requisitos. Cada criterio o requisito aparece junto a su pregunta vinculada, con su estado y la acción «Revisar respuesta y documento». Cuando utiliza varias preguntas, se presenta una sola vez junto a la primera pregunta vinculada y su editor reúne las respuestas correspondientes. Los requisitos sin pregunta vinculada se muestran al final, en «Requisitos y otras confirmaciones». La pestaña «Archivos» conserva los documentos de la solicitud.

Las solicitudes se abren en consulta: se pueden leer respuestas y abrir documentos. El Analista de Becas asignado, con permiso de modificación, debe pulsar «Iniciar revisión» en una solicitud enviada para habilitar la edición, el reemplazo de documentos y las verificaciones. Los borradores y las solicitudes resueltas permanecen en consulta. El control se aplica también en los procedimientos de guardado; el permiso de modificación por sí solo no permite omitir el inicio de revisión.

Durante la revisión debe seleccionar «Cumple» o «No cumple» y justificar la decisión; para un criterio sin puntos calculados debe indicar explícitamente los puntos aprobados dentro de su máximo. Los requisitos no asignan puntos. Para CUM, se verifica primero el requisito académico. No se puede completar una respuesta faltante mediante revisión. Esta operación no otorga ni rechaza la beca. Esta integración no agrega preguntas para el estudiante ni modifica las reglas de puntuación.

Cada revisión queda auditada y recalcula la evaluación. Si cambian la solicitud, las respuestas, el perfil o la revisión, se rechaza el guardado desactualizado. La huella de respuestas invalida las revisiones anteriores cuando corresponde. Al aparecer un conflicto, cancele la edición y pulse «Actualizar evaluación» para leer el estado vigente.

Al pulsar «Revisar respuesta y documento», el editor se abre dentro del cuestionario y muestra el documento correspondiente, con «Abrir documento», la decisión y su justificación. Si hay varias preguntas vinculadas, reúne sus respuestas y respaldos en bloques independientes. Una respuesta faltante aparece como «Sin responder»; si el documento se solicita pero aún no existe, aparece «Documento pendiente de cargar». Las condiciones del cuestionario determinan si ese respaldo corresponde a la solicitud.

Las asociaciones explícitas se mantienen por empresa, beca y criterio o requisito en `ACA_BECA_REVISION_EVIDENCIA`, mediante `ACA_SP_BECA_REVISION_VINCULAR`, con validaciones, auditoría y concurrencia. Los códigos se resuelven exclusivamente contra la versión del cuestionario de la solicitud, de modo que las copias de la misma beca conservan sus vínculos sin reutilizar identificadores de preguntas de otra versión. Los criterios conservan sus preguntas de cálculo cuando no necesitan un documento. Estas asociaciones no cambian puntos, requisitos ni decisiones existentes.

Para ingresos, la declaración de ingreso familiar se vincula con su constancia. Para discapacidad y deporte, se utilizan los respaldos médicos, de federación o de campeonato correspondientes. Cuando un requisito carece de pregunta y documento en esa versión —por ejemplo, pruebas psicométricas en los cuestionarios actuales— se indica que falta configurar su respaldo. No se reemplaza por preguntas de movilidad, notas u otros documentos ni se crean respuestas por suposición.

La clonación de una versión de ranking conserva su perfil y remapea las referencias a nuevas opciones y secciones. No permite reutilizar automáticamente el perfil en otra beca, porque sus reglas son distintas.

## Cambios mínimos en la aplicación

La evaluación se ejecuta en procedimientos y funciones SQL. En el backend se agregan `MOTOR_EVALUACION` a la versión y `REGLAS_RANKING` al contenido del cuestionario; el repositorio lee las reglas desde una vista únicamente para versiones de ranking. Son extensiones de lectura: no se eliminan ni cambian los campos existentes, las rutas ni los modelos de respuestas.

La SPA identifica esas versiones, presenta y edita sus valoraciones en «Puntajes» y evita editar sus porcentajes con el mantenimiento convencional. La revisión de solicitudes utiliza los servicios y repositorios existentes, con acceso por CData. La API conserva la separación controlador, servicio y repositorio del framework; las escrituras se realizan mediante procedimientos almacenados y las lecturas mediante vistas. La publicación y la vista previa conservan sus permisos y acciones existentes. No se modifica el código de registro, autenticación ni carga de archivos de SIS-Admisión.

La base mantiene su nivel de compatibilidad original. La lectura de la configuración no depende de `OPENJSON` ni requiere cambiar la compatibilidad del resto del sistema.

## Verificación de compatibilidad

Para comprobar una instalación, comparar la evaluación anterior y el adaptador con solicitudes de prueba de las cinco becas, dentro de una transacción que se revierta. Comprobar que el cálculo de versiones sin perfil sea idéntico y que el JSON mantenga sus propiedades anteriores.

En los perfiles nuevos, comprobar el tope de 100 y el tratamiento de pendientes, los límites inclusivos/exclusivos de PAES y AVANZO, los tres años de Moisés, el CUM no verificado, los casos deportivos alternativos y la invalidación de revisiones al cambiar respuestas. Probar también la clonación, el rechazo de una empresa ajena, versiones de configuración obsoletas y revisiones que excedan sus máximos.

Las mediciones, comparaciones de datos, resultados de compilación y respaldos de definiciones anteriores son evidencias externas de trabajo. No forman parte de esta documentación funcional ni de los archivos del proyecto.

El resultado JSON de admisión conserva sus ocho propiedades anteriores. Cuando existe una evaluación del perfil nuevo, añade el objeto opcional `Ranking`, con puntaje parcial, puntaje final nullable y estados independientes de respuestas y requisitos. En las versiones anteriores ese objeto no aparece. Un resultado resuelto conserva su evaluación histórica y no se recalcula automáticamente.

La revisión manual por criterio se registra mediante `ACA_SP_BECA_RANKING_REVISAR`; la configuración utiliza `ACA_SP_BECA_RANKING_CONFIGURAR`. La interfaz los invoca a través de `ACA_SP_BECA_RANKING_REVISAR_EDITOR` y `ACA_SP_BECA_RANKING_GUARDAR_EDITOR`, que mantienen transacciones, verifican concurrencia y sincronizan las valoraciones por opción y los límites de sección. La revisión exige el actor Analista de Becas del flujo y la pertenencia a la empresa. Estas operaciones no crean ni sustituyen permisos de aplicación.
