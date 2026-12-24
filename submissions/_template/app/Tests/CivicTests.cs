using System.Security.Claims;
using FixMyArea.Data;
using FixMyArea.Models;
using FixMyArea.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace FixMyArea.Tests;

public class CivicTests
{
    internal static ApplicationDbContext Context() => new(
        new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlServer("Server=localhost;Database=OfflineSchema;Integrated Security=true").Options);

    [Theory]
    [InlineData(3, 25, 6, 76, "High")]
    [InlineData(2, 0, 5, 45, "Medium")]
    [InlineData(2, 0, 4, 44, "Low")]
    [InlineData(3, 0, 10, 70, "High")]
    [InlineData(2, 200, 90, 80, "High")]
    [InlineData(4, 0, 0, 80, "Critical")]
    [InlineData(1, -5, -1, 20, "Low")]
    public void PriorityUsesCappedAgeAtResolution(int severity, int support, int days, double score, string priority)
    {
        var c = new Complaint { Severity = severity, SupportCount = support, CreatedAt = DateTime.UnixEpoch,
            ResolvedAt = DateTime.UnixEpoch.AddDays(days) };
        Assert.Equal(score, c.Score);
        Assert.Equal(priority, c.Priority);
    }

    [Theory]
    [InlineData(31.5, 74.3, 31.5, 74.3, 0)]
    [InlineData(0, 0, 0, 1, 111195)]
    [InlineData(0, 179.999, 0, -179.999, 222)]
    [InlineData(31.5, 74.3, 31.5008, 74.3, 89)]
    public void DistanceIsSymmetricInMeters(double a, double b, double c, double d, double meters)
    {
        var distance = CivicService.Distance(a, b, c, d);
        Assert.InRange(distance, meters - .5, meters + .5);
        Assert.Equal(distance, CivicService.Distance(c, d, a, b), 6);
    }

    [Theory]
    [InlineData("AwaitingVerification", 7, true, false, true, true)]
    [InlineData("AwaitingVerification", 7, false, false, true, false)]
    [InlineData("AwaitingVerification", 7, true, false, false, false)]
    [InlineData("AwaitingVerification", 7, true, true, true, false)]
    [InlineData("AwaitingVerification", 8, true, false, true, false)]
    [InlineData("Reopened", 7, true, false, true, false)]
    [InlineData("VerifiedResolved", 7, true, false, true, false)]
    public void DualApprovalRequiresMatchingActiveRepair(string status, int id, bool approved, bool rejected,
        bool independent, bool expected)
    {
        var c = new Complaint { Id = 7, Status = status };
        var e = new Evidence { ComplaintId = id, Approved = approved, Rejected = rejected };
        Assert.Equal(expected, CivicService.CanClose(c, e, independent));
    }

    [Fact]
    public async Task PrivateHistoryNotifiesOnlyReporterAndRecordsActor()
    {
        await using var db = Context();
        var http = new DefaultHttpContext { User = new ClaimsPrincipal(new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, "moderator")], "test")) };
        var civic = new CivicService(db, new HttpContextAccessor { HttpContext = http }, null!, null!, null!);
        var c = new Complaint { Id = 14, ReporterId = "owner", OrganizationId = 3 };
        await civic.Log(c, "Please clarify location", true);
        civic.Audit("Requested clarification");
        var history = Assert.Single(db.ActivityLogs.Local);
        Assert.True(history.Private);
        Assert.Equal("moderator", history.UserId);
        Assert.Equal(c.Id, history.ComplaintId);
        Assert.Equal("moderator", Assert.Single(db.AuditLogs.Local).UserId);
        var notice = Assert.Single(db.Notices.Local);
        Assert.Equal("owner", notice.UserId);
        Assert.Contains(c.TrackingId, notice.Message);
        Assert.Equal("/Complaints/Details/14", notice.Url);
    }

    [Fact]
    public void OnlyApprovedReportsPassBothVisibilityChecks()
    {
        var visible = Complaint.Public.Compile();
        var c = new Complaint();
        Assert.False(visible(c));
        Assert.False(c.IsPublic);
        c.ApprovedAt = DateTime.UtcNow;
        Assert.True(visible(c));
        Assert.True(c.IsPublic);
        using var db = Context();
        Assert.Contains("[ApprovedAt] IS NOT NULL", db.Complaints.Where(Complaint.Public).ToQueryString());
    }

    [Fact]
    public void IdempotentMigrationProtectsParticipationAndConcurrency()
    {
        using var db = Context();
        var sql = db.GetService<IMigrator>().GenerateScript(options: MigrationsSqlGenerationOptions.Idempotent);
        Assert.Contains("IF NOT EXISTS", sql);
        Assert.Contains("CREATE TABLE [AspNetUsers]", sql);
        Assert.Contains("CREATE TABLE [Complaints]", sql);
        Assert.Contains("[Version] rowversion", sql);
        Assert.Contains("CREATE UNIQUE INDEX [IX_Interactions_ComplaintId_UserId_Kind_EvidenceId]", sql);
        var plain = db.GetService<IMigrator>().GenerateScript();
        Assert.Contains("WHERE [Kind] IN ('Support','Confirm','Follow','Rate','Verify')", plain);
        Assert.Contains("CREATE UNIQUE INDEX [IX_Registrations_UserId_VolunteerEventId]", sql);
        Assert.Contains("FOREIGN KEY ([EvidenceId]) REFERENCES [Evidences] ([Id])", sql);
    }

    [Fact]
    public void RollbackRemovesDependentTablesBeforeComplaints()
    {
        using var db = Context();
        var sql = db.GetService<IMigrator>().GenerateScript(db.Database.GetMigrations().Last(), Migration.InitialDatabase);
        Assert.Contains("DROP TABLE [Interactions]", sql);
        Assert.Contains("DROP TABLE [Complaints]", sql);
        Assert.True(sql.IndexOf("DROP TABLE [Interactions]", StringComparison.Ordinal) <
            sql.IndexOf("DROP TABLE [Complaints]", StringComparison.Ordinal));
    }
}

