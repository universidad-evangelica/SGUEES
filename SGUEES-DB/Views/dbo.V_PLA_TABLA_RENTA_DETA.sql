SET QUOTED_IDENTIFIER, ANSI_NULLS ON
GO
-- Qué hace: expone los rangos de una tabla de renta.
-- Cómo lo hace: lee PLA_TABLA_RENTA_DETA filtrable por empresa y tabla.
CREATE OR ALTER VIEW [dbo].[V_PLA_TABLA_RENTA_DETA]
AS
SELECT A.CORR_EMPRESA
      ,A.CORR_TABLA
      ,A.CORR_RANGO
      ,A.MONTO_INICIAL
      ,A.MONTO_FINAL
      ,A.MONTO_RETENCION
      ,A.POR_RETENCION
      ,A.MONTO_EXCEDENTE
  FROM dbo.PLA_TABLA_RENTA_DETA A
GO
