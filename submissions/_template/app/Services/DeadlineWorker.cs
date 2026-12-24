using FixMyArea.Data;
using Microsoft.EntityFrameworkCore;
namespace FixMyArea.Services;
public sealed class DeadlineWorker(IServiceScopeFactory factory,ILogger<DeadlineWorker> logger):BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken token)
    {
        using var timer=new PeriodicTimer(TimeSpan.FromMinutes(1));
        do {
            try{
                using var scope=factory.CreateScope();
                var db=scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
                var civic=scope.ServiceProvider.GetRequiredService<CivicService>();
                var due=await db.Complaints.Where(x=>x.Status=="Reported" && !x.Escalated && x.AcknowledgedAt==null && x.DueAt<DateTime.UtcNow).Take(100).ToListAsync(token);
                foreach(var c in due){
                    c.Overdue=c.Escalated=true;
                    await civic.Log(c,$"Acknowledgment overdue since {c.DueAt:u}. Escalated for review.");
                    await civic.Admins(c.TrackingId+" overdue","/Admin/Interventions");
                    civic.Audit($"Escalated {c.TrackingId}");
                    await db.SaveChangesAsync(token);
                }
            }catch(Exception ex) when(!token.IsCancellationRequested){logger.LogError(ex,"Deadline check failed");}
        }while(await timer.WaitForNextTickAsync(token));
    }
}
