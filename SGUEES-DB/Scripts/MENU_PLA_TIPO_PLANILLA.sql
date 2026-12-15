-- Qué hace: registra Tipo de Planilla en el menú de Talento Humano, igual que Tipo de Puesto.
-- Cómo lo hace: el usuario ejecuta este bloque. La pantalla no aparece hasta entonces.
EXEC dbo.PR_SEG_ASIGNAR_OPCION_MENU
  @CODIGO_SISTEMA = 'TALENTOHUMANO',
  @CODIGO_MENU = 'GENERAL',
  @CODIGO_OPCION = 'PLA_TIPO_PLANILLA',
  @NOMBRE_OPCION = 'Tipo de Planilla',
  @URL_OPCION = '/pla-tipo-planilla',
  @LOGIN_ASIGNA = 'juanh',
  @LOGIN_SISTEMA = 'juanh',
  @CODIGO_SUITE = 'SGUEES',
  @ORDEN_SISTEMA = 0,
  @ORDEN_MENU = 1,
  @ORDEN_OPCION = 12,
  @NUEVO = 1,
  @MODIFICAR = 1,
  @ELIMINAR = 1,
  @IMPRIMIR = 1;
GO
