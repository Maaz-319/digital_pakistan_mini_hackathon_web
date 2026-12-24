using System.ComponentModel.DataAnnotations;
using FixMyArea.Data;
using FixMyArea.Models;
using FixMyArea.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Controllers;

public class PersonalSettings
{
    [Required, StringLength(100), Display(Name = "Full name")] public string Name { get; set; } = "";
    [Phone, StringLength(30)] public string? Phone { get; set; }
    [Required, Display(Name = "Neighborhood")] public int? AreaId { get; set; }
    public bool Alerts { get; set; }
}

public class Signup : PersonalSettings
{
    [Required, EmailAddress, StringLength(256)] public string Email { get; set; } = "";
    [Required, DataType(DataType.Password)] public string Password { get; set; } = "";
    [Required, Compare(nameof(Password)), DataType(DataType.Password), Display(Name="Confirm password")]
    public string Confirm { get; set; } = "";
}

public class LoginForm
{
    [Required, Display(Name="Sign in as")] public string SelectedRole { get; set; } = "Citizen";
    [Required, Display(Name="Email or username")] public string Login { get; set; } = "";
    [Required, DataType(DataType.Password)] public string Password { get; set; } = "";
    public bool Remember { get; set; }
    public string? ReturnUrl { get; set; }
}

public class AdminLoginForm
{
    [Required, Display(Name="Email or username")] public string Login { get; set; } = "";
    [Required, DataType(DataType.Password)] public string Password { get; set; } = "";
    public bool Remember { get; set; }
    public string? ReturnUrl { get; set; }
}

