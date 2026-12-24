using System.ComponentModel.DataAnnotations;
using FixMyArea.Data;
using FixMyArea.Models;
using FixMyArea.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Controllers;

[Authorize(Roles="Admin")]
public class AdminController(ApplicationDbContext db, CivicService civic, UserManager<IdentityUser> users) : Controller
{
    private async Task Lookups()
    {
        ViewBag.Areas = await db.Areas.OrderBy(a => a.Name).ToDictionaryAsync(a => a.Id);
        ViewBag.Categories = await db.Categories.OrderBy(c => c.Name).ToDictionaryAsync(c => c.Id);
        ViewBag.Orgs = await db.Organizations.OrderBy(o => o.Name).ToDictionaryAsync(o => o.Id);
    }

    private async Task People(IEnumerable<string> ids)
    {
        var keys = ids.Distinct().ToArray();
        ViewBag.Names = await db.Profiles.Where(p => keys.Contains(p.Id)).ToDictionaryAsync(p => p.Id, p => p.Name);
    }

    private async Task<List<T>> PageRows<T>(IQueryable<T> query, int page)
    {
        page = Math.Clamp(page, 1, 1000000);
        ViewBag.Page = page;
        var rows = await query.Skip((page-1)*25).Take(26).ToListAsync();
        ViewBag.More = rows.Count > 25;
        return rows.Take(25).ToList();
    }

    [HttpGet]
    public async Task<IActionResult> Dashboard()
    {
        var reports = db.Complaints;
        var counts = await reports.GroupBy(c => c.Status).Select(g => new { Status=g.Key, Count=g.Count() })
            .ToDictionaryAsync(g => g.Status, g => g.Count);
        ViewBag.Statuses = counts;
        ViewBag.Critical = await reports.Where(c => c.Status == "PendingApproval" && c.Severity == 4).OrderBy(c => c.Id).Take(5).ToListAsync();
        ViewBag.Recent = await db.Applications.OrderByDescending(a => a.Id).Take(5).ToListAsync();
        ViewBag.Evidence = await db.Evidences.Where(e => !e.Approved && !e.Rejected).OrderByDescending(e => e.Id).Take(5).ToListAsync();
        ViewBag.Escalations = await reports.Where(c => c.Escalated).OrderByDescending(c => c.DueAt).Take(5).ToListAsync();
        ViewBag.Logs = await db.AuditLogs.OrderByDescending(a => a.Id).Take(6).ToListAsync();
        ViewBag.Performance = await db.Organizations.Where(o => !o.IsNgo).OrderBy(o => o.Code)
            .Select(o => new DepartmentSummary(o.Name, db.Complaints.Count(c => c.OrganizationId == o.Id),
                db.Complaints.Count(c => c.OrganizationId == o.Id && c.Status == "VerifiedResolved"))).ToListAsync();
        return View(new (string Label, int Count, string Url)[] {
            ("Users", await db.Profiles.CountAsync(), "/Admin/Users"),
            ("Citizens", await db.UserRoles.CountAsync(r => db.Roles.Any(x => x.Id == r.RoleId && x.Name == "Citizen")), "/Admin/Users?role=Citizen"),
            ("Active organizations", await db.Organizations.CountAsync(o => o.Active), "/Admin/Organizations"),
            ("Pending applications", await db.Applications.CountAsync(a => a.Status == "Pending"), "/Admin/OrganizationApplications"),
            ("Pending reports", counts.GetValueOrDefault("PendingApproval"), "/Admin/Complaints"),
            ("Published", await reports.Where(Complaint.Public).CountAsync(), "/Admin/Complaints?tab=Approved"),
            ("Critical", await reports.CountAsync(c => c.Severity == 4 && c.Status != "Rejected"), "/Admin/Complaints?tab=Critical"),
            ("Awaiting verification", counts.GetValueOrDefault("AwaitingVerification"), "/Admin/Complaints?tab=All&status=AwaitingVerification"),
            ("Overdue", await reports.CountAsync(c => c.Overdue), "/Admin/Complaints?tab=Overdue"),
            ("Open disputes", await db.Interactions.CountAsync(i => i.Kind == "Dispute" && !i.Handled), "/Admin/Resolution"),
            ("Verified repairs", counts.GetValueOrDefault("VerifiedResolved"), "/Admin/Complaints?tab=All&status=VerifiedResolved")
        });
    }

