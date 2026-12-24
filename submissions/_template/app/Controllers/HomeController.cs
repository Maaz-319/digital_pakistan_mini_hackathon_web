using System.Diagnostics;
using FixMyArea.Data;
using FixMyArea.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Controllers;

public class HomeController(ApplicationDbContext db) : Controller
{
    public async Task<IActionResult> Index()
    {
        var reports = db.Complaints.AsNoTracking().Where(Complaint.Public);
        var resolved = reports.Where(c => c.Status == "VerifiedResolved");
        ViewBag.Total = await reports.CountAsync();
        ViewBag.Resolved = await resolved.CountAsync();
        ViewBag.Overdue = await reports.CountAsync(c => c.Overdue && c.Status != "VerifiedResolved");
        var since = DateTime.UtcNow.AddDays(-30);
        ViewBag.Departments = await reports.Where(c => c.ApprovedAt >= since &&
                db.Organizations.Any(o => o.Id == c.OrganizationId && !o.IsNgo))
            .GroupBy(c => c.OrganizationId!.Value)
            .Select(g => new { Id = g.Key, Total = g.Count(), Resolved = g.Count(c => c.Status == "VerifiedResolved") })
            .OrderByDescending(g => g.Total).ThenBy(g => g.Id).Take(3)
            .ToDictionaryAsync(g => g.Id, g => (int)Math.Round(100d * g.Resolved / g.Total));
        ViewBag.Citizens = await db.UserRoles.CountAsync(u => db.Roles.Any(r => r.Id == u.RoleId && r.Name == "Citizen"));
        ViewBag.Stories = await resolved.OrderByDescending(c => c.ResolvedAt).Take(3).ToListAsync();
        ViewBag.Events = await db.VolunteerEvents.Where(e => e.Status == "Approved" && e.StartsAt > DateTime.UtcNow)
            .OrderBy(e => e.StartsAt).Take(3).ToListAsync();
        await ReportFilter.Lookups(db, this);
        return View(await reports.OrderByDescending(c => c.ApprovedAt).Take(3).ToListAsync());
    }

    public IActionResult Privacy() => View();

    [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
    public IActionResult Error() => View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
}
