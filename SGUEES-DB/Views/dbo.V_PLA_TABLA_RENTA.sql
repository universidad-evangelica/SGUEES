SET QUOTED_IDENTIFIER, ANSI_NULLS ON
GO
-- Qué hace: expone la tabla de renta de la empresa con la clase y el nombre del rubro.
-- Cómo lo hace: PLA_TABLA_RENTA LEFT JOIN GEN_RUBRO. La llave de sesión es solo CORR_EMPRESA.
CREATE OR ALTER VIEW [dbo].[V_PLA_TABLA_RENTA]
AS
SELECT A.CORR_EMPRESA
      ,A.CORR_TABLA
      ,A.NOMBRE_TABLA
      ,A.CLASE_RENTA
      ,CASE A.CLASE_RENTA
          WHEN 'SE' THEN 'Semanal'
          WHEN 'QI' THEN 'Quincenal'
          WHEN 'MN' THEN 'Mensual'
          WHEN 'SM' THEN 'Semestral'
          WHEN 'AN' THEN 'Anual'
          WHEN 'OP' THEN 'Optativo'
          ELSE ''
       END AS NOMBRE_CLASE_RENTA
      ,A.CORR_RUBRO_RENTA
      ,R.NOMBRE_RUBRO
      ,A.USUARIO_CREA
      ,A.FECHA_CREA
      ,A.ESTACION_CREA
      ,A.USUARIO_ACTU
      ,A.FECHA_ACTU
      ,A.ESTACION_ACTU
  FROM dbo.PLA_TABLA_RENTA A
  LEFT JOIN dbo.GEN_RUBRO R
    ON A.CORR_EMPRESA = R.CORR_EMPRESA
   AND A.CORR_RUBRO_RENTA = R.CORR_RUBRO
GO