    public record DepartmentSummary(string Name, int Total, int Verified);

    [HttpGet]
    public async Task<IActionResult> Complaints(string tab="PendingApproval", string? q=null, int? category=null,
        int? area=null, int? severity=null, DateTime? date=null, string? status=null, int page=1)
    {
        await Lookups();
        ViewBag.Tab = tab;
        var query = tab switch
        {
            "All" => db.Complaints.AsQueryable(),
            "Approved" => db.Complaints.Where(Complaint.Public),
            "Critical" => db.Complaints.Where(c => c.Severity == 4 && c.Status != "Rejected"),
            "Overdue" => db.Complaints.Where(c => c.Overdue),
            "Rejected" => db.Complaints.Where(c => c.Status == "Rejected"),
            _ => db.Complaints.Where(c => c.Status == "PendingApproval")
        };
        if (q != null) query = query.Where(c => c.TrackingId.Contains(q) || db.Profiles.Any(p => p.Id == c.ReporterId && p.Name.Contains(q))
            || db.Users.Any(u => u.Id == c.ReporterId && u.Email!.Contains(q)));
        if (category != null) query = query.Where(c => c.CategoryId == category);
        if (area != null) query = query.Where(c => c.AreaId == area);
        if (severity != null) query = query.Where(c => c.Severity == severity);
        if (date != null) query = query.Where(c => c.CreatedAt.Date == date.Value.Date);
        if (status != null) query = query.Where(c => c.Status == status);
        var rows = await PageRows(query.OrderByDescending(c => c.Severity == 4 && c.Status == "PendingApproval")
            .ThenByDescending(c => c.Id), page);
        await People(rows.Select(c => c.ReporterId));
        return View(rows);
    }

    [HttpGet("/Admin/Complaints/Review/{id:int}")]
    public async Task<IActionResult> Review(int id)
    {
        var c = await db.Complaints.FindAsync(id);
        if (c == null) return NotFound();
        await Lookups();
        ViewBag.Reporter = await db.Profiles.FindAsync(c.ReporterId);
        ViewBag.Email = await db.Users.Where(u => u.Id == c.ReporterId).Select(u => u.Email).FirstOrDefaultAsync();
        ViewBag.History = await db.ActivityLogs.Where(l => l.ComplaintId == id).OrderByDescending(l => l.Id).ToListAsync();
        var nearby = await db.Complaints.Where(Complaint.Public).Where(x => x.Id != id &&
            (x.Id == c.PreviousComplaintId || (x.CategoryId == c.CategoryId && Math.Abs(x.Latitude-c.Latitude) < .002)))
            .OrderByDescending(x => x.Id).ToListAsync();
        ViewBag.Nearby = nearby.Where(x => x.Id == c.PreviousComplaintId ||
            CivicService.Distance(x.Latitude,x.Longitude,c.Latitude,c.Longitude) <= 100).Take(8).ToList();
        ViewBag.Rule = await db.RoutingRules.Where(r => r.Active && r.CategoryId == c.CategoryId && (r.Subcategory=="" || r.Subcategory==c.Subcategory) && (r.AreaId == c.AreaId || r.AreaId == null))
            .OrderByDescending(r=>r.Subcategory!="").ThenByDescending(r => r.AreaId.HasValue).FirstOrDefaultAsync();
        return View(c);
    }

