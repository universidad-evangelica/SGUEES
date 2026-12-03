-- Registra el acceso a Asignaturas comunes en el menú académico general.
-- Las tablas, vista y procedimientos se mantienen en sus carpetas de objetos SQL.
SET XACT_ABORT ON;
BEGIN TRANSACTION;

DECLARE @ORDEN_ASIGNATURAS_COMUNES int =
(
    SELECT ORDEN_OPCION
    FROM dbo.SEG_CONFIG_OPCION
    WHERE CODIGO_SISTEMA = 'ACADEMICS'
      AND CODIGO_MENU = 'GENERAL'
      AND CODIGO_OPCION = 'ACA_ASIGNATURAS_COMUNES'
);

EXEC dbo.PR_SEG_ASIGNAR_OPCION_MENU
    @CODIGO_SISTEMA = 'ACADEMICS',
    @CODIGO_MENU = 'GENERAL',
    @CODIGO_OPCION = 'ACA_ASIGNATURAS_COMUNES',
    @NOMBRE_OPCION = N'Asignaturas comunes',
    @URL_OPCION = N'/aca-asignaturas-comunes',
    @LOGIN_ASIGNA = 'MIGRACION',
    @ORDEN_OPCION = @ORDEN_ASIGNATURAS_COMUNES;

COMMIT;
GO
