using FixMyArea.Data;
using FixMyArea.Models;
using FixMyArea.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;

namespace FixMyArea.Controllers;

[Authorize(Roles="DepartmentOfficer,NgoRepresentative")]
[Route("Department")]
[Route("Ngo")]
public class DepartmentController(ApplicationDbContext db,CivicService civic):Controller
{
    async Task<Organization?> Team(){
        var p=await civic.Me();
        var ngo=User.IsInRole("NgoRepresentative");
        return await db.Organizations.SingleOrDefaultAsync(o=>o.Id==p.OrganizationId && o.Active && o.IsNgo==ngo);
    }
    IQueryable<Complaint> Opportunities(Organization o){
        var q=db.Complaints.Where(Complaint.Public).Where(c=>c.Status=="Reported" && (o.AreaId==null || o.AreaId==c.AreaId));
        if(!o.IsNgo)return q.Where(c=>c.OrganizationId==null && db.RoutingRules.Any(r=>r.CategoryId==c.CategoryId && (r.Subcategory=="" || r.Subcategory==c.Subcategory) && r.Active && (r.AreaId==null || r.AreaId==c.AreaId) && (r.OrganizationId==o.Id || r.BackupId==o.Id)));
        return q.Where(c=>c.Severity<4 && (c.OrganizationId==null || db.Organizations.Any(d=>d.Id==c.OrganizationId && !d.IsNgo))
            && db.Categories.Any(k=>k.Id==c.CategoryId && k.Active && k.NgoAllowed && (o.Qualified || k.Name=="Garbage and solid waste" || k.Name=="Parks and public spaces")));
    }
    [HttpGet("")]
    [HttpGet("Index")]
    [HttpGet("Opportunities")]
    [HttpGet("Analytics")]
    public async Task<IActionResult> Index(string? q,string? status,int? area,int? category,string? priority){
        var o=await Team();if(o==null)return Forbid();
        bool open=Request.Path.Value!.EndsWith("Opportunities",StringComparison.OrdinalIgnoreCase);
        ViewBag.Team=o;ViewBag.Open=open;
        ViewBag.Analytics=Request.Path.Value.EndsWith("Analytics",StringComparison.OrdinalIgnoreCase);
        ViewBag.Areas=await db.Areas.ToListAsync();ViewBag.Categories=await db.Categories.ToListAsync();
        var query=open?Opportunities(o):db.Complaints.Where(Complaint.Public).Where(c=>c.OrganizationId==o.Id);
        if(!string.IsNullOrEmpty(q))query=query.Where(c=>c.Description.Contains(q)||c.TrackingId.Contains(q));
        if(!string.IsNullOrEmpty(status))query=query.Where(c=>c.Status==status);
        if(area!=null)query=query.Where(c=>c.AreaId==area);
        if(category!=null)query=query.Where(c=>c.CategoryId==category);
        return View("Index",(await query.ToListAsync()).Where(c=>string.IsNullOrEmpty(priority)||c.Priority==priority)
            .OrderByDescending(c=>c.Severity==4).ThenByDescending(c=>c.Score).ToList());
    }
    [HttpGet("Complaint/{id:int}")]
    public async Task<IActionResult> Work(int id){
        var o=await Team();if(o==null)return Forbid();
        var c=await db.Complaints.Where(Complaint.Public).SingleOrDefaultAsync(x=>x.Id==id && x.OrganizationId==o.Id);
        if(c==null)return NotFound();
        var evidence=await db.Evidences.Where(e=>e.ComplaintId==id).OrderByDescending(e=>e.Id).ToListAsync();
        var latest=evidence.FirstOrDefault(e=>e.Approved && !e.Rejected);
        ViewBag.Team=o;
        ViewBag.AreaName=(await db.Areas.FindAsync(c.AreaId))?.Name;
        ViewBag.CategoryName=(await db.Categories.FindAsync(c.CategoryId))?.Name;
        ViewBag.Logs=await db.ActivityLogs.Where(l=>l.ComplaintId==id && !l.Private).OrderByDescending(l=>l.Id).ToListAsync();
        ViewBag.Requests=await db.Interventions.Where(l=>l.ComplaintId==id).ToListAsync();
        ViewBag.Evidence=evidence;
        ViewBag.RequiredVerifications=CivicService.RequiredWorkVerifications;
        ViewBag.VerifyCount=latest==null?0:await db.Interactions.CountAsync(i=>i.ComplaintId==id && i.EvidenceId==latest.Id && i.Kind=="Verify" && i.UserId!=c.ReporterId);
        ViewBag.NotDoneCount=latest==null?0:await db.Interactions.CountAsync(i=>i.ComplaintId==id && i.EvidenceId==latest.Id && i.Kind=="Dispute");
        return View(c);
    }
    [HttpPost("Update/{id:int}")]
    public async Task<IActionResult> Update(int id,string actionType,string? note,DateTime? until,double? latitude,double? longitude,IFormFile? photo,string? returnUrl=null){
        var o=await Team();if(o==null)return Forbid();
        await using var tx=await db.Database.BeginTransactionAsync();
        var c=await db.Complaints.FromSqlInterpolated($"SELECT * FROM [Complaints] WITH (UPDLOCK) WHERE Id={id}").SingleOrDefaultAsync();
        if(c==null || !c.IsPublic)return NotFound();
        if(actionType=="Claim"){
            if(!await Opportunities(o).AnyAsync(x=>x.Id==id))return Conflict();
            if(c.OrganizationId is int old)
                foreach(var uid in await db.Profiles.Where(p=>p.OrganizationId==old).Select(p=>p.Id).ToListAsync())
                    civic.Notify(uid,c.TrackingId+" claimed by "+o.Name,"/Complaints/Details/"+id);
            c.OrganizationId=o.Id;
        }else if(c.OrganizationId!=o.Id)return Forbid();
        note=note?.Trim();
        if(!ModelState.IsValid || note?.Length>1500)return BadRequest();
        string message;
        switch(actionType){
            case "Claim":
            case "Acknowledge" when c.Status=="Reported":
                c.AcknowledgedAt=DateTime.UtcNow;
                c.Overdue|=c.DueAt<c.AcknowledgedAt;
                c.Status="Acknowledged";message=o.Name+" acknowledged responsibility.";break;
            case "Start" when c.Status is "Acknowledged" or "Reopened":
                c.Status="InProgress";message="Repair work started.";break;
            case "Progress" when c.Status=="InProgress" && !string.IsNullOrEmpty(note):
                message="Progress · "+note;break;
            case "Complete" when c.Status is "Reported" or "Acknowledged" or "InProgress" or "Reopened":
                if(string.IsNullOrEmpty(note))
                    return ProblemBack(id,"Describe the completed work before marking it done.",returnUrl);
                double doneLat=c.Latitude, doneLng=c.Longitude;
                if(latitude!=null || longitude!=null){
                    if(latitude==null || longitude==null || !(Math.Abs(latitude.Value)<=90 && Math.Abs(longitude.Value)<=180 && CivicService.Distance(c.Latitude,c.Longitude,latitude.Value,longitude.Value)<=100))
                        return ProblemBack(id,"Pick a repair location within 100 metres of the report, or leave coordinates empty.",returnUrl);
                    doneLat=latitude.Value; doneLng=longitude.Value;
                }
                string doneKey="";
                if(photo!=null){
                    try{doneKey=await civic.Upload(photo);}catch(ValidationException e){return ProblemBack(id,e.Message,returnUrl);}
                }
                if(c.AcknowledgedAt==null){
                    c.AcknowledgedAt=DateTime.UtcNow;
                    c.Overdue|=c.DueAt<c.AcknowledgedAt;
                }
                db.Evidences.Add(new(){ComplaintId=id,Description=note,Latitude=doneLat,Longitude=doneLng,Photo=doneKey,Approved=true});
                c.Status="AwaitingVerification";
                message=$"{o.Name} marked work as completed. Waiting for {CivicService.RequiredWorkVerifications} citizens to confirm.";
                await civic.Admins(message,"/Admin/Resolution/Review/"+id);break;
            case "Evidence" when c.Status is "Reported" or "Acknowledged" or "InProgress" or "Reopened" && !string.IsNullOrEmpty(note) && photo!=null:
                if(latitude==null || longitude==null || !(Math.Abs(latitude.Value)<=90 && Math.Abs(longitude.Value)<=180 && CivicService.Distance(c.Latitude,c.Longitude,latitude.Value,longitude.Value)<=100))
                    return ProblemBack(id,"Pick a repair location within 100 metres of the report.",returnUrl);
                string key;
                try{key=await civic.Upload(photo);}catch(ValidationException e){return ProblemBack(id,e.Message,returnUrl);}
                if(c.AcknowledgedAt==null){
                    c.AcknowledgedAt=DateTime.UtcNow;
                    c.Overdue|=c.DueAt<c.AcknowledgedAt;
                }
                db.Evidences.Add(new(){ComplaintId=id,Description=note,Latitude=latitude.Value,Longitude=longitude.Value,Photo=key,Approved=true});
                c.Status="AwaitingVerification";
                message=$"{o.Name} submitted repair evidence and marked work as completed. Waiting for {CivicService.RequiredWorkVerifications} citizens to confirm.";
                await civic.Admins(message,"/Admin/Resolution/Review/"+id);break;
            case "Reassignment" or "Extension" when c.Status is "Reported" or "Acknowledged" or "InProgress" or "Reopened":
                if(string.IsNullOrEmpty(note) || await db.Interventions.AnyAsync(r=>r.ComplaintId==id && r.Kind==actionType && r.Decision==""))
                    return ProblemBack(id,"Explain the request and check for pending requests.",returnUrl);
                var proposed=until?.AddHours(-5);
                if(actionType=="Extension" && !(c.Status=="Reported" && proposed>c.DueAt && proposed>DateTime.UtcNow))
                    return ProblemBack(id,"Choose a later acknowledgment deadline.",returnUrl);
                db.Interventions.Add(new(){ComplaintId=id,Kind=actionType,Reason=note,ProposedAt=proposed,OrganizationId=o.Id});
                message=actionType+" requested.";await civic.Admins(message,"/Admin/Interventions");break;
            default:return Conflict();
        }
        await civic.Log(c,message);
        civic.Audit(c.TrackingId+" · "+actionType);
        await db.SaveChangesAsync();await tx.CommitAsync();
        TempData["Message"]=message;
        return Url.IsLocalUrl(returnUrl)?LocalRedirect(returnUrl):Redirect("/Department/Complaint/"+id);
    }
    IActionResult ProblemBack(int id,string error,string? returnUrl=null){
        TempData["Message"]=error;
        return Url.IsLocalUrl(returnUrl)?LocalRedirect(returnUrl):Redirect("/Department/Complaint/"+id);
    }
}