[Authorize]
public class AccountController(ApplicationDbContext db, CivicService civic, UserManager<IdentityUser> users,
    SignInManager<IdentityUser> signIn) : Controller
{
    private IActionResult Portal(IList<string> roles) => Redirect(
        roles.Contains("Admin") ? "/Admin/Dashboard" :
        roles.Contains("DepartmentOfficer") ? "/Department" :
        roles.Contains("NgoRepresentative") ? "/Ngo" : "/Dashboard");

    private async Task LoadLoginRoles()
    {
        ViewBag.Organizations = await db.Organizations
            .Where(o => o.Active)
            .OrderBy(o => o.IsNgo)
            .ThenBy(o => o.Code)
            .ToListAsync();
    }

    [AllowAnonymous, HttpGet]
    public async Task<IActionResult> Login(string? returnUrl)
    {
        if (User.Identity!.IsAuthenticated) return RedirectToAction(nameof(Profile));
        await LoadLoginRoles();
        return View(new LoginForm { ReturnUrl = returnUrl });
    }

    [AllowAnonymous, HttpPost]
    public async Task<IActionResult> Login(LoginForm form)
    {
        if (User.Identity!.IsAuthenticated) return RedirectToAction(nameof(Profile));
        await LoadLoginRoles();
        if (!ModelState.IsValid) return View(form);
        var selected = form.SelectedRole.Trim();
        int? selectedOrgId = null;
        if (selected != "Citizen")
        {
            if (!selected.StartsWith("Org:") || !int.TryParse(selected[4..], out var parsedId) ||
                !await db.Organizations.AnyAsync(o => o.Id == parsedId && o.Active))
            {
                ModelState.AddModelError(nameof(form.SelectedRole), "Select Citizen or an active organization.");
                return View(form);
            }
            selectedOrgId = parsedId;
        }
        var login = form.Login.Trim();
        var user = await users.FindByNameAsync(login) ?? await users.FindByEmailAsync(login);
        if (user != null)
        {
            var check = await signIn.CheckPasswordSignInAsync(user, form.Password, true);
            if (check.Succeeded)
            {
                var profile = await db.Profiles.FindAsync(user.Id);
                if (profile?.Suspended == true)
                {
                    ModelState.AddModelError("", "Your account is suspended. Contact an administrator.");
                    return View(form);
                }
                if (profile != null)
                {
                    var roles = await users.GetRolesAsync(user);
                    var roleMatches = selectedOrgId == null
                        ? roles.Contains("Citizen")
                        : profile.OrganizationId == selectedOrgId &&
                          (roles.Contains("DepartmentOfficer") || roles.Contains("NgoRepresentative"));
                    if (!roleMatches)
                    {
                        ModelState.AddModelError("", "This account does not belong to the selected role or organization.");
                        return View(form);
                    }
                    if (user.AccessFailedCount > 0) await users.ResetAccessFailedCountAsync(user);
                    await signIn.SignInAsync(user, form.Remember);
                    return Url.IsLocalUrl(form.ReturnUrl) ? LocalRedirect(form.ReturnUrl!) : Portal(roles);
                }
            }
        }
        ModelState.AddModelError("", "Unable to sign in. Check your credentials or try again later.");
        return View(form);
    }

    [AllowAnonymous, HttpGet]
    public IActionResult AdminLogin(string? returnUrl) => User.Identity!.IsAuthenticated
        ? RedirectToAction(nameof(Profile)) : View(new AdminLoginForm { ReturnUrl = returnUrl });

    [AllowAnonymous, HttpPost]
    public async Task<IActionResult> AdminLogin(AdminLoginForm form)
    {
        if (User.Identity!.IsAuthenticated) return RedirectToAction(nameof(Profile));
        if (!ModelState.IsValid) return View(form);
        var login = form.Login.Trim();
        var user = await users.FindByNameAsync(login) ?? await users.FindByEmailAsync(login);
        if (user != null)
        {
            var check = await signIn.CheckPasswordSignInAsync(user, form.Password, true);
            if (check.Succeeded)
            {
                var profile = await db.Profiles.FindAsync(user.Id);
                if (profile?.Suspended == true)
                {
                    ModelState.AddModelError("", "Your account is suspended. Contact an administrator.");
                    return View(form);
                }
                var roles = await users.GetRolesAsync(user);
                if (profile != null && roles.Contains("Admin"))
                {
                    if (user.AccessFailedCount > 0) await users.ResetAccessFailedCountAsync(user);
                    await signIn.SignInAsync(user, form.Remember);
                    return Url.IsLocalUrl(form.ReturnUrl) ? LocalRedirect(form.ReturnUrl!) : Portal(roles);
                }
            }
        }
        ModelState.AddModelError("", "Unable to sign in. Check your credentials or try again later.");
        return View(form);
    }

    private async Task LoadAreas(PersonalSettings? form = null)
    {
        var areas = await db.Areas.Where(a => a.Active).OrderBy(a => a.Name).ToListAsync();
        ViewBag.Areas = new Microsoft.AspNetCore.Mvc.Rendering.SelectList(areas, "Id", "Name");
        if (form != null && !areas.Any(a => a.Id == form.AreaId))
            ModelState.AddModelError("AreaId", "Choose an active neighborhood.");
    }

    [AllowAnonymous, HttpGet]
    public async Task<IActionResult> Register()
    {
        if (User.Identity!.IsAuthenticated) return RedirectToAction(nameof(Profile));
        await LoadAreas();
        return View(new Signup());
    }

    private static void ApplySettings(Profile p, PersonalSettings form)
    {
        p.Name = form.Name.Trim();
        p.Phone = form.Phone?.Trim() ?? "";
        p.AreaId = form.AreaId;
        p.Language = "English";
        p.Alerts = form.Alerts;
    }

    [AllowAnonymous, HttpPost]
    public async Task<IActionResult> Register(Signup form)
    {
        if (User.Identity!.IsAuthenticated) return RedirectToAction(nameof(Profile));
        await LoadAreas(form);
        if (!ModelState.IsValid) return View(form);
        if(form.Email.Trim().EndsWith("@fixmyarea.local", StringComparison.OrdinalIgnoreCase)){
            ModelState.AddModelError(nameof(form.Email),"Use a personal email address.");
            return View(form);
        }
        var user = new IdentityUser { Email = form.Email.Trim(), UserName = form.Email.Trim() };
        await using var tx = await db.Database.BeginTransactionAsync();
        var result = await users.CreateAsync(user, form.Password);
        if (result.Succeeded) result = await users.AddToRoleAsync(user, "Citizen");
        if (!result.Succeeded)
        {
            foreach (var error in result.Errors) ModelState.AddModelError("", error.Description);
            return View(form);
        }
        var p = new Profile { Id = user.Id };
        ApplySettings(p, form);
        db.Profiles.Add(p);
        db.AuditLogs.Add(new AuditLog { UserId = user.Id, Action = "Registered as Citizen" });
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        await signIn.SignInAsync(user, false);
        return Redirect("/Dashboard");
    }

    [HttpGet]
    public async Task<IActionResult> Profile()
    {
        var p = await civic.Me();
        return await Settings(p, new PersonalSettings { Name=p.Name, Phone=p.Phone,
            AreaId=p.AreaId, Alerts=p.Alerts });
    }

    private async Task<IActionResult> Settings(Profile p, PersonalSettings form)
    {
        await LoadAreas();
        var user = await users.FindByIdAsync(p.Id);
        if (user == null || p.Suspended) return Forbid();
        ViewBag.Email = user.Email; ViewBag.Avatar = p.Avatar;
        ViewBag.Role = string.Join(", ", await users.GetRolesAsync(user));
        if (p.OrganizationId is int id && await db.Organizations.FindAsync(id) is Organization org)
        {
            ViewBag.Organization = org;
            ViewBag.ServiceArea = org.AreaId.HasValue ? (await db.Areas.FindAsync(org.AreaId))?.Name : "All areas";
        }
        ViewBag.Application = await db.Applications.Where(a => a.UserId == p.Id).OrderByDescending(a => a.Id).FirstOrDefaultAsync();
        return View("Profile", form);
    }

    [HttpPost]
    public async Task<IActionResult> Profile(PersonalSettings form, IFormFile? avatar, bool removeAvatar)
    {
        var p = await civic.Me();
        if (p.Suspended) return Forbid();
        await LoadAreas(form);
        if (!ModelState.IsValid) return await Settings(p, form);
        if(removeAvatar)p.Avatar="";
        else if(avatar!=null){
            try{p.Avatar=await civic.Upload(avatar);}
            catch(ValidationException ex){ModelState.AddModelError("avatar",ex.Message);return await Settings(p,form);}
        }
        ApplySettings(p, form);
        await db.SaveChangesAsync();
        TempData["Message"] = "Profile updated.";
        return RedirectToAction(nameof(Profile));
    }

    [HttpPost]
    public async Task<IActionResult> ChangePassword(string currentPassword, string newPassword, string confirm)
    {
        var user = await users.FindByIdAsync(civic.UserId);
        if (user == null || (await civic.Me()).Suspended) return Forbid();
        if (!ModelState.IsValid || newPassword != confirm)
            TempData["Message"] = "Complete all password fields and check that the new passwords match.";
        else
        {
            var result = await users.ChangePasswordAsync(user, currentPassword, newPassword);
            if (result.Succeeded) await signIn.RefreshSignInAsync(user);
            TempData["Message"] = result.Succeeded ? "Password changed." : string.Join(" ", result.Errors.Select(e => e.Description));
        }
        return RedirectToAction(nameof(Profile));
    }

    [HttpPost, AllowAnonymous]
    public async Task<IActionResult> Logout()
    {
        await signIn.SignOutAsync();
        return Redirect("/");
    }

    [HttpGet, AllowAnonymous]
    public IActionResult AccessDenied() { Response.StatusCode = 403; return View(); }
}