    [HttpPost("/Admin/Complaints/Review/{id:int}")]
    public async Task<IActionResult> Moderate(int id, string decision, string? reason, int categoryId,
        string? subcategory, int severity, int? organizationId)
    {
        IActionResult Back(string message)
        {
            TempData["Message"] = message;
            return RedirectToAction(nameof(Review), new { id });
        }
        var c = await db.Complaints.FindAsync(id);
        if (c == null) return NotFound();
        if (c.Status != "PendingApproval") return Back("This report has already been reviewed.");
        if (decision == "Reject")
        {
            if (string.IsNullOrWhiteSpace(reason) || reason.Length > 1000) return Back("A private rejection reason is required (up to 1,000 characters).");
            c.Status = "Rejected";
            c.RejectionReason = reason.Trim();
            await civic.Log(c, $"Rejected — {c.RejectionReason}", true);
            civic.Audit($"Rejected complaint #{id} {c.TrackingId} — {c.RejectionReason}");
        }
        else if (decision == "Approve")
        {
            var category = await db.Categories.FindAsync(categoryId);
            if (!ModelState.IsValid || category?.Active != true || severity is < 1 or > 4)
                return Back("Select an active category and severity from 1 to 4.");
            var choices = category.Subcategories.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
            if (choices.Length > 0 ? !choices.Contains(subcategory) : subcategory != null)
                return Back("Match the subcategory to the chosen category.");
            if (organizationId != null && !await db.Organizations.AnyAsync(o => o.Id == organizationId && o.Active && !o.IsNgo
                && (o.AreaId == null || o.AreaId == c.AreaId))) return Back("Select an active department serving this area.");
            if(c.Severity!=severity && (string.IsNullOrWhiteSpace(reason)||reason.Length>1000))
                return Back("Explain why the severity needs to change.");
            var before = $"category {c.CategoryId}/{c.Subcategory}, severity {c.Severity}";
            c.Status = "Reported";
            c.ApprovedAt = DateTime.UtcNow;
            c.CategoryId = categoryId;
            c.Subcategory = subcategory ?? "";
            c.Severity = severity;
            await civic.Route(c);
            c.OrganizationId = organizationId ?? c.OrganizationId;
            await civic.Log(c, "Report approved and published.");
            var recipients = await db.Profiles.Where(p => p.Alerts && !p.Suspended && p.AreaId == c.AreaId && p.Id != c.ReporterId)
                .Select(p => p.Id).ToListAsync();
            foreach (var uid in recipients)
                civic.Notify(uid, $"New neighborhood report · {category.Name} · {c.TrackingId}", $"/Complaints/Details/{id}");
            civic.Audit($"Published complaint #{id} {c.TrackingId}: {before} → category {categoryId}/{c.Subcategory}, severity {severity}, organization {c.OrganizationId}, reason {reason}");
        }
        else return BadRequest();
        await db.SaveChangesAsync();
        return Back($"Report {c.Status}.");
    }

    private IActionResult ReturnTo(string action, string message)
    {
        TempData["Message"] = message;
        return RedirectToAction(action);
    }

    private async Task<IActionResult> Save(string action, string log)
    {
        civic.Audit(log);
        await db.SaveChangesAsync();
        return ReturnTo(action, "Changes saved.");
    }

    [HttpGet]
    public async Task<IActionResult> Categories() => View(await db.Categories.OrderBy(c => c.Name).ToListAsync());

    [HttpPost]
    public async Task<IActionResult> Categories(int id, string name, string? subcategories, int severity, bool ngoAllowed, bool active)
    {
        const string page = nameof(Categories);
        if (!ModelState.IsValid || id < 0 || string.IsNullOrWhiteSpace(name) || name.Length > 150 || severity is < 1 or > 4 ||
            await db.Categories.AnyAsync(c => c.Id != id && c.Name == name.Trim()))
            return ReturnTo(page, "Enter a unique category name and severity from 1 to 4.");
        var c = id == 0 ? new Category() : await db.Categories.FindAsync(id);
        if (c == null) return NotFound();
        if (id == 0) db.Categories.Add(c);
        c.Name = name.Trim();
        c.Subcategories = string.Join(", ", (subcategories ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries |
            StringSplitOptions.TrimEntries).Distinct(StringComparer.OrdinalIgnoreCase));
        c.Severity = severity;
        c.NgoAllowed = ngoAllowed;
        c.Active = active;
        return await Save(page, $"Saved category {c.Name} · severity {severity}, NGO {ngoAllowed}, active {active}");
    }

