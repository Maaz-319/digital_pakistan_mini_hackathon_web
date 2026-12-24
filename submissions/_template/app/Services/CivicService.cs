using FixMyArea.Models;
using FixMyArea.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using System.Security.Claims;
using System.ComponentModel.DataAnnotations;
using System.Windows.Media.Imaging;

namespace FixMyArea.Services;
public class CivicService(ApplicationDbContext db, IHttpContextAccessor context, UserManager<IdentityUser> users, IConfiguration config, IWebHostEnvironment env)
{
    public string UserId => context.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "system";
    public async Task<Profile> Me() => await db.Profiles.FindAsync(UserId) ?? throw new InvalidOperationException("Missing profile");
    public void Audit(string action) => db.AuditLogs.Add(new(){UserId=UserId,Action=action});
    public void Notify(string userId,string message,string url) => db.Notices.Add(new(){UserId=userId,Message=message,Url=url});
    public async Task Admins(string message,string url)
    {
        foreach(var u in await users.GetUsersInRoleAsync("Admin")) Notify(u.Id,message,url);
    }
    public async Task Log(Complaint c,string message,bool isPrivate=false)
    {
        db.ActivityLogs.Add(new(){ComplaintId=c.Id,UserId=UserId,Message=message,Private=isPrivate});
        var recipients=new HashSet<string>{c.ReporterId};
        if(!isPrivate){
            recipients.UnionWith(await db.Interactions.Where(i=>i.Kind=="Follow" && i.ComplaintId==c.Id).Select(i=>i.UserId).ToListAsync());
            if(c.OrganizationId!=null) recipients.UnionWith(await db.Profiles.Where(p=>p.OrganizationId==c.OrganizationId).Select(p=>p.Id).ToListAsync());
        }
        foreach(var id in recipients) Notify(id,c.TrackingId+" · "+message,$"/Complaints/Details/{c.Id}");
    }
    public async Task Route(Complaint c)
    {
        var rules=await db.RoutingRules.Where(r=>r.Active && r.CategoryId==c.CategoryId && (r.Subcategory=="" || r.Subcategory==c.Subcategory) && (r.AreaId==null || r.AreaId==c.AreaId))
            .OrderByDescending(r=>r.Subcategory!="").ThenByDescending(r=>r.AreaId.HasValue).ToListAsync();
        var orgs=await db.Organizations.Where(o=>o.Active && !o.IsNgo && (o.AreaId==null || o.AreaId==c.AreaId)).ToListAsync();
        c.OrganizationId=rules.SelectMany(r=>new int?[]{r.OrganizationId,r.BackupId}).Append(orgs.FirstOrDefault(o=>o.Code=="D12")?.Id)
            .FirstOrDefault(id=>orgs.Any(o=>o.Id==id));
        c.DueAt=DateTime.UtcNow.AddHours(config.GetValue($"Deadlines:{c.Severity}",c.Severity switch{4=>2,3=>24,2=>48,_=>72}));
        if(c.OrganizationId==null)await Admins("Manual assignment required","/Admin/Interventions");
    }
    public const int RequiredWorkVerifications = 3;
    public static bool CanClose(Complaint c,Evidence e,bool independent) =>
        c.Status=="AwaitingVerification" && c.Id==e.ComplaintId && e.Approved && !e.Rejected && independent;
    public async Task CloseIfReady(Complaint c,Evidence e)
    {
        if(await db.Evidences.AnyAsync(a=>a.ComplaintId==c.Id && a.Id>e.Id))return;
        var verifiedCount=await db.Interactions.CountAsync(i=>i.ComplaintId==c.Id && i.Kind=="Verify" && i.EvidenceId==e.Id && i.UserId!=c.ReporterId);
        if(!CanClose(c,e,verifiedCount>=RequiredWorkVerifications))return;
        c.Status="VerifiedResolved";
        c.ResolvedAt=DateTime.UtcNow;
        await Log(c,$"Work verified as done by {verifiedCount} citizens and marked resolved.");
    }
    public static double Distance(double lat,double lng,double lat2,double lng2)
    {
        const double r=Math.PI/180;
        double a=Math.Pow(Math.Sin((lat2-lat)*r/2),2)+Math.Cos(lat*r)*Math.Cos(lat2*r)*Math.Pow(Math.Sin((lng2-lng)*r/2),2);
        return 12742000*Math.Asin(Math.Sqrt(Math.Clamp(a,0,1)));
    }
    public string Storage => Path.Combine(env.ContentRootPath,"App_Data","Evidence");
    public async Task<string> Upload(IFormFile file)
    {
        const string invalid="Choose a JPEG or PNG up to 8 MB and 24 megapixels.";
        if(file is null || file.Length is <=0 or >8388608)throw new ValidationException(invalid);
        using var input=new MemoryStream();
        await file.CopyToAsync(input);
        var head=input.GetBuffer();
        if(input.Length<24 || !(head[0]==255 && head[1]==216 || head[0]==137 && head[1]==80))throw new ValidationException(invalid);
        using var output=new MemoryStream();
        try {
            input.Position=0;
            var decoder=BitmapDecoder.Create(input,BitmapCreateOptions.DelayCreation,BitmapCacheOption.None);
            if(decoder is not (JpegBitmapDecoder or PngBitmapDecoder))throw new ValidationException(invalid);
            var frame=decoder.Frames[0];
            if((long)frame.PixelWidth*frame.PixelHeight>24000000)throw new ValidationException(invalid);
            var pixels=new System.Windows.Media.Imaging.WriteableBitmap(frame);
            BitmapSource image=pixels;
            var scale=1600d/Math.Max(frame.PixelWidth,frame.PixelHeight);
            if(scale<1)image=new TransformedBitmap(pixels,new System.Windows.Media.ScaleTransform(scale,scale));
            var encoder=new JpegBitmapEncoder{QualityLevel=82};
            encoder.Frames.Add(BitmapFrame.Create(image));
            encoder.Save(output);
        }catch(Exception ex) when(ex is not OutOfMemoryException){throw new ValidationException(invalid);}
        Directory.CreateDirectory(Storage);
        var key=Guid.NewGuid().ToString("N")+".jpg";
        await File.WriteAllBytesAsync(Path.Combine(Storage,key),output.ToArray());
        return key;
    }
}
