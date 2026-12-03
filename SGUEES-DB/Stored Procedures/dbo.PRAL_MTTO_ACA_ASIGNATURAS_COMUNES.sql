CREATE OR ALTER PROCEDURE dbo.PRAL_MTTO_ACA_ASIGNATURAS_COMUNES
    @CORR_EMPRESA int,
    @ID int OUTPUT,
    @CODIGO_ASIGNATURA_COMUN varchar(200),
    @ALIAS nvarchar(500) = NULL,
    @NOMBRE_ASIGNATURA_COMUN nvarchar(1000),
    @UNIDADES_VALORATIVAS decimal(10,4),
    @FECHA_APERTURA date,
    @CORR_PERIODO_CURSO int,
    @CORR_TIPO_PRACTICA int = NULL,
    @ACTIVO bit,
    @USUARIO varchar(50),
    @ESTACION varchar(100)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        IF @CORR_EMPRESA <= 0 OR NULLIF(LTRIM(RTRIM(@USUARIO)), '') IS NULL
            THROW 51000, N'Empresa y usuario de sesión requeridos.', 1;

        SET @CODIGO_ASIGNATURA_COMUN = UPPER(LTRIM(RTRIM(@CODIGO_ASIGNATURA_COMUN)));
        SET @ALIAS = NULLIF(LTRIM(RTRIM(@ALIAS)), '');
        SET @NOMBRE_ASIGNATURA_COMUN = LTRIM(RTRIM(@NOMBRE_ASIGNATURA_COMUN));

        IF @ID < 0
            OR @CODIGO_ASIGNATURA_COMUN IS NULL
            OR LEN(@CODIGO_ASIGNATURA_COMUN) NOT BETWEEN 1 AND 30
            OR @CODIGO_ASIGNATURA_COMUN COLLATE Latin1_General_100_BIN2
                LIKE '%[^A-Z0-9_-]%' COLLATE Latin1_General_100_BIN2
            OR LEN(@ALIAS) > 60
            OR NULLIF(@NOMBRE_ASIGNATURA_COMUN, '') IS NULL
            OR LEN(@NOMBRE_ASIGNATURA_COMUN) > 250
            OR @UNIDADES_VALORATIVAS IS NULL
            OR @UNIDADES_VALORATIVAS < 0
            OR @UNIDADES_VALORATIVAS > 9999.99
            OR @UNIDADES_VALORATIVAS <> ROUND(@UNIDADES_VALORATIVAS, 2)
            OR @FECHA_APERTURA IS NULL
            OR @CORR_PERIODO_CURSO <= 0
            OR @ACTIVO IS NULL
            THROW 51000, N'Revise código, nombre, fecha y UV (de 0 a 9999.99, máximo dos decimales).', 1;

        DECLARE @ANTES nvarchar(max) = NULL, @DESPUES nvarchar(max);

        IF @ID > 0
        BEGIN
            IF NOT EXISTS
            (
                SELECT 1 FROM dbo.ACA_ASIGNATURAS_COMUNES WITH (UPDLOCK, HOLDLOCK)
                WHERE CORR_ASIGNATURA_COMUN = @ID AND CORR_EMPRESA = @CORR_EMPRESA
            )
                THROW 51000, N'La asignatura común no pertenece a la empresa de la sesión.', 1;

            IF NOT EXISTS
            (
                SELECT 1 FROM dbo.ACA_ASIGNATURAS_COMUNES
                WHERE CORR_EMPRESA = @CORR_EMPRESA
                  AND CORR_ASIGNATURA_COMUN = @ID AND CODIGO_ASIGNATURA_COMUN = @CODIGO_ASIGNATURA_COMUN
            )
                THROW 51000, N'El código de la asignatura común no se puede cambiar.', 1;

            SET @ANTES =
            (
                SELECT * FROM dbo.ACA_ASIGNATURAS_COMUNES
                WHERE CORR_EMPRESA = @CORR_EMPRESA
                  AND CORR_ASIGNATURA_COMUN = @ID FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
            );
        END;

        IF NOT EXISTS
        (
            SELECT 1 FROM dbo.ACA_PERIODOS_CURSO WITH (HOLDLOCK)
            WHERE CORR_PERIODO_CURSO = @CORR_PERIODO_CURSO
              AND CORR_EMPRESA = @CORR_EMPRESA
              AND (ACTIVO = 1 OR @ACTIVO = 0)
        )
            THROW 51000, N'Seleccione un período de curso válido de la empresa.', 1;

        IF @CORR_TIPO_PRACTICA IS NOT NULL AND NOT EXISTS
        (
            SELECT 1 FROM dbo.ACA_TIPOS_PRACTICA WITH (HOLDLOCK)
            WHERE CORR_TIPO_PRACTICA = @CORR_TIPO_PRACTICA
              AND CORR_EMPRESA = @CORR_EMPRESA
              AND (ACTIVO = 1 OR @ACTIVO = 0)
        )
            THROW 51000, N'Seleccione un tipo de práctica válido de la empresa o deje No aplica.', 1;

        IF @ID = 0
        BEGIN
            SELECT @ID = ISNULL(MAX(CORR_ASIGNATURA_COMUN), 0) + 1
            FROM dbo.ACA_ASIGNATURAS_COMUNES WITH (UPDLOCK, HOLDLOCK)
            WHERE CORR_EMPRESA = @CORR_EMPRESA;

            INSERT dbo.ACA_ASIGNATURAS_COMUNES
                (CORR_EMPRESA, CORR_ASIGNATURA_COMUN, CODIGO_ASIGNATURA_COMUN, ALIAS, NOMBRE_ASIGNATURA_COMUN,
                 UNIDADES_VALORATIVAS, FECHA_APERTURA, CORR_PERIODO_CURSO, CORR_TIPO_PRACTICA,
                 ACTIVO, USUARIO_CREA, ESTACION_CREA)
            VALUES
                (@CORR_EMPRESA, @ID, @CODIGO_ASIGNATURA_COMUN, @ALIAS, @NOMBRE_ASIGNATURA_COMUN,
                 @UNIDADES_VALORATIVAS, @FECHA_APERTURA, @CORR_PERIODO_CURSO, @CORR_TIPO_PRACTICA,
                 @ACTIVO, @USUARIO, @ESTACION);
        END
        ELSE
        BEGIN
            UPDATE dbo.ACA_ASIGNATURAS_COMUNES
            SET ALIAS = @ALIAS,
                NOMBRE_ASIGNATURA_COMUN = @NOMBRE_ASIGNATURA_COMUN,
                UNIDADES_VALORATIVAS = @UNIDADES_VALORATIVAS,
                FECHA_APERTURA = @FECHA_APERTURA,
                CORR_PERIODO_CURSO = @CORR_PERIODO_CURSO,
                CORR_TIPO_PRACTICA = @CORR_TIPO_PRACTICA,
                ACTIVO = @ACTIVO,
                USUARIO_ACTU = @USUARIO,
                ESTACION_ACTU = @ESTACION,
                FECHA_ACTU = SYSDATETIME()
            WHERE CORR_EMPRESA = @CORR_EMPRESA
              AND CORR_ASIGNATURA_COMUN = @ID;
        END;

        SET @DESPUES =
        (
            SELECT * FROM dbo.ACA_ASIGNATURAS_COMUNES
            WHERE CORR_EMPRESA = @CORR_EMPRESA
              AND CORR_ASIGNATURA_COMUN = @ID FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        );

        INSERT dbo.ACA_ASIGNATURAS_COMUNES_BITACORA
            (CORR_EMPRESA, ENTIDAD, ID_REGISTRO, OPERACION, USUARIO, ESTACION, DATOS_ANTES, DATOS_DESPUES)
        VALUES
            (@CORR_EMPRESA, 'ASIG_COMUN', @ID, CASE WHEN @ANTES IS NULL THEN 'CREAR' ELSE 'ACTUALIZAR' END,
             @USUARIO, @ESTACION, @ANTES, @DESPUES);

        COMMIT;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK;
        IF ERROR_NUMBER() IN (2601, 2627)
            THROW 51000, N'Ya existe una asignatura común con ese código en la empresa.', 1;
        THROW;
    END CATCH;
END;
GO
