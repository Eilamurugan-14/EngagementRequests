IF OBJECT_ID('dbo.RequestAudit', 'U') IS NULL
BEGIN
    THROW 50001, 'RequestAudit must exist before applying this migration.', 1;
END;
GO

IF COL_LENGTH('dbo.RequestAudit', 'ChangeType') IS NULL
BEGIN
    ALTER TABLE dbo.RequestAudit
    ADD ChangeType NVARCHAR(50) NOT NULL
        CONSTRAINT DF_RequestAudit_ChangeType
        DEFAULT 'Status' WITH VALUES;
END;
GO

IF COL_LENGTH('dbo.RequestAudit', 'ChangesJson') IS NULL
BEGIN
    ALTER TABLE dbo.RequestAudit
    ADD ChangesJson NVARCHAR(MAX) NULL;
END;
GO
