-- Moderator queries. Needs 002-moderation.sql for reporter-submitted flags.
-- Flags never hide a report by themselves: coordinated flags could otherwise remove a thin-ice warning.

-- 1. Review queue: flagged reports still visible to the public, most flagged first.
SELECT r.ReportId, r.LakeName, r.IceThicknessIn, r.MeasurementType, r.Notes, r.CreatedAt,
       COUNT(*) AS Flags, STRING_AGG(f.Reason, ', ') AS Reasons, MAX(f.CreatedAt) AS LastFlaggedAt
FROM dbo.ReportFlags AS f
JOIN dbo.IceReports AS r ON r.ReportId = f.ReportId
WHERE r.IsFlagged = 0 AND r.ExpiresAt > SYSUTCDATETIME()
GROUP BY r.ReportId, r.LakeName, r.IceThicknessIn, r.MeasurementType, r.Notes, r.CreatedAt
ORDER BY Flags DESC, LastFlaggedAt DESC;

-- 2. Clients with unusually many reports in the last 7 days.
SELECT AnonymousSessionHash, COUNT(*) AS Reports, COUNT(DISTINCT LakeName) AS Lakes, MAX(CreatedAt) AS LastReportAt
FROM dbo.IceReports
WHERE CreatedAt > DATEADD(DAY, -7, SYSUTCDATETIME())
GROUP BY AnonymousSessionHash
HAVING COUNT(*) > 10
ORDER BY Reports DESC;

-- 3. Contributions per week, starting Monday.
SELECT week.StartsOn, COUNT(*) AS Reports, COUNT(DISTINCT r.AnonymousSessionHash) AS Contributors,
       COUNT(DISTINCT r.LakeName) AS Lakes
FROM dbo.IceReports AS r
CROSS APPLY (SELECT DATEADD(DAY, -(DATEDIFF(DAY, '19000101', r.CreatedAt) % 7), CAST(r.CreatedAt AS DATE)) AS StartsOn) AS week
GROUP BY week.StartsOn
ORDER BY week.StartsOn DESC;

-- 4. Hide a report. Reversible: set IsFlagged back to 0.
-- UPDATE dbo.IceReports SET IsFlagged = 1 WHERE ReportId = '<report id>';
