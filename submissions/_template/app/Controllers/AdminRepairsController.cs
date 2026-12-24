using FixMyArea.Data;
using FixMyArea.Models;
using FixMyArea.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Controllers;
[Authorize(Roles="Admin"),Route("Admin")]
public class AdminRepairsController(ApplicationDbContext db,CivicService civic):Controller
{
    [HttpGet("Resolution")]
    public async Task<IActionResult> Resolution()=>View(await db.Complaints.Where(c=>c.Status=="AwaitingVerification" ||
        db.Interactions.Any(i=>i.ComplaintId==c.Id && (i.Kind=="Dispute" || i.Kind=="Reopen") && !i.Handled)).ToListAsync());

    [HttpGet("Resolution/Review/{id:int}")]
    public async Task<IActionResult> Review(int id){
        var c=await db.Complaints.FindAsync(id);
        if(c==null)return NotFound();
        ViewBag.Attempts=await db.Evidences.Where(e=>e.ComplaintId==id).OrderByDescending(e=>e.Id).ToListAsync();
        ViewBag.Votes=await db.Interactions.Where(i=>i.ComplaintId==id && i.EvidenceId!=null).ToListAsync();
        return View(c);
    }

    [HttpPost("Resolution/Decide/{id:int}")]
    public async Task<IActionResult> Decide(int id,int attempt,string decision,string? reason,int? dispute){
        await using var tx=await db.Database.BeginTransactionAsync();
        var c=await Locked(id);
        var e=await db.Evidences.Where(a=>a.ComplaintId==id).OrderByDescending(a=>a.Id).FirstOrDefaultAsync();
        if(c==null || e==null || e.Id!=attempt || e.Rejected || c.Status is not ("AwaitingVerification" or "VerifiedResolved"))return Conflict();
        string msg;
        if(dispute!=null){
            var d=await db.Interactions.SingleOrDefaultAsync(x=>x.Id==dispute && x.ComplaintId==id && x.EvidenceId==attempt && !x.Handled && (x.Kind=="Dispute" || x.Kind=="Reopen"));
            if(d==null || decision is not ("Reopen" or "Dismiss") || string.IsNullOrWhiteSpace(reason))return BadRequest();
            d.Handled=true;
            msg=decision=="Dismiss"?"Objection dismissed":"Reopening approved";
            if(decision=="Reopen"){
                c.Status="Reopened";c.ResolvedAt=null;
                foreach(var x in await db.Interactions.Where(x=>x.EvidenceId==attempt && !x.Handled && (x.Kind=="Dispute" || x.Kind=="Reopen")).ToListAsync())x.Handled=true;
            }
            civic.Notify(d.UserId,msg+": "+reason,"/Complaints/Details/"+id);
        }else{
            if(c.Status!="AwaitingVerification")return Conflict();
            if(decision=="Approve"){
                if(e.Approved)return Conflict();
                e.Approved=true;
                msg=$"Evidence approved. Waiting for {CivicService.RequiredWorkVerifications} citizen confirmations.";
                await civic.CloseIfReady(c,e);
            }else if(decision=="Reject" && !string.IsNullOrWhiteSpace(reason)){
                e.Approved=false;e.Rejected=true;c.Status="Reopened";msg="Work completion rejected. Reopened for the organization.";
            }else return BadRequest();
        }
        await civic.Log(c,msg);civic.Audit($"{c.TrackingId} attempt {attempt}: {msg} {reason}");
        await db.SaveChangesAsync();await tx.CommitAsync();
        return Redirect("/Admin/Resolution");
    }

    Task<Complaint?> Locked(int id)=>db.Complaints.FromSqlInterpolated($"SELECT * FROM [Complaints] WITH (UPDLOCK) WHERE Id={id}").SingleOrDefaultAsync();

    [HttpGet("Interventions")]
    public async Task<IActionResult> Interventions(){
        ViewBag.Requests=await db.Interventions.OrderByDescending(r=>r.Id).ToListAsync();
        ViewBag.Orgs=await db.Organizations.Where(o=>o.Active && !o.IsNgo).ToListAsync();
        return View(await db.Complaints.Where(Complaint.Public).Where(c=>c.Status!="VerifiedResolved").OrderByDescending(c=>c.Escalated).ThenBy(c=>c.DueAt).ToListAsync());
    }

    [HttpPost("Interventions/Resolve/{id:int}")]
    public async Task<IActionResult> Resolve(int id,int? requestId,int? org,string decision,string reason){
        if(string.IsNullOrWhiteSpace(reason) || reason.Length>1000)return BadRequest();
        await using var tx=await db.Database.BeginTransactionAsync();
        var c=await Locked(id);
        if(c==null || !c.IsPublic || c.Status is "AwaitingVerification" or "VerifiedResolved")return Conflict();
        var r=requestId==null?null:await db.Interventions.SingleOrDefaultAsync(x=>x.ComplaintId==id && x.Id==requestId && x.Decision=="");
        if(requestId!=null && r==null)return Conflict();
        var msg=$"{decision} · {reason}";
        if(decision=="Reassign" && (r==null || r.Kind=="Reassignment")){
            var to=await db.Organizations.SingleOrDefaultAsync(o=>o.Id==org && o.Active && !o.IsNgo && (o.AreaId==null || o.AreaId==c.AreaId));
            if(to==null || to.Id==c.OrganizationId)return BadRequest();
            msg=$"Reassigned from {c.OrganizationId} to {to.Name}. Prior deadline {c.DueAt:u}. "+reason;
            foreach(var uid in await db.Profiles.Where(p=>p.OrganizationId!=null && p.OrganizationId==c.OrganizationId).Select(p=>p.Id).ToListAsync())
                civic.Notify(uid,msg,"/Complaints/Details/"+id);
            c.OrganizationId=to.Id;c.Status="Reported";c.AcknowledgedAt=null;c.Escalated=false;
            c.DueAt=DateTime.UtcNow.AddHours(c.Severity switch{4=>2,3=>24,2=>48,_=>72});
            foreach(var old in await db.Interventions.Where(x=>x.ComplaintId==id && x.Decision=="").ToListAsync())old.Decision="Superseded";
        }else if(decision=="Extend" && r?.Kind=="Extension" && c.Status=="Reported" && r.ProposedAt>DateTime.UtcNow && r.ProposedAt>c.DueAt){
            msg=$"Deadline extended from {c.DueAt:u} to {r.ProposedAt:u}. "+reason;
            c.DueAt=r.ProposedAt;c.Escalated=false;
        }else if(decision!="Reject" || r==null)return BadRequest();
        if(r!=null)r.Decision=msg;
        await civic.Log(c,msg);civic.Audit(c.TrackingId+" "+msg);
        await db.SaveChangesAsync();await tx.CommitAsync();return Redirect("/Admin/Interventions");
    }
}