    [HttpGet]
    public async Task<IActionResult> Areas()
    {
        await Lookups();
        ViewBag.Reports = await db.Complaints.GroupBy(c => c.AreaId).Select(g => new { Id=g.Key, Count=g.Count() })
            .ToDictionaryAsync(x => x.Id, x => x.Count);
        ViewBag.Rules = await db.RoutingRules.Where(r => r.Active).ToListAsync();
        return View(await db.Areas.OrderBy(a => a.Name).ToListAsync());
    }

    [HttpPost]
    public async Task<IActionResult> Areas(int id, string name, bool active)
    {
        const string page = nameof(Areas);
        if (!ModelState.IsValid || id < 0 || string.IsNullOrWhiteSpace(name) || name.Length > 150 ||
            await db.Areas.AnyAsync(a => a.Id != id && a.Name == name.Trim()))
            return ReturnTo(page, "Enter a unique area name.");
        var a = id == 0 ? new Area() : await db.Areas.FindAsync(id);
        if (a == null) return NotFound();
        if (id == 0) db.Areas.Add(a);
        a.Name = name.Trim();
        a.Active = active;
        return await Save(page, $"Saved area {a.Name} · active {active}");
    }

    [HttpGet]
    public async Task<IActionResult> Organizations(bool? ngo)
    {
        await Lookups();
        ViewBag.Members = await db.Profiles.Where(p => p.OrganizationId != null).ToListAsync();
        ViewBag.HeadEmails = await (from u in db.Users
            join membership in db.UserRoles on u.Id equals membership.UserId
            join role in db.Roles on membership.RoleId equals role.Id
            where role.Name == "DepartmentOfficer"
            select new { u.Id, u.Email, Enabled = u.PasswordHash != null })
            .ToDictionaryAsync(u => u.Id, u => (u.Email ?? "") + (u.Enabled ? "" : " (password pending)"));
        ViewBag.Totals = await db.Complaints.Where(c => c.OrganizationId != null).GroupBy(c => c.OrganizationId!.Value)
            .Select(g => new { Id=g.Key, Total=g.Count(), Verified=g.Count(c => c.Status == "VerifiedResolved") })
            .ToDictionaryAsync(x => x.Id,x => $"{x.Verified} verified of {x.Total} assigned");
        return View(await db.Organizations.Where(o => ngo == null || o.IsNgo == ngo).OrderBy(o => o.Code).ToListAsync());
    }

    [HttpPost]
    public async Task<IActionResult> Organizations(int id, string name, string code, int? areaId, bool isNgo, bool qualified, bool active, string? email, string? headName, [FromForm] string? password, [FromForm] string? confirm)
    {
        const string page = nameof(Organizations);
        if (!ModelState.IsValid || id < 0 || string.IsNullOrWhiteSpace(name) || name.Length > 150 ||
            string.IsNullOrWhiteSpace(code) || code.Length > 30)
            return ReturnTo(page, "Enter a valid organization name and code.");
        await using var tx = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var o = id == 0 ? new Organization() : await db.Organizations.FindAsync(id);
        if (o == null) return NotFound();
        if (await db.Organizations.AnyAsync(x => x.Id != id && (x.Code == code.Trim() || x.Name == name.Trim())) ||
            (areaId != null && !await db.Areas.AnyAsync(a => a.Id == areaId && (a.Active || !active))))
            return ReturnTo(page, "Choose a unique name and code and a valid service area.");
        if (id != 0 && (o.IsNgo != isNgo || (o.Code == "D12" && (code.Trim() != "D12" || areaId != null))))
            return ReturnTo(page, "Organization type and citywide fallback identity must be preserved.");
        if (id != 0 && areaId != o.AreaId && areaId != null && await db.RoutingRules.AnyAsync(r => r.Active &&
            (r.OrganizationId == id || r.BackupId == id) && r.AreaId != areaId))
            return ReturnTo(page, "Update routing rules outside this service area first.");
        if (id == 0) db.Organizations.Add(o);
        if (id != 0 && o.Active != active)
        {
            var applications = await db.Applications.Where(a => a.OrganizationId == id &&
                (a.Status == "Approved" || a.Status == "Suspended")).ToListAsync();
            foreach (var a in applications)
            {
                a.Status = active ? "Approved" : "Suspended";
                civic.Notify(a.UserId, $"{name} is now {(active ? "active" : "suspended")}.", "/Organization/Apply");
            }
        }
        o.Name = name.Trim();
        o.Code = code.Trim().ToUpperInvariant();
        o.AreaId = areaId;
        o.IsNgo = isNgo;
        o.Qualified = isNgo && qualified;
        o.Active = active;
        if (id == 0 && !isNgo)
        {
            await db.SaveChangesAsync();
            var error = await CreateOfficer(o, email, headName, password, confirm);
            if (error != null) return ReturnTo(page, error); // Disposal rolls back both records.
        }
        var result = await Save(page, $"Saved organization {o.Code} {o.Name} · area {areaId}, active {active}, qualified {o.Qualified}");
        await tx.CommitAsync();
        return result;
    }

