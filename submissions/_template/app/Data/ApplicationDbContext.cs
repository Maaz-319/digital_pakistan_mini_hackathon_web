using FixMyArea.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace FixMyArea.Data;
public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : IdentityDbContext(options)
{
    public DbSet<Profile> Profiles => Set<Profile>();
    public DbSet<Area> Areas => Set<Area>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Organization> Organizations => Set<Organization>();
    public DbSet<RoutingRule> RoutingRules => Set<RoutingRule>();
    public DbSet<Complaint> Complaints => Set<Complaint>();
    public DbSet<ActivityLog> ActivityLogs => Set<ActivityLog>();
    public DbSet<Interaction> Interactions => Set<Interaction>();
    public DbSet<Evidence> Evidences => Set<Evidence>();
    public DbSet<Intervention> Interventions => Set<Intervention>();
    public DbSet<Application> Applications => Set<Application>();
    public DbSet<VolunteerEvent> VolunteerEvents => Set<VolunteerEvent>();
    public DbSet<Registration> Registrations => Set<Registration>();
    public DbSet<Notice> Notices => Set<Notice>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);
        b.Entity<Complaint>().HasIndex(x=>x.TrackingId).IsUnique();
        b.Entity<Complaint>().HasIndex(x=>new{x.Status,x.DueAt});
        b.Entity<Interaction>().Property(x=>x.Kind).HasMaxLength(24);
        b.Entity<Interaction>().HasIndex(x=>new{x.ComplaintId,x.UserId,x.Kind,x.EvidenceId})
            .IsUnique().HasFilter("[Kind] IN ('Support','Confirm','Follow','Rate','Verify')");
        b.Entity<Registration>().HasIndex(x=>new{x.UserId,x.VolunteerEventId}).IsUnique();
        b.Entity<RoutingRule>().HasIndex(x=>new{x.CategoryId,x.AreaId,x.Subcategory}).IsUnique().HasFilter("[Active] = 1");
        b.Entity<Notice>().HasIndex(x=>new{x.UserId,x.Read});
        foreach(var entity in b.Model.GetEntityTypes().Where(t=>t.ClrType.Namespace=="FixMyArea.Models").ToArray())
        foreach(var prop in entity.GetProperties().ToArray())
        {
            Type? parent = prop.Name switch {
                "OrganizationId" or "BackupId"=>typeof(Organization),"ComplaintId" or "PreviousComplaintId"=>typeof(Complaint),
                "AreaId"=>typeof(Area),"CategoryId"=>typeof(Category),"VolunteerEventId"=>typeof(VolunteerEvent),
                "EvidenceId"=>typeof(Evidence),_=>null };
            if(parent!=null)b.Entity(entity.ClrType).HasOne(parent).WithMany().HasForeignKey(prop.Name).OnDelete(DeleteBehavior.Restrict);
        }
    }
}
