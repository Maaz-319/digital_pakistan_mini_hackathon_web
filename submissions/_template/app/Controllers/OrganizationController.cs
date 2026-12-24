using System.ComponentModel.DataAnnotations;
using FixMyArea.Data;
using FixMyArea.Models;
using FixMyArea.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Controllers;

public class OfficialRequest
{
    [Required, StringLength(100)] public string Representative { get; set; } = "";
    [Required, StringLength(150), Display(Name="Organization name")] public string Name { get; set; } = "";
    [Required, RegularExpression("NGO", ErrorMessage="Only NGO applications are accepted. Government department accounts are pre-assigned.")]
    public string Type { get; set; } = "NGO";
    [Required, EmailAddress, StringLength(256)] public string Email { get; set; } = "";
    [Required, Phone, StringLength(30)] public string Phone { get; set; } = "";
    [Required, StringLength(2000)] public string Description { get; set; } = "";
    [Required, StringLength(1000)] public string Capabilities { get; set; } = "";
    [Display(Name="Primary service area")] public int AreaId { get; set; }
    public int[] AdditionalAreas { get; set; } = [];
    public int[] Categories { get; set; } = [];
    public IFormFile? Document { get; set; }
}

[Authorize(Roles="Citizen,DepartmentOfficer,NgoRepresentative")]
public class OrganizationController(ApplicationDbContext db, CivicService civic, UserManager<IdentityUser> users) : Controller
{
    private IQueryable<Application> Mine => db.Applications.Where(a => a.UserId == civic.UserId);

    [HttpGet]
    public async Task<IActionResult> Apply()
    {
        var p = await civic.Me();
        var user = await users.FindByIdAsync(p.Id);
        return await Show(new OfficialRequest { Representative=p.Name, Phone=p.Phone, Email=user?.Email ?? "", AreaId=p.AreaId ?? 0 });
    }

    private async Task<IActionResult> Show(OfficialRequest form)
    {
        ViewBag.History = await Mine.OrderByDescending(a => a.Id).ToListAsync();
        ViewBag.Areas = await db.Areas.Where(a => a.Active).OrderBy(a => a.Name).ToListAsync();
        ViewBag.Categories = await db.Categories.Where(c => c.Active).OrderBy(c => c.Name).ToListAsync();
        return View("Apply", form);
    }

    [HttpPost, Authorize(Roles="Citizen")]
    public async Task<IActionResult> Apply(OfficialRequest form)
    {
        if (form.Type != "NGO")
            ModelState.AddModelError("Type", "Only NGO applications are accepted. Government department accounts are pre-assigned.");
        var ids = form.AdditionalAreas.Append(form.AreaId).Distinct().ToArray();
        var areas = await db.Areas.Where(a => a.Active && ids.Contains(a.Id)).ToListAsync();
        var categories = await db.Categories.Where(c => c.Active && form.Categories.Contains(c.Id)).ToListAsync();
        if (areas.Count != ids.Length || categories.Count == 0 || categories.Count != form.Categories.Distinct().Count())
            ModelState.AddModelError("", "Choose active service areas and at least one active complaint category.");
        if (!ModelState.IsValid) return await Show(form);

        await using var tx = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var p = await civic.Me();
        if (p.Suspended || p.OrganizationId != null || await Mine.AnyAsync(a => a.Status != "Rejected"))
            return RedirectToAction(nameof(Apply));
        string key = "";
        if (form.Document != null)
        {
            try { key = await civic.Upload(form.Document); }
            catch (ValidationException ex)
            {
                ModelState.AddModelError("Document", ex.Message);
                return await Show(form);
            }
        }
        var request = new Application
        {
            UserId=p.Id, Name=form.Name.Trim(), Type=form.Type, AreaId=form.AreaId,
            Email=form.Email.Trim(), Phone=form.Phone.Trim(), Document=key,
            Description=string.Join("\n", new[]{
                $"Representative: {form.Representative.Trim()}",
                "Organization type: NGO",
                $"Requested areas: {string.Join(", ", areas.Select(a => a.Name))}",
                $"Categories: {string.Join(", ", categories.Select(c => c.Name))}",
                $"Capabilities: {form.Capabilities}", form.Description })
        };
        db.Applications.Add(request);
        await db.SaveChangesAsync();
        await civic.Admins($"Review application #{request.Id} from {request.Name}.", $"/Admin/OrganizationApplications/Review/{request.Id}");
        civic.Audit($"Submitted organization application #{request.Id}");
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        TempData["Message"] = "Application submitted for review.";
        return RedirectToAction(nameof(Apply));
    }
}


