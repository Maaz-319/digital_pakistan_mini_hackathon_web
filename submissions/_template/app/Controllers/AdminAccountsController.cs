using System.ComponentModel.DataAnnotations;
using FixMyArea.Data;
using FixMyArea.Models;
using FixMyArea.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Controllers;

public class AccountRow
{
    public required Profile Person { get; init; }
    public string? Email { get; init; }
    public string? Role { get; init; }
    public DateTime? Registered { get; init; }
}

[Authorize(Roles="Admin"), Route("Admin")]
public class AdminAccountsController(ApplicationDbContext db, CivicService civic, UserManager<IdentityUser> users) : Controller
{
    private async Task Lookups()
    {
        ViewBag.Areas = await db.Areas.ToDictionaryAsync(x => x.Id, x => x.Name);
        ViewBag.Orgs = await db.Organizations.ToDictionaryAsync(x => x.Id, x => x.Name);
    }

    [HttpGet("OrganizationApplications")]
    public async Task<IActionResult> OrganizationApplications(string status="Pending", string? q=null, string? type=null,
        int? area=null, DateTime? date=null)
    {
        await Lookups();
        ViewBag.Status = status;
        var query = db.Applications.Where(a => a.Status == status);
        if (q != null) query = query.Where(a => a.Name.Contains(q) || a.Email.Contains(q) || a.Description.Contains(q)
            || db.Profiles.Any(p => p.Id == a.UserId && p.Name.Contains(q)));
        if (type != null) query = query.Where(a => a.Type == type);
        if (area != null) query = query.Where(a => a.AreaId == area);
        if (date != null) query = query.Where(a => a.CreatedAt.Date == date.Value.Date);
        var rows = await query.OrderByDescending(a => a.Id).ToListAsync();
        var ids = rows.Select(a => a.UserId).ToArray();
        ViewBag.Names = await db.Profiles.Where(p => ids.Contains(p.Id)).ToDictionaryAsync(p => p.Id,p => p.Name);
        return View(rows);
    }

    [HttpGet("OrganizationApplications/Review/{id:int}")]
    public async Task<IActionResult> Review(int id)
    {
        var a = await db.Applications.FindAsync(id);
        if (a == null) return NotFound();
        await Lookups();
        ViewBag.Person = await db.Profiles.FindAsync(a.UserId);
        ViewBag.Prior = await db.Applications.Where(x => x.UserId == a.UserId && x.Id < id).OrderByDescending(x => x.Id).ToListAsync();
        ViewBag.Options = await db.Organizations.Where(o => o.Active && o.IsNgo
            && (o.AreaId == null || o.AreaId == a.AreaId)).ToListAsync();
        return View(a);
    }

    [HttpPost("OrganizationApplications/Review/{id:int}")]
    public async Task<IActionResult> Decide(int id, string decision, string reason, int? organizationId, bool qualified)
    {
        IActionResult Back(string message)
        {
            TempData["Message"] = message;
            return RedirectToAction(nameof(Review), new { id });
        }
        if (!ModelState.IsValid || decision is not ("Approved" or "Rejected") || string.IsNullOrWhiteSpace(reason) || reason.Length > 1000)
            return Back("Choose a decision and enter a reason of up to 1,000 characters.");
        await using var tx = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var a = await db.Applications.FindAsync(id);
        if (a == null) return NotFound();
        if (a.Status != "Pending") return Back("This application has already been reviewed.");
        if (decision == "Approved")
        {
            if (a.Type != "NGO")
                return Back("Only NGO applications can be approved. Government department accounts are pre-assigned and limited to one head per department.");
            var p = await db.Profiles.FindAsync(a.UserId);
            var user = await users.FindByIdAsync(a.UserId);
            if (p == null || p.Suspended || p.OrganizationId != null || user == null ||
                !(await users.GetRolesAsync(user)).SequenceEqual(new[] { "Citizen" }) ||
                !await db.Areas.AnyAsync(x => x.Id == a.AreaId && x.Active))
                return Back("Check the applicant’s active citizen status and service area before approval.");

            if (organizationId.HasValue)
            {
                var org = await db.Organizations.FindAsync(organizationId);
                if (org == null || !org.Active || !org.IsNgo || (org.AreaId != null && org.AreaId != a.AreaId))
                    return Back("Choose an active NGO serving this area.");
                a.OrganizationId = org.Id;
            }
            else
            {
                if (await db.Organizations.AnyAsync(o => o.Name == a.Name))
                    return Back("An organization with this name already exists. Review its type and coverage before linking it.");
                var org = new Organization { Name=a.Name, AreaId=a.AreaId, IsNgo=true,
                    Code=$"APP-{a.Id}", Qualified=qualified };
                db.Organizations.Add(org);
                await db.SaveChangesAsync();
                a.OrganizationId = org.Id;
            }
            p.OrganizationId = a.OrganizationId;
            var role = "NgoRepresentative";
            if (!(await users.RemoveFromRoleAsync(user,"Citizen")).Succeeded ||
                !(await users.AddToRoleAsync(user,role)).Succeeded ||
                !(await users.UpdateSecurityStampAsync(user)).Succeeded)
                return Back("Role update failed. No changes were saved.");
        }
        a.Status = decision;
        a.Reason = reason.Trim();
        civic.Audit($"{decision} application #{id} for {a.UserId} (organization {a.OrganizationId}) — {a.Reason}");
        civic.Notify(a.UserId, $"Application #{id} {decision.ToLowerInvariant()}. {a.Reason}", "/Organization/Apply");
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return Back($"Application {decision.ToLowerInvariant()}.");
    }

