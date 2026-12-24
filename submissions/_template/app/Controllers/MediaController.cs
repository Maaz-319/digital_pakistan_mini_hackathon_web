using FixMyArea.Services;
using FixMyArea.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;
namespace FixMyArea.Controllers;

public class MediaController(ApplicationDbContext db,CivicService civic):Controller
{
    [HttpGet("/Media/{key}")]
    [ResponseCache(NoStore=true,Location=ResponseCacheLocation.None)]
    public async Task<IActionResult> Show(string key)
    {
        if(key.Length!=36 || !key.EndsWith(".jpg",StringComparison.Ordinal) || !Guid.TryParseExact(key[..32],"N",out _))return NotFound();
        var uid=civic.UserId;
        var admin=User.IsInRole("Admin");
        bool allowed=admin || await db.Profiles.AnyAsync(p=>p.Id==uid && p.Avatar==key) || await db.Complaints.AnyAsync(c=>c.Photo==key && (c.ApprovedAt!=null || c.ReporterId==uid))
            || await db.Applications.AnyAsync(a=>a.Document==key && a.UserId==uid)
            || await db.Evidences.AnyAsync(e=>e.Photo==key && (e.Approved || db.Complaints.Any(c=>c.Id==e.ComplaintId && c.OrganizationId!=null && db.Profiles.Any(p=>p.Id==uid && p.OrganizationId==c.OrganizationId))));
        var path=Path.Combine(civic.Storage,key);
        return allowed && System.IO.File.Exists(path)?PhysicalFile(path,"image/jpeg"):NotFound();
    }
}
