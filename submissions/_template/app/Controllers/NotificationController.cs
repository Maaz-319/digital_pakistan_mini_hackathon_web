using System.ComponentModel.DataAnnotations;
using FixMyArea.Data;
using FixMyArea.Models;
using FixMyArea.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Controllers;

[Authorize]
public class NotificationController(ApplicationDbContext db, CivicService civic) : Controller
{
    private IQueryable<Notice> Inbox => db.Notices.Where(n => n.UserId == civic.UserId);

    [HttpGet]
    public async Task<IActionResult> Index(bool unread = false, string? type = null)
    {
        ViewBag.Unread = unread;
        ViewBag.Count = await Inbox.CountAsync(n => !n.Read);
        ViewBag.Type = type;
        var query = unread ? Inbox.Where(n => !n.Read) : Inbox;
        query = type switch
        {
            "Applications" => query.Where(n => n.Url.Contains("Application") || n.Url.Contains("/Organization/Apply")),
            "Events" => query.Where(n => n.Url.Contains("Event") || n.Url.Contains("Volunteer")),
            "Complaints" => query.Where(n => n.Url.Contains("Complaint") || n.Url.Contains("Resolution") || n.Url.Contains("Intervention")),
            _ => query
        };
        return View(await query.OrderByDescending(n => n.CreatedAt).ThenByDescending(n => n.Id).ToListAsync());
    }

    [HttpPost]
    public async Task<IActionResult> Read(int id, bool open, bool unread, string? type)
    {
        var notice = await Inbox.SingleOrDefaultAsync(n => n.Id == id);
        if (notice == null) return NotFound();
        notice.Read = true;
        await db.SaveChangesAsync();
        if (open && Url.IsLocalUrl(notice.Url)) return LocalRedirect(notice.Url);
        return RedirectToAction(nameof(Index), new { unread, type });
    }

    [HttpPost]
    public async Task<IActionResult> ReadAll(bool unread, string? type)
    {
        await Inbox.Where(n => !n.Read).ExecuteUpdateAsync(s => s.SetProperty(n => n.Read, true));
        return RedirectToAction(nameof(Index), new { unread, type });
    }
}

