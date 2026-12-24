using FixMyArea.Data;
using FixMyArea.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Controllers;

public record Performance(int Total, int Acknowledged, int Resolved, int Overdue, string Response, string Repair)
{
    public string Rate => Total == 0 ? "—" : $"{100d * Resolved / Total:0.#}%";

    public static Performance Calculate(IEnumerable<Complaint> reports)
    {
        var rows = reports.ToArray();
        var done = rows.Where(c => c.Status == "VerifiedResolved").ToArray();
        static string Hours(IEnumerable<TimeSpan?> times) =>
            times.Select(t => t?.TotalHours).Average() is double h ? $"{h:0.#} h" : "—";
        return new(rows.Length, rows.Count(c => c.AcknowledgedAt != null), done.Length,
            rows.Count(c => c.Overdue), Hours(rows.Select(c => c.AcknowledgedAt - c.ApprovedAt)),
            Hours(done.Select(c => c.ResolvedAt - c.CreatedAt)));
    }
}

public class AnalyticsController(ApplicationDbContext db) : Controller
{
    public Task<IActionResult> Index(ReportFilter filter) => Render(filter, false);
    public Task<IActionResult> Print(ReportFilter filter) => Render(filter, true);

    private async Task<IActionResult> Render(ReportFilter filter, bool print)
    {
        if (filter.From > filter.To) ModelState.AddModelError("", "Choose an end date on or after the start date.");
        await ReportFilter.Lookups(db, this);
        ViewBag.Print = print;
        ViewBag.Rows = ModelState.IsValid ? await filter.Reports(db).Select(c => new Complaint
        {
            AreaId = c.AreaId, CategoryId = c.CategoryId, OrganizationId = c.OrganizationId,
            Status = c.Status, Overdue = c.Overdue, CreatedAt = c.CreatedAt, ApprovedAt = c.ApprovedAt,
            AcknowledgedAt = c.AcknowledgedAt, ResolvedAt = c.ResolvedAt
        }).ToListAsync() : new List<Complaint>();
        var scope=filter.Reports(db);
        ViewBag.Scores=await db.Interactions.Where(i=>i.Kind=="Rate" && scope.Any(c=>c.Id==i.ComplaintId))
            .GroupBy(i=>i.Rating).Select(g=>new{Stars=g.Key,Count=g.Count()}).ToDictionaryAsync(g=>g.Stars,g=>g.Count);
        return View("Index", filter);
    }
}