    private static string? PasswordError(string? password, string? confirm) =>
        password is not { Length: >= 10 and <= 128 } || password != confirm
            ? "Enter matching passwords of 10 to 128 characters." : null;

    private async Task<string?> CreateOfficer(Organization org, string? email, string? headName,
        string? password, string? confirm)
    {
        if (PasswordError(password, confirm) is string error) return error;
        email = email?.Trim();
        if (string.IsNullOrWhiteSpace(headName) || headName.Length > 100 ||
            string.IsNullOrEmpty(email) || email.Length > 254 || !new EmailAddressAttribute().IsValid(email))
            return "Enter a head name and valid sign-in email.";
        if (await users.FindByEmailAsync(email) != null || await users.FindByNameAsync(email) != null)
            return "Use a unique email for this department.";
        var head = new IdentityUser { Email = email, UserName = email };
        var created = await users.CreateAsync(head, password!);
        if (!created.Succeeded) return string.Join(" ", created.Errors.Select(e => e.Description));
        if (!(await users.AddToRoleAsync(head, "DepartmentOfficer")).Succeeded)
            return "Could not assign the department role. No changes saved.";
        db.Profiles.Add(new Profile { Id = head.Id, Name = headName.Trim(), Language = "English",
            OrganizationId = org.Id, AreaId = org.AreaId });
        return null;
    }

    [HttpPost]
    public async Task<IActionResult> DepartmentPassword(int id, string? officerId, [FromForm] string? password,
        [FromForm] string? confirm, string? email, string? headName)
    {
        const string page = nameof(Organizations);
        if (!ModelState.IsValid || id <= 0) return BadRequest();
        if (PasswordError(password, confirm) is string error) return ReturnTo(page, error);
        await using var tx = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var org = await db.Organizations.SingleOrDefaultAsync(o => o.Id == id && !o.IsNgo);
        if (org == null) return NotFound();
        var members = db.Profiles.Where(p => p.OrganizationId == id);
        if (string.IsNullOrEmpty(officerId))
        {
            if (await members.AnyAsync()) return BadRequest();
            var problem = await CreateOfficer(org, email, headName, password, confirm);
            if (problem != null) return ReturnTo(page, problem);
        }
        else
        {
            if (!await members.AnyAsync(p => p.Id == officerId)) return NotFound();
            var head = await users.FindByIdAsync(officerId);
            if (head == null || await users.GetRolesAsync(head) is not ["DepartmentOfficer"]) return Forbid();
            var token = await users.GeneratePasswordResetTokenAsync(head);
            var result = await users.ResetPasswordAsync(head, token, password!);
            if (!result.Succeeded) return ReturnTo(page, string.Join(" ", result.Errors.Select(e => e.Description)));
        }
        var response = await Save(page, $"Set department sign-in for {org.Code} ({officerId ?? "new head"})");
        await tx.CommitAsync();
        return response;
    }

    [HttpGet]
    public async Task<IActionResult> RoutingRules()
    {
        await Lookups();
        return View(await db.RoutingRules.OrderBy(r => r.CategoryId).ThenBy(r => r.AreaId).ToListAsync());
    }