    private IQueryable<AccountRow> Accounts =>
        from p in db.Profiles
        join u in db.Users on p.Id equals u.Id
        join ur in db.UserRoles on p.Id equals ur.UserId
        join role in db.Roles on ur.RoleId equals role.Id
        select new AccountRow { Person=p, Email=u.Email, Role=role.Name,
            Registered=db.AuditLogs.Where(l => l.UserId == p.Id && l.Action == "Registered as Citizen").Min(l => (DateTime?)l.CreatedAt) };

    [HttpGet("Users")]
    public async Task<IActionResult> Users(string? q, string? role, int? org, int? area, bool? suspended)
    {
        await Lookups();
        var query = Accounts;
        ViewBag.Counts = await query.GroupBy(x => x.Role!).Select(g => new { Role=g.Key, Count=g.Count() })
            .ToDictionaryAsync(g => g.Role, g => g.Count);
        ViewBag.Suspended = await db.Profiles.CountAsync(p => p.Suspended);
        if (q != null) query = query.Where(x => x.Person.Name.Contains(q) || x.Email!.Contains(q));
        if (role != null) query = query.Where(x => x.Role == role);
        if (org != null) query = query.Where(x => x.Person.OrganizationId == org);
        if (area != null) query = query.Where(x => x.Person.AreaId == area);
        if (suspended != null) query = query.Where(x => x.Person.Suspended == suspended);
        return View(await query.OrderBy(x => x.Person.Name).ToListAsync());
    }

    [HttpGet("Users/{id}")]
    public async Task<IActionResult> UserDetails(string id)
    {
        var row = await Accounts.FirstOrDefaultAsync(x => x.Person.Id == id);
        if (row == null) return NotFound();
        await Lookups();
        ViewBag.Reports = await db.Complaints.Where(c => c.ReporterId == id).OrderByDescending(c => c.Id).Take(25).ToListAsync();
        ViewBag.History = await db.AuditLogs.Where(l => l.UserId == id || l.Action.Contains(id)).OrderByDescending(l => l.Id).Take(40).ToListAsync();
        ViewBag.Activity = await db.Interactions.Where(x => x.UserId == id).OrderByDescending(x => x.Id).Take(25).ToListAsync();
        return View(row);
    }

    [HttpPost("Users/{id}/Status")]
    public async Task<IActionResult> SetStatus(string id, [Microsoft.AspNetCore.Mvc.ModelBinding.BindRequired] bool suspend, bool confirm, string reason)
    {
        if (!confirm || !ModelState.IsValid || string.IsNullOrWhiteSpace(reason) || reason.Length > 500) return BadRequest();
        await using var tx = await db.Database.BeginTransactionAsync();
        var user = await users.FindByIdAsync(id);
        var p = await db.Profiles.FindAsync(id);
        if (user == null || p == null) return NotFound();
        if (id == civic.UserId) return Forbid();
        if (p.Suspended == suspend) return Conflict();
        p.Suspended = suspend;
        if (!(await users.UpdateSecurityStampAsync(user)).Succeeded) return Conflict();
        var action = suspend ? "Suspended" : "Restored";
        civic.Audit($"{action} user {id} — {reason.Trim()}");
        civic.Notify(id, $"Account {action.ToLowerInvariant()}. {reason.Trim()}", "/Account/Profile");
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        TempData["Message"] = $"Account {action.ToLowerInvariant()}.";
        return RedirectToAction(nameof(UserDetails), new { id });
    }
}

