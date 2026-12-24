using FixMyArea.Models;
using Microsoft.EntityFrameworkCore;
using FixMyArea.Services;

namespace FixMyArea.Tests;

public partial class SqlLiveTests
{
    [LiveFact]
    public async Task ReportThroughRepairAndReopening()
    {
        await using var run = await LivePilot.Start();
        var admin = await run.Admin();
        var department = await run.Official(false);
        var owner = await run.Register();
        var visitor = run.Visitor();
        var voters = new List<Browser>();
        for(int i=0;i<CivicService.RequiredWorkVerifications;i++) voters.Add(await run.Register());
        int area = 0, category = 0, assigned = 0;
        await run.Read(async db=>{
            area=await db.Areas.Where(a=>a.Name=="Johar Town").Select(a=>a.Id).SingleAsync();
            category=await db.Categories.Where(c=>c.Name=="Open and damaged manholes").Select(c=>c.Id).SingleAsync();
            assigned=await db.Organizations.Where(o=>o.Code=="D03").Select(o=>o.Id).SingleAsync();
        });
        var report=new{AreaId=area,CategoryId=category,Latitude="31.47",Longitude="74.27",
            Subcategory="Missing cover",Description="Open manhole near park entrance",Anonymous=true,Hazard=true};
        await owner.Post("/Complaints/Create",report,photo:true);
        Complaint current=null!;
        async Task Check(string status){
            await run.Read(async db=>current=await db.Complaints.AsNoTracking().SingleAsync());
            Assert.Equal(status,current.Status);
        }
        await Check("PendingApproval");
        int id=current.Id;
        var details="/Complaints/Details/"+id;
        var action="/Complaints/Interact/"+id;
        var work="/Department/Update/"+id;
        await visitor.Get(details,404);
        await visitor.Get("/Media/"+current.Photo,404);
        await admin.Post("/Admin/Complaints/Review/"+id,new{decision="Approve",categoryId=category,report.Subcategory,severity=4});
        await Check("Reported");
        Assert.Equal(assigned,current.OrganizationId);
        Assert.True(current.DueAt>current.ApprovedAt);
        Assert.Contains("Anonymous",await visitor.Get(details));
        Assert.Contains(current.TrackingId,await visitor.Get("/Explore"));
        Assert.Contains(current.TrackingId,await owner.Get($"/Complaints/Nearby?areaId={area}&categoryId={category}&latitude=31.47&longitude=74.27"));
        foreach(var voter in voters)await voter.Post(action,new{kind="Confirm"});
        await voters[0].Post(action,new{kind="Support"});
        await voters[0].Post(action,new{kind="Follow"});
        await voters[0].Post(action,new{kind="Observe",text="Still open"});
        await voters[0].Post(action,new{kind="Comment",text="Near the park"});
        await Check("Reported");
        Assert.Equal(3,current.ConfirmationCount);
        Assert.Equal(1,current.SupportCount);
        await department.Post(work,new{actionType="Acknowledge"});
        await Check("Acknowledged");
        await department.Post(work,new{actionType="Start"});
        await Check("InProgress");
        await department.Post(work,new{actionType="Progress",note="Cover ordered"});
        await department.Post(work,new{actionType="Evidence",note="Fitted cover",report.Latitude,report.Longitude},photo:true);
        await Check("AwaitingVerification");
        int attempt=0;
        await run.Read(async db=>attempt=await db.Evidences.Select(e=>e.Id).SingleAsync());
        await voters[0].Post(action,new{kind="Dispute",evidenceId=attempt,text="Needs adjustment"});
        await Check("Reopened");
        await department.Post(work,new{actionType="Complete",note="Adjustment complete"});
        await Check("AwaitingVerification");
        await run.Read(async db=>attempt=await db.Evidences.MaxAsync(e=>e.Id));
        for(int i=0;i<voters.Count;i++){
            await voters[i].Post(action,new{kind="Verify",evidenceId=attempt});
            await Check(i==voters.Count-1?"VerifiedResolved":"AwaitingVerification");
        }
        await owner.Post(action,new{kind="Rate",rating=5});
        await owner.Post(action,new{kind="Reopen",evidenceId=attempt,text="Cover loose again"});
        int objection=0;
        await run.Read(async db=>{
            Assert.True(await db.Interactions.AnyAsync(i=>i.Kind=="Rate" && i.Rating==5));
            objection=await db.Interactions.Where(i=>i.Kind=="Reopen").Select(i=>i.Id).SingleAsync();
        });
        await admin.Post("/Admin/Resolution/Decide/"+id,new{attempt,decision="Reopen",dispute=objection,reason="Follow up"});
        await Check("Reopened");
        await voters[0].Get("/Notification");
        await voters[0].Post("/Notification/ReadAll",new{unread=false});
        await visitor.Get("/Analytics/Print");
        await visitor.Get("/Leaderboard");
    }
}
