using System.Data;
using System.Data.Common;
using FixMyArea.Data;
using FixMyArea.Models;
using FixMyArea.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;

namespace FixMyArea.Tests;

// Let EF translate the real queries, then supply deterministic rows without opening SQL Server.
public class WorkflowTests
{
    internal sealed class OfflineConnection : DbConnectionInterceptor
    {
        public override ValueTask<InterceptionResult> ConnectionOpeningAsync(DbConnection connection,
            ConnectionEventData eventData, InterceptionResult result, CancellationToken cancellationToken = default)
            => ValueTask.FromResult(InterceptionResult.Suppress());
    }

    internal sealed class Replies(Func<string, DataTable> reply) : DbCommandInterceptor
    {
        public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(DbCommand command,
            CommandEventData eventData, InterceptionResult<DbDataReader> result, CancellationToken cancellationToken = default)
            => ValueTask.FromResult(InterceptionResult<DbDataReader>.SuppressWithResult(reply(command.CommandText).CreateDataReader()));
    }

    private static ApplicationDbContext Offline(Func<string, DataTable> reply) => new(
        new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlServer("Server=localhost;Database=OfflineWorkflow;Integrated Security=true")
            .AddInterceptors(new OfflineConnection(), new Replies(reply)).Options);

    internal static DataTable Column<T>(params T[] values)
    {
        var table = new DataTable();
        table.Columns.Add("Value", typeof(T));
        foreach (var value in values) table.Rows.Add(value);
        return table;
    }

    [Theory]
    [InlineData(true, 3, false)]
    [InlineData(false, 0, false)]
    [InlineData(false, 2, false)]
    [InlineData(false, 3, true)]
    public async Task CloseIfReadyChecksLatestAttemptAndNotifiesOnce(bool newerAttempt, int verifyCount, bool closes)
    {
        int checks = 0;
        await using var db = Offline(sql =>
        {
            if (sql.Contains("FROM [Evidences]")) return Column(newerAttempt);
            Assert.Contains("FROM [Interactions]", sql);
            if (sql.Contains("COUNT("))
            {
                checks++;
                Assert.Contains("[EvidenceId] =", sql);
                Assert.Contains("[UserId] <>", sql);
                Assert.Contains("Verify", sql);
                return Column(verifyCount);
            }
            Assert.Contains("Follow", sql);
            return Column("reporter", "neighbor");
        });
        var civic = new CivicService(db, new HttpContextAccessor(), null!, null!, null!);
        var c = new Complaint { Id = 8, ReporterId = "reporter", Status = "AwaitingVerification" };
        var evidence = new Evidence { Id = 5, ComplaintId = c.Id, Approved = true };
        await civic.CloseIfReady(c, evidence);
        Assert.Equal(newerAttempt ? 0 : 1, checks);
        Assert.Equal(closes ? "VerifiedResolved" : "AwaitingVerification", c.Status);
        Assert.Equal(closes, c.ResolvedAt.HasValue);
        if (closes)
        {
            await civic.CloseIfReady(c, evidence);
            Assert.Single(db.ActivityLogs.Local);
            Assert.Equal(["neighbor", "reporter"], db.Notices.Local.Select(n => n.UserId).Order());
        }
        else
        {
            Assert.Empty(db.ActivityLogs.Local);
            Assert.Empty(db.Notices.Local);
        }
    }

    [Fact]
    public async Task PublicHistoryDeduplicatesFollowersReporterAndOrganization()
    {
        await using var db = Offline(sql => sql.Contains("FROM [Profiles]")
            ? Column("officer", "follower") : Column("reporter", "follower"));
        var civic = new CivicService(db, new HttpContextAccessor(), null!, null!, null!);
        await civic.Log(new Complaint { Id = 12, ReporterId = "reporter", OrganizationId = 6 }, "Acknowledged");
        Assert.Equal(["follower", "officer", "reporter"], db.Notices.Local.Select(n => n.UserId).Order());
        Assert.False(Assert.Single(db.ActivityLogs.Local).Private);
    }

    [Theory]
    [InlineData(2, 2, 48)]
    [InlineData(3, 3, 48)]
    [InlineData(9, 9, 48)]
    [InlineData(3, 3, 7)]
    public async Task RouteUsesAvailablePrimaryBackupOrD12AndAppliesDeadline(int available, int expected, int hours)
    {
        await using var db = Offline(sql =>
        {
            if (sql.Contains("FROM [RoutingRules]"))
            {
                Assert.Contains("ORDER BY", sql);
                return Rows(sql, new RoutingRule { Id = 1, CategoryId = 1, AreaId = 4, OrganizationId = 2, BackupId = 3 });
            }
            Assert.Contains("FROM [Organizations]", sql);
            return Rows(sql, new Organization { Id = available, Code = available == 9 ? "D12" : "D01" });
        });
        var config = new ConfigurationBuilder().AddInMemoryCollection().Build();
        if (hours != 48) config["Deadlines:2"] = hours.ToString();
        var civic = new CivicService(db, new HttpContextAccessor(), null!, config, null!);
        var complaint = new Complaint { CategoryId = 1, AreaId = 4, Severity = 2 };
        var start = DateTime.UtcNow;
        await civic.Route(complaint);
        Assert.Equal(expected, complaint.OrganizationId);
        Assert.InRange(complaint.DueAt!.Value, start.AddHours(hours), DateTime.UtcNow.AddHours(hours));
    }

    // Map a single entity to the columns in EF's SELECT list, independent of column order.
    internal static DataTable Rows<T>(string sql, T entity)
    {
        var table = new DataTable();
        var properties = sql[7..sql.IndexOf("FROM", StringComparison.Ordinal)].Trim().Split(',')
            .Select(column => typeof(T).GetProperty(column.Split('[').Last().TrimEnd(']'))!).ToArray();
        foreach (var property in properties)
            table.Columns.Add(property.Name, Nullable.GetUnderlyingType(property.PropertyType) ?? property.PropertyType);
        table.Rows.Add(properties.Select(p => p.GetValue(entity)).ToArray());
        return table;
    }
}


