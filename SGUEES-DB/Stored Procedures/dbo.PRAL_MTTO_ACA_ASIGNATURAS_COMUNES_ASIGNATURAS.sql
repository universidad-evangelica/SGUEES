-- Qué hace: vincula o desvincula una asignatura concreta de un concepto común.
-- Cómo lo hace: valida empresa, carrera, similitud con la primera asignatura y duplicados; luego registra la bitácora.
CREATE OR ALTER PROCEDURE dbo.PRAL_MTTO_ACA_ASIGNATURAS_COMUNES_ASIGNATURAS
    @CORR_EMPRESA int,
    @CORR_ASIGNATURA_COMUN int,
    @CORR_ASIGNATURA int,
    @ACTIVO bit,
    @USUARIO varchar(50),
    @ESTACION varchar(100)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        IF @CORR_EMPRESA <= 0
           OR @CORR_ASIGNATURA_COMUN <= 0
           OR @CORR_ASIGNATURA <= 0
           OR NULLIF(LTRIM(RTRIM(@USUARIO)), '') IS NULL
           OR @ACTIVO IS NULL
            THROW 51000, N'Empresa, usuario, asignatura común, asignatura y estado son requeridos.', 1;

        IF NOT EXISTS
        (
            SELECT 1
            FROM dbo.ACA_ASIGNATURAS_COMUNES WITH (UPDLOCK, HOLDLOCK)
            WHERE CORR_EMPRESA = @CORR_EMPRESA
              AND CORR_ASIGNATURA_COMUN = @CORR_ASIGNATURA_COMUN
              AND (@ACTIVO = 0 OR ACTIVO = 1)
        )
            THROW 51000, N'La asignatura común no existe, está inactiva o no pertenece a la empresa de la sesión.', 1;

        DECLARE @CORR_CARRERA int, @NOMBRE_ASIGNATURA nvarchar(250);
        SELECT @CORR_CARRERA = A.CORR_CARRERA,
               @NOMBRE_ASIGNATURA = LTRIM(RTRIM(A.NOMBRE_ASIGNATURA))
        FROM dbo.ACA_ASIGNATURAS A WITH (UPDLOCK, HOLDLOCK)
        WHERE A.CORR_EMPRESA = @CORR_EMPRESA
          AND A.CORR_ASIGNATURA = @CORR_ASIGNATURA
          AND A.CORR_CARRERA IS NOT NULL
          AND A.ES_GENERAL = 0
          AND (@ACTIVO = 0 OR A.ACTIVO = 1);

        IF @CORR_CARRERA IS NULL
            THROW 51000, N'Seleccione una asignatura activa de una carrera de la empresa.', 1;

        IF @ACTIVO = 1 AND NOT EXISTS
        (
            SELECT 1
            FROM dbo.V_ACA_ASIGNATURAS_CARRERAS
            WHERE CORR_EMPRESA = @CORR_EMPRESA
              AND CORR_CARRERA = @CORR_CARRERA
              AND ACTIVO = 1
        )
            THROW 51000, N'La carrera, su facultad y su área deben estar activas.', 1;

        DECLARE @NOMBRE_ASIGNATURA_BASE nvarchar(250);

        SELECT TOP (1)
            @NOMBRE_ASIGNATURA_BASE = LTRIM(RTRIM(A0.NOMBRE_ASIGNATURA))
        FROM dbo.ACA_ASIGNATURAS_COMUNES_DETALLES D0 WITH (UPDLOCK, HOLDLOCK)
        INNER JOIN dbo.ACA_ASIGNATURAS A0
            ON A0.CORR_ASIGNATURA = D0.CORR_ASIGNATURA
        WHERE D0.CORR_EMPRESA = @CORR_EMPRESA
          AND D0.CORR_ASIGNATURA_COMUN = @CORR_ASIGNATURA_COMUN
        ORDER BY D0.CORR_ASIGNATURA_COMUN_ASIGNATURA;

        IF @ACTIVO = 1
           AND @NOMBRE_ASIGNATURA_BASE IS NOT NULL
           AND CHARINDEX
               (
                   @NOMBRE_ASIGNATURA_BASE COLLATE Latin1_General_100_CI_AI,
                   @NOMBRE_ASIGNATURA COLLATE Latin1_General_100_CI_AI
               ) = 0
           AND CHARINDEX
               (
                   @NOMBRE_ASIGNATURA COLLATE Latin1_General_100_CI_AI,
                   @NOMBRE_ASIGNATURA_BASE COLLATE Latin1_General_100_CI_AI
               ) = 0
            THROW 51000, N'Las asignaturas adicionales deben tener un nombre igual o similar a la primera asignatura asociada.', 1;

        DECLARE @ID int, @COMUN_EXISTENTE int, @ANTES nvarchar(max), @DESPUES nvarchar(max);

        SELECT @ID = CORR_ASIGNATURA_COMUN_ASIGNATURA,
               @COMUN_EXISTENTE = CORR_ASIGNATURA_COMUN
        FROM dbo.ACA_ASIGNATURAS_COMUNES_DETALLES WITH (UPDLOCK, HOLDLOCK)
        WHERE CORR_EMPRESA = @CORR_EMPRESA
          AND CORR_ASIGNATURA = @CORR_ASIGNATURA;

        IF @ACTIVO = 1
        BEGIN
            IF @ID IS NOT NULL
                THROW 51000, N'La asignatura ya está asociada a una asignatura común.', 1;

            SELECT @ID = ISNULL(MAX(CORR_ASIGNATURA_COMUN_ASIGNATURA), 0) + 1
            FROM dbo.ACA_ASIGNATURAS_COMUNES_DETALLES WITH (UPDLOCK, HOLDLOCK)
            WHERE CORR_EMPRESA = @CORR_EMPRESA;

            INSERT dbo.ACA_ASIGNATURAS_COMUNES_DETALLES
                (CORR_EMPRESA, CORR_ASIGNATURA_COMUN_ASIGNATURA, CORR_ASIGNATURA_COMUN,
                 CORR_ASIGNATURA, USUARIO_CREA, ESTACION_CREA)
            VALUES
                (@CORR_EMPRESA, @ID, @CORR_ASIGNATURA_COMUN,
                 @CORR_ASIGNATURA, @USUARIO, @ESTACION);

            SELECT @DESPUES =
            (
                SELECT *
                FROM dbo.ACA_ASIGNATURAS_COMUNES_DETALLES
                WHERE CORR_EMPRESA = @CORR_EMPRESA
                  AND CORR_ASIGNATURA_COMUN_ASIGNATURA = @ID
                FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
            );

            INSERT dbo.ACA_ASIGNATURAS_COMUNES_BITACORA
                (CORR_EMPRESA, ENTIDAD, ID_REGISTRO, OPERACION, USUARIO, ESTACION, DATOS_ANTES, DATOS_DESPUES)
            VALUES
                (@CORR_EMPRESA, 'ASIG_COMUN_ASIG', @ID, 'ASOCIAR',
                 @USUARIO, @ESTACION, NULL, @DESPUES);
        END
        ELSE
        BEGIN
            IF @ID IS NULL OR @COMUN_EXISTENTE <> @CORR_ASIGNATURA_COMUN
                THROW 51000, N'La asignatura no está asociada a esta asignatura común.', 1;

            SELECT @ANTES =
            (
                SELECT *
                FROM dbo.ACA_ASIGNATURAS_COMUNES_DETALLES
                WHERE CORR_EMPRESA = @CORR_EMPRESA
                  AND CORR_ASIGNATURA_COMUN_ASIGNATURA = @ID
                FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
            );

            DELETE dbo.ACA_ASIGNATURAS_COMUNES_DETALLES
            WHERE CORR_EMPRESA = @CORR_EMPRESA
              AND CORR_ASIGNATURA_COMUN_ASIGNATURA = @ID;

            SET @DESPUES =
            (
                SELECT @CORR_ASIGNATURA_COMUN AS CORR_ASIGNATURA_COMUN,
                       @CORR_ASIGNATURA AS CORR_ASIGNATURA
                FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
            );

            INSERT dbo.ACA_ASIGNATURAS_COMUNES_BITACORA
                (CORR_EMPRESA, ENTIDAD, ID_REGISTRO, OPERACION, USUARIO, ESTACION, DATOS_ANTES, DATOS_DESPUES)
            VALUES
                (@CORR_EMPRESA, 'ASIG_COMUN_ASIG', @ID, 'RETIRAR',
                 @USUARIO, @ESTACION, @ANTES, @DESPUES);
        END;

        COMMIT;

        SELECT
            @ID AS CORR_ASIGNATURA_COMUN_ASIGNATURA,
            A.CORR_ASIGNATURA,
            A.CORR_CARRERA,
            C.CORR_FACULTAD,
            F.NOMBRE_FACULTAD,
            C.NOMBRE_CARRERA,
            A.CODIGO_ASIGNATURA,
            A.NOMBRE_ASIGNATURA,
            A.UNIDADES_VALORATIVAS,
            A.ACTIVO,
            @ACTIVO AS ASOCIADO,
            CONVERT(bit, 0) AS ASIGNADA_A_OTRA_COMUN,
            (SELECT COUNT(*)
             FROM dbo.ACA_PLANES_ASIGNATURAS PA
             WHERE PA.CORR_ASIGNATURA = A.CORR_ASIGNATURA
               AND PA.ACTIVO = 1) AS CANTIDAD_PLANES,
            STUFF
            (
                (
                    SELECT N', ' + P.CODIGO_PLAN + N' (' + CONVERT(nvarchar(4), P.ANIO_PLAN) + N')'
                    FROM dbo.ACA_PLANES_ASIGNATURAS PA
                    INNER JOIN dbo.ACA_PLANES_ACADEMICOS P
                        ON P.CORR_PLAN_ACADEMICO = PA.CORR_PLAN_ACADEMICO
                    WHERE PA.CORR_ASIGNATURA = A.CORR_ASIGNATURA
                      AND PA.ACTIVO = 1
                    ORDER BY P.ANIO_PLAN DESC, P.CODIGO_PLAN
                    FOR XML PATH(''), TYPE
                ).value('.', 'nvarchar(max)'),
                1,
                2,
                N''
            ) AS PLANES
        FROM dbo.ACA_ASIGNATURAS A
        INNER JOIN dbo.ACA_CARRERAS C
            ON C.CORR_CARRERA = A.CORR_CARRERA
           AND C.CORR_EMPRESA = A.CORR_EMPRESA
        INNER JOIN dbo.ACA_FACULTADES F
            ON F.CORR_FACULTAD = C.CORR_FACULTAD
           AND F.CORR_EMPRESA = C.CORR_EMPRESA
        WHERE A.CORR_EMPRESA = @CORR_EMPRESA
          AND A.CORR_ASIGNATURA = @CORR_ASIGNATURA;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK;
        IF ERROR_NUMBER() IN (2601, 2627)
            THROW 51000, N'La asignatura ya está asociada a una asignatura común.', 1;
        THROW;
    END CATCH;
END;
GO
