using FixMyArea.Services;
using Microsoft.AspNetCore.Authorization;
using FixMyArea.Data;
using FixMyArea.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Controllers;

public record Contributor(string Name, int Reports, int Confirmations, bool Me)
{
    public int Points => Reports * 5 + Confirmations * 2;
    public string Level => Points >= 50 ? "Champion" : Points >= 15 ? "Advocate" : "Contributor";
}

public class LeaderboardController(ApplicationDbContext db, CivicService civic) : Controller
{
    public async Task<IActionResult> Index(bool organizations = false)
    {
        var reports = db.Complaints.Where(Complaint.Public).AsNoTracking();
        if (organizations)
        {
            var orgs = await db.Organizations.Where(o => o.Active).ToDictionaryAsync(o => o.Id);
            var rows = await reports.Where(c => c.OrganizationId != null).ToListAsync();
            ViewBag.Teams = orgs.Values.Select(o => (Team:o, Stats:Performance.Calculate(rows.Where(c => c.OrganizationId == o.Id))))
                .OrderByDescending(x => x.Stats.Resolved).ThenBy(x => x.Team.Name).ToList();
            return View(new List<Contributor>());
        }
        var contributions = await reports.Where(c => !c.Anonymous).GroupBy(c => c.ReporterId)
            .Select(g => new { Id = g.Key, Count = g.Count() }).ToDictionaryAsync(g => g.Id, g => g.Count);
        var confirmations = await db.Interactions.Where(i => i.Kind == "Confirm" && !i.Hidden &&
            reports.Any(c => c.Id == i.ComplaintId && c.ReporterId != i.UserId))
            .GroupBy(i => i.UserId).Select(g => new { Id = g.Key, Count = g.Select(i => i.ComplaintId).Distinct().Count() })
            .ToDictionaryAsync(g => g.Id, g => g.Count);
        var citizens = await db.Profiles.Where(p => !p.Suspended && db.UserRoles.Any(u => u.UserId == p.Id &&
            db.Roles.Any(r => r.Id == u.RoleId && r.Name == "Citizen"))).Select(p => new { p.Id, p.Name }).ToListAsync();
        return View(citizens.Select(p => new Contributor(p.Name, contributions.GetValueOrDefault(p.Id),
            confirmations.GetValueOrDefault(p.Id), p.Id == civic.UserId)).Where(p => p.Points > 0)
            .OrderByDescending(p => p.Points).ThenBy(p => p.Name).ToList());
    }
}
