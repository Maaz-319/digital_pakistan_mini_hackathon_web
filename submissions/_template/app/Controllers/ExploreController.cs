using FixMyArea.Data;
using FixMyArea.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Controllers;

public class ReportFilter
{
    public int? AreaId { get; set; }
    public int? CategoryId { get; set; }
    public int? OrganizationId { get; set; }
    public string? Status { get; set; }
    public DateTime? From { get; set; }
    public DateTime? To { get; set; }

    public static string Label(string status) => status switch
    {
        "PendingApproval" => "Pending approval", "VerifiedResolved" => "Verified resolved",
        "InProgress" => "In progress", "AwaitingVerification" => "Awaiting verification", _ => status
    };

    public IQueryable<Complaint> Reports(ApplicationDbContext db)
    {
        var items = db.Complaints.AsNoTracking().Where(Complaint.Public);
        if (AreaId != null) items = items.Where(c => c.AreaId == AreaId);
        if (CategoryId != null) items = items.Where(c => c.CategoryId == CategoryId);
        if (OrganizationId != null) items = items.Where(c => c.OrganizationId == OrganizationId);
        if (Status != null) items = items.Where(c => c.Status == Status);
        if (From is DateTime start) items = items.Where(c => c.CreatedAt >= start.Date);
        if (To is DateTime end && end.Date < DateTime.MaxValue.Date)
            items = items.Where(c => c.CreatedAt < end.Date.AddDays(1));
        return items;
    }

    internal static async Task Lookups(ApplicationDbContext db, Controller page)
    {
        page.ViewBag.Areas = await db.Areas.OrderBy(a => a.Name).ToDictionaryAsync(a => a.Id, a => a.Name);
        page.ViewBag.Categories = await db.Categories.AsNoTracking().OrderBy(c => c.Name).ToDictionaryAsync(c => c.Id);
        page.ViewBag.Orgs = await db.Organizations.OrderBy(o => o.Name).ToDictionaryAsync(o => o.Id, o => o.Name);
    }
}

public class ExploreFilter : ReportFilter
{
    public string? Q { get; set; }
    public string? Subcategory { get; set; }
    public int? Severity { get; set; }
    public bool Verified { get; set; }
    public bool Map { get; set; }
    public bool Lite { get; set; }
}

public class ExploreController(ApplicationDbContext db) : Controller
{
    public async Task<IActionResult> Index(ExploreFilter filter, int p = 1)
    {
        await ReportFilter.Lookups(db, this);
        var items = filter.Reports(db);
        if (filter.Q?.Trim() is { Length: > 0 } q)
            items = items.Where(c => c.TrackingId.Contains(q) || c.Description.Contains(q) ||
                db.Areas.Any(a => a.Id == c.AreaId && a.Name.Contains(q)));
        if (filter.Subcategory != null) items = items.Where(c => c.Subcategory == filter.Subcategory);
        if (filter.Severity != null) items = items.Where(c => c.Severity == filter.Severity);
        if (filter.Verified) items = items.Where(c => c.ConfirmationCount >= 3);
        const int size = 12;
        int count = await items.CountAsync();
        int pages = (int)Math.Ceiling(count / (double)size);
        p = Math.Clamp(p, 1, Math.Max(1, pages));
        ViewBag.Count = count;
        ViewBag.Pages = pages;
        ViewBag.PageNumber = p;
        ViewBag.Lite = filter.Lite;
        if (filter.Map && !filter.Lite)
            ViewBag.Pins = await items.Select(c => new { c.Id, c.TrackingId, c.Latitude, c.Longitude, c.Photo,
                c.Status, c.CreatedAt, c.Severity, c.SupportCount, Category = db.Categories.Single(k => k.Id == c.CategoryId).Name,
                Area = db.Areas.Single(a => a.Id == c.AreaId).Name }).ToListAsync();
        else
            ViewBag.Items = await items.OrderByDescending(c => c.CreatedAt).ThenByDescending(c => c.Id)
                .Skip((p - 1) * size).Take(size).ToListAsync();
        return View(filter);
    }
}
