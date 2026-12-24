using FixMyArea.Services;
using Microsoft.AspNetCore.Authorization;
using FixMyArea.Data;
using FixMyArea.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Controllers;

[Authorize(Roles = "Citizen")]
public class DashboardController(ApplicationDbContext db, CivicService civic) : Controller
{
    public async Task<IActionResult> Index(string tab = "My reports")
    {
        var me = await civic.Me();
        if (me.Suspended) return Forbid();
        await ReportFilter.Lookups(db, this);
        var mine = db.Complaints.AsNoTracking().Where(c => c.ReporterId == me.Id);
        var visible = db.Complaints.AsNoTracking().Where(Complaint.Public);
        var actions = db.Interactions.Where(i => i.UserId == me.Id && !i.Hidden);
        var supported = visible.Where(c => actions.Any(i => i.ComplaintId == c.Id && i.Kind == "Support"));
        var following = visible.Where(c => actions.Any(i => i.ComplaintId == c.Id && i.Kind == "Follow"));
        var resolved = mine.Where(c => c.Status == "VerifiedResolved");
        var events = await db.VolunteerEvents.Where(e => db.Registrations.Any(r => r.UserId == me.Id && r.VolunteerEventId == e.Id))
            .OrderByDescending(e => e.StartsAt).ToListAsync();

        ViewBag.Events = events;
        ViewBag.Personal = true;
        ViewBag.Tab = tab;
        ViewBag.Me = me;
        ViewBag.Counts = new Dictionary<string,int> {
            ["Submitted"] = await mine.CountAsync(), ["Pending"] = await mine.CountAsync(c => c.Status == "PendingApproval"),
            ["Active"] = await mine.Where(Complaint.Public).CountAsync(c => c.Status != "VerifiedResolved"),
            ["Resolved"] = await resolved.CountAsync(), ["Supported"] = await supported.CountAsync(),
            ["Following"] = await following.CountAsync(), ["Joined events"] = events.Count };
        ViewBag.Notices = await db.Notices.Where(n => n.UserId == me.Id).OrderByDescending(n => n.CreatedAt).Take(4).ToListAsync();
        ViewBag.Nearby = await visible.Where(c => c.AreaId == me.AreaId && c.ReporterId != me.Id && c.Status != "VerifiedResolved")
            .OrderByDescending(c => c.CreatedAt).Take(3).ToListAsync();
        ViewBag.Rate = await resolved.Where(c => !actions.Any(i => i.ComplaintId == c.Id && i.Kind == "Rate"))
            .OrderByDescending(c => c.ResolvedAt).Take(3).ToListAsync();
        var reports = tab switch {
            "Supported" => supported, "Following" => following, "Resolved" => resolved,
            "My events" => mine.Where(c => false), _ => mine };
        return View(await reports.OrderByDescending(c => c.CreatedAt).ToListAsync());
    }
}
