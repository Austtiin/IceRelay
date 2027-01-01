-- Additive and repeat-safe. Run after 001-initialize.sql. Only the flag endpoint depends on it.
-- Afterwards grant the API user: GRANT SELECT, INSERT ON OBJECT::dbo.ReportFlags TO [your-existing-api-database-user];
SET NOCOUNT ON;
SET XACT_ABORT ON;
-- sqlcmd turns this off by default, and filtered indexes require it.
SET QUOTED_IDENTIFIER ON;

BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID(N'dbo.IceReports', N'U') IS NULL OR OBJECT_ID(N'dbo.ReportFlags', N'U') IS NULL
        THROW 50010, 'Run 001-initialize.sql first.', 1;

    IF COL_LENGTH(N'dbo.ReportFlags', N'ReporterHash') IS NULL
        ALTER TABLE dbo.ReportFlags ADD ReporterHash NVARCHAR(64) NULL;

    -- Submission limits look up one client's last 24 hours.
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.IceReports') AND name = N'IX_IceReports_Session')
        CREATE INDEX IX_IceReports_Session ON dbo.IceReports (AnonymousSessionHash, CreatedAt DESC);

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.ReportFlags') AND name = N'UX_ReportFlags_Reporter')
        EXEC(N'CREATE UNIQUE INDEX UX_ReportFlags_Reporter ON dbo.ReportFlags (ReporterHash, ReportId) WHERE ReporterHash IS NOT NULL;');

    COMMIT TRANSACTION;
    PRINT 'Moderation schema is ready. No existing rows were changed.';
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