    [HttpPost]
    public async Task<IActionResult> RoutingRules(int id, int categoryId, int? areaId, int organizationId, int? backupId, bool active,string? subcategory)
    {
        const string page = nameof(RoutingRules);
        if (!ModelState.IsValid || id < 0) return ReturnTo(page, "Check the selected rule values.");
        var rule = id == 0 ? new RoutingRule() : await db.RoutingRules.FindAsync(id);
        if (rule == null) return NotFound();
        var eligible = db.Organizations.Where(o => !o.IsNgo && (!active || (o.Active && (o.AreaId == null || o.AreaId == areaId))));
        if (!await db.Categories.AnyAsync(c => c.Id == categoryId && (!active || c.Active)) ||
            (areaId != null && !await db.Areas.AnyAsync(a => a.Id == areaId && (!active || a.Active))) ||
            !await eligible.AnyAsync(o => o.Id == organizationId) || backupId == organizationId ||
            (backupId != null && !await eligible.AnyAsync(o => o.Id == backupId)))
            return ReturnTo(page, "Check category, area and coverage. The backup must be a different department.");
        subcategory = subcategory?.Trim() ?? "";
        var selected = await db.Categories.FindAsync(categoryId);
        if(subcategory.Length>160 || (active && subcategory!="" && !selected!.Subcategories.Split(',',StringSplitOptions.TrimEntries).Contains(subcategory)))
            return ReturnTo(page,"Select a subcategory within the chosen category.");
        rule.Subcategory=subcategory;
        if (active && await db.RoutingRules.AnyAsync(r => r.Id != id && r.Active && r.CategoryId == categoryId && r.AreaId == areaId && r.Subcategory==subcategory))
            return ReturnTo(page, "An active rule already covers this category and area.");
        if (id == 0) db.RoutingRules.Add(rule);
        rule.CategoryId = categoryId;
        rule.AreaId = areaId;
        rule.OrganizationId = organizationId;
        rule.BackupId = backupId;
        rule.Active = active;
        try { return await Save(page, $"Routing category #{categoryId}, area {areaId} → organization #{organizationId}, backup {backupId}, active {active}"); }
        catch (DbUpdateException ex) when (ex.InnerException is Microsoft.Data.SqlClient.SqlException { Number: 2601 or 2627 })
        { return ReturnTo(page, "A matching rule was just saved. Review the current rules."); }
    }

    [HttpGet]
    public async Task<IActionResult> Comments(int? complaintId, string? author, bool? hidden, DateTime? date, int page=1)
    {
        var query = db.Interactions.Where(i => i.Kind == "Comment");
        if (complaintId != null) query = query.Where(i => i.ComplaintId == complaintId);
        if (author != null) query = query.Where(i => i.UserId == author || db.Profiles.Any(p => p.Id == i.UserId && p.Name.Contains(author)));
        if (hidden != null) query = query.Where(i => i.Hidden == hidden);
        if (date != null) query = query.Where(i => i.CreatedAt.Date == date.Value.Date);
        var rows = await PageRows(query.OrderByDescending(i => i.Id), page);
        await People(rows.Select(i => i.UserId));
        return View(rows);
    }

    [HttpPost]
    public async Task<IActionResult> SetVisibility(int id, bool hide, string reason)
    {
        var i = await db.Interactions.SingleOrDefaultAsync(i => i.Id == id && i.Kind == "Comment");
        if (i == null) return NotFound();
        if (!ModelState.IsValid || string.IsNullOrWhiteSpace(reason) || reason.Length > 500)
            return ReturnTo(nameof(Comments), "Enter a moderation reason.");
        i.Hidden = hide;
        return await Save(nameof(Comments), $"{(hide ? "Hid" : "Restored")} comment #{id} on complaint #{i.ComplaintId} by {i.UserId} — {reason.Trim()}");
    }

    [HttpGet]
    public async Task<IActionResult> AuditLogs(string? actor, string? q, DateTime? date, int page=1)
    {
        var query = db.AuditLogs.AsQueryable();
        if (actor != null) query = query.Where(l => l.UserId == actor || db.Profiles.Any(p => p.Id == l.UserId && p.Name.Contains(actor)));
        if (q != null) query = query.Where(l => l.Action.Contains(q));
        if (date != null) query = query.Where(l => l.CreatedAt.Date == date.Value.Date);
        var rows = await PageRows(query.OrderByDescending(l => l.Id), page);
        await People(rows.Select(l => l.UserId));
        return View(rows);
    }
}

