using System.ComponentModel.DataAnnotations;
using FixMyArea.Data;
using FixMyArea.Models;
using FixMyArea.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Controllers;

public sealed class ReportInput
{
    [Range(1, int.MaxValue)] public int AreaId { get; set; }
    [Range(1, int.MaxValue)] public int CategoryId { get; set; }
    [Required, Range(-90d, 90d)] public double? Latitude { get; set; }
    [Required, Range(-180d, 180d)] public double? Longitude { get; set; }
    [StringLength(250)] public string? Address { get; set; }
    [Required, StringLength(2000)] public string Description { get; set; } = "";
    public string? Subcategory { get; set; }
    public bool Anonymous { get; set; }
    public bool Hazard { get; set; }
    public int? PreviousComplaintId { get; set; }
    public Guid? DraftId { get; set; }
    [Required(ErrorMessage = "Attach a photo of the issue.")] public IFormFile? Photo { get; set; }
}

[Authorize]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class ComplaintsController(ApplicationDbContext db, CivicService civic) : Controller
{
    private const int Radius = 100;

    [HttpGet, Authorize(Roles = "Citizen")]
    public IActionResult Drafts() => View();

    [HttpGet, Authorize(Roles = "Citizen")]
    public async Task<IActionResult> Create(Guid? draft) =>
        await Editor(new ReportInput { DraftId = draft ?? Guid.NewGuid() });

    private async Task<IActionResult> Editor(ReportInput input)
    {
        ViewBag.Areas = await db.Areas.Where(a => a.Active).OrderBy(a => a.Name).ToListAsync();
        ViewBag.Categories = await db.Categories.Where(c => c.Active).OrderBy(c => c.Name).ToListAsync();
        return View("Create", input);
    }

    [HttpGet, Authorize(Roles = "Citizen")]
    public async Task<IActionResult> Nearby(int areaId, int categoryId, double latitude, double longitude)
    {
        if (!ModelState.IsValid || !(Math.Abs(latitude) <= 90 && Math.Abs(longitude) <= 180))
            return BadRequest();

        var candidates = await db.Complaints.Where(Complaint.Public)
            .Where(c => c.AreaId == areaId && c.CategoryId == categoryId &&
                Math.Abs(c.Latitude - latitude) <= 0.001)
            .Select(c => new { c.Id, c.TrackingId, c.Photo, c.Status, c.SupportCount,
                c.ConfirmationCount, c.Latitude, c.Longitude }).ToListAsync();
        return Json(candidates.Select(c => new { c.Id, c.TrackingId, c.Photo, c.Status,
            c.SupportCount, c.ConfirmationCount,
            Distance = CivicService.Distance(latitude, longitude, c.Latitude, c.Longitude) })
            .Where(c => c.Distance <= Radius).OrderBy(c => c.Distance));
    }

    [HttpPost, Authorize(Roles = "Citizen")]
    public async Task<IActionResult> Create([FromForm] ReportInput input)
    {
        if ((await civic.Me()).Suspended) return Forbid();
        var category = await db.Categories.SingleOrDefaultAsync(c => c.Active && c.Id == input.CategoryId);
        if (category == null) ModelState.AddModelError("", "Choose an active category.");
        else
        {
            var choices = category.Subcategories.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
            if (choices.Length > 0 ? !choices.Contains(input.Subcategory) : input.Subcategory != null)
                ModelState.AddModelError("", "Choose a valid subcategory.");
        }
        if (!await db.Areas.AnyAsync(a => a.Active && a.Id == input.AreaId))
            ModelState.AddModelError("", "Choose an active area.");
        if (!ModelState.IsValid) return await Editor(input);
        var lat = input.Latitude!.Value;
        var lng = input.Longitude!.Value;
        if (input.PreviousComplaintId is int previous)
        {
            var prior = await db.Complaints.Where(Complaint.Public).SingleOrDefaultAsync(c =>
                c.Id == previous && c.AreaId == input.AreaId && c.CategoryId == input.CategoryId &&
                c.Status == "VerifiedResolved");
            if (prior == null || !(CivicService.Distance(lat, lng, prior.Latitude, prior.Longitude) <= Radius))
            {
                ModelState.AddModelError("", "The linked report is no longer eligible. Review nearby reports again.");
                return await Editor(input);
            }
        }

        string photo;
        try { photo = await civic.Upload(input.Photo!); }
        catch (ValidationException ex)
        {
            ModelState.AddModelError("Photo", ex.Message);
            return await Editor(input);
        }

        var report = new Complaint
        {
            ReporterId = civic.UserId, AreaId = input.AreaId, CategoryId = category!.Id,
            Subcategory = input.Subcategory ?? "", Description = input.Description.Trim(),
            Anonymous = input.Anonymous, Address = input.Address ?? "", Photo = photo,
            Latitude = lat, Longitude = lng, PreviousComplaintId = input.PreviousComplaintId,
            Severity = input.Hazard ? 4 : category.Severity
        };
        await using var transaction = await db.Database.BeginTransactionAsync();
        db.Complaints.Add(report);
        await db.SaveChangesAsync();
        await civic.Log(report, "Submitted for moderation.", true);
        await civic.Admins($"{(report.Severity == 4 ? "Critical" : "New")} report {report.TrackingId} needs review.",
            $"/Admin/Complaints/Review/{report.Id}");
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        TempData["Message"] = $"Report {report.TrackingId} submitted for review.";
        TempData["SubmittedDraft"] = input.DraftId?.ToString();
        return RedirectToAction(nameof(Details), new { id = report.Id });
    }

    [AllowAnonymous, HttpGet]
    public async Task<IActionResult> Details(int id)
    {
        var c = await db.Complaints.FindAsync(id);
        if (c == null) return NotFound();
        var uid = User.Identity?.IsAuthenticated == true ? civic.UserId : null;
        var owner = uid == c.ReporterId;
        var privileged = owner || User.IsInRole("Admin");
        if (!c.IsPublic && !privileged) return NotFound();

        ViewBag.Owner = owner;
        ViewBag.Privileged = privileged;
        ViewBag.Reporter = c.Anonymous ? "Anonymous" : (await db.Profiles.FindAsync(c.ReporterId))?.Name ?? "Citizen";
        ViewBag.Area = (await db.Areas.FindAsync(c.AreaId))?.Name;
        ViewBag.Category = (await db.Categories.FindAsync(c.CategoryId))?.Name;
        ViewBag.Organization = c.OrganizationId is int org ? (await db.Organizations.FindAsync(org))?.Name : null;
        ViewBag.Previous = await db.Complaints.Where(Complaint.Public).SingleOrDefaultAsync(x => x.Id == c.PreviousComplaintId);
        ViewBag.History = await db.ActivityLogs.Where(l => l.ComplaintId == id && (!l.Private || privileged))
            .OrderByDescending(l => l.CreatedAt).ToListAsync();
        if (!c.IsPublic) return View(c);

        var profile = uid == null ? null : await db.Profiles.FindAsync(uid);
        ViewBag.Assigned = c.OrganizationId != null && profile?.OrganizationId == c.OrganizationId;
        var interactions = db.Interactions.Where(i => i.ComplaintId == id);
        ViewBag.Mine = await interactions.Where(i => i.UserId == uid).ToListAsync();
        ViewBag.Comments = await interactions.Where(i => i.Kind == "Comment" && !i.Hidden)
            .OrderByDescending(i => i.CreatedAt).ToListAsync();
        ViewBag.LastObservation = await interactions.Where(i => i.Kind == "Observe" && !i.Hidden)
            .MaxAsync(i => (DateTime?)i.CreatedAt);
        var evidence = await Latest(id);
        var activeRepair = evidence is { Approved: true, Rejected: false } ? evidence : null;
        ViewBag.Repair = activeRepair;
        ViewBag.RequiredVerifications = CivicService.RequiredWorkVerifications;
        ViewBag.VerifyCount = activeRepair == null ? 0 :
            await interactions.CountAsync(i => i.Kind == "Verify" && i.EvidenceId == activeRepair.Id && i.UserId != c.ReporterId);
        ViewBag.NotDoneCount = activeRepair == null ? 0 :
            await interactions.CountAsync(i => i.Kind == "Dispute" && i.EvidenceId == activeRepair.Id);
        ViewBag.MyWorkVote = activeRepair == null ? null :
            ((List<Interaction>)ViewBag.Mine).FirstOrDefault(i => i.EvidenceId == activeRepair.Id && i.Kind is "Verify" or "Dispute");
        ViewBag.Events = await db.VolunteerEvents.Where(e => e.ComplaintId == id &&
            (e.Status == "Approved" || e.Status == "Completed")).OrderBy(e => e.StartsAt).ToListAsync();
        return View(c);
    }

    private Task<Evidence?> Latest(int id) => db.Evidences.Where(e => e.ComplaintId == id)
        .OrderByDescending(e => e.Id).FirstOrDefaultAsync();

    [HttpPost, Authorize(Roles = "Citizen,DepartmentOfficer,NgoRepresentative")]
    public async Task<IActionResult> Interact(int id, string kind, string? text, int? evidenceId, int rating = 0)
    {
        if (!ModelState.IsValid || text?.Length > 1000) return BadRequest();
        var me = await civic.Me();
        if (me.Suspended) return Forbid();
        await using var transaction = await db.Database.BeginTransactionAsync();
        // Serialize participation and evidence decisions for this complaint.
        var c = await db.Complaints.FromSqlInterpolated($"SELECT * FROM [Complaints] WITH (UPDLOCK) WHERE [Id] = {id}")
            .Where(Complaint.Public).SingleOrDefaultAsync();
        if (c == null) return NotFound();
        var assigned = c.OrganizationId != null && me.OrganizationId == c.OrganizationId;
        if (!User.IsInRole("Citizen") && !(kind == "Comment" && assigned)) return Forbid();
        var owner = c.ReporterId == me.Id;
        var resolved = c.Status == "VerifiedResolved";
        var mine = await db.Interactions.Where(i => i.ComplaintId == id && i.UserId == me.Id).ToListAsync();
        var prior = mine.FirstOrDefault(i => i.Kind == kind);
        var item = new Interaction { ComplaintId = id, UserId = me.Id, Kind = kind };
        Evidence? repair = null;
        var message = "Thank you. Your update was recorded.";
        switch (kind)
        {
            case "Support" or "Follow":
                if (prior != null) db.Interactions.Remove(prior);
                if (kind == "Support") c.SupportCount = Math.Max(0, c.SupportCount + (prior == null ? 1 : -1));
                message = kind == "Support" ? (prior == null ? "Support added." : "Support removed.")
                    : (prior == null ? "Following this report." : "Unfollowed this report.");
                break;
            case "Confirm":
                if (owner || assigned) return Forbid();
                if (resolved || prior != null) return Conflict();
                if (++c.ConfirmationCount == 3) await civic.Log(c, "Three independent citizens confirmed this issue.");
                break;
            case "Observe":
                if (resolved) return Conflict();
                item.Text = text?.Trim() ?? "";
                await civic.Log(c, "A citizen reported that the issue is still unresolved.");
                break;
            case "Comment":
                if (string.IsNullOrWhiteSpace(text)) return BadRequest();
                item.Text = text.Trim();
                await civic.Log(c, "New comment on this report.");
                break;
            case "Rate":
                if (!owner) return Forbid();
                if (!resolved || prior != null) return Conflict();
                if (rating is < 1 or > 5) return BadRequest();
                item.Rating = rating;
                item.Text = text?.Trim() ?? "";
                break;
            case "Verify" or "Dispute" or "Reopen":
                if (assigned || (kind == "Verify" && owner)) return Forbid();
                if (c.Status != (kind == "Reopen" ? "VerifiedResolved" : "AwaitingVerification")) return Conflict();
                repair = await Latest(id);
                if (repair is not { Approved: true, Rejected: false } || repair.Id != evidenceId) return Conflict();
                if (mine.Any(i => i.EvidenceId == evidenceId &&
                    (kind == "Reopen" ? i.Kind == "Reopen" : i.Kind is "Verify" or "Dispute"))) return Conflict();
                item.EvidenceId = evidenceId;
                if (kind != "Verify")
                {
                    if (string.IsNullOrWhiteSpace(text)) return BadRequest();
                    item.Text = text.Trim();
                    if (kind == "Dispute")
                    {
                        repair.Approved = false;
                        repair.Rejected = true;
                        c.Status = "Reopened";
                        c.ResolvedAt = null;
                        await civic.Log(c, $"A citizen reported the organization's work is NOT done: {item.Text} Issue marked as unresolved.");
                        await civic.Admins($"Work marked WRONG / NOT done for {c.TrackingId}: {item.Text}", $"/Admin/Resolution/Review/{id}");
                        message = "You marked the work as NOT done. The issue is now marked unresolved, and both the admin and the organization head have been notified.";
                    }
                    else
                    {
                        await civic.Admins($"{kind} request for {c.TrackingId}", $"/Admin/Resolution/Review/{id}");
                        message = "Your reopening request was sent to a moderator.";
                    }
                }
                break;
            default: return BadRequest();
        }

        if (prior == null || kind is not ("Support" or "Follow")) db.Interactions.Add(item);
        await db.SaveChangesAsync();
        if (kind == "Verify")
        {
            await civic.CloseIfReady(c, repair!);
            var count = await db.Interactions.CountAsync(i =>
                i.ComplaintId == id && i.Kind == "Verify" && i.EvidenceId == repair!.Id && i.UserId != c.ReporterId);
            if (c.Status == "VerifiedResolved")
            {
                await civic.Admins($"{c.TrackingId} verified as done by {count} citizens and resolved.", $"/Complaints/Details/{id}");
                message = $"Thank you! {count}/{CivicService.RequiredWorkVerifications} citizens confirmed the organization completed the work. This issue is now resolved and closed.";
            }
            else
            {
                message = $"You confirmed the work is done ({count}/{CivicService.RequiredWorkVerifications} citizens confirmed). {Math.Max(0, CivicService.RequiredWorkVerifications - count)} more confirmation(s) needed to close this issue.";
            }
            await db.SaveChangesAsync();
        }
        await transaction.CommitAsync();
        TempData["Message"] = message;
        return RedirectToAction(nameof(Details), new { id });
    }
}

